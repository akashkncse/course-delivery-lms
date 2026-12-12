CREATE TYPE "public"."otp_type" AS ENUM('signup', 'password_reset');--> statement-breakpoint
CREATE TABLE "discussion_replies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" uuid NOT NULL,
	"author_id" integer NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "discussion_threads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(255) NOT NULL,
	"body" text NOT NULL,
	"author_id" integer NOT NULL,
	"is_pinned" boolean DEFAULT false NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "otp_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"code" varchar(6) NOT NULL,
	"type" "otp_type" NOT NULL,
	"expires_at" timestamp NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
-- Preserve relationships while converting legacy UUID keys to serial IDs.
-- Drizzle runs the migration in one transaction.
ALTER TABLE users ADD COLUMN new_id serial;--> statement-breakpoint
CREATE FUNCTION pg_temp.resolve_users(uuid) RETURNS integer
LANGUAGE SQL STABLE STRICT AS 'SELECT new_id FROM public.users WHERE id = $1' ;--> statement-breakpoint
ALTER TABLE courses ADD COLUMN new_id serial;--> statement-breakpoint
CREATE FUNCTION pg_temp.resolve_courses(uuid) RETURNS integer
LANGUAGE SQL STABLE STRICT AS 'SELECT new_id FROM public.courses WHERE id = $1' ;--> statement-breakpoint
ALTER TABLE certificates DROP CONSTRAINT certificates_user_id_users_id_fk;--> statement-breakpoint
ALTER TABLE certificates ALTER COLUMN user_id TYPE integer USING pg_temp.resolve_users(user_id);--> statement-breakpoint
ALTER TABLE certificates DROP CONSTRAINT certificates_course_id_courses_id_fk;--> statement-breakpoint
ALTER TABLE certificates ALTER COLUMN course_id TYPE integer USING pg_temp.resolve_courses(course_id);--> statement-breakpoint
ALTER TABLE course_invitations DROP CONSTRAINT course_invitations_course_id_courses_id_fk;--> statement-breakpoint
ALTER TABLE course_invitations ALTER COLUMN course_id TYPE integer USING pg_temp.resolve_courses(course_id);--> statement-breakpoint
ALTER TABLE course_invitations DROP CONSTRAINT course_invitations_invited_by_users_id_fk;--> statement-breakpoint
ALTER TABLE course_invitations ALTER COLUMN invited_by TYPE integer USING pg_temp.resolve_users(invited_by);--> statement-breakpoint
ALTER TABLE course_tags DROP CONSTRAINT course_tags_course_id_courses_id_fk;--> statement-breakpoint
ALTER TABLE course_tags ALTER COLUMN course_id TYPE integer USING pg_temp.resolve_courses(course_id);--> statement-breakpoint
ALTER TABLE courses DROP CONSTRAINT courses_responsible_id_users_id_fk;--> statement-breakpoint
ALTER TABLE courses ALTER COLUMN responsible_id TYPE integer USING pg_temp.resolve_users(responsible_id);--> statement-breakpoint
ALTER TABLE enrollments DROP CONSTRAINT enrollments_user_id_users_id_fk;--> statement-breakpoint
ALTER TABLE enrollments ALTER COLUMN user_id TYPE integer USING pg_temp.resolve_users(user_id);--> statement-breakpoint
ALTER TABLE enrollments DROP CONSTRAINT enrollments_course_id_courses_id_fk;--> statement-breakpoint
ALTER TABLE enrollments ALTER COLUMN course_id TYPE integer USING pg_temp.resolve_courses(course_id);--> statement-breakpoint
ALTER TABLE lesson_progress DROP CONSTRAINT lesson_progress_user_id_users_id_fk;--> statement-breakpoint
ALTER TABLE lesson_progress ALTER COLUMN user_id TYPE integer USING pg_temp.resolve_users(user_id);--> statement-breakpoint
ALTER TABLE lessons DROP CONSTRAINT lessons_course_id_courses_id_fk;--> statement-breakpoint
ALTER TABLE lessons ALTER COLUMN course_id TYPE integer USING pg_temp.resolve_courses(course_id);--> statement-breakpoint
ALTER TABLE lessons DROP CONSTRAINT lessons_responsible_id_users_id_fk;--> statement-breakpoint
ALTER TABLE lessons ALTER COLUMN responsible_id TYPE integer USING pg_temp.resolve_users(responsible_id);--> statement-breakpoint
ALTER TABLE payments DROP CONSTRAINT payments_user_id_users_id_fk;--> statement-breakpoint
ALTER TABLE payments ALTER COLUMN user_id TYPE integer USING pg_temp.resolve_users(user_id);--> statement-breakpoint
ALTER TABLE payments DROP CONSTRAINT payments_course_id_courses_id_fk;--> statement-breakpoint
ALTER TABLE payments ALTER COLUMN course_id TYPE integer USING pg_temp.resolve_courses(course_id);--> statement-breakpoint
ALTER TABLE quiz_attempts DROP CONSTRAINT quiz_attempts_user_id_users_id_fk;--> statement-breakpoint
ALTER TABLE quiz_attempts ALTER COLUMN user_id TYPE integer USING pg_temp.resolve_users(user_id);--> statement-breakpoint
ALTER TABLE quizzes DROP CONSTRAINT quizzes_course_id_courses_id_fk;--> statement-breakpoint
ALTER TABLE quizzes ALTER COLUMN course_id TYPE integer USING pg_temp.resolve_courses(course_id);--> statement-breakpoint
ALTER TABLE reviews DROP CONSTRAINT reviews_user_id_users_id_fk;--> statement-breakpoint
ALTER TABLE reviews ALTER COLUMN user_id TYPE integer USING pg_temp.resolve_users(user_id);--> statement-breakpoint
ALTER TABLE reviews DROP CONSTRAINT reviews_course_id_courses_id_fk;--> statement-breakpoint
ALTER TABLE reviews ALTER COLUMN course_id TYPE integer USING pg_temp.resolve_courses(course_id);--> statement-breakpoint
ALTER TABLE sessions DROP CONSTRAINT sessions_user_id_users_id_fk;--> statement-breakpoint
ALTER TABLE sessions ALTER COLUMN user_id TYPE integer USING pg_temp.resolve_users(user_id);--> statement-breakpoint
DROP FUNCTION pg_temp.resolve_users(uuid);--> statement-breakpoint
ALTER TABLE users DROP COLUMN id;--> statement-breakpoint
ALTER TABLE users RENAME COLUMN new_id TO id;--> statement-breakpoint
ALTER TABLE users ADD PRIMARY KEY (id);--> statement-breakpoint
ALTER SEQUENCE users_new_id_seq RENAME TO users_id_seq;--> statement-breakpoint
DROP FUNCTION pg_temp.resolve_courses(uuid);--> statement-breakpoint
ALTER TABLE courses DROP COLUMN id;--> statement-breakpoint
ALTER TABLE courses RENAME COLUMN new_id TO id;--> statement-breakpoint
ALTER TABLE courses ADD PRIMARY KEY (id);--> statement-breakpoint
ALTER SEQUENCE courses_new_id_seq RENAME TO courses_id_seq;--> statement-breakpoint
ALTER TABLE certificates ADD CONSTRAINT certificates_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE certificates ADD CONSTRAINT certificates_course_id_courses_id_fk FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE course_invitations ADD CONSTRAINT course_invitations_course_id_courses_id_fk FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE course_invitations ADD CONSTRAINT course_invitations_invited_by_users_id_fk FOREIGN KEY (invited_by) REFERENCES users(id) ON DELETE no action;--> statement-breakpoint
ALTER TABLE course_tags ADD CONSTRAINT course_tags_course_id_courses_id_fk FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE courses ADD CONSTRAINT courses_responsible_id_users_id_fk FOREIGN KEY (responsible_id) REFERENCES users(id) ON DELETE no action;--> statement-breakpoint
ALTER TABLE enrollments ADD CONSTRAINT enrollments_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE enrollments ADD CONSTRAINT enrollments_course_id_courses_id_fk FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE lesson_progress ADD CONSTRAINT lesson_progress_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE lessons ADD CONSTRAINT lessons_course_id_courses_id_fk FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE lessons ADD CONSTRAINT lessons_responsible_id_users_id_fk FOREIGN KEY (responsible_id) REFERENCES users(id) ON DELETE no action;--> statement-breakpoint
ALTER TABLE payments ADD CONSTRAINT payments_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE payments ADD CONSTRAINT payments_course_id_courses_id_fk FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE quiz_attempts ADD CONSTRAINT quiz_attempts_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE quizzes ADD CONSTRAINT quizzes_course_id_courses_id_fk FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE reviews ADD CONSTRAINT reviews_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE reviews ADD CONSTRAINT reviews_course_id_courses_id_fk FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE sessions ADD CONSTRAINT sessions_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "footer_tagline" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "footer_links" jsonb;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "testimonials" jsonb;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "faqs" jsonb;--> statement-breakpoint
ALTER TABLE "discussion_replies" ADD CONSTRAINT "discussion_replies_thread_id_discussion_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."discussion_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discussion_replies" ADD CONSTRAINT "discussion_replies_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discussion_threads" ADD CONSTRAINT "discussion_threads_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;