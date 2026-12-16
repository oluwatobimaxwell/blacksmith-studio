# Security center

**Status:** step 1 built for packages, secrets, configuration and live infrastructure (code rules and logs to come); the security center sweeps the project as a radar and shows real findings where they were found · **Builds on:** `docs/project-sandbox.md`
(where scans run), `docs/deploy-infrastructures.md` (the environments a live test targets)

A project's Security center keeps scanning its code, its packages and its running environments, puts every
finding in one list, and turns the ones that matter into fix tickets, optionally handed straight to an agent. It
answers the threats in the "AI Offensive Tools" summary: attackers now reach admin in hours, so findings have to be
found and fixed on a schedule, not in a yearly audit.

## Decisions

- **Off-the-shelf scanners, our own triage.** No single tool covers code, packages, secrets and running apps. We
  run several, each where it is best, and our teammate does what none of them does: drop false positives, explain
  each finding, write the ticket and assign it.
- **Only permissive licences.** Every scanner ships inside a product we sell, so copyleft-for-services (AGPL) and
  "internal use only" terms are out.

| Layer | Tool | Licence | Runs against |
|---|---|---|---|
| Code | Opengrep, with rules we write or whose licence allows it | LGPL-2.1 | The repository, in the sandbox |
| Dependencies and container images | OSV-Scanner | Apache-2.0 | Lockfiles and images, in the sandbox |
| Secrets | Gitleaks (Betterleaks when it ships) | MIT | The repository and its history, in the sandbox |
| Configuration (Dockerfiles, Compose, CI workflows, Kubernetes, Terraform) | KICS | Apache-2.0 | The repository, in the sandbox |
| Live infrastructure | Our own checks | Ours | What each deployed environment's servers report, and its variables |
| Known issues on a live app | Nuclei | MIT | A deploy or feature environment |
| Web flaws on a live app | ZAP | Apache-2.0 | A deploy or feature environment |
| AI pentest | Strix | Apache-2.0 | A deploy or feature environment |

- **Left out on purpose:** Semgrep's own rules (licence forbids use in a competing product or SaaS), CodeQL (free
  licence covers open-source code only), Shannon and TruffleHog (AGPL), Trivy (compromised in March 2026; revisit
  only if it is built from source and pinned).
- **Scanners are a supply-chain target.** Each is baked into our sandbox image at a pinned version and checksum,
  never pulled at run time, never "latest". Upgrades are a reviewed change to the image. Vulnerability databases
  come from a mirror we refresh, not from each scan.
- **Code scans need no network.** Opengrep, OSV-Scanner (against the mirrored database) and Gitleaks run offline in
  the project's sandbox, with the repository read-only.
- **Live tests only hit what the workspace owns.** Nuclei, ZAP and Strix target the project's own environments,
  never a URL typed in. They go through the environment's sign-in, with a test account the scan is given.
  Production is opt-in per project; feature and staging environments are the default.
- **AI pentests cost credits and have a cap.** Strix spends model tokens through the model gate like any agent run,
  billed as credits, with a monthly cap per project. The cheap scanners cost nothing beyond the sandbox.
- **Not gated by the plan.** Plans gate credits, previews and seats only; the AI pentest spends credits.
- **Who can change settings:** whoever can manage the project. Everyone on the project sees findings.

## Settings (per project)

| Setting | Default |
|---|---|
| Scan on every push to the default branch | On |
| Scheduled scans | Every night; or once a week, or never |
| Live scans (Nuclei, ZAP) | On, nightly, against the main environment |
| AI pentest (Strix) | Off; when on, weekly or on demand, with a monthly credit cap |
| Environments live tests may target | Feature and staging; production only when ticked |
| Write a fix ticket from | High and above |
| Assign new fix tickets to an agent | Off |
| Sign-in for live tests | A test account the owner provides, stored as a secret |

## How a scan runs

1. **Triggered** by the schedule, a push, or "Scan now". One scan per layer per project at a time; a second waits.
2. **Runs** each enabled tool in the project's sandbox (code layers) or against the chosen environment (live
   layers). Each tool writes SARIF or JSON.
3. **Normalises** every result into a `SecurityFinding`: severity, title, location (file and line, package and
   version, or URL), the rule, the tool, and a fingerprint (rule + location + a hash of the matched code).
4. **Merges** against existing findings by fingerprint. A finding seen again keeps its ticket and history; one no
   longer seen is marked fixed, with the scan that stopped seeing it.
