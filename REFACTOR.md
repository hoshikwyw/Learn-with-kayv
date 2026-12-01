# Template Refactor — Progress & Handoff

Goal: turn this project into a **white-label template** that can be sold to
education centres, where rebranding means editing one config file and picking a
theme — not hunting hardcoded strings through the codebase.

**Status: template parts 1–4 done; part 5 largely absorbed by the backend
migration below; part 6 partly done.**

| Part | What | Commit | Status |
|---|---|---|---|
| 1 | Branding — single source of truth | `bac057d` | ✅ done |
| 2 | Theme — derived colour system | `72d3995` | ✅ done |
| 3 | Shared format / auth / action layer | `e7189bd` | ✅ done |
| 4 | Shared UI primitives + skeletons | `823a182` | ✅ done |
| 5 | Database types & query layer | (backend migration) | 🟨 mostly done — see below |
| 6 | Docs — rebrand-and-ship guide | (backend migration) | 🟨 README/DOCS updated; resale guide still todo |

Net so far: **~-600 lines**, plus 12 bugs fixed (listed at the bottom).

---

## Backend migration: Supabase → Neon + Better Auth + Vercel Blob

The original Supabase project was lost (free projects pause after a week of
inactivity). Replaced with services whose free plans need **no card** and
**don't pause or delete** the project. The app is also renamed **La-La Learn**.

| Step | What | Commit |
|---|---|---|
| 1 | Rename app to La-La Learn | `92b2ca6` |
| 2 | Neon Postgres + Drizzle schema & migrations | `e0684c3` |
| 3 | Better Auth (Google OAuth), session, middleware, admin users | `ae7e6a2` |
| 4 | Image uploads → Vercel Blob | `8030743` |
| 5 | Every query ported from the Supabase client to Drizzle | `c3c01be` |
| 6 | Remove Supabase; docs | `5723a7f` |
| — | Middleware moved to `src/` (it had never run) | `8e9feb5` |
| — | Lazy DB client, so `next build` needs no credentials | `9bba8e9` |
| A | No session cookie cache, post-login redirect, friendly sign-in errors | `e71eb24` |
| B | Uploads fit Vercel's 4.5 MB cap; DB pool tuned for serverless | `502a223` |
| C | Grade form: pickers, validation feedback, recent grades | `f791253` |
| D | Dead code, Select labels, docs | this commit |

**The big change: no RLS.** The browser never talks to the database, so every
policy became a server-side check. `src/lib/auth/guards.ts` is now the security
boundary — see "Conventions".

**What it did for template Part 5:** column lists and row types now come from
Drizzle `select({...})` calls, which infer their types, so a column change is a
type error everywhere it matters. Shared reads live in `src/db/queries/`.
Still left: a few pages keep a small local `type X = {…}` for client-component
props (e.g. `NewsItem` in `admin/news/news-row.tsx`). Those could import
`InferSelectModel`-based types instead.

**Bugs fixed during the migration**
- The add-grade form had **no authorization at all**. It relied entirely on
  RLS; now it is admin or assigned teacher, student-only target, score 0–100.
- `grades.teacher_id` was `not null … on delete set null`, so **deleting any
  teacher who had graded failed**. Now nullable.
- Lesson edit/delete/move trusted `course_id` from the form. The course is now
  read from the lesson row.
- `/auth/callback` would follow `?redirect=//evil.com`. Same-origin paths only now.
- Reordering by swapping two `display_order` values did nothing when they
  were equal. Moves now renumber the whole list inside a transaction.
- Image upload deleted the old file **before** uploading the new one. A
  failed upload left a broken image. Order reversed.
- Malformed ids in `[id]` routes threw a Postgres error (500). They now render 404.
- **The middleware never ran — ever.** `middleware.ts` sat in the project root,
  but with `src/app/` Next.js only loads `src/middleware.ts`, and ignores the
  root file without a warning. Role-prefix redirects and the
  `?redirect=` param never happened; page guards and RLS hid it. Moved to
  `src/middleware.ts`.
- **Select pickers showed raw values.** Base UI's `Select.Value` renders the
  value itself unless the root gets `items`, so the admin "assign teacher"
  picker displayed a UUID once chosen, and role pickers showed `main` /
  `teacher`. All selects now pass `items`.
- `ToastFromSearchParams` stripped `?toast=` and `?error=` with two separate
  `router.replace` calls built from the same old URL, so the second put the
  first param back.

---

## How to rebrand this template (current state)

Two files and one env var:

1. **`src/config/site.ts`** — name, description, tagline, URL, founded year,
   locale, brand icon, contact, socials, marketing nav, and a `terminology`
   block (Course / Lesson / role labels) for centres that say
   "Trainer / Trainee / Program".
