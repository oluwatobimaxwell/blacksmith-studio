---
name: check-services
description: Check that the deployed services are up, and read their logs for errors.
---

Check the services of the environment that is live. Do not change anything.

1. Call `deployments` to see which deploy is live and its services.
2. Read each service's recent logs with `runtime_logs`.

Reply with each service in a line: running or not, and any errors or warnings worth acting on, quoted. End with what to do first, if anything.
