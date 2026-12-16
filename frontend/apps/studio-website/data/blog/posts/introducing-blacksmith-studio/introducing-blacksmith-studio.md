Think about the last feature your team shipped. The plan lived in an issue tracker. The discussion happened in a chat app. The code was written in an editor, with help from an AI chat that each engineer kept to themselves. The tests ran in CI, the preview lived on a separate hosting dashboard, the deploy went through another tool, and the security findings arrived later in yet another inbox. Somewhere between all of them, someone copied a link, pasted a description, or asked "where is this at?" in a thread.

Most teams work like this, and for a long time it was good enough. Each tool did its job, and people carried the work from one to the next.

## AI changed the speed, not the shape

AI arrived one tool at a time: an assistant in the editor, a chat in a browser tab, a bot in the tracker. Each one made a single step faster, and code that took hours now takes minutes. But the shape of the work stayed the same. The plan, the code, the review, the tests and the deploy still live in different places, and the context still has to be carried between them by hand.

That shows up in familiar ways:

- **The AI never sees the whole picture.** It knows what was pasted into the chat, not the sprint, the ticket, the notes or the logs.
- **Its work happens out of sight.** What it was asked, and what it changed, stays in one person's chat.
- **The hand-offs are still manual.** Someone still has to open the pull request, chase the review, set up a preview, run the deploy and triage the security report.

When writing code is fast, the slow part of software becomes everything around it. A team cannot work at the speed of AI while its work is spread across ten tools.

## One place for the whole team

Blacksmith Studio is an AI-native software development environment for teams. It brings planning, building, reviewing, testing, deploying and securing into one place, and puts an AI agent to work at every stage, alongside the people on the team. Each stage hands on to the next inside the studio, so the context travels with the work.

**Plan.** The agent writes the sprint with you: its goal, a short brief and its tickets in order. The sprint board shows every ticket with its person, so everyone can see who is on what.

<!-- figure:plan -->

**Build.** Hand the agent a ticket in a chat. Each chat has its own branch and its own machine, and you talk the work through while every command runs in front of you. A quick change needs no ticket: just ask.

<!-- figure:build -->

**Review.** The ticket shows what changed, file by file. Comment on a line and the agent fixes it. Request a review, and a second AI agent, the reviewer, reads the pull request and leaves its notes in GitHub.

<!-- figure:review -->

**Test.** Ask the agent for test cases, and it writes them from the ticket's change. You run them, and a case that fails keeps your note and screenshots for the agent to fix from.

**Preview.** Deploy the ticket's branch to its own environment and look at it inside the studio. Pick a part of the page, say what to change, and the agent fixes it.

**Merge.** The agent opens the pull request in your own GitHub when you ask. A person merges it once every check has passed. Nothing merges on its own.

**Deploy.** Link your own servers and give production, staging and feature branches an environment each. Deploy from a button or on every merge, and ask the agent when something needs changing.

**Secure.** The security center keeps scanning your code, packages, secrets and running environments, and puts every finding in one list. Hand a finding to the agent to fix.

<!-- figure:secure -->

Around all of it, each project opens on what changed since you last looked, what needs you today, the pull requests waiting and every environment. Connectors bring in the tools you already use, such as Linear, Sentry and Notion, so the agent can use them in the middle of a conversation.

## What changes for the team

- **Context is shared, not pasted.** People and the agent work from the same codebase, sprint, tickets, artifacts and logs, and what the agent writes down as an artifact is there for the next ticket.
- **The work is visible.** A ticket shows its change, its review notes and its test cases, so anyone can see what was done and where it stands.
- **People stay in charge.** People plan the work, own the tickets, review the changes and merge them. The agent does the building and the fixing, and writes the test cases.
- **Work moves side by side.** Every chat has its own branch and machine, so tickets move at the same time instead of waiting in a queue.

## Built to be trusted with real code

Handing a codebase to AI raises fair questions, and the studio is designed around them:

- **The agent holds no credentials.** Each chat's work runs in a container of its own, and every request leaves through a gate that adds the credential on the way out. [How AI agents work without holding your credentials](/blog/keys-never-reach-the-teammate) covers the details.
- **Your code stays in your GitHub.** The studio works on your repositories where they already live.
- **You choose the model.** The studio runs on DeepSeek, a low-cost model, or on Claude or OpenAI.

## Three ways to use it

- **In the cloud**, at app.theblacksmith.studio, open now.
- **Self-hosted**, on a server of your own, free at launch. [Running Blacksmith Studio on your own server](/blog/running-studio-on-your-own-server) explains what it will take.
- **Dedicated**, where we set it up for you on a server just for your team, for a monthly fee.

## A new way to work

Most of a team's tools were built for people passing work to each other. Once part of the team is AI, that model stops fitting. The team needs one place where planning, code, review and delivery connect, where an AI agent can do real work, and where people can see and steer all of it. That is the new way to work in a software team, and Blacksmith Studio is built for it.

## In short

- AI made single steps faster, but the work is still spread across many tools, with people carrying it between them.
- Blacksmith Studio brings planning, building, reviewing, testing, deploying and securing into one place.
- An AI agent works at every stage, and people plan, decide, review and merge.
- You can use it in the cloud today, and self-host it free at launch.

Thank you for taking the time to read.
