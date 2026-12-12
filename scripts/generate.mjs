import { execFileSync } from "node:child_process";

const [flag, name] = process.argv.slice(2);
if (flag !== "--name" || !name || !/^[a-z][a-z0-9_]*$/.test(name)) {
  console.error("Give the migration a descriptive name, e.g. npm run db:generate -- --name add_course_language");
  process.exit(1);
}
execFileSync(process.execPath, ["node_modules/drizzle-kit/bin.cjs", "generate", "--name", name], {
  stdio: "inherit",
});
