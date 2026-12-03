import { getPublicCourse } from "@/db/queries/courses";
import { courseShareColors } from "@/lib/share-colors";
import { shareImage } from "@/lib/share-image";

/** The picture for a shared course link, when the course has no photo. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const course = await getPublicCourse((await params).id);
  if (!course) return new Response("Not found", { status: 404 });
  return shareImage({
    title: course.title,
    label: course.code,
    seed: course.code,
    colors: courseShareColors(course.code),
  });
}
