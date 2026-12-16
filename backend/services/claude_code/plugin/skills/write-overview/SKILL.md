---
name: write-overview
description: Write the project's overview doc from its code: what it is, who it is for, how it is built and how to run it.
---

Write the project's overview and save it on its Docs page.

Call `documents` first: if an overview exists, read it with `read_document` and improve it rather than adding another.

Read the README, the structure of the repository, its main models and its configuration. Then write, with `##` sections: what the project is and who it is for; what it does, feature by feature; how it is built (its parts, languages and frameworks, and how they talk to each other); how to run it locally; where to look next. Write only what the code shows; where something is not clear from it, say so and ask.

Save it with `write_document`, a one-line summary with it, and say what you wrote.