2. **`src/app/globals.css`** — the `--brand-h` / `--brand-c` / `--brand-l`
   knobs at the top drive the entire palette.
3. **`.env.example`** — every field above can instead be set per-deployment via
   `NEXT_PUBLIC_SITE_*`, so one codebase can serve several customers.

Colour presets (set `NEXT_PUBLIC_SITE_THEME` or `siteConfig.theme`):
`indigo` · `blue` · `teal` · `emerald` · `violet` · `rose` · `amber` · `neutral`

---

## Part 1 — Branding (`bac057d`)

Brand name was hardcoded in 8 files + 2 migrations.

**Added**
- `src/config/site.ts` — the single rebrand surface, every field env-overridable.
- `src/components/brand/brand.tsx` — `<Brand>` / `<BrandMark>`, replacing three
  hand-rolled logo lockups. `variant="boxed"` for the sidebar (survives
  icon-collapse), `href={null}` for non-clickable use.
- `.env.example` — was missing entirely.

**Deduped** — `HERO_DEFAULT` (copy-pasted in the landing page and the CMS page)
now derives from `siteConfig`; `ROLE_LABEL` moved from `nav-config.ts` into the
config beside the rest of the vocabulary.

> `grep -rniE "kayv|learn-with" src supabase` now matches **only** the two
> default values inside `src/config/site.ts`.

---

## Part 2 — Theme (`72d3995`)

The palette was `oklch(x 0 0)` top to bottom — every value zero-chroma. There
was no brand colour to change, only greys.

`globals.css` is now **derived** from four knobs. 8 presets ship as
`:root[data-theme="…"]` blocks, written onto `<html>` by the root layout.
`neutral` reproduces the original monochrome look, so nothing was lost.

Added `--success` / `--warning` semantic tokens (+ `Badge` variants). These stay
on **fixed hues** on purpose — a "declined" badge must not turn green because
the school picked green branding.

**Contrast was measured, not assumed.** All 8 presets pass WCAG AA for primary
button text in both modes (4.75–17.16:1). That check caught a real problem: the
first `--warning` measured **3.72:1** on a light background — below AA, and used
at `text-xs`. Darkened `L 0.62 → 0.55` (now 4.95:1).

---

## Part 3 — Shared domain layer (`e7189bd`)

Net **-226 lines**.

**Added**
- `src/lib/format.ts` — `initials()`, `displayName()`, `formatDate()`,
  `formatDateTime()`
- `src/lib/auth/guards.ts` — `authorize()` (returns a result, for
  `useActionState` forms) and `requireRole()` / `requireUser()` /
  `requireAdmin()` / `requireStaff()` (throw, for transition-style actions)
- `src/lib/actions/state.ts` — one `ActionState` type, replacing 7 local copies
- `src/lib/actions/enrollment.ts` + `src/components/courses/enroll-button.tsx`

**Deduped** — `initials()` deleted from **11 files**; 11 date call sites in two
inconsistent shapes unified; the marketing/student `actions.ts` +
`enroll-button.tsx` pairs merged.

The two courses **pages** were deliberately *not* merged — one is a card grid,
the other a list. That is intentional design, not duplication.

### Security: 21 unguarded Server Actions

Server Actions are POST endpoints. Living in a file under `/admin/` does nothing
to stop a direct invocation.

| File | Unguarded actions |
|---|---|
| `admin/content/actions.ts` | **16 — zero authorization** |
| `admin/news/actions.ts` | 3 |
| `admin/courses/` + `[id]/actions.ts` | 5 |
| `components/lessons/actions.ts` | 4 |

RLS was the only thing behind them — it held, but a non-admin got a raw Postgres
error instead of a clean refusal, and there was zero margin if a policy is ever
loosened. All now declare their own requirement. Guards in `createUserAction`
and `updateProfileAction` were also moved **above** input validation, so an
unauthorized caller can no longer probe the form's rules.

---

## Part 4 — UI primitives (`823a182`)

Net **-385 lines**.

**Added** — `PageHeader` (replaced 14 hand-built headers), `EmptyState`,
`CourseCover` (the 16:9 image-or-placeholder block, copied into 4 layouts), and
`src/components/ui/skeletons.tsx` with 8 primitives.

**Skeletons: 656 → 329 lines.** Most `loading.tsx` files are now 3–8 lines. The
point is not the line count — a skeleton built from the same primitives as the
real page stays in sync when someone restyles it.

Left alone on purpose: the login card, the user-detail avatar row, and the
marketing section headings — different shapes, not duplication.

---

## 🟨 Part 5 — Database types & query layer

