---
name: triage-threats
description: Verify the project's open security findings and say which are real, which matter most, what fixing each takes, and which to mute and why.
---

Go through what the project's security scans found. Do not change anything yet.

1. Call `security_findings` for the open findings, then `read_security_finding` for each one worth a closer look.
2. Verify each against the code it points at: is the vulnerable package installed for production and its function reached, is the secret a live credential, can the setting be reached from outside?
3. Group the findings one change clears together, such as every advisory on one package in one lockfile.

Reply with two short lists:
- To fix, most urgent first: what each problem is in plain words, why it is real here, and what fixing it takes. Say which you would fix first.
- To mute: each finding that is not a problem here, with the reason, in a sentence or two, that would be kept on it.

Ask before fixing anything or muting anything. Mute with `mute_security_findings` only once the developer agrees.
