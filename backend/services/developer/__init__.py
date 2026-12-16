"""The project developer — how we talk to a project's codebase and to
Claude Code about it.

One package because the concerns only ever appear together: you cannot
review code you have not cloned, and you cannot clone without a
credential.

`ProjectSandboxDev` is the whole public surface. Everything else —
`GithubManager`, `ClaudeCode`, `CodeReviewer`, `SprintPlanner` — is
constructed inside it, so a caller cannot reach a reviewer without a
checkout, or a checkout without a credential.

`PlanPass`, `ProposalPass` and `RepoUnavailable` are the exceptions,
and only because a caller has to read what came back: a plan, a
checkout somebody else is using, or a reason it could not be done.
`RepoUnavailable` in particular is the only failure from in here whose
message is written to be shown to somebody; everything else it wraps
is logged and stays logged.

  developer.py  ProjectSandboxDev — the way in
  github/       git on disk, and the GitHub API
  claude_code/  the agent, over a directory
  review/       a task's PR, reviewed and published
  planning/     the next sprint, proposed and planned from the code

Nothing outside `github/` runs git or holds a token. Nothing inside
`claude_code/` knows what GitHub is.

Not a Django app: no models, no migrations, no place in
`INSTALLED_APPS`. The apps call it.
"""

from .developer import ProjectSandboxDev
from .github.manager import RepoUnavailable
from .planning import PlanPass, ProposalPass, SprintPlan, SprintProposal

__all__ = [
    'PlanPass',
    'ProjectSandboxDev',
    'ProposalPass',
    'RepoUnavailable',
    'SprintPlan',
    'SprintProposal',
]
