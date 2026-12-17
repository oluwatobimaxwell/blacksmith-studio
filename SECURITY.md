# Security

## Reporting a problem

Email **info@theblacksmith.studio** with "Security" in the subject. Please don't open a public issue, pull request or
discussion for it.

Tell us what you found, how to reproduce it, and what someone could do with it. A proof of concept helps. If the report
holds secrets or personal data, say so and we will arrange a safer way to send them.

## What happens next

- We confirm we have your report within 3 working days.
- We tell you whether we can reproduce it, and how serious we think it is, within 10 working days.
- We fix it, publish a release, and then publish an advisory that credits you, unless you would rather not be named.

Please give us the time to ship a fix before you talk about the problem in public. We will keep you told how it is
going.

## Supported versions

Security fixes go into the latest release. A self-hosted instance gets them with `./upgrade.sh`.

## In scope

- This repository's code: the backend, the team app and the shared packages.
- The images the releases publish, and the self-hosted install in `infra/self-host`.

Problems in a dependency belong with that project, but tell us too if Studio is exposed by it.
