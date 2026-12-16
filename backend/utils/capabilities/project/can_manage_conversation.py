"""Acting on a project conversation as a whole.

Its own slug rather than a reuse of `can_view_project`: the role set
happens to match today, but one is read-only visibility and this one
archives a room or destroys its transcript. Coupling them would mean a
future widening of read access silently handed out those powers.

Archiving and clearing share the capability because they are the same
kind of act — deciding the fate of a shared room rather than taking
part in it. Should they ever need to diverge, the payload keys already
name them separately (`can_archive`, `can_clear`), so only the mapping
moves.
"""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.project.base import ProjectCapability


@Capabilities.register
class CanManageConversation(ProjectCapability):
    slug = 'can_manage_conversation'
    description = (
        "Archive one of this project's channels, or delete every "
        'message and file in it.'
    )

    #: The seats that coach the apprentice, plus the project owner via
    #: `OWNER_ALLOWED`. Instructors are included because running a room
    #: is part of teaching in it, not org governance.
    ALLOWED_ORG_ROLES = frozenset({'owner', 'admin', 'instructor'})
    DENIED_REASON = (
        'Only the project owner or an org owner / admin / instructor '
        'can archive a channel or clear its history.'
    )
