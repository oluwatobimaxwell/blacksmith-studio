---
name: document-architecture
description: Document how the project is put together: its parts, how data moves between them, and why.
---

Document the project's architecture and save it on its Docs page.

Call `documents` and read any doc about the architecture first, to improve it rather than add another.

Read the repository: its services or apps, its models and how they relate, its API, its background jobs, its storage and anything it calls outside itself. Then write, with `##` sections: the parts and what each owns; the data and how it is stored; how a typical request moves through the parts; background work; what it depends on outside; the decisions the code shows and what they trade. Name the folders and files a reader should open. Draw nothing you cannot see in the code.

Save it with `write_document` and say what you wrote.
