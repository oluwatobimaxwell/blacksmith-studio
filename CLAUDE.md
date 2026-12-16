## Critical Rules

> **These rules are mandatory. Violating them produces broken, inconsistent code.**

### 1. Use the Blacksmith UI Kit (`@ui-kit/*`) for ALL UI
- **UI components**: Import from `@ui-kit/atoms`, `@ui-kit/molecules`, `@ui-kit/organisms`, `@ui-kit/layouts`. NEVER import the same component directly from `@chakra-ui/react` — that bypasses the design system.
  - `Button`, `Badge`, `Alert`, `Card`, `Surface`, `Heading`, `Text`, `Container`, `Divider`, `Flex`, `Modal`, `Drawer`, `Menu`, `Tabs`, `Table`, `Input`, `Textarea`, `Select`, `Checkbox`, `Radio`, `Switch`, `Tooltip`, `Skeleton`, `Spinner`, etc. → `@ui-kit/atoms`
  - `NavItem`, `Pagination`, `SearchInput`, `EmptyState`, `Callout`, `ConfirmModal`, `BrandLockup`, `MetaRow`, `StatCard`, `DescriptionList` → `@ui-kit/molecules`
  - `NavRail`, `PageHeader`, `Section`, `Sidebar` → `@ui-kit/organisms`
  - `AppShell` → `@ui-kit/layouts`
- **Form fields**: Prefer the `*Field` atoms (`TextField`, `CheckboxField`, `RadioField`, `SelectField`, `SwitchField`, `NumberField`, `PinField`, `SliderField`, `TextareaField`) — they bundle label + helper + error.
- **Kit-specific props**: `Button` uses `variant="primary|secondary|soft|subtle|danger"` (NOT `colorScheme`). `Badge`/`Alert` use `intent` (NOT `colorScheme`/`status`). `Text` uses `variant="body|prose|lede|muted|mono|eyebrow"`. `Surface` uses `tone` + `size`.
- **Layout primitives only** (`Box`, `VStack`, `HStack`, `SimpleGrid`, `Grid`, `GridItem`, `Wrap`, `Center`, `AspectRatio`) come from `@chakra-ui/react`. NEVER use `<div className="flex …">` or `<div className="grid …">`.
- **Hooks**: `useDisclosure` and `useToast` come from `@ui-kit/atoms`. `useColorMode`, `useColorModeValue`, `useBreakpointValue`, `useMediaQuery` come from `@chakra-ui/react`.
- **Typography**: Use `Heading` and `Text` from `@ui-kit/atoms` — NEVER raw `<h1>`–`<h6>`, `<p>`, `<span>` with text classes.
- **Separators**: Use `Divider` from `@ui-kit/atoms` — NEVER `<hr>`.
- **Tokens**: Use named scales for spacing/radius/shadow/lineHeight/letterSpacing (`xs, sm, md, lg, xl, xxl, …`) — see the `chakra-ui-react` skill.
- **Exceptions**: Semantic HTML landmarks (`<main>`, `<section>`, `<nav>`, `<header>`, `<footer>`, `<article>`, `<aside>`) are acceptable for page structure. `<form>` is acceptable with React Hook Form. `<Link>` from react-router-dom for navigation. Icons from `lucide-react`.
- See the `chakra-ui-react` skill for the full component list and import paths.

### 2. Pages Are Thin Orchestrators
- Pages import components, call hooks, and compose JSX — they should not contain business logic or large JSX blocks
- Break every page into child components in a `components/` folder. Aim for clarity, not a strict line count
- See the `page-structure` skill for the full pattern with examples

### 3. Components Render, Hooks Think
- Extract ALL logic into hooks in a `hooks/` folder — API calls, mutations, form setup, filtering, pagination, debouncing, computed state
- Components should contain only JSX composition, prop passing, and simple event handler wiring
- The only `useState` acceptable inline in a component is a simple UI toggle (e.g. modal open/close)
- If a component has more than one `useState`, one `useEffect`, or any `useApiQuery`/`useApiMutation` — extract to a hook

### 4. Use Path Enums — Never Hardcode Paths
- App-specific paths live in `apps/<app>/src/router/paths.ts` as a `Path` enum
- Paths owned by a workspace package are exported from that package's barrel (e.g. `AuthPath` from `@blacksmith/auth`). The package owns its routes and paths together; the app composes them via the package's `createRoutes` function.
- Use the appropriate enum in `navigate()`, `<Link to={}>`, and route definitions: `Path.Dashboard` for app routes, `AuthPath.Login` / `AuthPath.Register` / etc. for auth routes
- When adding a new app page, add its path to the app's `Path` enum before `// blacksmith:path`
- Use `buildPath(Path.X, { id })` / `buildAuthPath(AuthPath.ResetPassword, { token })` for dynamic segments

