# Referencing values in environment variables

An environment variable's value can refer to the environment it deploys to, and to other variables. Write the
reference once, and every environment, and every branch of a feature environment, fills in its own value when it
deploys.

```
API_URL=http://localhost:{env.configs.services.api.port}
SITE_URL={env.configs.services.web.url}
AUTH_HEADER=Bearer {env.variables.API_TOKEN}
```

When the environment deploys, Blacksmith Experience replaces each reference with what it names, and the server
receives plain values: `API_URL=http://localhost:8001`.

This applies to the variables your Compose services read: those set in Infrastructures, on an environment's
Variables page, shared or its own.

## How a reference is written

- A reference sits between braces and starts with `env.`: `{env.variables.API_TOKEN}`.
- It can sit anywhere in a value, as often as you need: `{env.configs.services.api.host}:{env.configs.services.api.port}`.
- Only text that starts with `{env.` is a reference. Other braces are kept as written, so a JSON value such as
  `{"retries": 3}` needs nothing special.
- To write a literal `{env.` without it being a reference, double the brace: `{{env.example}` is written as
  `{env.example}`.

## Referencing other variables

```
{env.variables.NAME}
```

Gives the value of the variable `NAME` that the same environment gets.

- **Any layer counts.** `NAME` can be shared by every environment, or the environment's own. If both set it, the
  environment's own wins, as it does everywhere else.
- **References are followed.** If `NAME` itself refers to something, that is resolved first.
- **Names are written as variables are:** capital letters, digits and underscores, not starting with a digit.

```
API_HOST={env.configs.services.api.host}
API_URL=https://{env.variables.API_HOST}/v1
WEBHOOK_URL={env.variables.API_URL}/webhooks
```

## Referencing the environment's configuration

### The environment itself

| Reference | Gives | Example |
|---|---|---|
| `{env.configs.name}` | The environment's label: its part of the address, and its Compose project's name on the server | `shop-3f9a` |
| `{env.configs.kind}` | Its kind: `production`, `staging`, `feature` or `other` | `staging` |
| `{env.configs.branch}` | The branch being deployed | `main`, `feat/payments` |

### A service of its Compose file

```
{env.configs.services.<service>.<field>}
```

`<service>` is the service's name as your Compose file writes it.

