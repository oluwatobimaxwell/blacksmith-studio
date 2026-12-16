"""The Claude Code agent, run over a directory.

  client.py        ClaudeCode — ask / ask_json / watch / find
  transport.py     SidecarTransport — the HTTP hop, and the wire format
  model_access.py  ModelAccess — how an agent with no credential reaches the model
  prompts/         what we actually say, one case per module

Deliberately knows nothing about GitHub, pull requests or tasks. It is
handed a path and a prompt.
"""

from .client import ClaudeCode
from .inbox import SessionInbox
from .inbox_answer import InboxAnswer
from .inbox_message import InboxMessage
from .sent_file import SentFile
from .model_access import ModelAccess, ModelLease
from .transport import SidecarTransport

__all__ = ['ClaudeCode', 'InboxAnswer', 'InboxMessage', 'ModelAccess', 'ModelLease', 'SentFile', 'SessionInbox', 'SidecarTransport']
