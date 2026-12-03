"use client";

import { UserPlus } from "lucide-react";
import { FormDialog } from "@/components/ui/form-dialog";
import { CreateUserForm } from "./create-user-form";

export function AddUserDialog() {
  return (
    <FormDialog
      icon={UserPlus}
      label="Add user"
      description="Add a teacher or another admin. Students get an account when they first sign in."
    >
      {(close) => <CreateUserForm onSuccess={close} />}
    </FormDialog>
  );
}
