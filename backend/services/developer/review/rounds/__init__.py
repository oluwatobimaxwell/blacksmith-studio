"""The durable record of every pass over a pull request.

A round is what the reviewer said about one commit. It outlives the
GitHub review because two things read it that GitHub cannot answer:
the done gate, which will not let a task close on a change nobody
approved, and the apprentice's task page, which shows where the work
stands without sending them to another site.

  recorder.py  RoundRecorder — writes the round
  history.py   RoundHistory  — reads the last one, the gate's way
"""

from .history import RoundHistory
from .recorder import RoundRecorder

__all__ = ['RoundHistory', 'RoundRecorder']
