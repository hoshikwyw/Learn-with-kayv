"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { ImageButton } from "@/components/ui/image-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { updateProfileAction } from "./actions";
import { initials } from "@/lib/format";
import { imageHint } from "@/config/uploads";
import { pickImage } from "@/lib/pick-image";

export function ProfileEditForm({
  initialFullName,
  initialAvatarUrl,
}: {
  initialFullName: string;
  initialAvatarUrl: string | null;
}) {
  const [state, formAction, pending] = useActionState(
    updateProfileAction,
    undefined,
  );
  const [fullName, setFullName] = useState(initialFullName);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const seenRef = useRef<unknown>(undefined);

  useEffect(() => {
    setFullName(initialFullName);
  }, [initialFullName]);

  // Clear preview when the server-rendered avatar changes (i.e. a successful save)
  useEffect(() => {
    setPreviewUrl(null);
  }, [initialAvatarUrl]);

  useEffect(() => {
    if (!state || state === seenRef.current) return;
    seenRef.current = state;
    if (state.success) toast.success(state.success);
    else if (state.error) toast.error(state.error);
  }, [state]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = pickImage(e, "avatar");
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  }

  const displayedAvatar = previewUrl ?? initialAvatarUrl ?? undefined;
  const fallback = initials(initialFullName, "U");

  return (
    <form action={formAction} className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar className="size-20">
          {displayedAvatar && <AvatarImage src={displayedAvatar} alt={fullName} />}
          <AvatarFallback className="text-lg">{fallback}</AvatarFallback>
        </Avatar>
        <div className="space-y-2">
          <ImageButton name="avatar" onChange={handleFileChange}>
            {displayedAvatar ? "Change photo" : "Upload photo"}
          </ImageButton>
          <p className="text-xs text-muted-foreground">
            {previewUrl ? "Not saved yet." : `${imageHint("avatar")}.`}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="full_name">Full name</Label>
        <Input
          id="full_name"
          name="full_name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          maxLength={100}
          required
        />
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save changes"}
      </Button>
    </form>
  );
}
