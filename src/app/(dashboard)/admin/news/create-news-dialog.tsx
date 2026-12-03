"use client";

import { Newspaper } from "lucide-react";
import { FormDialog } from "@/components/ui/form-dialog";
import { createNewsAction } from "./actions";
import { NewsForm } from "./news-form";

export function CreateNewsDialog() {
  return (
    <FormDialog
      icon={Newspaper}
      label="Add news"
      description="To show it on the homepage, pick it in Site content afterwards."
    >
      {(close) => (
        <NewsForm action={createNewsAction} submitLabel="Add news" onSuccess={close} />
      )}
    </FormDialog>
  );
}
