Most engineering teams route work by area of ownership: frontend changes go to the people who own the frontend, database changes to the people who own the schema. Blacksmith Studio applies the same practice to its AI agents. Every ticket in a sprint records its kind of work, such as frontend, backend, database or design, and that single field decides which agent builds it.

## Each kind of work has an owner

| Kind of work                             | Agent                          |
| ---------------------------------------- | ------------------------------ |
| Frontend                                 | Ravi, Senior Frontend Engineer |
| Backend and AI engineering               | Tunde, Senior Backend Engineer |
| Database                                 | Rosa, Senior Database Engineer |
| Design                                   | Mei, Product Designer          |
| DevOps                                   | Yusuf, Platform Engineer       |
| QA                                       | Farah, QA Engineer             |
| Security                                 | Aleks, Security Engineer       |
| Full-stack, mobile, ML and anything else | Maya, Tech Lead                |

Full-stack work goes to the Tech Lead rather than to either senior engineer, because it sits on the boundary between the two halves of the system and a Tech Lead is responsible for both. Mobile and ML work also goes to Maya, the team's technical generalist.

<!-- figure:people -->

## Advising is separate from building

Some agents answer questions about work they never build. Adaeze, the Engineering Manager, can discuss anything on the project but does not write code. When a ticket needs building, it is always assigned to an agent who can write it.

## The reviewer never builds

Lars, the Staff Engineer, reviews pull requests. A review is only meaningful when the reviewer is not the author, a principle known as separation of duties: whoever writes a change should never be the one who approves it. For that reason no kind of work is ever assigned to Lars, and AI engineering goes to Tunde instead.

<!-- figure:review -->

## Assignments can always be changed

The kind of work sets the starting assignment, not a fixed rule. Any ticket can be reassigned to another agent, and everyone on your team can work with any agent in a chat of their own.

<!-- figure:picker -->

## In short

- The kind of work on a ticket decides who builds it.
- Advisers, such as the Engineering Manager, never build.
- The reviewer never builds, so no change is approved by its author.
- Any assignment can be changed by the team.

Thank you for taking the time to read.
