---
name: diagnose-deploy
description: Find out why the project's last deploy failed, and what would fix it.
---

Find out why the project's latest deploy failed. Do not change anything yet.

1. Call `deployments` to see the environments and their latest deploys.
2. Read the failed deploy's log with `deploy_log`, and the logs of any service that would not start with `runtime_logs`.
3. Read the Compose file and the Dockerfiles in the repository where the log points at them.

Reply with the cause in plain words, the lines of the log that show it, and the fix: a change to the repository, a variable to set, or something on the server. Ask before making it.
