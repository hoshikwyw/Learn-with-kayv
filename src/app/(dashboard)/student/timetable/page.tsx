import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { WeekTimetable } from "@/components/timetable/week-timetable";
import { siteConfig } from "@/config/site";
import { getStudentWeek } from "@/db/queries/timetable";
import { requireUser } from "@/lib/auth/guards";

export const metadata = { title: "Timetable" };

const courses = siteConfig.terminology.courses.toLowerCase();

export default async function StudentTimetablePage() {
  const { user } = await requireUser();
  const classes = await getStudentWeek(user.id);

  return (
    <>
      <PageHeader
        title="Timetable"
        description={`Your weekly classes, for ${courses} you are enrolled in.`}
      />
      {classes.length === 0 ? (
        <Card>
          <EmptyState
            icon={CalendarDays}
            title="No classes on your timetable yet"
            description={`Classes appear here once an admin approves your enrollment and the ${courses} have set times.`}
            action={
              <Button size="lg" render={<Link href="/student/courses" />}>
                Browse {courses}
              </Button>
            }
          />
        </Card>
      ) : (
        <WeekTimetable classes={classes} courseHref="/student/courses/" showTeacher />
      )}
    </>
  );
}
