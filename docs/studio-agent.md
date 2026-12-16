# The studio's agent and its tools

Blacksmith Studio (team app). Decided 2026-12-08. Blacksmith Experience agents keep their own agents and prompts, and
reuse the studio's tools.

## Decisions

- The studio has one agent of its own, shown as Agent: its own persona and prompt, written for teams. It answers the
  plain chat beside every page and runs the Claude Code studio session. Maya and the Experience agents stay in
  Experience.
- It lives at `backend/studio/agent/`, outside `apps`.
- Tools are grouped by capability, one folder each. The agent lists the capabilities it has, never single tools.
- A tool is one class that describes itself: name, words, arguments as a typed model (schema generated, arguments
  checked before it runs), who may use it, whether it reads, writes or waits, where it works (`Surface`: CHAT,
  a plain chat beside a page or later in the studio area; CODE, coding in the Claude Code session; or both), and what must be in place (project, ticket, repository, somewhere to deploy, pull request).
  Each capability has default needs; a tool declares its own only when they differ.
- Tools register themselves. Adding a tool is adding one file; no lists, routes or runner specs.
- Every tool implements `act` and marks it `@checked`: its parent's `act` runs first, up to `StudioTool.act`, which
  checks the needs and permissions. A refusal there is the answer; otherwise the tool's work gets the parent's answer
  as `found`. A shared base (the checkout, the open editor) adds its part the same way. A tool whose `act` is not
  `@checked` is refused when it is defined.
- Arguments are checked first. Then `StudioTool.act` checks what must be in place and every permission the tool
  lists (`permissions = [...]`, all must hold). Billing refusals are caught around the call. Every answer is a result:
  ok, refused, or waiting (asked again later, for deploys, proposals and variable changes).
- The plain chat and the studio session use the same registry. The session lists its tools from the backend when it
  starts and calls each by name through one endpoint under its git grant (`studio/agent/session`):
  `GET <token>/agent/tools`, `POST <token>/agent/tools/<name>`, and for a waiting answer a 202 whose `Location` is
  `<token>/agent/tools/<name>/waiting/<what>`, answered by the tool's `again`. The runner keeps only the names of the tools it draws as cards (`card_tools.py`);
  beside the tools, the grant still serves `gh` its GitHub token (`<token>/agent/github-token`).
- Tools call the app's services, never Experience tool classes, so the rules stay in one place.
- A tool both products use is written once, in `studio/agent/tools`. Experience bundles offer it through the bridge
  (`FrameworkTool.of(tool, channels=..., project_modes=...)`); where it may run (voice, directed projects) is the
  offering agent's call, passed there. Experience-only tools stay in `apps/teammates/agents` and may use studio helpers.
- The agent is called "agent" (`AgentSlug.AGENT`); existing rows are not migrated (no users yet).

## Layers

- `tools/base` imports only the standard library, pydantic and itself.
- Capability tools import the domain apps (`apps.sprints`, `apps.projects`, ...), never `apps.teammates.agents`. A tool that
  needs Experience knowledge gets it through the context (`StudioContext.agent_name`, `review_header`).
- `studio/agent/bridge` is the only place that touches the agent framework (`apps.ai.framework`).
- `apps/` never imports `studio`, except `apps/teammates/agents`. Domain logic the studio needs lives in the app
  (`CodebaseLocator` is in `apps/projects/services`).
- A test (`studio/agent/__tests__/tests_layers.py`) holds these.

## Layout

```
studio/agent/
  agent.py
  prompts/
  tools/
    base/            StudioTool, permission/, need/, ToolResult, registry, context
    (bridge/)        studio/agent/bridge: FrameworkTool, ChatContext, ToolRunner
    planning/        sprints, features, tasks, assign, status, blockers
    writing/         task, sprint plan and doc editors
    code/            tree, list, read, grep, ask the codebase
    github/          CI, pull requests, review, merge
    infrastructure/  environments, deploys, logs, variables, servers, previews, run on server
    security/        findings, mute, fix tickets
    knowledge/       docs, notes, comments, project activity, design notes, code notes, test cases, web pages
    handoff/         offer the studio, ask the developer
```

## Left out

Experience-only tools are not the studio agent's: performance records, curriculum and learning suggestions, sprint
ceremony notes (EM note, sprint focus), claim checking, canvases.

## Steps

1. Base: StudioTool, Permission, ToolResult, registry, context; the agent with its persona and prompt (built).
2. Capabilities: the plain chat's tools rebuilt as studio tools, Experience bundles pointed at them; team workspace
   chats answered by the studio agent. Planning, code, writing, GitHub, knowledge and handoff done (the writing prompts
   too, in `prompts/writing`).
3. Session: its tools rebuilt as studio tools; one list and one call endpoint; the runner reads them; old specs,
   routes and groups deleted; runner image rebuilt.
   - 3a (built): every session tool is a studio tool (security, infrastructure, the GitHub, checklist, review note and
     asking tools); the endpoint: the chat's security and environment tools through the bridge.
   - 3b (built): the runner lists and calls through the endpoint; it keeps only the names its events draw.
   - 3c (built): the old routes, views, tool groups, `ProjectWorkTools` and `CODE_SESSION_WORK` are gone.
4. (built) The team app's plain chat is with the studio agent (`PLAIN_CHAT_AGENT` is `agent`), so the Experience
   side drops what only that chat used: its `offer_studio`, the plain chat's doc readers (`PlainChatOffer`), the TL's
   project chat prompt, the writing guide in Experience prompts, and `start_code_session`'s plain chat exclusion.
