import { redirect } from "next/navigation";
import { Panel } from "@/components/dashboard/panel";
import { PageHeader } from "@/components/layout/page-header";
import { ROLE_LABEL } from "@/config/site";
import { getCurrentUserAndProfile } from "@/lib/auth/session";
import { ProfileEditForm } from "./profile-edit-form";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { profile } = await getCurrentUserAndProfile();
  if (!profile) redirect("/login");

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader
        title="Profile"
        description="Your name and photo, as others see them."
      />

      <Panel title="You">
        <ProfileEditForm
          initialFullName={profile.full_name ?? ""}
          initialAvatarUrl={profile.avatar_url}
        />
      </Panel>

      <Panel
        title="Account"
        description="You sign in with Google, so your password is managed in your Google account."
      >
        <dl className="divide-y divide-border border-t">
          <Field label="Email" value={profile.email} />
          <Field label="Role" value={ROLE_LABEL[profile.role]} />
        </dl>
      </Panel>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3 last:pb-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words font-medium">{value}</dd>
    </div>
  );
}
