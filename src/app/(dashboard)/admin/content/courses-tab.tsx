"use client";

import { CourseTile } from "@/components/courses/course-tile";
import {
  addFeaturedCourseAction,
  moveFeaturedCourseAction,
  removeFeaturedCourseAction,
} from "./actions";
import { PickedLists } from "./picked-lists";
import { MoveButtons, RemoveButton, ShowButton } from "./row-controls";

export type Course = {
  id: string;
  code: string;
  title: string;
  description: string | null;
};

const MAX = 3;

export function CoursesTab({
  featured,
  available,
}: {
  featured: Course[];
  available: Course[];
}) {
  return (
    <PickedLists
      max={MAX}
      emptyText="Nothing picked, so the homepage shows the first three by title."
      shown={featured.map((c, i) => (
        <Row key={c.id} course={c}>
          <MoveButtons
            id={c.id}
            name={c.title}
            action={moveFeaturedCourseAction}
            isFirst={i === 0}
            isLast={i === featured.length - 1}
          />
          <RemoveButton id={c.id} name={c.title} action={removeFeaturedCourseAction} />
        </Row>
      ))}
      restEmptyText="Nothing else to pick."
      rest={available.map((c) => (
        <Row key={c.id} course={c}>
          <ShowButton
            id={c.id}
            name={c.title}
            action={addFeaturedCourseAction}
            full={featured.length >= MAX}
          />
        </Row>
      ))}
    />
  );
}

function Row({ course, children }: { course: Course; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-4 px-5 py-3.5">
      <CourseTile code={course.code} />
      <div className="min-w-0 flex-1">
        <p className="break-words font-medium">{course.title}</p>
        <p className="text-xs text-muted-foreground">{course.code}</p>
      </div>
      <div className="flex shrink-0">{children}</div>
    </li>
  );
}
