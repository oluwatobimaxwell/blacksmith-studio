"""The pull request conversation — the apprentice replied, and Lars
answers.

A different job from a review and deliberately a lighter one: no
findings, no round, no verdict. Somebody said something on a thread
and is owed an answer in the same register they wrote in.

  thread.py     Thread / ThreadComment — the conversation, renderable
  prompt.py     ReplyPrompt    — the voice, and the licence to go look
  responder.py  ThreadResponder — read, answer, post
"""

from .prompt import ReplyPrompt
from .responder import ReplyResponse, ThreadResponder
from .thread import Thread, ThreadComment

__all__ = [
    'ReplyPrompt',
    'ReplyResponse',
    'Thread',
    'ThreadComment',
    'ThreadResponder',
]
