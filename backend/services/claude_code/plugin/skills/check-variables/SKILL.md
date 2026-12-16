---
name: check-variables
description: Compare the project's variables with what its services read, and list what is missing or unused.
---

Compare the environments' variables with what the code and the Compose file read. Do not change anything.

1. Call `variables` for what is set. A secret's value is hidden: never ask for it or print it.
2. Find what the services read: the Compose file's `environment` and `env_file`, settings files, and `os.environ` or `process.env` in the code.

Reply with what is missing in each environment, what is set but never read, and any value that looks wrong for where it is set, such as a local address in staging.
