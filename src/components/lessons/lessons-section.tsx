"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateLessonForm } from "./create-lesson-form";
import { LessonRow, type Lesson } from "./lesson-row";

/** A course's lessons for its staff. Fills a `flush` Panel edge to edge. */
export function LessonsSection({
  courseId,
  lessons,
  canEdit,
}: {
  courseId: string;
  lessons: Lesson[];
  canEdit: boolean;
}) {
  const [adding, setAdding] = useState(false);

  return (
    <div className="divide-y divide-border">
      {lessons.length > 0 ? (
        <ol className="divide-y divide-border">
          {lessons.map((lesson, idx) => (
            <LessonRow
              key={lesson.id}
              lesson={lesson}
              index={idx}
              isFirst={idx === 0}
              isLast={idx === lessons.length - 1}
              canEdit={canEdit}
            />
          ))}
        </ol>
      ) : (
        !adding && (
          <p className="px-5 py-8 text-muted-foreground">No lessons yet.</p>
        )
      )}

      {canEdit && (
        <div className="p-5">
          {adding ? (
            <CreateLessonForm
              courseId={courseId}
              onDone={() => setAdding(false)}
            />
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => setAdding(true)}
            >
              <Plus className="size-4" />
              Add lesson
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
