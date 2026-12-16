# Code structure

How code is laid out in this repository, backend and frontend. Every change, by a person or an agent, follows it.
Check a change against the checklist at the end before calling it done.

## Both sides

- **One owner per decision.** A rule lives in one place: one service, one type class, one hook, one util. Views,
  serializers, agent tools and components call it; they never re-implement it.
- **Reuse before writing.** Search for an existing class, function, component or hook first. Two near-copies are
  merged into one, with parameters or props.
- **One class or component per file.** A file gets a second one: split it. A feature with more than one file gets a
  folder with a barrel (`__init__.py`, `index.ts`).
- **No inline helpers.** Mappings, formatters and small functions go to `utils/`, never inside a view, serializer,
  hook or component file.
- **Thin layers.** Each layer does its one job (below) and nothing more.
- **Delete what a change made unused** (files, exports, props, fields) in the same change.
- **Files go straight to the bucket** from whoever holds them, with signed access: the app from the browser, an agent
  from its sandbox, the server only for a file it makes. The server grants and checks, and never carries the bytes for
  anyone else (`docs/direct-uploads.md`).

## Backend: OOP and modules

### Everything is a class

- Every service is a class, even a thin one: `services/<name>.py` exposes one class (`DocumentUploads`,
  `AgentDocuments`). Stateless methods are `@staticmethod` or `@classmethod`; a class holding dependencies takes them
  in `__init__`.
- A rule that varies by kind is a class per kind behind one registry, not an `if kind == ...` chain. Example:
  `apps/projects/artifacts/`: each artifact type is an `ArtifactType` subclass, and `ArtifactTypes` picks one.
- Errors a feature raises are its own exception classes, in that app's or feature's `exceptions.py`
  (`UploadRefused`, `ArtifactRefused`). Callers translate them: a view to a `ValidationError`, an agent tool to its
  answer.
- Pure helpers with no state may be module-level functions, in `utils.py` or `utils/`. Services may not.

### Layers

| Layer | Does | Never |
|---|---|---|
| `models/` | Fields, constraints, small model methods | Business rules spanning models |
| `models/enums/` | `TextChoices`, one per file | Living beside the models: enums are not models |
| `serializers/` | Shape and validate HTTP input and output | Decide rules: they call the class that owns the rule |
| `views/` | Translate HTTP: read the request, call a service, return the response | Hold logic, re-declare global DRF defaults (pagination, filter backends) |
| `services/` | The rules, as classes | Know about HTTP |
| a feature package (`artifacts/`) | One feature's classes, base and registry | Reach into views or serializers |

### Files and imports

- One class per file, with `__all__` naming it. A module that gets a second class becomes a package.
- Imports name the full path: `from apps.projects.artifacts.exceptions import ArtifactRefused`. The one exception:
  an `__init__.py` collecting its own folder uses a single dot (`from .doc_type import DocType`).
- Callers outside a package import from the package (`from apps.projects.artifacts import ArtifactTypes`), so moving
  a file inside it changes nothing outside.

### A feature package, laid out

```
apps/projects/artifacts/
├── __init__.py          re-exports the public names
├── artifact_types.py    the registry: the one way in
├── artifact_type.py     the base class every type extends
├── artifact_content.py  a value object the types return
├── exceptions.py        the feature's errors
└── types/
    ├── __init__.py      collects every type
    ├── doc/doc_type.py  one folder per type, for the type and what else it needs
    └── file/file_type.py
```

### Tests

- In the app's `__tests__/`, named `tests_<subject>.py`; each test is `test_should_<behaviour>`.
- A rule is tested at its owner (the type, the service); the view test checks the HTTP translation.

## Frontend: hooks think, components render

### Layers

| Layer | Does | Never |
|---|---|---|
| `pages/<page>/<page>.tsx` | Compose: call the page's hook, lay out components | Logic, big JSX blocks |
| `components/` | Render props, wire simple handlers | State beyond one UI toggle, API calls, effects with logic |
| `hooks/` (page or feature) | UI logic: form state, filtering, drafts, navigation | Fetch data directly |
| `src/api/hooks/<resource>/` | Data: queries, mutations, cache invalidation, using the generated client | UI logic |
| `utils/` | Pure functions and mappings | React state or effects |
| `src/stores/<domain>/` | Shared client state (Zustand), one file per piece | Per-instance stores |

- A component with more than one `useState`, any effect with logic, or any query or mutation moves that logic to a
  hook.
- A mapping from a value to a component or label is a util, not a `switch` in a component. Example:
  `features/docs/utils/artifact-views.ts` maps each artifact type to its view, and `DocPageBody` only renders it.

### Files and folders

- One component per file, named for it (`doc-view.tsx` exports `DocView`). A component with child parts becomes a
  folder.
- Pages and features follow the same shape:

```
features/<feature>/          pages/<page>/
├── index.ts                 ├── <page>.tsx    thin, default export
├── components/              ├── routes.tsx
├── hooks/                   ├── index.ts
└── utils/                   ├── components/
                             ├── hooks/
                             └── utils/
```

- Barrels (`index.ts`) export what other folders import. An export nothing imports is deleted.
- UI comes from the kit (`@ui-kit/*`); layout primitives from `@chakra-ui/react`. Paths come from the `Path` enum.
- Tests sit in `__tests__/` beside what they test; each test is `it('should …')`.

## Checklist

Before a change is done:

1. Does any rule now live in two places? Move it to one owner.
2. Did I write something that already exists? Use the existing one.
3. Does any file hold two classes or two components? Split it.
4. Is there a helper, mapping or formatter inside a view, serializer, hook or component? Move it to `utils/`.
5. Backend: is every service a class, every enum in `models/enums/`, every import a full path?
6. Frontend: does every component only render, with its logic in a hook?
7. Is anything now unused? Delete it.
