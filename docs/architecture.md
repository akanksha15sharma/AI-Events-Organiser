# Architecture and interview preparation

## Current design

This is one Next.js App Router application using React, strict TypeScript, Tailwind CSS 4, Base UI/shadcn components and next-themes. It currently renders a foundation homepage; it does not yet manage event data.

The configured workspace root is the application root. Source lives under `src/`; configuration, package manifests, the dependency lockfile and public assets remain at the root. The two original scaffolds in the folder with a space in its name are preserved and are no longer the development entry point.

## Request and render flow

1. A browser requests `/`.
2. `src/app/layout.tsx` supplies metadata, document language, global styling, the shared header, skip link and main landmark.
3. `src/app/page.tsx` composes the home feature's `Welcome` component.
4. Next.js prerenders the static homepage during the production build.
5. The theme provider and toggle hydrate in the browser. The toggle updates next-themes, which applies a class to the document and persists the preference.

The layout, route, header and welcome content are Server Components by default. Only the provider and interactive toggle explicitly declare `"use client"`. Passing server-rendered children into a client provider does not turn the entire page source into Client Components. This keeps browser JavaScript focused on interactions.

The root hydration-warning exception is intentional: next-themes updates the HTML theme class before hydration. It should not be copied broadly to hide mismatches.

## Responsibility boundaries

| Location                   | Responsibility                                         | Examples of future additions                   |
| -------------------------- | ------------------------------------------------------ | ---------------------------------------------- |
| `src/app`                  | Routing, layouts, route-level composition and metadata | Event list and event detail routes             |
| `src/features`             | UI and logic specific to a business capability         | Event forms, attendee views, agenda components |
| `src/components/ui`        | Reusable UI primitives without business rules          | Input, dialog, select                          |
| `src/components/layout`    | Shared page shell                                      | Navigation and account menu                    |
| `src/components/providers` | Browser context integrations                           | Theme and future query provider                |
| `src/config`               | Public application configuration                       | Product labels and navigation configuration    |
| `src/hooks`                | Hooks shared across features                           | Reusable interaction hooks                     |
| `src/lib`                  | Shared utilities and integration boundaries            | Validated API client, date formatting          |

Dependencies should flow from routes into features and from features into shared code. Shared components should not import feature-specific rules. Add feature-local hooks, types and services when needed; avoid empty layers and one giant global `types.ts` or `services.ts` file.

`@/` is a TypeScript path alias for `src/`. It shortens imports and avoids fragile chains of `../../`. Updating the alias and generator configuration together prevents new shadcn components being generated against the old structure.

## Metadata and styling

`src/config/site.ts` is the source of the product name and description. The server layout exports typed Next.js metadata with a default title, per-page title template, description, application name, Open Graph fields and Twitter summary fields. A canonical URL and absolute social-image URLs should be added once a real deployment domain exists; no placeholder production domain is configured.

Global CSS defines shared semantic design tokens. Components consume those tokens through Tailwind classes. System fonts remove build-time font-network requests and the previous self-referencing font token. A future custom typeface can be bundled locally if required.

The visible, labelled theme button replaces the starter's global single-letter shortcut. Theme-specific icons use CSS rather than branching the server's initial HTML on a browser-only theme value. A skip link and main landmark support keyboard navigation.

## Tooling choices

ESLint handles code-quality, framework and accessibility rules; TypeScript checks type relationships; Prettier handles formatting; the production build validates bundling and prerendering. None replaces the others.

The installed React lint plugin used `context.getFilename()`, removed in ESLint 10. The project pins ESLint 9.39.5, which works with the existing Next.js lint configuration. This is a compatibility baseline, not a claim that ESLint 9 is current: it is deprecated. Upgrade the lint stack together once the plugin versions in use support ESLint 10, and validate the full rule set rather than disabling rules to conceal the crash.

`next typegen` runs before TypeScript so a clean checkout can generate route declarations without first starting a development server. npm's lockfile records exact installed versions; `npm ci` is the reproducible installation command. The Node engine range restricts development to Node 22, and `.nvmrc` records the validated patch version.

## Future full-stack boundary

A future event workflow should be: form → validated server operation → authorization → event service → database. AI provider calls and secrets must stay on the server. The frontend structure provides room for these capabilities, but does not implement them. Add server-only modules and persistence when the event domain and access rules are defined.

## Interview answers

**How would you describe the project honestly?**

“I established a typed, feature-oriented frontend foundation for an AI Event Organiser using Next.js App Router. I resolved conflicting project locations, repaired lint-tool compatibility, centralized metadata, separated routing from feature UI and validated the application with linting, typechecking and a production build. Event persistence and AI integration are planned next.”

**Why use feature folders?**

“They keep code that changes together close together. Event-specific UI and logic belong in the event feature; reusable buttons and layout components remain shared. Routes focus on composition.”

**Why Server Components and Client Components?**

“Static content and routing stay on the server by default. Browser state and event handlers need a client boundary, so theme interactions are isolated in small Client Components.”

**What caused the ESLint bug?**

“A transitive React lint plugin depended on an API removed by ESLint 10. Package installation alone did not prove compatibility. I reproduced the crash and selected a working version combination without suppressing the rules.”

**Does passing checks mean production-ready?**

“No. These checks establish a buildable frontend foundation. Production readiness still requires implemented workflows, access control, persistence, meaningful tests, runtime and accessibility verification, monitoring and deployment procedures.”

## Build compatibility in this workspace

`npm run build` uses Next.js's supported Webpack flag because Turbopack's CSS worker attempted to bind an internal port that this workspace denies. Development still uses the default `next dev` bundler and requires an environment that permits listening on a port.

`experimental.useTypeScriptCli: false` selects the documented TypeScript compiler API for the existing TypeScript 5 installation. The default detached CLI subprocess returned empty captured output here, which prevented Next.js from parsing `--showConfig`. This configuration preserves build-time type checking; it does not set `ignoreBuildErrors`. The standalone `npm run typecheck` also continues to run `tsc`. Reassess these environment compatibility settings when upgrading Next.js or TypeScript, especially before adopting TypeScript 7.
