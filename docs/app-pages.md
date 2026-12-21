# App pages

**Status:** steps 1–2 built, steps 3–4 planned · **Builds on:** [the apps framework](apps-framework.md) (`blacksmith-apps`, the
manifest, dev installs, the tunnel, `@blacksmith/apps-react`), [the app builder](app-builder.md) (apps built in a chat)

A React app is one app with one entry point and many pages. Each place it shows in Studio, its tab and each of its
composer cards, opens that app on a route. Vite builds it and serves it in development, so a save shows in place.

## Decisions

- **One entry point.** A React app's screens are one `ui/index.html` loading `ui/main.tsx`, which calls
  `renderApp(routes)`. Every frame Studio shows the app in loads that page and starts on the route its place names.
- **Places name routes, not files.** In the manifest, `adds.tab` and each of `adds.composerCards` name a `route`
  instead of a `ui` file: `"tab": { "route": "/" }`, a card `{ "kind": "milestone", "route": "/cards/milestone" }`.
  Studio checks each route is a path, and the app shows its own not-found page for one it lacks. A place that names a
  `ui` file keeps loading that file, so apps made before and plain apps work as they do.
- **React Router routes the pages.** The router React apps already ship, as Studio's own code does, so pages add
  nothing to an app's size. The kit's linking rows link within it.
- **Paths are an enum.** `ui/router/paths.ts` holds a `Path` enum of every page's path; `ui/router/routes.tsx` builds
  the routes from it. A path with a parameter is built with `buildPath(Path.Order, { id })` from
  `@blacksmith/apps-react`. A path is never written out as a string anywhere else, the manifest's routes aside.
- **Each frame loads only its page's code.** Vite splits the app per route and a page is fetched when it opens, so a tab
  does not load a card's code. React, the kit and what pages share load once and are cached.
- **Vite builds the screens.** `blacksmith-apps build`, `upload` and `dev` build `ui/` with Vite's production build. The
  server code stays on esbuild. Apps keep no Vite config of their own: the CLI owns it.
- **Vite serves the screens in development.** `blacksmith-apps dev` runs Vite's dev server behind the tunnel, so a save
  swaps the changed component in place and the page's state survives. This replaces the app builder's step 8 (in-place
  React updates). A dev install's screen policy allows the dev server's modules and its websocket; a published
  version's policy stays as strict as now. The sandbox image carries Vite with the other apps packages.
- **Studio keeps the page open.** The app tells Studio its route as it changes, through the SDK, and Studio keeps it with
  the tab's view in the studio store, beside its Preview/Code, width and open file. The tab starts on it again after a
  reload, and a closed tab lets it go. Cards always start on their own route. The route does not show in Studio's
  address bar.
- **A command adds a page.** `blacksmith-apps add page <name> [--path <path>]` writes `ui/pages/<name>/<name>.tsx`,
  adds its path to the `Path` enum (`/<name>` by default; a `:param` path gets a `buildPath` example in the page) and
  its route to `routes.tsx`, loaded when it opens. It refuses a name or path the app has already, and an app without
  `ui/router/`. The agent uses it in a chat as a developer does on their machine, and `AGENTS.md` says to.
- **The agent can open a page.** `open_app` takes an optional `route`, and the app's tab opens on it.
- **New apps start this way; old ones are left.** The React starter makes the one entry, a list page and an item page
  (showing a parameter), and `AGENTS.md` sets the layout below. Apps made before keep their files until someone moves
  them. The plain starter is unchanged.

## Layout of a React app's screens

```
ui/
  index.html              loads main.tsx
  main.tsx                renderApp(routes), nothing else
  router/
    paths.ts              the Path enum
    routes.tsx            the routes, from the enum, each page loaded when it opens
  pages/
    <page>/
      <page>.tsx          composes the page's components, no logic
      components/         the page's own components, one per file
      hooks/              the page's logic
  components/             components more than one page uses, one per file
  hooks/                  logic more than one page uses
  api/                    one hook per call, and query-keys.ts
  utils/                  small pure helpers
```

## Steps

1. Vite builds the screens: `build`, `upload` and `dev` use it; the server stays on esbuild; the sandbox image carries
   Vite.
2. Vite serves the screens in `dev`: the dev server behind the tunnel, its live-update websocket relayed through
   the CLI's connection, and allowed (with the React refresh script) on dev installs only.
3. One entry: the manifest's `route` for the tab and cards, checked by Studio; Studio loads the entry on that route;
   `renderApp(routes)` and `buildPath` in `@blacksmith/apps-react`; the React starter and `AGENTS.md`;
   `blacksmith-apps add page`.
4. Studio keeps the page: the SDK reports the route, the tab keeps it in the store and starts on it; `open_app` takes a
   `route`.

## Not in scope

- Routes in Studio's address bar, for links to an app's page.
- Moving existing apps to one entry.
- Pages for the plain starter.
- A Vite config an app can extend.
