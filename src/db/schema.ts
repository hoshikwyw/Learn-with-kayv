/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  DATABASE SCHEMA — the single source of truth for every table.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  Ported from the old `supabase/migrations/0001…0009`. Two things did not
 *  come across, on purpose:
 *
 *   • Row Level Security. RLS keyed off Supabase's `auth.uid()`, which no
 *     longer exists. The database is now reached only from the server, and
 *     access is enforced in `src/lib/auth/guards.ts` + each Server Action.
 *
 *   • Triggers. `updated_at` is bumped by Drizzle's `$onUpdate`, and the
 *     "create a profile on signup" trigger is replaced by the auth layer
 *     writing the profile row itself.
 *
 *  Change a table here, then:   npm run db:generate && npm run db:migrate
 */

import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// ── Enums ──────────────────────────────────────────────────────────────────

export const userRole = pgEnum("user_role", ["admin", "teacher", "student"]);
export const courseTeacherRole = pgEnum("course_teacher_role", [
  "main",
  "assistant",
]);
export const enrollmentStatus = pgEnum("enrollment_status", [
  "pending",
  "approved",
  "declined",
]);

// ── Shared column helpers ──────────────────────────────────────────────────

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// ── People ─────────────────────────────────────────────────────────────────

/** One row per person. Source of truth for RBAC. */
export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    // Better Auth links a Google sign-in to an existing row only when this is
    // true — admin-created accounts set it, so "sign in with this exact email"
    // works without a password.
    email_verified: boolean("email_verified").notNull().default(false),
    full_name: text("full_name"),
    avatar_url: text("avatar_url"),
    role: userRole("role").notNull().default("student"),
    blocked: boolean("blocked").notNull().default(false),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [index("profiles_role_idx").on(t.role)],
);

// ── Auth (Better Auth) ─────────────────────────────────────────────────────
// `profiles` doubles as Better Auth's user table — see `src/lib/auth/auth.ts`.

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    user_id: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expires_at: timestamp("expires_at", { withTimezone: true }).notNull(),
    ip_address: text("ip_address"),
    user_agent: text("user_agent"),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [index("sessions_user_idx").on(t.user_id)],
);

/** One row per linked sign-in provider (Google). */
export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    user_id: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    account_id: text("account_id").notNull(),
    provider_id: text("provider_id").notNull(),
    access_token: text("access_token"),
    refresh_token: text("refresh_token"),
    id_token: text("id_token"),
    access_token_expires_at: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refresh_token_expires_at: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [index("accounts_user_idx").on(t.user_id)],
);

/** Short-lived tokens (OAuth state, etc). */
export const verifications = pgTable(
  "verifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expires_at: timestamp("expires_at", { withTimezone: true }).notNull(),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
);

// ── Courses ────────────────────────────────────────────────────────────────

export const courses = pgTable("courses", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  image_url: text("image_url"),
  created_at: createdAt(),
});

/** Multi-teacher assignment: one `main`, zero-or-more `assistant`s. */
export const courseTeachers = pgTable(
  "course_teachers",
  {
    course_id: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    teacher_id: uuid("teacher_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    role: courseTeacherRole("role").notNull().default("assistant"),
    assigned_at: timestamp("assigned_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.course_id, t.teacher_id] }),
    index("course_teachers_teacher_idx").on(t.teacher_id),
    uniqueIndex("course_one_main_teacher")
      .on(t.course_id)
      .where(sql`${t.role} = 'main'`),
  ],
);

export const lessons = pgTable(
  "lessons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    course_id: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    video_url: text("video_url"),
    display_order: integer("display_order").notNull().default(0),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [index("lessons_course_order_idx").on(t.course_id, t.display_order)],
);

/**
 * A student marked a lesson as done. One row per pair; undoing deletes it.
 * Rows outlive an enrollment, so a student who rejoins keeps their progress.
 */
export const lessonCompletions = pgTable(
  "lesson_completions",
  {
    student_id: uuid("student_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    lesson_id: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    completed_at: timestamp("completed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.student_id, t.lesson_id] }),
    index("lesson_completions_lesson_idx").on(t.lesson_id),
  ],
);

/**
 * When a course meets each week. Wall-clock times with no time zone: see
 * `src/lib/timetable.ts`. (Not named "sessions": that is the auth table.)
 */
export const classTimes = pgTable(
  "class_times",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    course_id: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    /** ISO weekday: 1 = Monday … 7 = Sunday. */
    day_of_week: smallint("day_of_week").notNull(),
    start_time: time("start_time").notNull(),
    end_time: time("end_time").notNull(),
    room: text("room"),
    created_at: createdAt(),
  },
  (t) => [
    index("class_times_course_idx").on(t.course_id),
    check("class_times_day_range", sql`${t.day_of_week} between 1 and 7`),
    check("class_times_order", sql`${t.end_time} > ${t.start_time}`),
  ],
);

export const studentEnrollments = pgTable(
  "student_enrollments",
  {
    student_id: uuid("student_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    course_id: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    status: enrollmentStatus("status").notNull().default("pending"),
    enrolled_at: timestamp("enrolled_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.student_id, t.course_id] }),
    index("student_enrollments_course_idx").on(t.course_id),
  ],
);

export const grades = pgTable(
  "grades",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    student_id: uuid("student_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    course_id: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    // Nullable: the old schema said `not null … on delete set null`, which
    // made deleting a teacher who had entered any grade fail outright.
    teacher_id: uuid("teacher_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    // What it was for, e.g. "Midterm". Null on grades from before this existed.
    label: text("label"),
    score: numeric("score", { precision: 5, scale: 2, mode: "number" }).notNull(),
    created_at: createdAt(),
  },
  (t) => [
    index("grades_student_idx").on(t.student_id),
    index("grades_course_idx").on(t.course_id),
    check("grades_score_range", sql`${t.score} >= 0 and ${t.score} <= 100`),
  ],
);

// ── Marketing CMS ──────────────────────────────────────────────────────────

/** Singletons: hero JSON, ordered ID arrays for featuring. */
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updated_at: updatedAt(),
});

export const aboutItems = pgTable(
  "about_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    icon: text("icon").notNull(), // lucide icon name, e.g. 'BookOpen'
    title: text("title").notNull(),
    body: text("body").notNull(),
    display_order: integer("display_order").notNull().default(0),
    created_at: createdAt(),
  },
  (t) => [index("about_items_order_idx").on(t.display_order)],
);

export const newsItems = pgTable(
  "news_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    published_on: date("published_on").notNull(),
    image_url: text("image_url"),
    created_at: createdAt(),
  },
  (t) => [index("news_items_published_idx").on(t.published_on.desc())],
);

/** Denormalized snapshot for the public site — never exposes profile emails. */
export const featuredTeachers = pgTable(
  "featured_teachers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profile_id: uuid("profile_id")
      .notNull()
      .unique()
      .references(() => profiles.id, { onDelete: "cascade" }),
    display_order: integer("display_order").notNull(),
    full_name: text("full_name").notNull(),
    avatar_url: text("avatar_url"),
    bio: text("bio").notNull().default(""),
    created_at: createdAt(),
  },
  (t) => [index("featured_teachers_order_idx").on(t.display_order)],
);
