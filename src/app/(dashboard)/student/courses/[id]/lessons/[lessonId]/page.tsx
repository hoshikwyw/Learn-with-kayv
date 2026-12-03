import { cache } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-header";
import { LessonDoneButton } from "@/components/lessons/lesson-done-button";
import { LessonBody } from "@/components/lessons/lesson-body";
import { LessonProgress } from "@/components/lessons/lesson-progress";
import { getYouTubeEmbedUrl, parseHttpUrl } from "@/components/lessons/youtube";
import { siteConfig } from "@/config/site";
import {
  getApprovedCourse,
  getLesson,
  getLessonOutline,
} from "@/db/queries/courses";
import { requireUser } from "@/lib/auth/guards";
import { isUuid } from "@/lib/ids";
import { cn } from "@/lib/utils";

const { lesson: LESSON, lessons: LESSONS } = siteConfig.terminology;

/**
 * The lesson, only if this student is approved into its course. Deduped
 * across generateMetadata and the page within one request.
 */
const load = cache(async (courseId: string, lessonId: string) => {
  const { user } = await requireUser();
  const course = isUuid(courseId)
    ? await getApprovedCourse(user.id, courseId)
    : null;
  if (!course) return { course: null, lesson: null };
  return {
    course,
    lesson: isUuid(lessonId) ? await getLesson(courseId, lessonId) : null,
  };
});

type Props = { params: Promise<{ id: string; lessonId: string }> };

export async function generateMetadata({ params }: Props) {
  const { id, lessonId } = await params;
  const { lesson } = await load(id, lessonId);
  return { title: lesson?.title ?? LESSON };
}

export default async function StudentLessonPage({ params }: Props) {
  const { id, lessonId } = await params;
  const { course, lesson } = await load(id, lessonId);
  if (!course) redirect(isUuid(id) ? `/courses/${id}` : "/student/courses");
  if (!lesson) notFound();

  const { user } = await requireUser();
  const outline = await getLessonOutline(id, user.id);
  const index = outline.findIndex((l) => l.id === lesson.id);
  const done = outline[index]?.done ?? false;
  const previous = outline[index - 1];
  const next = outline[index + 1];
  const href = (l: { id: string }) => `/student/courses/${id}/lessons/${l.id}`;

  const embedUrl = getYouTubeEmbedUrl(lesson.video_url);
  const otherVideo = embedUrl ? null : parseHttpUrl(lesson.video_url);

  return (
    <>
      <div>
        <Button
          variant="ghost"
          size="sm"
          className="max-w-full"
          render={<Link href={`/student/courses/${id}`} />}
        >
          <ArrowLeft className="size-4" />
          <span className="truncate">{course.title}</span>
        </Button>
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_17rem]">
        <article className="min-w-0 max-w-4xl space-y-6">
          <PageHeader
            title={lesson.title}
            description={`${LESSON} ${index + 1} of ${outline.length}`}
          />

          {embedUrl && (
            <div className="aspect-video overflow-hidden rounded-xl border bg-black">
              <iframe
                src={embedUrl}
                title={`Video: ${lesson.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                className="size-full"
              />
            </div>
          )}

          {otherVideo && (
            <Button
              variant="outline"
              size="lg"
              render={
                <a
                  href={otherVideo.href}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                />
              }
            >
              <ExternalLink className="size-4" />
              Open video on {otherVideo.hostname}
            </Button>
          )}

          {lesson.body.trim() ? (
            <LessonBody text={lesson.body} />
          ) : (
            !embedUrl &&
            !otherVideo && (
              <p className="text-muted-foreground">
                This {LESSON.toLowerCase()} has no content yet.
              </p>
            )
          )}

          <LessonDoneButton key={lesson.id} lessonId={lesson.id} done={done} />

          <nav
            aria-label={`Previous and next ${LESSON.toLowerCase()}`}
            className="grid gap-3 border-t pt-6 sm:grid-cols-2"
          >
            {previous && (
              <StepLink href={href(previous)} label="Previous" title={previous.title} />
            )}
            {next && (
              <StepLink href={href(next)} label="Next" title={next.title} forward />
            )}
          </nav>
        </article>

        <nav aria-label={LESSONS} className="hidden xl:block">
          <p className="mb-2 text-sm font-semibold">{LESSONS}</p>
          <LessonProgress
            done={outline.filter((l) => l.done).length}
            total={outline.length}
            className="mb-4"
          />
          <ol className="space-y-1 text-sm">
            {outline.map((l, i) => (
              <li key={l.id}>
                <Link
                  href={href(l)}
                  aria-current={l.id === lesson.id ? "page" : undefined}
                  className={cn(
                    "flex gap-3 rounded-md px-3 py-2 transition-colors",
                    l.id === lesson.id
                      ? "bg-primary/10 font-medium text-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <span className="tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 break-words">{l.title}</span>
                  {l.done && (
                    <span className="mt-0.5 shrink-0 text-success">
                      <Check className="size-4" aria-hidden />
                      <span className="sr-only">(done)</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </>
  );
}

function StepLink({
  href,
  label,
  title,
  forward = false,
}: {
  href: string;
  label: string;
  title: string;
  forward?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex min-w-0 items-center gap-3 rounded-lg border bg-card px-4 py-3 transition-colors hover:bg-muted/50",
        // Keeps "Next" on the right even when there is no "Previous".
        forward && "justify-end text-right sm:col-start-2",
      )}
    >
      {!forward && <ArrowLeft className="size-4 shrink-0" aria-hidden />}
      <span className="min-w-0">
        <span className="block text-xs text-muted-foreground">{label}</span>
        <span className="block truncate text-sm font-medium">{title}</span>
      </span>
      {forward && <ArrowRight className="size-4 shrink-0" aria-hidden />}
    </Link>
  );
}
