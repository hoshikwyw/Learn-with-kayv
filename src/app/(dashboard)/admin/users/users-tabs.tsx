"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { TabNav } from "@/components/ui/tab-nav";
import { displayName, formatDate, initials } from "@/lib/format";
import type { Profile, Role } from "@/types/db";
import { BlockToggleButton } from "./user-row-actions";

const TABS: readonly { key: Role; label: string }[] = [
  { key: "student", label: "Students" },
  { key: "teacher", label: "Teachers" },
  { key: "admin", label: "Admins" },
];

export function UsersTabs({
  users,
  currentUserId,
}: {
  users: Profile[];
  currentUserId: string;
}) {
  const [active, setActive] = useState<Role>("student");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const matches = users.filter((u) =>
    `${u.full_name ?? ""} ${u.email}`.toLowerCase().includes(q),
  );
  const shown = matches.filter((u) => u.role === active);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* The counts follow the search, so a match in another tab shows. */}
        <TabNav
          label="Role"
          tabs={TABS.map((t) => ({
            ...t,
            count: matches.filter((u) => u.role === t.key).length,
          }))}
          active={active}
          onChange={setActive}
        />
        <div className="relative sm:w-72">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Search by name or email"
            placeholder="Search by name or email"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="surface overflow-hidden">
        {shown.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">
            {q ? `No one here matches “${query.trim()}”.` : "No one here yet."}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {shown.map((u) => (
              <UserRow key={u.id} user={u} isSelf={u.id === currentUserId} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** The row opens the person's page; the Block button sits above that link. */
function UserRow({ user, isSelf }: { user: Profile; isSelf: boolean }) {
  const name = displayName(user);
  return (
    <li className="relative flex items-center gap-4 px-5 py-3.5 text-sm transition-colors hover:bg-muted/50 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-ring">
      <Avatar className="size-10 shrink-0">
        {user.avatar_url && <AvatarImage src={user.avatar_url} alt="" />}
        <AvatarFallback>{initials(name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Link
            href={`/admin/users/${user.id}`}
            className="truncate font-medium outline-none after:absolute after:inset-0"
          >
            {name}
          </Link>
          {isSelf && <Badge variant="secondary">You</Badge>}
          {user.blocked && <Badge variant="destructive">Blocked</Badge>}
        </div>
        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
      </div>
      <p className="hidden shrink-0 text-xs text-muted-foreground md:block">
        Joined {formatDate(user.created_at)}
      </p>
      {!isSelf && (
        <span className="relative z-10 shrink-0">
          <BlockToggleButton
            userId={user.id}
            name={name}
            blocked={user.blocked ?? false}
          />
        </span>
      )}
    </li>
  );
}
