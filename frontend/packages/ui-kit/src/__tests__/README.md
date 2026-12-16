# UI Kit · Testing Conventions

Each component lives in its own folder with three files:

```
ui-kit/atoms/button/
├── button.tsx          # the component
├── button.spec.tsx     # unit tests
└── index.ts            # barrel: export * from './button'
```

## What to test

Each spec contains **3-5 `it("should ...")` cases plus 1 snapshot**. Cover:

1. **Renders** — happy-path: component renders the expected text/role/element.
2. **Variants / sizes / intents** — key prop produces the expected aria/role/class change.
3. **Interactions** — onClick / onChange / onClose fires the right callback (and is suppressed when disabled).
4. **Refs** — forwards ref to the right DOM element where the API claims to.
5. **A11y** — `aria-current`, `aria-label`, `role`, focus management where it matters.
6. **Snapshot** — one `toMatchSnapshot()` of the default render to catch unintended structural changes.

## What NOT to test

- Chakra internals (theme token resolution, generated class names).
- Browser primitives (default button click semantics).
- Third-party library behaviour (React Hook Form, react-router internals).
- Visual styling (colors, spacing) — that's what the styleguide page is for.

## Imports

Use the shared test utilities from `src/__tests__/test-utils`:

```tsx
import { render, screen } from '@blacksmith/test-utils'
import { Button } from './button'
```

`render` is `renderWithProviders` (Chakra + Router + QueryClient). It returns
`{ user }` from `@testing-library/user-event` for interactions.

## Naming

```ts
describe('Button', () => {
  it('should render the children as the label', ...)
  it('should fire onClick when clicked', ...)
  it('should not fire onClick when disabled', ...)
  it('should forward a ref to the button element', ...)
  it('should match snapshot', ...)
})
```

Always prefix with `should`. Past tense or imperative — pick one and stick to it.

## Run

```sh
npm test                  # full run, exits when done
npm run test:watch        # rerun on save
npm run test:coverage     # with coverage report
```

Snapshots are stored in `__snapshots__/<file>.snap` next to the spec.
Update with `npx vitest -u` after intentional structural changes.
