import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const restrict = (files, patterns) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns }] },
});

// Domains from lowest to highest. A domain's components may import components of
// the domains before it, never after it.
const DOMAIN_ORDER = ["identifier", "company", "auth", "connection", "onboarding", "network", "dashboard", "intro"];
const MODEL_ROLES = ["api", "query", "schema", "store", "constants", "lib", "hooks"];
const DOMAIN_IMPORTS = ["component", ...MODEL_ROLES.filter((role) => role !== "store")]
  .flatMap((role) => [`@/${role}`, `@/${role}/**`]);

const NO_COMPONENTS = {
  group: ["@/component", "@/component/**"],
  message: "Model files must not import components. Move the logic out of the component or into this file.",
};
const NO_SHARED_UI = {
  group: ["@/shared/ui/*"],
  message: "Keep presentation (tones, icons) next to the components, not in contract constants.",
};
const NO_LOCALES = {
  group: ["@/i18n/locales/*"],
  message: "Return translation keys or take a translator instead of importing locale JSON.",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: { "import/no-cycle": ["error", { ignoreExternal: true }] },
  },
  // shared/ must not know about the app or its domains.
  restrict(
    ["src/shared/**/*.{ts,tsx}"],
    [
      {
        group: [...DOMAIN_IMPORTS, "@/app/*"],
        message: "shared/ must stay domain-agnostic. Move the code or inject the dependency.",
      },
      {
        regex: "^@/store(?:$|/(?!toastStore$))",
        message: "shared/ may only import the toast store.",
      },
      {
        group: ["@/layout/*"],
        message: "shared/ sits below the app shell. Move the code to layout/ or inject the dependency.",
      },
    ],
  ),
  // layout/ is the app shell: it knows routes and navigation, not domains.
  restrict(
    ["src/layout/**/*.{ts,tsx}"],
    [
      {
        group: [...DOMAIN_IMPORTS, "@/app/*"],
        message: "layout/ must not depend on domains. Pass domain UI in from app/ as props or slots.",
      },
      {
        regex: "^@/store(?:$|/(?!sidebarStore$))",
        message: "layout/ may only import the sidebar store.",
      },
    ],
  ),
  // Model files may depend on each other across domains.
  // Later blocks repeat shared patterns because ESLint replaces the earlier rule.
  restrict(MODEL_ROLES.map((role) => `src/${role}/**/*.{ts,tsx}`), [NO_COMPONENTS]),
  restrict(["src/constants/**/*.ts"], [NO_COMPONENTS, NO_SHARED_UI, NO_LOCALES]),
  restrict(["src/{api,schema,lib}/**/*.ts"], [NO_COMPONENTS, NO_LOCALES]),
  // Components may use components of lower domains only.
  ...DOMAIN_ORDER.slice(0, -1).map((domain, i) => {
    const higher = DOMAIN_ORDER.slice(i + 1);
    return restrict(
      [`src/component/${domain}/**/*.{ts,tsx}`],
      [
        {
          group: higher.flatMap((d) => [`@/component/${d}`, `@/component/${d}/**`]),
          message: `${domain} components must not use components of a higher domain (${higher.join(", ")}). Pass them in as props or slots.`,
        },
      ],
    );
  }),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    // Custom Next.js build folders (NEXT_DIST_DIR)
    ".next-*/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "**/playwright-report/**",
    "**/test-results/**",
    "**/playwright/.cache/**",
  ]),
]);

export default eslintConfig;