Mostly done by the backend migration (see above). The stopgap `CourseRow` in
`student/courses/page.tsx` is gone — the page uses `getCourseCatalog()`.

---

## 🟨 Part 6 — Docs

- ✅ `README.md` and `DOCS.md` now describe the Neon / Better Auth / Blob stack,
  setup steps, and where access is enforced.
- ⬜ Rewrite `README.md` as a **rebrand-and-ship guide**: clone → set env → run
  migrations → pick a theme → deploy. It still documents features first.
- ⬜ `DOCS.md` does not yet cover `src/config/`, `src/lib/format.ts`, or the
  theme token system.
- Consider a `CLAUDE.md` recording the conventions established here (tokens over
  hardcoded colours, guards on every action, primitives over hand-rolled markup).

---

## Verification used at every step

```bash
npx tsc --noEmit                                  # types
npx eslint .                                      # lint
DATABASE_URL="postgres://u:p@localhost:5432/x" \
BETTER_AUTH_SECRET="0123456789abcdef0123456789abcdef" \
npx next build                                    # build (needs no live DB)
```

All three pass after the backend migration. Migrations were also applied to an
in-memory Postgres (PGlite) to check constraints and the Better Auth ↔
`profiles` mapping.

---

## Bugs fixed along the way

Found while refactoring, not sought out:

1. **`npm run lint` was completely broken** — `eslint.config.mjs` spread
   `eslint-config-next`'s exports, but v15 exports flat-config *objects*. Every
   run died with `nextVitals is not iterable`. Rewritten with `FlatCompat`;
   added the missing `@eslint/eslintrc` devDependency.
2. Once lint worked it surfaced **3 unused imports**, now removed.
3. `NextTopLoader color="hsl(var(--primary))"` — `--primary` is an `oklch()`
   value, so `hsl(oklch(…))` is invalid CSS. The loading bar had no colour.
4. The same `hsl()`-wrapping bug in `sidebar.tsx:484` — two invalid
   `box-shadow` values.
5. Dark mode's `--sidebar-primary` was a hardcoded **purple** while every other
   token was grey — a leftover that would have shipped as a mystery accent.
6. `--warning` failed WCAG AA (3.72:1) at `text-xs` on light backgrounds.
7. **21 Server Actions had no authorization check** (see Part 3).
8. Enroll/unenroll revalidation had **drifted between the two copies** — the
   student copy revalidated only its own route, leaving the public pages stale;
   neither revalidated `/admin/enrollments`, so new requests did not appear in
   the admin queue until a hard refresh.
9. `getCurrentUserAndProfile()` never selected the `blocked` column, so any
   check against `profile.blocked` was **dead code**.
10. **Four `user!` non-null assertions** (`student/courses`, `admin/users`,
    `student/grades`) that would throw on a null session. **Zero remain.**
11. Two marketing `loading.tsx` files **omitted their page container**, so
    skeletons rendered edge-to-edge and the layout jumped when content arrived.
12. A raw `<td>` inside a `<TableRow>` in the news table bypassed `TableCell`
    styling entirely.

---

## Conventions established (keep following these)

- **Never hardcode a colour** in a component. Use a token: `bg-primary`,
  `text-muted-foreground`, `text-success`, `text-warning`.
- **Never hardcode the brand name.** Read `siteConfig`.
- **Every Server Action — and every page that reads private data — declares
  its own authorization** via `@/lib/auth/guards`. There is no RLS any more,
  and middleware never sees Server Action calls. A query with no guard in front
  of it is public.
- **Never trust an owning id from the form** (`course_id`, `student_id`) when
  the row itself can tell you. Read it from the database, then authorize.
- **Check `[id]` params with `isUuid()`** before querying.
- **Schema changes go through Drizzle**: edit `src/db/schema.ts` →
  `npm run db:generate` → `npm run db:migrate`. Never hand-edit applied
  migrations.
- **Upload limits live in `src/config/uploads.ts`** and must stay under
  Vercel's 4.5 MB request cap. File inputs use `pickImage()` so a bad file is
  rejected in the browser; actions re-check with `validateImage()`.
- **Every `<Select>` gets `items`** (value → label), or the closed trigger
  shows the raw value.
- **Post-login destinations go through `safeRedirectPath()`** — never
  redirect to a user-supplied URL directly.
- **No `!` non-null assertions.** Use a guard that narrows the type.
- **Format dates with `formatDate()`**, never bare `toLocaleDateString()` — the
  locale is pinned in config because a bare call resolves against the server's
  locale during SSR and the browser's on the client, which is a hydration
  mismatch.
- **Reach for a primitive** (`PageHeader`, `EmptyState`, `CourseCover`, the
  skeleton kit) before hand-rolling markup.
