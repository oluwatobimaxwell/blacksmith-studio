# Custom domains for deploy environments

**Status:** planned, not built · **Builds on:** `docs/deploy-infrastructures.md` (the router, the main server, handover)

Today every web service of an environment is served at an address we make, `<label>.<server>.<MACHINE_DOMAIN>`,
over HTTPS. This lets a project owner connect their own domain to a web service, and remove it again.

## Decisions

- **Subdomains only, first.** `app.example.com`, `api.shop.example.com`. A root domain (`example.com`) is refused in
  a sentence saying to use a subdomain such as `www.example.com`. Root domains need an A record to one server's IP,
  which breaks when the main server is handed over; they come later.
- **Deploy environments only.** Previews keep their assigned address and their "not available yet" card.
- **A domain belongs to one web service of one environment.** Production's `web` can have `app.example.com` and
  `www.example.com`; staging can have `staging.example.com`. The generated address stays and keeps working.
- **A hostname is unique across Blacksmith Experience.** Adding one another project already holds is refused. This
  keeps one person from taking traffic meant for someone else's domain.
- **The user points it with a CNAME to the service's generated address.** The CNAME follows the wildcard record we
  keep, so the domain keeps working through a handover or a server that changes IP, with nothing for the user to do.
- **We check the DNS before we route.** Only a domain whose CNAME resolves to its service's generated address is
  sent to the router. A domain that isn't pointing yet would make Traefik keep asking Let's Encrypt for a certificate
  and failing, which can hit Let's Encrypt's rate limits.
- **Certificates come from what is there.** The router already gets a Let's Encrypt certificate for each host with
  the HTTP check. A routed custom domain gets its own the same way; there is no certificate code to write.
- **Adding or removing a domain redeploys the environment.** Router labels sit on the containers, so a change takes
  a deploy. When a domain becomes active, or an active one is removed, the environment's last deploy runs again.
  Applying routes without a redeploy is left out.
- **Who can manage:** whoever can manage the project (`ProjectAccess.can_manage_project`). Others see the list.
- **Not gated by the plan.** Plans gate credits, previews and seats only.

## States

| State | Meaning | What the screen shows |
|---|---|---|
| `pending` | Added, DNS not pointing at us yet. Checked again on a backoff for 48 hours. | The record to create, with copy buttons, and "Check now". |
| `active` | The CNAME is right; the domain is routed on the last deploy. | The link, and when it was checked. |
| `failed` | Stopped pointing at us, or 48 hours passed without it pointing. | What we found (no record, or a record pointing elsewhere) and "Check now". |

An active domain that stops pointing at us turns `failed` and is taken off the router on the next deploy. "Check now"
starts the checks again from the start.

## Backend

- **Model** `deployments.Domain`: `environment` (FK, cascade), `service` (the Compose service name), `hostname`
  (unique, lowercased), `state`, `checked_at`, `active_at`, `problem` (the sentence the screen shows).
- **One owner per rule:**
  - `DomainRules` checks a hostname: valid labels, a subdomain (at least three labels, from a public suffix
    list), not under `MACHINE_DOMAIN` or `PREVIEW_DOMAIN`, not held by another project.
  - `DomainCheck` resolves the CNAME and compares it with `MachineAddresses.host(...)` for the service.
  - `Domains` adds, removes and re-checks, and starts the redeploy.
- **Checks run in Celery**, one task for each domain on a backoff (1, 5, 15 minutes, then hourly), plus a daily sweep
  of active domains. A state change is published on the environment's deploy channel (realtime v2), never polled.
- **Routes carry several hosts.** In `compose_deploys._routes`, each route goes from `host` to `hosts`: the generated
  address first, then the service's active domains. `DeployRules.routes_problem` checks every host. `Deployment.addresses`
  lists them all.
- **API**, under the environment:
  - `GET domains/`: list
  - `POST domains/`: add `{hostname, service}`
  - `DELETE domains/<id>/`: remove
  - `POST domains/<id>/check/`: check now
- After the endpoints exist, regenerate the frontend client (see `reference_api_client_regen`).

## Runner

- `ComposeOverride` writes `Host(\`a\`) || Host(\`b\`)` from `hosts`. On Swarm, the same rule goes on the stack's labels.
- A runner that only knows `host` would drop the custom domains, so the backend sends `host` (the generated address)
  alongside `hosts` until every runner is updated. This needs a new runner image.

## Screen

A **Domains** tab on the environment page, beside Overview, Deployment, Server and the rest:

- One row for each domain: the hostname, the service, a state badge, and remove (with a confirmation).
- **Add domain:** the hostname and which web service (shown only when there is more than one). After adding, it
  shows the record to create: type `CNAME`, name, value, each with a copy button.
- A short note: if the domain is behind Cloudflare's proxy, set the record to "DNS only" until it turns active.
- The generated address is shown at the top, labelled as always available.

## Out of scope

- Root domains, and A records.
- Domains for previews.
- Wildcard custom domains (`*.example.com`).
- Redirects between domains (for example `www` to the root domain).
- Applying a domain without a redeploy.
- Letting the AI teammate add or remove domains.
