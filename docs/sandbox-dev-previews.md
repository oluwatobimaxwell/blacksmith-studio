# Sandbox dev previews: the app the agent runs in its sandbox, shown in Previews

**Status:** planned, not built · **Builds on:** [sandbox substrate](sandbox-substrate.md) (boxes, suspend and resume),
[preview fixer](preview-fixer.md) (Previews tab, framing) · **Beside:** [dev environments](dev-environments.md)

A chat's sandbox can already install and run the project. A sandbox dev preview lets the people in the chat see that
running app in the Previews tab, live, with hot reload. No push, no deploy.

## Decisions

### 1. What it is

- **One box, its dev servers.** A dev preview is a port of a dev server running in the chat's own sandbox. A box can
  show more than one (the web app on 5173 and the API on 8000, say).
- **Codebase chats and ticket studios,** wherever a run has a box.
- **Not a deploy.** Feature environments stay what they are: the branch, built and deployed. `/fix-preview` keeps
  working on those and never starts a dev server.
- **Never production data or servers.** It runs in our sandbox, on its own empty database.

### 2. Who starts it

- **The agent, with a tool:** `start_dev_server(command, port, label)`. The launcher runs the command as a process of
  the box, not of the agent, so it keeps running after the agent's turn ends. `stop_dev_server(port)` stops it.
- **The session keeps each one** as a row: box, port, label, command, state (`starting`, `up`, `down`, `asleep`).
  It is `up` once the port answers.
- **A skill, `/dev-preview`,** sets the project up and starts its dev servers: install, migrate, seed if the project has
  a seed command, then start. Plain words to the developer, as `/fix-preview` writes.
- **The person can stop it** from the Previews tab.

### 3. Reaching it

- **One address per port:** `<port>-<box>.<DEV_PREVIEW_DOMAIN>`, where `<box>` is a short random id that names no
  project or person.
- **A router on the sandbox node** joins the sandbox network and is the only way in. It routes only ports a session
  has registered, and passes websockets through for hot reload. Nothing on the box is published.
- **Its own domain,** never a subdomain of the studio's. The project's code runs in the browser there, and must not
  share cookies or a browser process with the studio.
- **Wildcard DNS and a wildcard certificate** for `*.DEV_PREVIEW_DOMAIN`.
- **The box's way out does not change:** the egress proxy and the git gate, as today.

### 4. Who may see it

- **Signed in, and allowed to see the chat.** The router asks the backend on each new visit (forward auth). The same
  rule decides who may read the chat.
- **Never public, never shared outside the workspace.** No share link in this version.
- **Signing in to the dev domain:** the studio gets a short-lived signed ticket from the backend and loads the frame
  with it. The dev domain swaps it for a `Partitioned`, `HttpOnly`, `Secure` cookie for that one address, valid for
  12 hours. A partitioned cookie works inside the studio's frame without third-party cookies.
- **Framed by the studio only:** the router sets `frame-ancestors` to the studio's origin on every answer.

### 5. Making the framework accept the address

- **The launcher sets the box's environment:** `BLACKSMITH_DEV_HOST` (the address) and
  `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS`.
- **The skill says, per framework,** what to set from them: bind to `0.0.0.0`, Vite's hot reload on port 443, Django's
  `ALLOWED_HOSTS` and `CSRF_TRUSTED_ORIGINS`, Next's `allowedDevOrigins`.
- **Set through the environment, not committed.** The agent never commits dev-host settings to the branch.

### 6. Data and secrets

- **Empty database.** The dev app starts with its own database in the box, filled only by the project's seed command.
- **No secrets in the box.** The project's preview variables are not given to it in this version. Features that need
  real keys do not work in a dev preview, and the Previews tab says so when the agent reports it.

### 7. Awake and asleep

- **A visit counts as activity.** The router reports visits, and a box visited in the last hour is not suspended.
- **Suspended as today otherwise:** after an hour with no run, edit or visit. Its dev servers stop with it.
- **Waking:** the Previews tab shows "Asleep" with a Wake button. Waking resumes the box, and the launcher starts its
  registered dev servers again, from their recorded commands.
- **Removed with the box:** when the box is discarded, its dev servers go too.

### 8. In the Previews tab

- **Two sources:** Development (the box) and Feature environment (the branch's deploy), as a switch at the top. It
  opens on Development when a dev server is up.
- **One tab per port** when there are several, by its label.
- **Starting, down and asleep** each say what is happening and what to do, in plain words.
- **Open in new tab** beside it.

## Costs

- **Box time.** A box is 2 CPUs and 4 GB, already held while the agent works. A dev preview keeps it up while it is
  looked at: about 4–10 cents an hour by our own estimate.
- **Capacity is the real limit.** A 64 GB node holds about 10–14 boxes. Previews kept open mean fewer chats at once
  before another node is needed.
- **Traffic:** a dev page loads many small files, a few MB to tens of MB a load. Inside a node's included traffic.

## Steps

1. **Dev servers in the box.** `start_dev_server` and `stop_dev_server` through the launcher, the session's rows, and
   restarting them on resume.
2. **Router and sign-in.** The router on the sandbox node, its routes from the backend, forward auth, the ticket swap,
   DNS and certificate.
3. **Previews tab.** The Development source, per-port tabs, states, Wake.
4. **Keep awake.** Visits reported to the reconciler.
5. **`/dev-preview` skill,** with the per-framework settings.

## Not in this version

- Dev servers on a linked server (that is [dev environments](dev-environments.md)).
- Preview variables or other secrets in the box.
- Links for people outside the workspace.
- Keeping a dev server's memory through suspend.

## Open questions

- Does box time kept awake by a preview count against the workspace's credits, and at what rate?
- A cap on dev previews awake at once per workspace, by plan?
- The dev domain's name.
