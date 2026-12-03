# La-La Learn

A private-school management platform. One place for students to follow their courses
and grades, teachers to manage their classes, and admins to run the school —
plus a public marketing site the school controls from the dashboard.

## Stack

Every hosted service below has a free plan that needs **no credit card**.

- **Next.js 15** — App Router, Server Components, Server Actions
- **TypeScript**
- **Tailwind CSS v4** + **Base UI / shadcn** components
- **[Neon](https://neon.com)** — serverless Postgres (free plan: 1 GB per project, never paused for inactivity)
- **[Drizzle ORM](https://orm.drizzle.team)** — typed queries + SQL migrations
- **[Better Auth](https://better-auth.com)** — Google OAuth, sessions stored in our own Postgres
- **[Vercel Blob](https://vercel.com/docs/vercel-blob)** — image uploads (Hobby plan: 1 GB storage, 10 GB transfer)
- **lucide-react** — icons
- **next-themes** — light / dark mode

## Features

### Public marketing site
- **Hero** — configurable badge, heading, and subtitle
- **About** — repeating icon + text cards, admin-ordered
- **Courses** — featured course cards with cover image, code, and description
- **Teachers** — featured teacher cards with avatar, name, and bio
- **News** — featured news cards with optional cover image, date, title, and body

### Admin dashboard (`/admin`)
| Page | What it does |
|---|---|
| `/admin/users` | Tabbed list of Admins / Teachers / Students. Add teacher or admin via modal. View user details, block / unblock accounts. |
| `/admin/users/[id]` | Full user profile: avatar, role, status, join date, and every course assignment with position (main / assistant). |
| `/admin/courses` | Course list showing teacher name. Create course via modal. |
| `/admin/courses/[id]` | Description, cover photo, teachers, class times, lessons, students' progress, and every grade (correct or delete any). |
| `/admin/enrollments` | Approve or decline student enrollment requests. |
| `/admin/news` | News item list with thumbnail column. Add item (with optional image) via modal. Inline edit and delete. |
| `/admin/content` | Marketing CMS — edit hero copy, about cards, and pick which courses / news / teachers appear on the landing page. |

### Teacher dashboard (`/teacher`)
- View assigned courses and navigate into each one
- See the week's classes across assigned courses
- Add and reorder lessons for assigned courses, and see which ones each student has done
- Add grades for students approved into their courses (pick course → what it is for → student); change or delete the ones they entered

### Student dashboard (`/student`)
- Browse courses and request enrollment
- Read lessons and watch their videos in approved courses, and mark them as done
- See the week's classes for approved courses
- View personal grades per course, each with what it was for

### Shared
- Profile page — edit full name and upload avatar (updates landing page teacher card automatically)
- Light / dark mode toggle

## Auth model

- **Google OAuth is the only sign-in method.** No email/password forms anywhere.
- **Student** — created automatically on first Google sign-in (self-enroll).
- **Teacher / Admin** — pre-created by an existing admin at `/admin/users`. The user must sign in with Google using the exact email the admin entered; Better Auth links the Google account to that row.
- **Block / Unblock** — admins can suspend any account (except their own). Blocking deletes the user's sessions and a session hook refuses new sign-ins, so it takes effect on their very next click.

### Where access is enforced

There is **no row-level security**: the database is reachable only from the
server, never from the browser. Access is checked in code:

1. `src/middleware.ts` — keeps each role inside its own route prefix (convenience).
2. `src/lib/auth/guards.ts` — **the real boundary.** Every Server Action and
   every page that reads private data calls `authorize()` / `requireRole()` /
   `authorizeCourseStaff()` before touching the database.

When adding a new action or page, add the guard first.

## Getting started

### 1. Install dependencies

```bash
npm install
cp .env.example .env.local
```

### 2. Create the database (Neon)

1. Sign up at [neon.com](https://neon.com) and create a project.
2. **Connect** → copy the **pooled** connection string (host contains `-pooler`)
   into `DATABASE_URL`, and the direct one into `DATABASE_URL_UNPOOLED`.
3. Create the tables:
   ```bash
   npm run db:migrate
   ```

### 3. Set up Google sign-in

1. [Google Cloud Console](https://console.cloud.google.com) → **APIs & Services →
   Credentials → Create credentials → OAuth client ID** (type: Web application).
2. Add the authorised redirect URI
   `http://localhost:3000/api/auth/callback/google` (and the same path on your
   production domain).
3. Put the client ID and secret in `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.
4. Set `BETTER_AUTH_SECRET` to a long random string:
   ```bash
   npx @better-auth/cli secret
   ```

### 4. Set up image storage (Vercel Blob)

[vercel.com](https://vercel.com) → **Storage → Create Database → Blob**, then
copy `BLOB_READ_WRITE_TOKEN` into `.env.local`. It works from any host, not only
from apps deployed on Vercel.

### 5. Bootstrap the first admin

1. `npm run dev`, open `http://localhost:3000/login` and sign in with Google.
   You are created as a student.
2. Promote yourself — Neon console → **SQL Editor** (or `npm run db:studio`):
   ```sql
   update profiles set role = 'admin' where email = 'your-email@gmail.com';
   ```
3. Reload the page — the new role applies immediately. You'll land on `/admin`, and from `/admin/users` you
   can create teachers and more admins.

Visit [http://localhost:3000](http://localhost:3000).

## Database

The schema lives in **`src/db/schema.ts`**. To change it:

```bash
# edit src/db/schema.ts, then:
npm run db:generate   # writes a new SQL file to drizzle/
npm run db:migrate    # applies it to DATABASE_URL_UNPOOLED (or DATABASE_URL)
npm run db:studio     # browse / edit data in the browser
```

### On Vercel, migrations run by themselves

Every **production** deploy applies pending migrations before it builds
(`scripts/migrate-on-deploy.mjs`, via `vercel.json`). If one fails, nothing is
applied, the deploy stops and the live version stays up. Preview deploys skip
this, so a preview of a branch with a new migration needs its own database.

The live version keeps running while the new one builds, so a migration must
not remove or rename something it still uses. Do that in a later deploy.

| Migration | What it creates |
|---|---|
| `0000_init.sql` | All app tables, enums, indexes and constraints |
| `0001_seed_marketing.sql` | Default hero copy and three About cards |
| `0002_auth.sql` | Better Auth tables (`sessions`, `accounts`, `verifications`) + `profiles.email_verified` |
| `0003_class_times.sql` | `class_times`: each course's weekly times |
| `0004_lesson_completions.sql` | `lesson_completions`: lessons a student marked as done |
| `0005_grade_labels.sql` | `grades.label`: what a grade is for |

`profiles` doubles as Better Auth's user table (see `src/lib/auth/auth.ts`), so
there is exactly one row per person.

## Routes

| URL | Who sees it | Notes |
|---|---|---|
| `/` | Public | Marketing site — hero, about, courses, teachers, news |
| `/courses`, `/courses/[id]` | Public | Course catalogue; lesson outline for signed-in users |
| `/login` | Signed-out only | "Continue with Google" |
| `/profile` | Any signed-in user | Edit name and avatar |
| `/admin` | Admin only | Overview stats |
| `/admin/users` | Admin only | Tabbed user management + block/unblock |
| `/admin/users/[id]` | Admin only | User detail — profile info + course assignments |
| `/admin/courses` | Admin only | Course list with teacher names |
| `/admin/courses/[id]` | Admin only | Course detail — image, description, teachers, class times, lessons, students, grades |
| `/admin/enrollments` | Admin only | Enrollment approval queue |
| `/admin/news` | Admin only | News management with image uploads |
| `/admin/content` | Admin only | Marketing CMS |
| `/teacher` | Teacher only | Assigned courses |
| `/teacher/courses/[id]` | Assigned teacher only | Lessons + enrolled students |
| `/teacher/timetable` | Teacher only | Weekly teaching timetable |
| `/teacher/grades` | Teacher only | Add, correct and delete grades |
| `/student` | Student only | Dashboard |
| `/student/courses` | Student only | Browse + enroll |
| `/student/courses/[id]` | Approved students | Lessons, class times, teachers |
| `/student/courses/[id]/lessons/[lessonId]` | Approved students | Lesson text and video |
| `/student/timetable` | Student only | Weekly class timetable |
| `/student/grades` | Student only | Personal grades |

## Folder layout

```
src/
├── app/
│   ├── (marketing)/          # Public site (header + footer layout)
│   ├── (auth)/               # /login, sign-in / sign-out actions
│   ├── (dashboard)/          # Sidebar + RBAC shell
│   │   ├── admin/            # users, courses, enrollments, news, content
│   │   ├── teacher/
│   │   ├── student/
│   │   └── profile/
│   ├── api/auth/[...all]/    # Better Auth endpoints (Google callback lives here)
│   ├── auth/callback/        # Post-sign-in redirect to the role's home
│   ├── layout.tsx
│   └── globals.css
├── components/               # ui/, auth/, dashboard/, lessons/, courses/, theme/
├── config/site.ts            # Branding — the one file to edit when rebranding
├── middleware.ts             # Route guard + RBAC redirects (Node runtime). Must live in src/, next to app/
├── db/
│   ├── schema.ts             # Every table
│   ├── index.ts              # Server-only Drizzle client
│   ├── errors.ts             # Postgres error helpers
│   └── queries/              # Reads shared by several pages
├── lib/
│   ├── auth/                 # auth.ts (Better Auth), session, guards, middleware
│   ├── storage.ts            # Vercel Blob uploads
│   ├── site-settings.ts      # Hero + featured-ID lists
│   └── …
└── types/db.ts               # Role, Profile, ROLE_HOME
drizzle/                      # Generated SQL migrations
```

## Managing users

Sign in as admin and go to **/admin/users**. The page has three tabs — Admins,
Teachers, Students — each showing a count badge and a table of users in that role.

- **Add user** (modal) — available on the Admins and Teachers tabs. Enter the
  Google email, full name, and role. Students self-enroll on first sign-in.
- **View** — opens the user detail page with profile info and (for
  teachers/admins) every course they are assigned to and their position.
- **Block / Unblock** — suspends or reinstates the account and signs the user
  out everywhere.

To change a role manually via SQL:

```sql
update profiles set role = 'teacher' where email = 'someone@school.edu';
```

## Course colours

Every course gets its own colour and generated cover, worked out from its code, so nothing needs uploading. A course photo, when there is one, replaces the cover. Changing a course code changes both. See `src/lib/course-color.ts`; the shades are `.course-color` in `src/app/globals.css`.

## Link previews and search

Every public page sets its title, description and picture with `pageMetadata`
(`src/lib/page-metadata.ts`). The pictures are drawn on request: `/preview.png`
for the site, with the headline from Site content, and
`/courses/[id]/preview.png` for a course without a photo. They can only spell
Latin letters, so a Burmese title shows the course code instead.

- The tab icon and the pictures follow `siteConfig.icon` and the colour preset.
  If you edit the colour knobs in `globals.css`, repeat them in
  `src/lib/share-colors.ts`.
- `/sitemap.xml` lists the homepage and every course. Hand it to Google in
  [Search Console](https://search.google.com/search-console); see
  `GOOGLE_SITE_VERIFICATION` in `.env.example`.
- Apps remember an old preview. Refresh Facebook's and Messenger's with the
  [Sharing Debugger](https://developers.facebook.com/tools/debug/).

## Error pages

`error.tsx` and `not-found.tsx` exist at the root and in each section, so the
header or sidebar stays. Visitors see an error code, never the real message;
search for that code in Vercel → **Logs** to find it. `/unavailable` is what the
middleware shows when the database can't be reached.

## Image storage

Uploads go to one Vercel Blob store, in a folder per kind:

| Folder | Max size | Used for |
|---|---|---|
| `avatars/{userId}/` | 2 MB | User profile photos |
| `course-images/{courseId}/` | 4 MB | Course cover images (admin only) |
| `news-images/{newsId}/` | 4 MB | News item cover images (admin only) |

JPG, PNG and WebP only. Re-uploading replaces the old file. Limits live in
`src/config/uploads.ts` and stay under Vercel's 4.5 MB request cap — the
forms check them before uploading.

## Notes

- **Teacher avatar on the landing page** — the `featured_teachers` table holds a
  snapshot of each teacher's avatar. When a teacher updates their profile photo,
  the snapshot is automatically updated. If a teacher was featured before setting
  their avatar, use the ↺ **Refresh** button in **Site content → Teachers** to
  pull the latest photo into the snapshot.
- **Hydration warning suppressed** — `suppressHydrationWarning` is set on both
  `<html>` and `<body>` to prevent false positives from browser extensions (e.g.
  ColorZilla) that inject attributes into the DOM before React hydrates.
