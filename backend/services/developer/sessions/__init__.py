"""One Claude Code session per teammate per ticket, kept in object storage.

Every run a teammate does on a ticket carries on the same session, whatever
sandbox it lands in. Before a run the backend merges the transcript into one
object and hands the sandbox two signed URLs: one to read that object, one to
write this run's own piece. The sandbox then talks to the bucket directly,
and never holds a storage credential.
"""

from .agent_session import AgentSession
from .session_bucket import SessionBucket
from .transcript_access import TranscriptAccess
from .transcript_store import TranscriptStore

__all__ = ['AgentSession', 'SessionBucket', 'TranscriptAccess', 'TranscriptStore']
