# Dependency verification

## Compatibility baseline

- The Next.js framework and `eslint-config-next` remain aligned at 16.3.4.
- React and React DOM remain aligned at 19.2.8.
- Strict TypeScript remains on the original 5.x dependency range.
- ESLint is pinned to 9.39.5 to support the installed React lint plugin. ESLint 10 removed an API the plugin uses. The downgrade restores the complete configured rule set without suppressing it.
- ESLint 9 is deprecated. Upgrade the React lint plugin and ESLint together once their compatibility has been verified; do not describe this baseline as a fully current dependency stack.
- The application retains Tailwind 4, shadcn styling, Base UI, next-themes, Lucide and the shared `cn` helper. No AI, database or backend dependencies were added.

## Installation environment and limits

The npm registry could not be resolved (`EAI_AGAIN`). An offline install also encountered missing cached tarballs, including `zod-to-json-schema` and the optional Tailwind WASM binding. Validation therefore uses independent copies of the original installed TypeScript dependency tree and the existing working ESLint 9 dependency closure from the preserved JavaScript scaffold. These are copies, not links into the original application.

The lockfile retains registry URLs and integrity hashes from the original lockfiles. The ESLint 9 dependency closure is nested under ESLint so the rest of the application's dependency versions remain stable. npm accepted the manifest/lockfile combination in an offline `npm ci --dry-run`; this does not establish that a full clean installation can download every package.

A registry-backed `npm audit --omit=dev` was attempted but failed because DNS could not resolve the registry. No claim of zero vulnerabilities or up-to-date dependencies is made. Once registry access is available, run `npm ci`, `npm ls --all`, `npm audit` and `npm run check` in a clean environment. Review audit findings before making targeted upgrades; avoid a blind forced audit fix.

System fonts replace Google-hosted build-time font requests, making the current application build independent of font-network access.

## Build compatibility in this workspace

`npm run build` uses Next.js's supported Webpack flag because Turbopack's CSS worker attempted to bind an internal port that this workspace denies. Development still uses the default `next dev` bundler and requires an environment that permits listening on a port.

`experimental.useTypeScriptCli: false` selects the documented TypeScript compiler API for the existing TypeScript 5 installation. The default detached CLI subprocess returned empty captured output here, which prevented Next.js from parsing `--showConfig`. This configuration preserves build-time type checking; it does not set `ignoreBuildErrors`. The standalone `npm run typecheck` also continues to run `tsc`. Reassess these environment compatibility settings when upgrading Next.js or TypeScript, especially before adopting TypeScript 7.

## Validation results

- `npm run lint`: passed with zero warnings.
- `npm run typecheck`: passed, including route type generation.
- `npm run build`: passed with Webpack, including build-time TypeScript validation and static generation of `/`, `/_not-found` and `/icon.svg`.
- `npm run format:check`: passed.
- Generated homepage HTML contains the expected product title, description, main landmark and theme-toggle label.
- Installed-tree inspection found no invalid or missing required dependencies. The copied tree includes extraneous packages inherited from the original installation; a clean registry-backed install remains the final reproducibility check.
- Browser interactions and a live server were not validated in this environment; listening on a port is restricted.