| Field | Gives | Example | Needs |
|---|---|---|---|
| `url` | The service's public address, over HTTPS | `https://shop-3f9a.box.example.dev` | The service named among the web services in Settings |
| `host` | That address without `https://` | `shop-3f9a.box.example.dev` | The same |
| `port` | The port the service opens on the server: the one given to it when its ports are Automatic, else the one set in Settings, under Configuration, else the Compose file's | `8001` | Automatic ports, a port set in Settings, or a `ports:` entry in the Compose file |
| `target_port` | The port it listens on inside its container | `8000` | Its web port set in Settings, or an `expose` or `ports` entry in the Compose file (a web port left Automatic is the file's) |
| `internal_url` | Its address from another service of the same environment | `http://api:8000` | Its port, as for `target_port` |

**Which to use:**

- From a **browser**, or anything outside the server, use `url` or `host`. That is the address people visit.
- From **another service** of the same environment, use `internal_url`. Services reach each other by name inside
  the environment, without leaving the server.
- `port` is for something on the server itself that needs the port a service opens there. With the service's
  ports set to **Automatic** in Settings, each environment and each branch gets its own, and `port` gives that one;
  the Variables page shows `<given at deploy>` until the first deploy.

**Web services and addresses.** Only the services named in Settings, under Configuration, receive web traffic and
have an address. The first one is served at the environment's own address, and each other at the environment's
address with its name added: `shop-3f9a-api.box.example.dev`. A service not named there has no `url` or `host`.

**Example:**

```yaml
# compose.yml
services:
  web:
    build: ./web
  api:
    build: ./api
    expose: ["8000"]
    ports: ["8001:8000"]
```

With `web` named as a web service on port `3000`, staging resolves:

| Variable | Written | Deployed as |
|---|---|---|
| `SITE_URL` | `{env.configs.services.web.url}` | `https://shop-3f9a.box.example.dev` |
| `API_INTERNAL` | `{env.configs.services.api.internal_url}` | `http://api:8000` |
| `API_LOCAL` | `http://localhost:{env.configs.services.api.port}` | `http://localhost:8001` |
| `RELEASE` | `{env.configs.name}-{env.configs.branch}` | `shop-3f9a-main` |

## Feature environments

Every branch of a feature environment shares its variables, and each branch fills in its own values when it
deploys: its own address, its own label, its own branch name.

On the feature environment's Variables page, what depends on the branch shows as `<branch>`:

```
SITE_URL={env.configs.services.web.url}
→ https://<branch>.box.example.dev
```

A branch called `feat/payments` deploys it as its own address.

## Secrets

- A secret stays secret when another variable uses it. `AUTH_HEADER=Bearer {env.variables.API_TOKEN}` holds the
  token's text, and the deploy log hides that text wherever it appears.
- What a value that uses a secret resolves to is never shown, on the Variables page or anywhere else.

## Seeing what a value resolves to

On an environment's Variables page in Infrastructures, each value with a reference shows what it resolves to,
under the value as written:

- **The resolved value**, hidden until you choose Show, as every value is.
- **"Uses a secret, so what it resolves to is never shown."** for a value that uses a secret.
- **Why it cannot be resolved**, in a sentence, for one that cannot.

A shared variable the environment overrides shows nothing resolved: it is not the value the environment gets.

## When something is wrong

**When you save the variable:**

| Message | What to do |
|---|---|
| `{env.…} names nothing a variable can refer to.` | Check the spelling against the lists above. Only those names and fields exist. |
| `"{env.…" is not a whole reference: close it with }, or write {{ for a brace.` | Close the reference with `}`, or double the opening brace if you meant a literal `{`. |
| `NAME cannot refer to itself.` | A variable's value never names the variable itself. Use another variable, or a plain value. |

**When the environment deploys**, nothing is sent to the server, and the deploy says why:

| Message | What to do |
|---|---|
| `X refers to NAME, which this environment does not set.` | Add `NAME`, shared or the environment's own, or fix the name. |
| `A and B refer to each other in a loop: A → B → A.` | Make one of them a plain value. |
| `<service> is not a service of compose.yml.` | Use a service name exactly as the Compose file writes it. |
| `<service> receives no web traffic, so it has no address.` | Name the service among the web services in Settings, under Configuration, or use `internal_url`. |
| `<service> opens no port on the server in compose.yml or its settings.` | Open a port for it in Settings or the Compose file, or use `internal_url` or `target_port`. |
| `compose.yml does not say the port <service> listens on.` | Add an `expose` or `ports` entry, or name the service and its port in Settings. |

## How it works

- References are resolved by Blacksmith Experience when the environment deploys, before anything reaches the
  server. The server only ever receives plain values.
- The Compose file is read, at the commit being deployed, only when a value refers to one of its services.
- Changing a variable takes effect on the environment's next deploy, as any variable change does.

## Writing one with help

On an environment's Variables page in Infrastructures, the value of a variable you add or change helps you write
references:

- **Type `@`** at the start of the value, or after a space or a mark (`localhost:@`), and a picker opens with a search.
  Type a few letters of what you want, `api.port` or `API_KEY`, and pick it with the arrows and Enter, or a click. It is
  written out in full: `{env.configs.services.api.port}`. An `@` inside a word, as in an email or `user:pass@host`, is
  left alone.
- **Type `{env.`** and the same picker opens, searching what you typed.
- **Insert a reference**, under the value, opens it without typing anything.
- **Escape** closes it and puts you back where you were typing.

As you type, the page also says what the server would say when you save: a reference that names nothing, or one that
is not closed. And it says which references name a service the Compose file does not have, or a variable this
environment does not set, so a deploy would refuse them.
