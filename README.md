# Course Delivery LMS

Next.js and PostgreSQL for publishing courses, quizzes, enrollments and certificates.

## Local development

Install Node.js 22 and Docker with Compose. From a clean checkout run

```sh
npm ci
npm run setup
npm run dev
```

Open [the LMS](http://localhost:3000), [Mailpit](http://localhost:18025) or [Swagger UI](http://localhost:3000/docs). The [OpenAPI document](http://localhost:3000/openapi.json) is machine-readable. Sign in before trying protected operations. They write to the current database.

Setup creates `.env.local` if missing, starts PostgreSQL on 55432 and SMTP on 11025, migrates and seeds. Sign in as `admin@example.test`, `teacher@example.test` or `student@example.test` using `ADMIN_PASSWORD` from that file. Reruns preserve existing passwords. Mock payments and uploads to `.uploads/` are for local development only. Stop services with `docker compose down` to keep the data.

## Development checks

- Run `npm run check` for types, tests and lint. CI also builds and smoke-tests the server.
- After changing `lib/db/schema.ts`, run `npm run db:generate -- --name describe_change`. Review and commit the SQL and metadata, then run `npm run db:migrate`.
- Update `lib/api-operations.ts` and `lib/openapi.ts` with route changes. Tests validate OpenAPI and compare methods and paths with the handlers.

## Vercel

Import the repository as Next.js with Node 22, `npm ci` and `npm run build`. Configure Preview and Production separately. Never copy the local template into Vercel.

| Setting | Hosted value |
| --- | --- |
| `DATABASE_URL` | Pooled PostgreSQL URL. Use separate Neon branches for previews and production. |
| `BLOB_READ_WRITE_TOKEN` | Connect a public Vercel Blob store. Uploaded files are public by URL. |
| `SMTP_EMAIL`, `SMTP_PASSWORD` | Sender and SMTP password. Defaults to Gmail on port 465. Override `SMTP_HOST`, `SMTP_PORT` or `SMTP_USER` as needed. |
| `PAYMENT_PROVIDER` | `disabled` for free courses or `razorpay` with `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Use sandbox keys for previews. |

Run `npm run env:check` and `npm run db:migrate` once per target database from a clean release environment before deploying. Set `MIGRATION_DATABASE_URL` there if a direct connection is needed. Builds never mutate the database. For the first admin, run `npm run db:seed` with `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 12 characters in that environment only.

**Existing databases** — Back up and rehearse on a branch first. Migration 0001 replaces legacy user and course UUIDs with integer IDs, preserving database relationships. External links using old IDs need updating. If you previously used `db:push` without migration history, compare the schema and baseline it before using migrations. Do not replay the initial schema over existing tables.
