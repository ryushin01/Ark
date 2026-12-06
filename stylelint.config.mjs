/** @type {import("stylelint").Config} */
const config = {
  extends: ["stylelint-config-standard"],
  rules: {
    // CSS 모듈 클래스는 camelCase(styles.topBar)로 씁니다.
    "selector-class-pattern": null,
    // CSS 모듈의 :global()을 허용합니다.
    "selector-pseudo-class-no-unknown": [true, { ignorePseudoClasses: ["global", "local"] }],
    // 선택자 순서를 바꾸면 겹침 순서(cascade)가 달라져 화면이 변할 수 있어, 형식 검사에서는 끕니다.
    "no-descending-specificity": null,
  },
  ignoreFiles: [
    "**/node_modules/**",
    ".next/**",
    ".open-next/**",
    ".wrangler/**",
    "public/storybook/**",
    "storybook-static/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    ".lighthouseci/**",
    // pnpm fonts가 만드는 글꼴 CSS
    "src/_app/styles/fonts/batang.css",
    "src/shared/ui/admin/fonts/admin-sans.css",
    "public/fonts/**",
  ],
};

export default config;
