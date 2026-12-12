import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Existing fetch-on-mount and form reset effects predate this Next.js rule.
  {
    files: [
      "app/admin/{badge-levels,payments,reporting}/page.tsx",
      "app/admin/courses/*/page.tsx",
      "app/dashboard/invitations/page.tsx",
      "components/{discussions-page,invitations-manager,lesson-form,lesson-list,quiz-editor,reviews-section}.tsx",
      "hooks/use-mobile.ts",
    ],
    rules: { "react-hooks/set-state-in-effect": "warn" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "public/docs/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
