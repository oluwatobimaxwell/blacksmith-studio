# Extending Studio

There are four ways to extend Studio, from no code to a product of your own.

## Connectors

Connectors plug remote MCP servers into a workspace, so the agent can use their tools. Studio lists common ones (Linear, Sentry, Stripe, Supabase, Context7, DeepWiki, Notion, Vercel, Jira and Confluence, Figma), and any other MCP server works by its address.

- **Sign-in:** none, one shared credential for the workspace, or each member signs in with their own account (OAuth).
- **Tools:** each of a connector's tools can be turned on or off, and a project chooses which connectors its agent may use.
- **Record:** every call the agent makes through a connector is kept, with what it asked and how it went.

The code is in [`backend/apps/connectors`](../backend/apps/connectors).

## Skills

The agent's slash commands, such as `/code-review`, `/fix-preview` and `/triage-threats`, are skills. A skill is a folder with one `SKILL.md`: a name, a one-line description, and plain instructions.

```markdown
---
name: explain
description: Explain the parts of the codebase the ticket touches and how they fit together.
---

Read the parts of the codebase this ticket touches. Do not change anything.
…
```

Add a folder to [`backend/services/claude_code/plugin/skills`](../backend/services/claude_code/plugin/skills) and rebuild the agent's image.

## Agent tools

The agent's tools live in [`backend/studio/agent/tools`](../backend/studio/agent/tools), one folder per capability: `planning`, `code`, `writing`, `knowledge`, `infrastructure`, `security`, `github` and `handoff`. A tool is one class. It registers itself when its folder loads, so nothing else needs to change.

```python
class ArchiveSprintTool(StudioTool):
    """Archives a sprint."""

    name: ClassVar[str] = 'archive_sprint'
    description: ClassVar[str] = 'Archive a sprint (any status). Reversible via `reopen_sprint`.'

    class Arguments(ToolArguments):
        sprint_id: str

    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_SPRINTS]

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        ...
```

- `effect` says whether the tool reads or changes things.
- `permissions` are what the person the agent works for must hold.
- `act` returns a `ToolResult`: `ok` with its data, or `refused` with a reason the agent can act on.

## A product on top of Studio

Studio's backend can carry another product's code without a fork:

- **Settings:** your settings module imports Studio's (`from config.settings import *`) and adds to it: more apps in `INSTALLED_APPS`, your own name and sender, your own defaults. Point `DJANGO_SETTINGS_MODULE` at it.
- **Image:** Studio's backend `Dockerfile` takes your code as an overlay at build time, laid over Studio's:

  ```bash
  docker build --build-context overlay=./your-backend \
    --build-arg DJANGO_SETTINGS_MODULE=yourproduct.settings \
    studio/backend
  ```

- **Frontend:** the shared packages take your brand from `BrandProvider` (name and logo) at your app's root, and screens like the maintenance notice take your contacts as props.
- **Apps:** `INSTANCE_APPS` names the apps an instance serves. A self-hosted Studio serves `team`.

Blacksmith Experience is built this way: Studio is a submodule, and Experience adds its own apps, settings and frontend on top.
