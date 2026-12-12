import { execFileSync } from "node:child_process";
import { copyFileSync, constants, existsSync } from "node:fs";
import { isLocal } from "../lib/config";
import dotenv from "dotenv";

if (!existsSync(".env.local")) {
  copyFileSync(".env.example", ".env.local", constants.COPYFILE_EXCL);
}
dotenv.config({ path: ".env.local", quiet: true });
if (!isLocal() || process.env.MIGRATION_DATABASE_URL) {
  throw new Error("Setup only targets the Compose database. Check .env.local and shell overrides.");
}
const run = (command: string, ...args: string[]) =>
  execFileSync(command, args, { stdio: "inherit" });
const npmRun = (script: string) => run(process.execPath, process.env.npm_execpath!, "run", script);
npmRun("env:check");
run("docker", "compose", "up", "-d", "--wait");
npmRun("db:migrate");
npmRun("db:seed:demo");
console.log("Run npm run dev and open http://localhost:3000/login");
console.log("Credentials in .env.local · Mailpit http://localhost:18025");
