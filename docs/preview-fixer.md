# Fixing the preview with the agent

**Status:** built (steps 1–5) · **Builds on:** `docs/branch-deploys.md` (feature environments), the agent's deployment
tools (`apps/sandboxes/services/agent_tools/deployments/`), the frame check (`apps/projects/services/frame_check.py`)

When the Previews tab can't show the work, the agent fixes what stops it, deploys, watches the deploy through to the
end, and checks the site can be shown, in the chat, step by step.

## When the Previews tab can't show the work

1. **No site.** A ticket's branch has no feature environment yet; a chat has no test environment set.
2. **The deploy failed** or the environment's services won't start.
3. **The site refuses the frame:** it sends `X-Frame-Options` or a `frame-ancestors` that leaves the studio out.

Each of these screens gets one main action: **Fix with the agent**. It runs the `/fix-preview` skill in the chat beside
the page. The copied prompt and the header snippet stay, as the way to fix it by hand.

## Decisions

- **One skill, `/fix-preview`.** It works out which case applies and takes it to the end:
  - No site: ask first. When the project has an environment the branch can deploy to, the agent asks to deploy it
    there. When it has none, the agent offers to set one up.
  - Deploy failed: read the log (as `diagnose-deploy` does), fix the cause in the branch or the variables, push,
    deploy again.
  - Frame refused: change the app's server or framework config in the branch to allow the studio's origin, push,
    deploy again.
  - Infrastructure: when the cause is not in the branch, it looks at the servers themselves (below).
  - It stops after three failed deploys and says what it found.
- **The agent asks before the first deploy** of a branch, with a question card (Deploy / Not now). Deploying again
  after a fix it made in the same round does not ask again.
- **The agent sets up the environment, with your confirmation.** With none to deploy to, it offers to set one up and
  does all of it: which servers it runs on, the build and start settings read from the repository (kept on the
  feature environment alone, so staging and production never change), and the variables it needs. It shows the whole setup as one summary card
  (Confirm / Change) before saving any of it. A variable's value it can't know, such as a secret key, it asks you for.
- **Finding a server for feature environments.** With no server on the feature target, the agent looks at the
  project's other environments. It may propose one of their servers (staging or a test one) and uses it only once you
  confirm. It never uses a production server: only you can put a branch there yourself, in Infrastructures.
- **No server at all.** The agent says so and shows how to get one, as a card with three choices:
  - Google Cloud's free e2-micro, step by step;
  - AWS's free tier, step by step;
  - Blacksmith Studio: later, servers from a catalogue, bought right here. Until then the card says it is coming.

  Once a server exists, the card hands over to connecting it (the runner's connect link) and the agent carries on.
- **Changing an environment's settings or variables always asks first**, as a summary card of what changes.
- **It sees and diagnoses the infrastructure.** For the environment's servers it reads:
  - whether each is online and its runner up to date;
  - disk, memory and CPU;
  - the containers running, restarting or stopped;
  - the proxy's routes and certificates, and whether the address resolves to the server;
  - ports taken by something else.

  It reads freely. A fix on a server (freeing disk, restarting a container, updating the runner) is proposed as a
  card and runs only when you confirm it. What it can't fix from here, such as DNS at your registrar, it says
  plainly, with the record to add.
- **Only people who can deploy.** The tools refuse anyone who can't, in a sentence.
- **Feature environments only.** The agent never deploys staging or production. A codebase chat's branch gets a
  feature environment of its own, as a ticket's does.

## New agent tools

- `deploy_branch`: deploys the chat's branch to its feature environment. Returns the deployment id.
- `watch_deploy`: waits for a deployment to finish (up to 15 minutes) and returns its state, the failing step and the
  last lines of its log.
- `server_health`: for an environment's servers, whether each is online, its runner's version, disk, memory and CPU,
  its containers and their states, and the proxy's routes and certificates.
- `check_preview`: loads the site from the server and says whether it answers and whether it can be shown in the
  studio, with the header that refuses it.

The existing `environments`, `add_environment`, `change_environment`, `server`, `server_command`, `run_on_server`,
`deployments`, `deploy_log`,
`runtime_logs`, `variables` and `set_variable` tools do the rest. The ones that change something take a confirmation:
the agent proposes the change, the chat shows it as a card, and the change is saved only when you confirm it.

## In the chat

Every step is a card of its own, designed for it, not a plain step line: clear about what is happening, with one main
action where there is a choice. Cards share one frame (icon tile, title, a line of state, actions at the foot) so they
read as one family.

- Each of the new tools shows as a card in the turn:
  - **Deploying `feat/x`**, with its state kept live over the deploy channel, and a link to the log.
  - **Deployed** or **Failed at: build**, when it ends.
  - **Server health**: each server's state in a line, with what's wrong marked.
  - **Preview check**, which says whether the site can be shown, or which header refuses it.
  - **Set up the environment**: the proposed setup or change, with Confirm and Change, then what was saved.
  - **Use this server?**: another environment's server proposed for feature environments, with Use it / Not now.
  - **Get a server**: the three ways to get one, each opening its steps, and Connect a server once it exists.
- Edits, commits and pushes show as steps, as today.
- The Previews tab shows the site as soon as the deploy goes live: it already listens for deploys.

## Build order

1. Tools: `deploy_branch`, `watch_deploy`, `server_health`, `check_preview`, with permissions and tests.
2. Confirmation for the tools that change settings: proposed, shown, saved on Confirm.
3. The `/fix-preview` skill, with the setup flow.
4. Previews: **Fix with the agent** on the three screens; a codebase chat's Previews tab shows its branch's feature
   environment.
5. The tool cards in the chat.
