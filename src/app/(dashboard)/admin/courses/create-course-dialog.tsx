"use client";

import { BookPlus } from "lucide-react";
import { FormDialog } from "@/components/ui/form-dialog";
import { CreateCourseForm } from "./create-course-form";

export function CreateCourseDialog() {
  return (
    <FormDialog
      icon={BookPlus}
      label="Create course"
      description="It shows on the public course list straight away."
    >
      {(close) => <CreateCourseForm onSuccess={close} />}
    </FormDialog>
  );
}
