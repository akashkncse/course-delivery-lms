# Course Delivery LMS database walkthrough

The current installation represents one academy. Start with a user, follow the course they create, then trace a second user joining and completing it. The local Compose stack uses PostgreSQL 17. The [Drizzle schema](../lib/db/schema.ts) defines the tables below.

## Current database

Read each line from parent to child. The label names the foreign key on the child. A child requires exactly one parent (||) or permits zero or one (|o). A parent can have zero or many children (o{). Solid lines identify the composite key of course_tags. The three standalone tables have no foreign keys.

```mermaid
erDiagram
    site_settings
    badge_levels
    otp_codes
    users ||..o{ sessions : "user_id"
    users ||..o{ courses : "responsible_id"
    courses ||--o{ course_tags : "course_id"
    tags ||--o{ course_tags : "tag_id"
    courses ||..o{ lessons : "course_id"
    users |o..o{ lessons : "responsible_id"
    quizzes |o..o{ lessons : "quiz_id"
    lessons ||..o{ lesson_attachments : "lesson_id"
    courses ||..o{ quizzes : "course_id"
    quizzes ||..o{ quiz_questions : "quiz_id"
    quiz_questions ||..o{ quiz_options : "question_id"
    users ||..o{ enrollments : "user_id"
    courses ||..o{ enrollments : "course_id"
    users ||..o{ lesson_progress : "user_id"
    lessons ||..o{ lesson_progress : "lesson_id"
    users ||..o{ quiz_attempts : "user_id"
    quizzes ||..o{ quiz_attempts : "quiz_id"
    quiz_attempts ||..o{ quiz_responses : "attempt_id"
    quiz_questions ||..o{ quiz_responses : "question_id"
    quiz_options ||..o{ quiz_responses : "selected_option_id"
    users ||..o{ reviews : "user_id"
    courses ||..o{ reviews : "course_id"
    courses ||..o{ course_invitations : "course_id"
    users ||..o{ course_invitations : "invited_by"
    users ||..o{ certificates : "user_id"
    courses ||..o{ certificates : "course_id"
    enrollments ||..o{ certificates : "enrollment_id"
    users ||..o{ discussion_threads : "author_id"
    discussion_threads ||..o{ discussion_replies : "thread_id"
    users ||..o{ discussion_replies : "author_id"
    users ||..o{ payments : "user_id"
    courses ||..o{ payments : "course_id"
```

Users and courses use integer IDs. Other single-column primary keys are UUIDs. The course_tags pair is the exception. A foreign key alone allows repeated pairs such as user and course in enrollments. Deleting a course cascades to lessons, enrollments, payments and other records. Review retention before enabling academy deletion.

## Table-by-table plan

Each entry describes the current row first. The proposed changes are design notes only.

### Identity and access

#### 1. `users`

One account across the installation. Signup creates a learner. The seeded superadmin manages the site, while instructors manage their own courses. Email is unique.

**Columns**  `id`, `name`, `email`, `password_hash`, `role`, `avatar_url`, `is_active`, `total_points`, `created_at`, `updated_at`

**Proposed change**  Keep identity global. Move role, local suspension and points to membership. Keep a separate global account lock.

#### 2. `sessions`

Login issues a unique token stored in a browser cookie and linked to one user. Expired sessions and deactivated accounts lose access.

**Columns**  `id`, `user_id`, `token`, `expires_at`, `created_at`

**Proposed change**  Keep login global. Check membership for the requested LMS on each protected request.

#### 3. `otp_codes`

An email challenge for signup or password reset tracks expiry, attempts and verification. Email can exist before a user does.

**Columns**  `id`, `email`, `code`, `type`, `expires_at`, `verified`, `attempts`, `created_at`

**Proposed change**  Keep account challenges global. Treat course invitations separately.

### Website and catalog

#### 4. `site_settings`

The public page reads the first row for branding, currency, footer, testimonials and FAQs. Only superadmins edit it. Multiple rows are technically possible.

**Columns**  `id`, `platform_name`, `logo_url`, `hero_image_url`, `featured_image_url`, `currency`, `footer_tagline`, `footer_links`, `testimonials`, `faqs`, `updated_at`

**Proposed change**  Require one configuration per LMS with a unique lms_id. Resolve public branding by slug.

#### 5. `courses`

One course has one responsible user. The creator gets that assignment. Publication, visibility (everyone or signed in) and enrollment (open, invitation or payment) are separate decisions.

**Columns**  `id`, `title`, `description`, `image_url`, `visibility`, `access_rule`, `price`, `published`, `responsible_id`, `views_count`, `created_at`, `updated_at`

**Proposed change**  Add lms_id and require the responsible user to be teaching staff in that LMS. Owners manage the whole catalog.

#### 6. `tags`

A reusable catalog label has a globally unique name.

**Columns**  `id`, `name`

**Proposed change**  Make names unique within an LMS.

#### 7. `course_tags`

Each row places one tag on one course. The two IDs form the primary key, so the same pair cannot repeat.

**Columns**  `course_id`, `tag_id`

**Proposed change**  Require both ends to belong to the same LMS.

### Content and assessment design

#### 8. `lessons`

A course contains ordered video, document, image or quiz lessons. A lesson may have a responsible user and may link to a quiz. There is no chapter table.

**Columns**  `id`, `course_id`, `title`, `type`, `description`, `sort_order`, `responsible_id`, `quiz_id`, `video_url`, `video_duration`, `file_url`, `allow_download`, `created_at`, `updated_at`

**Proposed change**  Inherit scope from the course. Require any linked quiz to belong to that course and any assignee to its LMS.

#### 9. `lesson_attachments`

Each row adds a file or external link to one lesson. The database stores URLs.

**Columns**  `id`, `lesson_id`, `type`, `file_url`, `link_url`, `name`, `created_at`

**Proposed change**  Inherit lesson access. Use protected storage for private course materials.

#### 10. `quizzes`

A quiz belongs to a course. Four reward values cover the first, second, third and subsequent tries.

**Columns**  `id`, `course_id`, `title`, `first_try_points`, `second_try_points`, `third_try_points`, `fourth_plus_points`, `created_at`, `updated_at`

**Proposed change**  Keep course ownership and scope authoring to authorized staff.

#### 11. `quiz_questions`

Each row stores one ordered prompt within a quiz.

**Columns**  `id`, `quiz_id`, `question_text`, `sort_order`, `created_at`

**Proposed change**  Inherit quiz scope. Decide how to preserve past attempts when editing questions.

#### 12. `quiz_options`

An ordered answer choice belongs to one question. The correctness flag supplies the grading key.

**Columns**  `id`, `question_id`, `option_text`, `is_correct`, `sort_order`

**Proposed change**  Keep grading server-side and exclude answer keys from learner prompts.

### Admission and learning

#### 13. `course_invitations`

A staff user invites an email address to a course. Pending and accepted are the two states. The recipient has no user foreign key.

**Columns**  `id`, `course_id`, `email`, `invited_by`, `status`, `created_at`

**Proposed change**  On acceptance verify the account email and create or reuse membership without downgrading existing staff.

#### 14. `payments`

A purchase record links a user and course to an amount, currency, Razorpay identifiers and status. It has no enrollment foreign key.

**Columns**  `id`, `user_id`, `course_id`, `razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature`, `amount`, `currency`, `status`, `created_at`, `updated_at`

**Proposed change**  Resolve the seller from the course LMS. Make verification idempotent and preserve financial history when archiving courses.

#### 15. `enrollments`

A user joins a course through open access, invitation or payment. The row tracks time and moves from not_started to in_progress to completed.

**Columns**  `id`, `user_id`, `course_id`, `status`, `enrolled_at`, `started_at`, `completed_at`, `time_spent_seconds`

**Proposed change**  Require matching membership and course scope. Enforce one active enrollment per learner and course.

#### 16. `lesson_progress`

One learner’s status and timestamps for a lesson. The progress handler checks all course lessons before marking enrollment complete.

**Columns**  `id`, `user_id`, `lesson_id`, `status`, `started_at`, `completed_at`

**Proposed change**  Validate enrollment through the lesson’s course and enforce one current row per user and lesson.

#### 17. `quiz_attempts`

A submission records attempt number, score, timing and points. Grading currently increments the user’s global points.

**Columns**  `id`, `user_id`, `quiz_id`, `attempt_number`, `score`, `points_earned`, `started_at`, `completed_at`

**Proposed change**  Check enrollment and credit the correct membership once per attempt.

#### 18. `quiz_responses`

An answer references the attempt, question and selected option and stores whether it was correct.

**Columns**  `id`, `attempt_id`, `question_id`, `selected_option_id`, `is_correct`

**Proposed change**  Check that the option belongs to the question and the question belongs to the attempted quiz.

### Recognition and community

#### 19. `badge_levels`

Named thresholds map accumulated points to ordered badge levels. There is no user-to-badge foreign key.

**Columns**  `id`, `name`, `min_points`, `sort_order`

**Proposed change**  Configure thresholds and rank learners separately per LMS.

#### 20. `certificates`

A certificate references the enrollment, learner and course. Its unique number supports public verification.

**Columns**  `id`, `user_id`, `course_id`, `enrollment_id`, `certificate_number`, `issued_at`

**Proposed change**  Ensure all three references agree. Preserve issuer details and globally unique verification numbers.

#### 21. `reviews`

A learner’s rating and written feedback reference a course and user directly.

**Columns**  `id`, `user_id`, `course_id`, `rating`, `review_text`, `created_at`

**Proposed change**  Require course access and limit moderation to that LMS.

#### 22. `discussion_threads`

An author starts a platform-wide topic. Threads can be pinned or archived. They have no course link.

**Columns**  `id`, `title`, `body`, `author_id`, `is_pinned`, `is_archived`, `created_at`, `updated_at`

**Proposed change**  Add lms_id and require a member author. Keep an academy-wide forum initially.

#### 23. `discussion_replies`

Each reply links one author to one thread. There is no nested reply relationship.

**Columns**  `id`, `thread_id`, `author_id`, `body`, `created_at`, `updated_at`

**Proposed change**  Inherit the thread’s LMS and validate author membership there.

## Proposed multi-LMS foundation

A tutor signs in once and sees academies through memberships. Creating an academy inserts the LMS, its owner membership and default settings in one transaction. A membership gives a person a role in an academy. An enrollment gives them access to one course. For example, a tutor can own A and B and study in C using the same account.

```mermaid
erDiagram
    users ||--o{ lms_memberships : joins
    lms ||--|{ lms_memberships : includes
    lms ||--|| site_settings : configures
    lms ||..o{ courses : publishes
    lms_memberships ||..o{ courses : teaches
    lms ||..o{ tags : categorizes
    lms ||..o{ badge_levels : defines
    lms ||..o{ discussion_threads : hosts
    lms_memberships ||..o{ enrollments : studies
    courses ||..o{ enrollments : admits
```

This second diagram shows only the proposed ownership boundaries. Existing lesson and quiz relationships continue beneath courses.

1. **Add `lms`.** Give each academy an ID, unique public slug, display name, status and timestamps. Use the display name as the canonical platform name.
2. **Add `lms_memberships`.** Use (lms_id, user_id) as the primary key. Store role (owner, instructor or student), active status, points and join date. Assume one owner per LMS for the MVP. A partial unique index limits owners to one. Transfer ownership transactionally to avoid leaving an academy without an owner.
3. **Backfill one existing academy.** Confirm the owner account, resolve extra admins and duplicate settings, copy roles and points, then assign existing records. Check counts and duplicate enrollments before adding constraints.
4. **Enforce boundaries.** Use composite foreign keys where a row combines separate parents. For example, enrollments should reference both (lms_id, user_id) in memberships and (lms_id, course_id) in courses, backed by matching unique keys. Scope queries and reports to the requested academy. Check staff permissions separately.
5. **Verify before retiring global fields.** Test an owner of A who is a student in B. Confirm they can edit A only, cannot combine an A lesson with a B quiz, and see separate points, payments and branding. Compare migrated totals with the original installation.

## Code paths to follow

- [Initial accounts](../scripts/seed-admin.ts) and [session lookup](../lib/auth.ts)
- [Course creation and listing](../app/api/admin/courses/route.ts) and [website settings](../app/api/admin/site-settings/route.ts)
- [Payment verification](../app/api/payments/verify/route.ts) and [learning routes](../app/api/courses)