### 5. API Hooks vs UI Hooks — Two Different Places
- **API hooks** (data fetching) → `src/api/hooks/<resource>/` — queries, mutations, cache invalidation. Import as: `import { usePosts } from '@/api/hooks/posts'`
- **UI hooks** (page logic) → `pages/<page>/hooks/` or `features/<feature>/hooks/` — form state, pagination, filtering, debouncing
- Never put API data fetching in page-level hooks. Never put UI-only logic in `src/api/hooks/`
- See the `react-query` skill for API hook conventions

### 6. Use Generated API Client Code
- Always check `src/api/generated/` first before writing any API calls — use the generated types, query options, mutations, and query keys
- Only write manual API client code when no generated code exists for the endpoint (e.g. the endpoint hasn't been synced yet)
- **In fullstack projects:** after creating or modifying any backend endpoint (views, serializers, URLs), run `blacksmith sync` from the project root to regenerate the frontend API client before writing frontend code that consumes it

### 7. Prioritize Modularization and Code Reuse
- **Always reuse before writing** — before creating a new function, search the codebase for an existing one that does the same thing or can be extended
- **Extract reusable logic to utils** — if a function can be useful outside the file it lives in, move it to a `utils/` folder. This applies to both frontend and backend
  - Frontend: page/feature-scoped → `<page>/utils/`; app-wide → `src/shared/utils/`
  - Backend: app-scoped → `apps/<app>/utils.py` (or `utils/` package); project-wide → `utils/` at the backend root
- **No inline helper functions** — standalone functions sitting in component files, view files, or serializer files should be extracted to utils
- **No duplicated logic** — if the same logic appears in two places, extract it into a shared utility immediately
- See the `frontend-modularization` and `backend-modularization` skills for full conventions

### 8. Follow the Page/Feature Folder Structure
```
pages/<page>/
├── <page>.tsx         # Thin orchestrator (default export)
├── routes.tsx         # RouteObject[] using Path enum
├── index.ts           # Re-exports public API
├── components/        # Child components
└── hooks/             # Page-local hooks (UI logic only, not API hooks)
```
- See the `page-structure` skill for full conventions

### 9. Follow `docs/code-structure.md`
- **Backend is OOP and modular:** every service a class, one class per file, enums in `models/enums/`, full-path imports, a rule that varies by kind is a class per kind behind a registry.
- **Frontend:** hooks think, components render, one component per file, mappings in `utils/`.
- Read `docs/code-structure.md` before writing code, and check the change against its checklist before calling it done.

## AI Skills

Detailed skills and conventions are in `.claude/skills/`:

- `.claude/skills/project-overview/SKILL.md` — Project Overview
- `.claude/skills/django/SKILL.md` — Django Backend Conventions
- `.claude/skills/django-rest-advanced/SKILL.md` — Advanced Django REST Framework
- `.claude/skills/api-documentation/SKILL.md` — API Documentation
- `.claude/skills/backend-modularization/SKILL.md` — Backend Modularization
- `.claude/skills/react/SKILL.md` — React Frontend Conventions
- `.claude/skills/react-query/SKILL.md` — TanStack React Query
- `.claude/skills/page-structure/SKILL.md` — Page & Route Structure
- `.claude/skills/frontend-modularization/SKILL.md` — Frontend Modularization
- `.claude/skills/chakra-ui-react/SKILL.md` — Chakra UI React
- `.claude/skills/chakra-ui-auth/SKILL.md` — Custom Auth System
- `.claude/skills/blacksmith-hooks/SKILL.md` — Custom Hooks & Chakra UI Hooks
- `.claude/skills/frontend-testing/SKILL.md` — Frontend Testing Conventions
- `.claude/skills/blacksmith-cli/SKILL.md` — Blacksmith CLI
- `.claude/skills/programming-paradigms/SKILL.md` — Programming Paradigms
- `.claude/skills/clean-code/SKILL.md` — Clean Code Principles
- `.claude/skills/ai-guidelines/SKILL.md` — AI Development Guidelines

These files are auto-loaded by Claude Code. Run `blacksmith setup:ai` to regenerate.
