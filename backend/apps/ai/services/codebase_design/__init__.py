"""A view of the project's own interface, drawn from its checkout.

  result.py  DesignResult         — the sidecar's answer: schema and type
  thread.py  CodebaseDesignThread — the message the view grows into
  job.py     CodebaseDesignJob    — draw, validate, retry once, post
"""

from .job import CodebaseDesignJob
from .result import DesignResult
from .thread import CodebaseDesignThread

__all__ = ['CodebaseDesignJob', 'CodebaseDesignThread', 'DesignResult']