5. **Triages**: the teammate reads each new finding with the code around it, marks it real or a false positive with
   a sentence why, and rewrites its description in plain words. A false positive is kept, muted, so it never
   returns as new.
6. **Acts**: a real finding at or above the threshold gets a fix ticket in the project's backlog (title, what is
   wrong, where, how to confirm the fix). With auto-assign on, the ticket goes to an agent, whose fix goes through
   the normal review and CI. The ticket links back to its finding, and a merged fix closes it once a rescan no
   longer sees it.

## Data

- `SecurityScan`: project, layer, trigger, status, started and ended, tool versions, the environment for live scans,
  credits spent.
- `SecurityFinding`: project, fingerprint (unique per project), severity, status (`open`, `muted`, `fixed`), title,
  plain description, location, tool and rule, first seen and last seen scans, triage verdict and reason, the fix
  ticket.
- `SecuritySettings`: one per project, the table above.

## Build order

1. **Code layers and the findings list.** Opengrep, OSV-Scanner and Gitleaks in the sandbox image; scans on push
   and nightly; `SecurityFinding` with fingerprints; the radar page and a findings list fed from it.
2. **Triage and fix tickets.** The teammate's verdicts, auto-tickets above the threshold, auto-assign, closing on a
   clean rescan.
3. **Live scans.** Nuclei and ZAP against environments, with the test account.
4. **AI pentest.** Strix with the credit cap, on demand first, then on a schedule.

## Step 1 as built

- **The scanner image** is `backend/services/security_scanner`: OSV-Scanner 2.7.1 and Gitleaks 8.30.1, each checked
  against its release's SHA-256 at build. The launcher starts it as the `scanner` role (`SECURITY_SCANNER_IMAGE`).
- **Each scan** (`SecurityScans`, `ScannerBox`) leases a sandbox row of its own, clones the default branch through the
  git gate under a grant with no branch (so nothing can be pushed), runs both tools, reads their reports back, and
  removes the container. Every command is ours; nothing the repository supplies runs.
- **The vulnerability databases** are copied nightly from OSV into our bucket (`OsvMirror`, 01:10). A scan fetches
  only the ecosystems the repository's lockfiles use, over the egress proxy, with signed addresses. npm's is 212 MB.
  A repository needing a database the mirror lacks keeps its package findings as they were.
- **Secrets** are read from the whole history, `--redact`ed by Gitleaks before the report leaves the sandbox; a finding
  keeps the file, line and commit, never the value.
- **Fingerprints:** a package finding is its lockfile, package and advisory (the version is left out, so an upgrade
  that is still vulnerable keeps its history); a secret is its commit, file and line.
- **Triggers:** a push to the default branch, the schedule (the nightly run at 02:30, each project's start spread over
  half an hour; a weekly project is scanned once its last scheduled scan is a week old), and Scan now. Both automatic
  triggers are set in the project's Security settings. One scan per project at a time. A scan that finds no machine
  free waits and asks again, for about two hours, before it fails.
- **The project map:** each scan keeps `SecurityScan.project_map` (`ProjectMap`), read off the files it listed: the
  top folders by size, each with its file count and its package and configuration files (Dockerfiles, compose, CI
  workflows, env files, settings), capped at 14 areas and 8 files each. Configuration is checked for secrets only.
- **The security center page** draws that map as a radar: the repository at the centre, an equal slice for each
  folder and one for the code's history (a secret in a file since removed lands there), each folder's files marked
  round its rim. Each open finding is pinned to its file, else its folder, else the history, each threat is a dot of its
  own, those at one place clustered together in its slice, nearer the centre the worse the worst of them is. The sweep turns fast while a scan
  runs and slowly between scans, driven by the scan status already pushed; there are no per-file progress events.
  Picking a slice or a blip narrows the threats beside the radar to it.
- **Configuration** is read by KICS 2.2.1, copied out of its official image pinned by digest (it ships no release
  binaries), offline and with its own secrets search off. Its notes, its Availability category and the Dockerfile
  healthcheck rule are left out, and so is anything under a vendored folder. A setting is the same finding from scan
  to scan by its file and the setting KICS points at, so a line that moves keeps its history.
