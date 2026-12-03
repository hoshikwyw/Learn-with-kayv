# La-La Learn — Project Documentation

A private school management platform built with **Next.js 15**, **Neon Postgres + Drizzle**, **Better Auth** and **React 19**. Three roles (admin, teacher, student) each get their own dashboard, with RBAC enforced in middleware (routing) and in server-side guards (data).

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Database Schema](#database-schema)
3. [Authentication & Authorization](#authentication--authorization)
4. [Routing Structure](#routing-structure)
5. [Role-Based Flows](#role-based-flows)
6. [Server Actions](#server-actions)
7. [Storage](#storage)
8. [Navigation](#navigation)
9. [Environment Variables](#environment-variables)
10. [Key Architecture Patterns](#key-architecture-patterns)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router, Turbopack) |
| Database | Neon Postgres (free plan, no card) via Drizzle ORM (`postgres` driver) |
| Auth | Better Auth — Google OAuth, sessions in our own Postgres |
| File storage | Vercel Blob (Hobby plan, no card) |
| UI Components | shadcn/ui (Radix UI primitives) |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| Theming | next-themes (dark / light) |
| Notifications | react-hot-toast |
| Language | TypeScript 5 |

---

## Database Schema

The schema is defined in TypeScript in **`src/db/schema.ts`**; drizzle-kit
generates the SQL in `drizzle/`. Edit the schema, then `npm run db:generate`
and `npm run db:migrate`.

### Migrations overview

| File | What it adds |
|------|-------------|
| `0000_init.sql` | Every app table, enum, index and constraint |
| `0001_seed_marketing.sql` | Default hero copy + three About cards |
| `0002_auth.sql` | Better Auth `sessions`, `accounts`, `verifications` + `profiles.email_verified` |
| `0003_class_times.sql` | `class_times`: each course's weekly times |
| `0004_lesson_completions.sql` | `lesson_completions`: lessons a student marked as done |
| `0005_grade_labels.sql` | `grades.label`: what a grade is for |

### No row-level security

The database is reached only from the server (the connection string never
reaches the browser), so there are no RLS policies. Every rule the old
policies expressed now lives in code — see
[RBAC enforcement](#rbac-enforcement--two-layers). The **Access** line under
each table below says which code enforces it.

---

### Tables

#### `profiles`
Source of truth for every user — and Better Auth's user table (`user.modelName: "profiles"` in `src/lib/auth/auth.ts`). Better Auth inserts the row on first Google sign-in; admins pre-create teacher/admin rows.

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK | |
| `email` | text unique | |
| `email_verified` | boolean | Better Auth `emailVerified`. Must be true for a Google sign-in to link to a pre-created row |
| `full_name` | text | Nullable. Better Auth `name` |
| `avatar_url` | text | Nullable. Better Auth `image` |
| `role` | enum | `admin` / `teacher` / `student` (default: `student`) |
| `blocked` | boolean | Default false — admin can suspend |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | Auto-updated by Drizzle `$onUpdate` |

**Access:** Users edit only their own `full_name` / `avatar_url` (`profile/actions.ts`). `role` and `blocked` are written only by admin actions.

Better Auth also owns `sessions`, `accounts` (one row per linked Google account) and `verifications` (OAuth state). Don't write to them directly — except deleting a user's `sessions` to sign them out, which blocking does.

---

#### `courses`

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK | |
| `code` | text unique | Short identifier (e.g. `MATH101`) |
| `title` | text | |
| `description` | text | Nullable |
| `image_url` | text | Nullable, Vercel Blob URL under `course-images/` |
| `created_at` | timestamptz | |

**Access:** Public read. Admin write.

---

#### `course_teachers`
Many-to-many between courses and teachers. One and only one `main` teacher per course enforced by a partial unique index.

| Column | Type | Notes |
|--------|------|-------|
| `course_id` | UUID FK → courses | Cascade delete |
| `teacher_id` | UUID FK → profiles | Cascade delete |
| `role` | enum | `main` / `assistant` |
| `assigned_at` | timestamptz | |

**Constraints:** `UNIQUE (course_id) WHERE role = 'main'`

**Access:** Public read (names and avatars only on public pages). Admin write.

---

#### `lesson_completions`
A student marked a lesson as done. Undoing it deletes the row.

| Column | Type | Notes |
|--------|------|-------|
| `student_id` | UUID FK → profiles | Cascade delete |
| `lesson_id` | UUID FK → lessons | Cascade delete |
| `completed_at` | timestamptz | |

**Constraints:** `PRIMARY KEY (student_id, lesson_id)`

**Access:** A student reads and writes their own, for lessons of courses they are approved into (`setLessonDoneAction`). The course's teachers and admins read everyone's, on the course page. Rows outlive the enrollment.

---

#### `class_times`
When a course meets each week. Plain wall-clock times with no time zone.

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK | |
| `course_id` | UUID FK → courses | Cascade delete |
| `day_of_week` | smallint | ISO weekday, 1 = Monday … 7 = Sunday |
| `start_time`, `end_time` | time | `end_time` must be later |
| `room` | text | Optional |
| `created_at` | timestamptz | |

**Access:** Public read of days and times on `/courses/[id]`; rooms only when signed in. Admin write, on `/admin/courses/[id]`. Two times of the same course may not overlap (checked in `addClassTimeAction`). Sharing a teacher or room with another course is allowed, and reported to the admin.

---

#### `lessons`
Ordered content items belonging to a course.

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK | |
| `course_id` | UUID FK → courses | Cascade delete |
| `title` | text | |
| `body` | text | Markdown/plain text |
| `video_url` | text | Optional YouTube link |
| `display_order` | integer | Controls sequence |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | Auto-updated |

**Access:** Titles: signed-in users, on `/courses/[id]`. Text and video: students approved into the course (`getApprovedCourse()`), its teachers, and admins. Admins write any; teachers write lessons for their assigned courses only (`authorizeCourseStaff()` — the course is read from the lesson row, never from the form).

---

#### `grades`

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK | |
| `student_id` | UUID FK → profiles | |
| `course_id` | UUID FK → courses | |
| `teacher_id` | UUID FK → profiles | Who recorded it. Nullable — set to null if that teacher is deleted |
| `score` | numeric(5,2) | Check: 0 ≤ score ≤ 100 |
| `created_at` | timestamptz | |

**Access:** Students see only their own rows. Insert: admin, or a teacher assigned to the course (`authorizeCourseStaff()`).

---

#### `student_enrollments`

| Column | Type | Notes |
|--------|------|-------|
| `student_id` | UUID FK → profiles | Cascade delete |
| `course_id` | UUID FK → courses | Cascade delete |
| `status` | enum | `pending` / `approved` / `declined` (default: `pending`) |
| `enrolled_at` | timestamptz | |

**PK:** `(student_id, course_id)`

**Access:** Students create / delete only their own rows (`student_id` always comes from the session). Admins approve / decline. Assigned teachers see approved students of their course.

---

#### Marketing tables

| Table | Purpose |
|-------|---------|
| `site_settings` | Key/value JSON store (`hero`, `featured_news_ids`, `featured_course_ids`) |
| `about_items` | Cards on the landing page About section |
| `news_items` | School news posts (title, body, date, optional image) |
| `featured_teachers` | Denormalized teacher snapshots shown on landing page |

**Access on all:** Public read. Admin write. `site_settings` is read and written through `src/lib/site-settings.ts`.

---

## Authentication & Authorization

### Sign-in flow

```
User clicks "Continue with Google"
  → signInWithGoogleAction() (server action)
      auth.api.signInSocial({ provider: "google", callbackURL: "/auth/callback" })
  → Google OAuth consent screen
  → GET /api/auth/callback/google            (Better Auth)
      exchanges the code, finds or creates the profiles row,
      links the Google account, sets the session cookie
  → GET /auth/callback                        (our route)
      reads profiles.role
  → redirect to role home (/admin | /teacher | /student)
```

On first ever sign-in Better Auth inserts a `profiles` row with `role = 'student'` (the column default). If an admin pre-created the email (with `email_verified = true`), the Google account is linked to that existing row instead, keeping its role.

Blocked users: a `databaseHooks.session.create.before` hook refuses new sessions, and blocking deletes existing ones.

---

### RBAC enforcement — two layers

| Layer | Mechanism |
|-------|-----------|
| **Routing** | `src/lib/auth/middleware.ts` — redirects users whose role doesn't match the URL prefix. Reads the session from Postgres (no cookie cache), so role changes and blocks apply on the next request. Convenience only. |
| **Data** | `src/lib/auth/guards.ts` — `authorize()`, `requireRole()`, `requireAdmin()`, `authorizeCourseStaff()`. Re-read the profile from the database on every call, so role and `blocked` changes apply immediately. **Every server action and every page that reads private data must call one.** |

#### Middleware rules

- Unauthenticated on a protected path → `/login?redirect=…`
- Authenticated on `/login` → role home
- Authenticated on wrong role prefix (e.g., student hitting `/admin`) → their role home
- `/auth/callback` is always allowed through

---

## Routing Structure

```
/                          Public landing page
/login                     Google sign-in

/api/auth/*                Better Auth endpoints (Google callback: /api/auth/callback/google)
/auth/callback             Post-sign-in redirect to the role's home

/admin                     Admin dashboard
/admin/users               User list (all roles)
/admin/users/[id]          User detail & course assignments
/admin/courses             Course catalog
/admin/courses/[id]        Course editor (image, description, teachers, lessons)
/admin/news                News management
/admin/content             Marketing CMS (hero, about, featured content)

/teacher                   Teacher's course list
/teacher/courses/[id]      Course viewer + lessons
/teacher/timetable         My teaching week
/teacher/grades            Enter grades + recent grades I recorded

/student                   Student overview
/student/courses           Browse & enroll in courses
/student/courses/[id]      Course home: lessons, class times, teachers (approved students)
/student/courses/[id]/lessons/[lessonId]  Read a lesson, watch its video
/student/timetable         My class week (approved courses)
/student/grades            View own grade transcript

/profile                   Edit own name & avatar (all roles)
```

---

## Role-Based Flows

### New user onboarding

```
1. Sign in with Google
2. Better Auth creates the profile (role = student)
3. Admin goes to /admin/users, opens user detail
4. Promotes user to teacher or admin
5. User signs out and back in → routed to their new role home
```

---

### Student — enroll in a course

```
/student/courses
  Page fetches:
    - all courses (with main teacher name)
    - student's existing enrollments
  
  Enroll button (EnrollButton client component):
    → enrollAction(courseId)          "use server"
        INSERT student_enrollments
        revalidatePath("/student/courses")
    → button changes to "Unenroll"

  Unenroll:
    → unenrollAction(courseId)
        DELETE student_enrollments WHERE student_id = me AND course_id = ?
```

---

### Student — view grades

```
/student/grades
  SELECT grades JOIN courses WHERE student_id = me
  Displays: course title, code, score, date
  Sorted: newest first
```

---

### Admin — create a course

```
/admin/courses
  CreateCourseDialog → createCourseAction(title, code)
    INSERT courses (title, code)
    On duplicate code → user-friendly error message
  
  → /admin/courses/[id] opens automatically
```

---

### Admin — configure a course

```
/admin/courses/[id]
  Parallel data fetch:
    - course row
    - course_teachers (with profile names)
    - lessons (ordered by display_order)

  Sections:
  ┌─ Course image ──────────────────────────────────────────┐
  │  uploadCourseImageAction → uploads to course-images     │
  │  bucket, sets courses.image_url                         │
  └─────────────────────────────────────────────────────────┘
  ┌─ Description ───────────────────────────────────────────┐
  │  updateCourseDescriptionAction (max 2000 chars)          │
  └─────────────────────────────────────────────────────────┘
  ┌─ Teacher assignment ────────────────────────────────────┐
  │  assignTeacherAction(email, role)                        │
  │    - validates user exists and is teacher/admin         │
  │    - INSERT course_teachers                             │
  │    - partial unique index prevents two mains            │
  │  unassignTeacherAction(teacherId)                        │
  └─────────────────────────────────────────────────────────┘
  ┌─ Lessons ───────────────────────────────────────────────┐
  │  createLessonAction, updateLessonAction,                 │
  │  deleteLessonAction, moveLessonAction (swap order)       │
  └─────────────────────────────────────────────────────────┘
```

---

### Teacher — enter grades

```
/teacher/grades
  Page fetches:
    - my courses, each with its APPROVED students (one join)
    - the last 20 grades I entered

  Form (grade-form.tsx): pick course → pick student (filtered to that
  course) → score 0–100, ≤ 2 decimals. Course stays selected after save.

  addGradeAction (teacher/grades/actions.ts):
    1. authorizeCourseStaff(course_id) — admin, or teacher in course_teachers
    2. validate score (numeric(5,2) range + precision)
    3. student must have an APPROVED enrollment in that course
    4. INSERT grades (student_id, course_id, teacher_id = me, score)
    5. revalidate /teacher/grades and /student/grades
```

---

### Admin — marketing CMS

```
/admin/content  (tabs)

  Hero tab:
    updateHeroAction → UPSERT site_settings WHERE key = 'hero'
    Fields: badge text, title, subtitle

  About items tab:
    createAboutItemAction → INSERT, auto-increments display_order
    updateAboutItemAction → UPDATE
    deleteAboutItemAction → DELETE
    moveAboutItemAction   → swap display_order with neighbor

  Featured News tab (max 5):
    Reads all news_items, user picks from list
    addFeaturedNewsAction    → append id to site_settings.featured_news_ids
    removeFeaturedNewsAction → remove from array
    moveFeaturedNewsAction   → swap positions

  Featured Courses tab (max 3):
    Same pattern as featured news

  Featured Teachers tab:
    Separate snapshot table (featured_teachers) — not a live join
    addFeaturedTeacherAction       → INSERT snapshot row from profiles
    updateFeaturedTeacherAction    → edit name/bio in snapshot
    removeFeaturedTeacherAction    → DELETE
    moveFeaturedTeacherAction      → swap display_order
    syncFeaturedTeacherFromProfileAction → refresh name/avatar from profiles
```

---

### Landing page — public

```
/  (marketing layout)
  Parallel fetch:
    - site_settings (hero, featured_news_ids, featured_course_ids)
    - about_items ORDER BY display_order
    - news_items WHERE id IN featured_news_ids (order preserved)
    - courses WHERE id IN featured_course_ids (order preserved)
    - featured_teachers ORDER BY display_order

  Renders only sections that have data (no empty states shown publicly)
```

---

## Server Actions

All mutations use Next.js `"use server"` functions — no separate API routes.

| File | Actions |
|------|---------|
| `(auth)/actions.ts` | `signInWithGoogleAction`, `signOutAction` |
| `admin/courses/actions.ts` | `createCourseAction` |
| `admin/courses/[id]/actions.ts` | `uploadCourseImageAction`, `updateCourseDescriptionAction`, `assignTeacherAction`, `unassignTeacherAction` |
| `admin/enrollments/actions.ts` | `approveEnrollmentAction`, `declineEnrollmentAction` |
| `admin/users/actions.ts` | `createUserAction`, `toggleBlockUserAction` |
| `admin/content/actions.ts` | Hero, about items, featured news/courses/teachers (CRUD + reorder) |
| `admin/news/actions.ts` | `createNewsAction`, `updateNewsAction`, `deleteNewsAction` |
| `teacher/grades/actions.ts` | `addGradeAction` |
| `src/lib/actions/enrollment.ts` | `enrollAction`, `unenrollAction` (shared by public + student pages) |
| `profile/actions.ts` | `updateProfileAction` |
| `lib/actions/progress.ts` | `setLessonDoneAction` |
| `components/lessons/actions.ts` | `createLessonAction`, `updateLessonAction`, `deleteLessonAction`, `moveLessonAction` |

---

## Storage

One public Vercel Blob store (`BLOB_READ_WRITE_TOKEN`), one folder per kind:

| Folder | Max size | Used for | Who can write |
|--------|----------|----------|---------------|
| `avatars/{userId}/` | 2 MB | User profile photos | Owner only |
| `course-images/{courseId}/` | 4 MB | Course cover images | Admins only |
| `news-images/{newsId}/` | 4 MB | News article images | Admins only |

**Accepted formats:** JPEG, PNG, WebP. Limits are defined once in `src/config/uploads.ts` (used by the forms and the actions) and kept below Vercel's 4.5 MB request-body cap.

The token can write anywhere in the store, so "who can write" is enforced by the
calling action's guard — call `uploadImage()` only after the access check.

**Upload pattern (`src/lib/storage.ts`):**
1. `validateImage(file, maxBytes)` — checks type + size
2. `uploadImage(bucket, folder, file, ext)` — uploads to `{bucket}/{folder}/image-<random>.{ext}`, then deletes the folder's older files. Returns the public URL; it changes on every upload, so no cache-busting is needed
3. `removeFolder(bucket, folder)` — used when a news item is deleted

---

## Navigation

Defined in `src/components/dashboard/nav-config.ts`. Each role gets its own sidebar structure.

**Admin**
- Overview → Dashboard
- Manage → Users, Courses, News
- Marketing → Site content

**Teacher**
- Overview → Dashboard
- Teaching → Timetable, Grades

**Student**
- Overview → Dashboard
- Learning → Courses, Timetable, My Grades

---

## Environment Variables

All server-only except `NEXT_PUBLIC_*`. Full list with comments in `.env.example`.

| Variable | Notes |
|----------|-------|
| `DATABASE_URL` | Neon **pooled** connection string (app runtime) |
| `DATABASE_URL_UNPOOLED` | Neon direct connection string (`npm run db:migrate` only) |
| `BETTER_AUTH_SECRET` | 32+ random chars; signs session cookies |
| `BETTER_AUTH_URL` | Public origin; falls back to `NEXT_PUBLIC_SITE_URL` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google Cloud OAuth client |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob store token |
| `NEXT_PUBLIC_SITE_URL` | Public origin, also the branding URL |

> **Production gotcha:** Set `NEXT_PUBLIC_SITE_URL` (and/or `BETTER_AUTH_URL`) to your real domain, and add `https://your-domain/api/auth/callback/google` as an authorised redirect URI on the Google OAuth client.

---

## Key Architecture Patterns

### Data fetching
- All data fetching happens in **Server Components** — no `useEffect` / client fetches.
- Concurrent queries use `Promise.all()` to avoid waterfall.
- `getCurrentUserAndProfile()` uses React `cache()` to deduplicate across the render tree.

### Mutations
- All mutations are **Server Actions** (`"use server"`). The only API route is Better Auth's `/api/auth/*`.
- After mutations, `revalidatePath()` clears the Next.js cache for affected pages.
- Multi-step writes (reorder, enroll, block) run in `db.transaction()`.

### RBAC
- Two layers: **middleware** (routing, convenience) and **guards** in `src/lib/auth/guards.ts` (the real boundary). There is no RLS — a query without a guard in front of it is readable by anyone who can reach that page or action.
- Route params are checked with `isUuid()` before querying, so a malformed id renders 404, not 500.

### Image management
- Each entity gets its own storage folder (`course-images/{course_id}/…`).
- The new file is uploaded first, then older files in the folder are deleted — a failed upload never leaves the row pointing at nothing.
- Every upload gets a random filename suffix, so the URL changes and browsers fetch the new image.

### Featured content ordering
- `display_order` integer column. Moving an item re-numbers the whole list (`src/lib/reorder.ts`) inside a transaction, so equal values can't get stuck.
- Featured IDs stored as a JSONB array in `site_settings`; array order = display order on landing page.
