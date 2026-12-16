An AI agent in Blacksmith Studio does real engineering work. It clones your repository, runs your tests, pushes a branch, opens a pull request and reads your Sentry issues. The usual way to allow that is to place a token for each service inside the agent's environment, where anything that compromises the agent can read it.

Blacksmith Studio takes the opposite approach. The agent holds no credentials at all. Every request it makes leaves through a gate, and the gate adds the credential on the way out, limited to what the work needs and valid only while it lasts.

## Each session runs in its own container

When an agent starts writing code, it is given a container of its own. Nothing from the host is mounted into it: no shared checkout, no files from other projects and no credentials. The agent clones the code and works on it there. After an hour with nothing to do the container is removed, and the files it left wait, with no credential among them, until the agent is needed again. [How those containers sleep and wake](/blog/agent-substrate-in-blacksmith-studio) has a post of its own.

The container sits on an internal network with exactly two routes out:

- **The git gate**, for your repository.
- **An egress proxy**, which allows only the hosts on its list, such as package registries, and logs every request.

<!-- figure:session -->

## Repository access goes through the git gate

The container never holds a GitHub token. It holds a **grant**: access to one repository, for at most two hours, revoked as soon as the work ends. The gate checks the grant, attaches the real token and forwards the request to GitHub.

The gate also inspects every push before GitHub sees it. The agent may push branches of its own for the work. A push to your default branch, to the branch its work will merge into, or to any branch you protect on GitHub is refused. So is a push that changes a tag, or that deletes a branch the agent did not push itself. Read-only work uses a separate grant that cannot push at all.

## Model access goes through the model gate

Calls to the AI model follow the same pattern. The model key stays on the studio's server and never enters the container. Each session receives its own grant to the model gate, which forwards each request, records the usage, and refuses further requests once the grant is closed.

## Connectors act with the user's own access

Connectors such as Linear, Sentry and Notion work the same way. When an agent calls one, the request goes through the studio, which attaches the stored key, or the signed-in person's own token, and forwards it. An agent working in your chat can reach only what you can reach.

<!-- figure:connector -->

Three further rules apply:

- A connector must be a public HTTPS address, so it can never be pointed at a service inside your own network.
- Every call is recorded in an audit log, without the data it carried.
- Turning a connector off stops the next call immediately, even partway through a chat.

## What this protects against

If anything inside an agent's container were compromised, it would find nothing worth taking: no GitHub token, no model key and no connector token. It could push working branches, which a person still has to review and merge, and use the studio's own tools the agent works with, for the remainder of its two-hour grant. Your main branch and every protected one stay out of reach.

| Component             | What it holds                                       |
| --------------------- | --------------------------------------------------- |
| The agent's container | Only grants, for one repository and quickly expired |
| The git gate          | The GitHub token                                    |
| The model gate        | The AI model key                                    |
| The studio's server   | Connector keys and each person's tokens             |

The result is a clear division of responsibility: the agent does the work, and the studio holds the keys.

Thank you for taking the time to read.
