"""Writing a ticket: the seam between the half that writes code and
the half that holds a credential.

  implementer.py   Implementer       — the order of a run
  workspace.py     RunWorkspace      — the two trees, cloned under the lock
  runner.py        AgentRunner       — whatever does the writing
  local_runner.py  LocalAgentRunner  — the agent, on this machine
  handoff.py       RunHandoff        — what comes back: a patch and prose
  patch.py         RunPatch          — the diff itself
  landing.py       PatchLanding      — apply, commit, push
  prompt.py        TurnPrompt        — what the teammate is told each turn
  result.py        ImplementPass     — how it ended

Nothing on the writing side is told a remote, a branch or a token. It
is handed a directory and gives back text. See
`docs/ephemeral-run-sandbox.md`.
"""

from .handoff import RunHandoff
from .implementer import Implementer
from .landing import PatchLanding
from .local_runner import LocalAgentRunner
from .patch import RunPatch
from .prompt import TurnPrompt, branch_for, branch_name_for
from .result import ImplementPass
from .runner import AgentRunner
from .session_unresponsive import SessionUnresponsive
from .target import RunTarget
from .workspace import BranchUnavailable, RunWorkspace

__all__ = [
    'RunTarget',
    'BranchUnavailable',
    'AgentRunner',
    'ImplementPass',
    'Implementer',
    'LocalAgentRunner',
    'PatchLanding',
    'RunHandoff',
    'RunPatch',
    'RunWorkspace',
    'SessionUnresponsive',
    'TurnPrompt',
    'branch_for',
    'branch_name_for',
]
