import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { isLocal } from "../lib/config";
import { users, courses, lessons, quizzes, quizQuestions, quizOptions,
  enrollments, badgeLevels, siteSettings } from "../lib/db/schema";

dotenv.config({ path: ".env.local", quiet: true });

async function seed() {
  const demo = process.argv.includes("--demo");
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!process.env.DATABASE_URL || !email || !password || password.length < 12)
    throw new Error("Set DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters)");
  if (!isLocal() && (demo || password === "Local-demo-2026"))
    throw new Error("Demo data and credentials are limited to Compose");

  const { db } = await import("../lib/db");
  const passwordHash = await bcrypt.hash(password, 10);
  await db.transaction(async (tx) => {
    async function account(name: string, email: string, role: typeof users.$inferInsert.role) {
      await tx.insert(users).values({ name, email, passwordHash, role })
        .onConflictDoNothing({ target: users.email });
      const [user] = await tx.select().from(users).where(eq(users.email, email));
      if (user.role !== role) throw new Error("Email already belongs to a different role");
      return user.id;
    }
    await account("Super Admin", email!, "superadmin");
    if (!demo) return;
    const responsibleId = await account("Instructor", "teacher@example.test", "instructor");
    const userId = await account("Learner", "student@example.test", "learner");
    if (!(await tx.select().from(siteSettings).limit(1)).length)
      await tx.insert(siteSettings).values({ platformName: "Demo Academy" });
    if (!(await tx.select().from(badgeLevels).limit(1)).length)
      await tx.insert(badgeLevels).values({ name: "Bronze", minPoints: 10, sortOrder: 1 });
    const title = "Introduction to SQL";
    if ((await tx.select().from(courses).where(eq(courses.title, title))).length) return;
    const [course] = await tx.insert(courses).values({
      title, responsibleId, published: true, description: "Practice reading a table with SELECT."
    }).returning();
    const courseId = course.id;
    await tx.insert(courses).values({ title: "SQL joins", responsibleId, published: true,
      accessRule: "payment", price: "99.00" });
    await tx.insert(enrollments).values({ userId, courseId });
    const [quiz] = await tx.insert(quizzes).values({ courseId, title: "Reading data" }).returning();
    const [question] = await tx.insert(quizQuestions).values({
      quizId: quiz.id, questionText: "Which command reads rows?"
    }).returning();
    await tx.insert(quizOptions).values([
      { questionId: question.id, optionText: "SELECT", isCorrect: true },
      { questionId: question.id, optionText: "INSERT", sortOrder: 1 },
    ]);
    await tx.insert(lessons).values({
      courseId, type: "quiz", quizId: quiz.id, title: quiz.title, responsibleId,
    });
  });
  console.log("Seed complete. Existing passwords were preserved.");
}

seed().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
