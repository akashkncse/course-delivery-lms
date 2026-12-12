import { copyFileSync, mkdirSync } from "node:fs";

mkdirSync("public/docs", { recursive: true });
for (const file of ["swagger-ui.css", "swagger-ui-bundle.js", "LICENSE", "NOTICE"]) {
  copyFileSync("node_modules/swagger-ui-dist/" + file, "public/docs/" + file);
}
