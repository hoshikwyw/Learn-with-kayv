import { CalendarDays } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { WeekTimetable } from "@/components/timetable/week-timetable";
import { siteConfig } from "@/config/site";
import { getTeacherWeek } from "@/db/queries/timetable";
import { requireRole } from "@/lib/auth/guards";

export const metadata = { title: "Timetable" };

const courses = siteConfig.terminology.courses.toLowerCase();

export default async function TeacherTimetablePage() {
  const { user } = await requireRole("teacher");
  const classes = await getTeacherWeek(user.id);

  return (
    <>
      <PageHeader
        title="Timetable"
        description={`Your weekly classes, for ${courses} you are assigned to.`}
      />
      {classes.length === 0 ? (
        <Card>
          <EmptyState
            icon={CalendarDays}
            title="No classes on your timetable yet"
            description={`Classes appear here once an admin sets times for your ${courses}.`}
          />
        </Card>
      ) : (
        <WeekTimetable classes={classes} courseHref="/teacher/courses/" />
      )}
    </>
  );
}
