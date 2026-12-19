"""`UsageScope` — typed bag of FKs describing where an LLM call ran.

Whoever is making the call (runner, router) fills in whatever they
know; the ledger writes whichever fields are set. Keeps the
`TokenLedger.record(...)` signature short and explicit without
needing six positional kwargs at every call site.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Any, Callable

if TYPE_CHECKING:
    from apps.organizations.models import Organization
    from apps.projects.models import Project
    from apps.studio_apps.models import AppInstallation, AppVersion
    from apps.users.models import CustomUser

    from apps.ai.models import AgentRun, Conversation, LLMUsage, Message


@dataclass(frozen=True)
class UsageScope:
    user: 'CustomUser | None' = None
    project: 'Project | None' = None
    conversation: 'Conversation | None' = None
    agent_run: 'AgentRun | None' = None
    message: 'Message | None' = None
    # Explicit payer. Usually left unset — the ledger derives it from
    # `project.organization`; set it when a call has no project but a
    # known billing org (e.g. academy-scoped work).
    organization: 'Organization | None' = None
    #: Told each row once it is recorded and charged, by a caller that
    #: keeps its own account of what its work cost.
    on_usage: 'Callable[[LLMUsage], None] | None' = None
    #: The ticket run the usage is for, kept where the usage is settled
    #: later by somebody else (the model gate's sweep), so its rows still
    #: land on that run.
    task_run_id: Any = None
    #: The installed app whose call it is, at the version it runs; none for a call no app made. Its app is read off it.
    app_installation: 'AppInstallation | None' = None
    app_version: 'AppVersion | None' = None
