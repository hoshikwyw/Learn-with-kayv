-- Seeds so the marketing page isn't empty after the first migrate.
-- Ported from the old supabase/migrations/0002_marketing_cms.sql.
INSERT INTO "site_settings" ("key", "value") VALUES
  ('hero', jsonb_build_object(
    'badge',    'Private school',
    'title',    'A calm, modern home for learning.',
    'subtitle', 'One place for students to track grades and timetables, teachers to manage their classes, and admins to run the school.'
  )),
  ('featured_news_ids',   '[]'::jsonb),
  ('featured_course_ids', '[]'::jsonb)
ON CONFLICT ("key") DO NOTHING;
--> statement-breakpoint
INSERT INTO "about_items" ("icon", "title", "body", "display_order") VALUES
  ('BookOpen',  'Coursera-style courses',  'Modules, lessons, quizzes and assignments — structured the way students already learn online.', 0),
  ('Users',     'Three roles, one system', 'Admins manage users and courses. Teachers grade work. Students track progress. Each gets a focused dashboard.', 1),
  ('Newspaper', 'A tidy school newsroom',  'Share announcements, term plans and milestones — all linked from the public landing page.', 2);