- **Live infrastructure** is checked on every scan from what each served environment's servers last reported and from
  its variables, never from the repository (`LiveEnvironments`, `InfrastructureChecks`): a database, cache, queue or
  Docker API port published on every address, a privileged container, one that mounts Docker's socket, and a variable
  named like a credential that is not marked secret (it shows in deploy logs and settings). The runner (18) reports
  which address each port is bound to, whether a container is privileged and whether it mounts the socket. Each
  environment, with the services it runs, is on the project map, and gets its own slice on the radar.
- **Mute and fix tickets** (the first of step 2): an opened fix can be muted by whoever manages the project, once
  confirmed, with an optional note of why kept on it (`SecurityFinding.muted_note`), and stays muted when scans see it
  again (`FindingTriage`); it opens again from the Muted tab, its note cleared. Whoever may plan the
  sprints can write its fix ticket (`FixTickets`, `FixTicketText`): into the sprint running now, else the next one
  planned, saying what to change, where, what it clears and that it is done when a scan no longer finds it, with the
  priority of its worst finding, in the Security domain (`TaskDomain.SECURITY`, whose teammate is the security
  agent). Every finding the fix clears links to the ticket (`SecurityFinding.fix_task`), so
  its row shows the ticket and its drawer opens it rather than writing a second. Assigning it to a teammate and the
  teammate's triage are still to come.
- **To do: close a fix ticket on a clean rescan.** Decided, not built. When a scan leaves every finding linked to a
  ticket fixed (none open or muted):
  - a ticket nobody has started (To do or Draft) moves to Done, forced past its gates, with a completion note that a
    security scan of the default branch no longer finds it: the issue went away some other way;
  - a ticket already under way keeps its own flow (review, walkthrough, QA) and gets one comment from the security
    agent (Aleks, `AgentComments.post_on`) saying the scan is clean;
  - done or cancelled tickets are left alone.

  Run it after `FindingMerge` in `SecurityScans.run`, only for tickets with a finding fixed by that scan, so a
  ticket is told once. The status move goes through `TaskService.set_task_status(force=True)` with the project's
  owner and the security agent as the actor, as `WalkthroughExpiryService` releases tickets.
- **Logs are not checked yet:** runtime logs are kept only as their newest lines for 15 minutes. Checks such as repeated
  failed sign-ins or a secret printed to a log wait for the durable logs in `docs/observability-vector-victoria.md`.
- **Code rules:** Semgrep's rules and Opengrep's copy of them both forbid selling a service built on them. GitLab's
  `sast-rules/rules/lgpl` set is LGPL-3.0 and looks usable once each file's header is checked; its `gitlab` and
  `lgpl-cc` sets are not.

## The security teammate's chat

Fix tickets stay as they are. Beside them, whoever manages the project has a chat with the security teammate (Aleks)
on the right of the Security center, as Infrastructures has its DevOps chat.

- A project session of kind `security` (`ProjectSessionKind.SECURITY`), Aleks by default and kept, on a
  `security/<chat id>` branch.
- Aleks reads the findings with `security_findings` (open by default, worst first) and `read_security_finding`
  (`SecurityTools`, `AgentFindings`). It can mute findings with a reason (`mute_security_findings`, for whoever
  manages the project) and write a fix ticket into the backlog (`write_fix_ticket`, for whoever plans the sprints),
  each only once the developer agrees or asks. Either change is pushed to open pages (`findings_changed`).
- The brief: verify each finding against the code before fixing it; fix the real ones worst first with the smallest
  change, run the tests, type checks and build for what changed, then open a pull request and link it; for one that is
  not real here, change nothing and advise muting it with the reason. Secrets are never printed; the developer revokes
  and replaces them.
- Skills: `/triage-threats` (what to fix and what to mute, with reasons; no changes) and `/fix-threats` (verify, fix,
  check, open the pull request, advise muting the rest), with the run-tests, security-review and pull request skills.
- A threat in the list drags onto the chat (every picked one, when it is picked) and waits above the box as a chip;
  sending it asks `/fix-threats` for exactly those threats, by their findings' ids. Dragging brings the chat out.
- A finding still closes only when a scan of the default branch no longer sees it, after the merge.
- The panel opens on a plain chat with Aleks (no Claude Code) that reads, mutes and tickets the same findings and hands
  fixes to the Claude Code chat; see `docs/studio-panel.md`.

## Open questions

- Whether Opengrep starts with GitLab's LGPL rules, our own, or both.
- Whether "Scan now" is limited per day so a project cannot run the AI pentest past its cap in one afternoon.
