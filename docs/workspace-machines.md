# Workspace machines

A plan for sandboxes beyond what one server holds: a workspace adds launcher machines of its own, and only its
agents work on them. A machine comes one of two ways: Studio provides it and the workspace pays for it, or the
workspace brings a server of its own with its key and pays Studio nothing for it. "Add more" on the Sandboxes settings
page is where both start. Not built yet.

## How it works today

Every agent turn runs in a sandbox: a container of its own, with the chat's or ticket's branch checked out. Studio
does not start the containers itself. It asks the **launcher**, a small service holding the Docker socket on one
machine, at the single `AGENT_LAUNCHER_URL`.

How many sandboxes run at once is decided in two places, and a workspace gets the smaller:

| Limit | Set by | Covers |
|---|---|---|
| The launcher's | `MAX_SANDBOXES` on the launcher, or worked out from the machine's memory when unset | Every workspace on that machine |
| A workspace's | `WORKSPACE_MAX_SANDBOXES` on the backend (4 by default) | One workspace, across all its projects |

Left unset, the launcher takes 60% of the machine's memory (`SANDBOX_HEADROOM`) and gives each sandbox 2 CPUs and
4 GB (`SANDBOX_CPUS`, `SANDBOX_MEMORY_MB`): about one sandbox for every 7 GB.

| Memory on the launcher's machine | Sandboxes it runs |
|---|---|
| 16 GB | 2 |
| 32 GB | 4 |
| 64 GB | 9 |

A turn that finds no room waits, and starts when a sandbox is freed. Machines joined to a workspace under
Infrastructure run deploys and apps, not sandboxes, so today the only way to run more at once is a bigger machine for
the launcher. On a self-hosted server that is the owner's to give; on Studio it is not offered.

## What we want

- A workspace adds a machine from "Add more" and has more sandboxes at once straight away.
- The machine is the workspace's alone: no other workspace's agent runs on it, and none waits behind its turns.
- Two kinds of machine, side by side in the same list:
  - **Provided by Studio.** The workspace pays for it while it has it, and stops paying when it lets it go.
  - **Brought by the workspace.** A server of its own, running the launcher, added with its address and its key.
    Studio charges nothing for the machine; the workspace pays its own host.
- Self-hosters use the second kind to add machines to their own Studio.

## Bringing your own server

The same idea as bringing your own model key: the workspace supplies the resource, Studio drives it.

1. **Install.** The owner runs the launcher on their server: one install command, the same image Studio runs.
2. **Key.** The launcher makes a key of its own on first start and prints it. Nothing else may ask it for a sandbox.
3. **Add.** In Sandboxes, "Add more", then "Your own server": its address and its key. Studio checks it answers,
   reads how many sandboxes it holds, and lists it as one of the workspace's machines.
4. **Use.** From then on the workspace's turns go to it first.

What this asks of each side:

- **Studio keeps the key** encrypted, like a model key: shown once, never read back, replaced or removed by an
  admin. Removing it drains the machine first.
- **The launcher answers only to its key**, over HTTPS. A request without the key, or with one it has since replaced,
  is refused. Rotating the key is a launcher command, then pasting the new one into Studio.
- **The server has to reach Studio**, for the model gateway and the egress proxy its sandboxes use (see below). An
  install that cannot is refused when it is added, saying which address it could not reach.
- **The owner owns the server.** Studio does not patch or watch its operating system, but tells them when its
  launcher is out of date, as it does for Infrastructure machines today.
- **Their code runs on their hardware.** For a workspace that must keep code on its own machines, this is the way,
  and the page says so.

## What already helps

- **A sandbox's disk can move.** The launcher already copies a sandbox's disk to the storage bucket and back, so a
  sandbox put to sleep on one machine can wake on another.
- **Machines already join a workspace.** Infrastructure has join tokens, an agent on each machine, presence, resource
  readings and version updates. A launcher machine can join the same way and run the launcher instead of deploys.
- **Billing has a place.** Credits and budgets exist, and a machine is a clear thing to charge for, by the hour or the
  month.
- **Isolation is a feature.** Agents on a workspace's own machine share it with no one: no neighbour takes its memory,
  and its work is on hardware only it uses.

## What has to change

1. **A list of launchers.** A launcher becomes a record: its address, its key (encrypted), whose it is (shared, or
   one workspace's), how it came (provided by Studio, or brought), its state and its limit. Today there is one, from
   settings. Everything else depends on this.
2. **Placing each sandbox.** A sandbox starting for a workspace goes to the workspace's own machines first, then to
   the shared launcher where its plan allows. Its record keeps which launcher it is on, so stopping, freeing and
   suspending it go to that one.
3. **A workspace's limit is a sum.** Its own machines' room added up, plus its shared allowance. Turns wait per
   workspace. The Sandboxes page's count, its machines and its "Add more" follow from this.
4. **Reaching Studio from each machine.** A sandbox calls Studio's model gateway and goes out through the egress proxy.
   A machine elsewhere needs both, over an authenticated link rather than the local Docker network.
5. **The sandbox image on each machine.** The agent's image is large. A new machine pulls it before it is marked
   ready, or the first turn on it waits minutes.
6. **When a machine dies.** Its running turns end saying why. Its sleeping sandboxes can wake elsewhere from the
   bucket. New turns go to the shared launcher or wait, and the page says which.
7. **Letting a machine go.** It is drained first: its sandboxes go to sleep to the bucket and no new one starts on it.
   Then billing stops, for one Studio provided, and it is removed.
8. **A launcher that holds a key of its own.** Today every launcher answers to one `LAUNCHER_TOKEN` set by the
   operator. A brought one makes its own key, rotates it, and serves HTTPS.

## Order

1. **Launchers as records, and placing sandboxes.** Today's launcher becomes the one shared record. Nothing changes
   for anyone, but nothing assumes a single launcher any more.
2. **Bring your own server.** An owner installs the launcher on a server of theirs and adds it with its address and
   key. No billing. This is also how self-hosters add machines, and where the design is tested for real.
3. **Machines Studio provides.** "Add more" starts a machine at a cloud provider, sets it up, bills for it, and
   removes it when it is let go.

## Open questions

- Does a workspace with machines of its own keep a shared allowance too, or use only its own?
- Can a brought server be shared by several workspaces of the same owner, or is it always one workspace's?
- Is a brought server's sandbox use free on Studio, or still counted against the plan (its model use is billed either
  way, unless the workspace brings its model key too)?
- What does a workspace pay: a price per machine size, or the provider's cost with a margin?
- Which cloud provider or providers does Studio start machines on, and in which regions?
- What happens to a workspace's machines when its credits run out: drained at once, or after a grace period?
