import { BookOpen } from "lucide-react";
import { CourseCard } from "@/components/courses/course-card";
import { EnrollButton } from "@/components/courses/enroll-button";
import { PageHeader } from "@/components/layout/page-header";
import { LessonProgress } from "@/components/lessons/lesson-progress";
import { EmptyState } from "@/components/ui/empty-state";
import { siteConfig } from "@/config/site";
import { getCourseCatalog } from "@/db/queries/courses";
import { getStudentCourses } from "@/db/queries/dashboard";
import { requireUser } from "@/lib/auth/guards";

const { courses: COURSES } = siteConfig.terminology;
const courses = COURSES.toLowerCase();

export const metadata = { title: COURSES };

const GRID = "grid gap-5 sm:grid-cols-2 xl:grid-cols-3";

export default async function StudentCoursesPage() {
  const { user } = await requireUser();

  const [catalog, mine] = await Promise.all([
    getCourseCatalog(),
    getStudentCourses(user.id),
  ]);

  const byId = new Map(catalog.map((c) => [c.id, c]));
  const joined = mine.flatMap((m) => {
    const course = byId.get(m.id);
    return course ? [{ ...m, course }] : [];
  });
  const joinedIds = new Set(mine.map((m) => m.id));
  const others = catalog.filter((c) => !joinedIds.has(c.id));

  return (
    <>
      <PageHeader
        title={COURSES}
        description={`Open a ${siteConfig.terminology.course.toLowerCase()} you're in, or ask to join another.`}
      />

      {catalog.length === 0 && (
        <div className="surface">
          <EmptyState icon={BookOpen} title={`No ${courses} available yet.`} />
        </div>
      )}

      {joined.length > 0 && (
        <section aria-labelledby="my-courses">
          <h2 id="my-courses" className="mb-4 text-lg font-semibold">
            My {courses}
          </h2>
          <div className={GRID}>
            {joined.map(({ course, status, lessonsDone, lessonsTotal }) =>
              status === "approved" ? (
                <CourseCard
                  key={course.id}
                  course={course}
                  href={`/student/courses/${course.id}`}
                >
                  {lessonsTotal ? (
                    <LessonProgress
                      done={lessonsDone ?? 0}
                      total={lessonsTotal}
                      className="mt-4"
                    />
                  ) : undefined}
                </CourseCard>
              ) : (
                <CourseCard
                  key={course.id}
                  course={course}
                  action={<EnrollButton courseId={course.id} status={status} />}
                />
              ),
            )}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section aria-labelledby="more-courses">
          <h2 id="more-courses" className="mb-4 text-lg font-semibold">
            {joined.length > 0 ? `More ${courses}` : `All ${courses}`}
          </h2>
          <div className={GRID}>
            {others.map((c) => (
              <CourseCard
                key={c.id}
                course={c}
                action={<EnrollButton courseId={c.id} status={null} />}
              />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
