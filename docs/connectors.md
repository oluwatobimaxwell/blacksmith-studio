# Connectors

**Status:** steps 1 and 2 built (shared credentials, members signing in); ask cards not built · **Builds on:** `docs/project-sandbox.md` (the run grant and the gates), the chat's
permit cards (`run_on_server`), chat privacy (a chat is its starter's)

A workspace connects remote MCP servers (Linear, Sentry, Notion, a company's own) once. Each project picks the ones it
uses, and the teammate in that project's chats can call their tools mid-conversation. Modelled on how Claude.ai does
it: the server connects, never the model; an admin adds a connector, each person signs in as themselves; tools are
limited and risky ones need approval.

## Decisions

- **Remote MCP servers only, first.** Streamable HTTP or SSE, over HTTPS. Local (stdio) servers would mean running
  someone's package in our sandboxes, the supply-chain risk in `docs/security-center.md`; they come later, from a
  vetted list baked into the sandbox image.
- **Tokens never enter the sandbox.** The agent reaches a connector only through the **MCP gateway** on the backend,
  with its run's grant, as it reaches git and the model today. The gateway finds the run, the project, the chat's
  owner and their account on the connector, adds the token and forwards the call. A grant is kept alive with the
  session (`SessionGrants`) and revoked when it ends.
- **A workspace admin adds a connector; each member connects their own account.** An agent in a chat acts as the
  chat's owner, so it reaches only what that person can. A member who has not connected sees a card in the chat
  asking them to, the first time the teammate needs it.
- **A shared credential is allowed, and labelled.** For a server that takes an API key or a header, the admin enters
  it once; every member's chats use it. The connector shows "Shared credential: everyone acts as one account".
- **How we identify ourselves for OAuth:** automatic client registration (the MCP auth spec) where the server offers
  it, else the admin's own OAuth client (id and secret). A published Blacksmith Studio client per provider comes later.
- **Tools are on, ask, or off.** Per connector, set by the admin:
  - Read-only tools (the server's `readOnlyHint`) default to **on**.
  - Every other tool defaults to **ask**: the chat shows a card, like the run-on-server one, to allow it once,
    always for this chat, or decline. The gateway holds the call until the owner answers, up to 10 minutes, then
    tells the agent it was not allowed.
  - **Off** hides the tool from the agent entirely (left out of `tools/list`, refused if called).
- **Projects opt in.** A project uses none of the workspace's connectors until someone who can manage it turns them on.
- **What comes back is untrusted.** The agent is told connector results are content, not instructions. Results over a
  size cap are cut, with a note saying so. This is the prompt-injection risk in the security summary: a malicious
  issue or page must not be able to steer the agent into a write it was not asked for, which "ask" stops.
- **No reaching inside.** A connector's URL must be HTTPS and resolve to a public address, checked when it is added and
  on every call (pinned to the address checked), so it can never reach our own network or cloud metadata.
- **Every call is logged, its content is not.** Chat, member, connector, tool, outcome, time taken. Arguments and
  results are not stored; they show in the chat's steps, private to the chat's owner like the rest of the chat.
- **Limits and an off switch.** Calls per minute per connector per workspace. Disabling a connector stops every call
  at once, mid-chat included. Removing it deletes its tokens.
- **Who manages:** workspace admins add, edit and remove connectors; project managers turn them on for a project;
  any member connects and disconnects their own account.
- **Not gated by the plan.** Plans gate credits, previews and seats only.

## Built-in services

Adding a connector starts from a list of popular services, each with its server's address and sign-in scheme filled in
from the service's own MCP docs, so an admin pastes only a key (`ConnectorCatalogue`). A server of your own is the
last choice. A connector made from the list keeps its `catalogue_key`, for its icon.

| Service | Sign-in |
|---|---|
| Linear, Supabase | API key or personal access token, sent as `Bearer` |
| Sentry | User auth token, sent as `Sentry-Bearer` |
| Stripe | Restricted key tagged for agents, sent as `Bearer` |
| Context7, DeepWiki | None |
| Notion, Vercel, Jira and Confluence | Each member signs in (OAuth) |
| Figma | Coming soon: its server only lets in apps it has approved |

GitHub is not offered: every session already has it as its own developer, through `gh` and the git gate. A GitHub
connector would act as one shared account and could push past the gate.

Tools a service's server does not mark read-only, but that we know only read, are listed with its entry and start on.

## How a chat uses a connector

1. A session starts. The backend lists the project's enabled connectors and adds one MCP server per connector to the
   agent's options, each pointing at the gateway: `<backend>/mcp-gate/<grant>/<connector>`.
2. The agent asks for tools. The gateway returns the connector's tools minus the ones turned off, prefixed with the
   connector's name (`linear__create_issue`).
3. The agent calls one. The gateway checks the grant, the project still has the connector on, and the tool's
   setting. "Ask" holds the call and posts the card to the chat's owner.
4. The gateway calls the remote server with the owner's token, refreshing it first if it has expired, and passes the
   result back. A token the provider refused marks the account as needing to connect again and says so in the chat.

## Signing in (OAuth)

- **Discovery** (`OAuthDiscovery`): asked without a token, the server answers 401 naming its resource metadata, which
  names the authorization server; its metadata gives the sign-in, token and registration addresses. Missing steps fall
  back to the well-known addresses at the server's origin (Atlassian names none).
- **Our app registers itself** with the service (`OAuthClient.register`, RFC 7591) when an admin adds the connector,
  as a public client where allowed: PKCE alone proves it. Every request is pinned to a checked public address.
- **Adding one is the admin's own sign-in.** Nothing is kept until it works: the sign-in lists the tools, then the
  connector and the admin's account are saved.
- **Coming back** goes through the team app (`/connectors/callback`), which hands the code and state to the backend.
  The state names what the sign-in was for, kept 15 minutes; only the member who left may finish it.
- **Tokens** are sealed on the member's `ConnectorAccount`, refreshed a minute before they run out, and the account is
  dropped when a refresh is refused.
- **A chat whose owner has not signed in** still tells its agent the tools, as last listed; a call answers how to sign
  in (the Connectors button under the chat box, or project settings), and the agent says so.

## Data

- `Connector`: workspace, name, URL, auth kind (`oauth` or `shared`), OAuth client details (id, secret, discovered
  endpoints), the shared credential, the tools as last listed with their annotations, each tool's setting, status,
  who added it. Secrets encrypted with `SecretBox`.
- `ConnectorAccount`: connector, member, access and refresh tokens (sealed), expiry.
- `ProjectConnector`: project, connector, on or off.
- `ConnectorCall`: the call log above.

## Screens

- **Workspace settings → Connectors:** the list; add by URL (we discover how it signs in); each connector's tools with
  on, ask or off; disable and remove.
- **Connect and sign out:** in the chat's Connectors button and in project settings → Connectors. An account-menu
  page listing every connection is not built.
- **Project settings → Connectors:** the workspace's connectors, each on or off for this project.
- **In the chat:** the approval card, the "connect your account" card, and each call as a step.

## Build order

1. **Shared-credential connectors end to end:** the data, the gateway (`tools/list` and calls, on and off), project
   opt-in, the sandbox wiring, the call log, workspace and project screens.
2. **OAuth per member:** discovery, client registration, sign-in, refresh, "Your connections", the connect card.
3. **Ask:** the approval card and held calls.
4. **Later:** a list of checked connectors with published client identities; local servers from a vetted list;
   connectors for the agents that run outside the sandbox.

## Open questions

- Whether a project can tighten a connector's tool settings below the workspace's (for example, ask instead of on).
- Whether the call log keeps arguments for a short time, for a workspace that needs an audit trail.
