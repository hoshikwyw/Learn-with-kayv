CREATE TABLE "class_times" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"course_id" uuid NOT NULL,
	"day_of_week" smallint NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"room" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "class_times_day_range" CHECK ("class_times"."day_of_week" between 1 and 7),
	CONSTRAINT "class_times_order" CHECK ("class_times"."end_time" > "class_times"."start_time")
);
--> statement-breakpoint
ALTER TABLE "class_times" ADD CONSTRAINT "class_times_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "class_times_course_idx" ON "class_times" USING btree ("course_id");