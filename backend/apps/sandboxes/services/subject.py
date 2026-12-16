"""`SandboxSubject` — what a sandbox is being started for.

One object in, everything else resolved from it. A sandbox is always
for a project; it is *sometimes* also for a ticket, and the two are
not alternatives — a ticket's sandbox belongs to the ticket's project
and could never belong to another.

That is the whole reason this exists. Passing a project and a task
side by side let them disagree, and a container mounted on a different
project's tree is not a mistake that announces itself: it is a run
that quietly reads or writes the wrong repository. Resolving one from
the other makes the disagreement unrepresentable.

Both are real cases. An implementation run and its review are about a
ticket. A codebase question or a study is about a project and no
ticket at all, which is why `Sandbox.task` is nullable and why this
takes either.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Union

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.sprints.models import ProjectSession, Task

#: What a sandbox can be started for. Named once so the service and
#: this agree on it, and so a reader is told what "subject" means
#: without having to find the isinstance checks below.
Subject = Union['Project', 'Task', 'ProjectSession', 'SandboxSubject']

__all__ = ['SandboxSubject', 'Subject', 'kept_for']


def kept_for(task_id: object, session_id: object) -> dict[str, str | None]:
    """Who a sandbox is kept for, as a page keys its sandboxes: the ticket's id or the session's, as text."""
    return {
        'task_id': str(task_id) if task_id else None,
        'session_id': str(session_id) if session_id else None,
    }


@dataclass(frozen=True)
class SandboxSubject:
    project: 'Project'
    task: 'Task | None' = None
    #: A project session, for a chat about no ticket that is kept between messages like a ticket's.
    session: 'ProjectSession | None' = None

    @classmethod
    def of(cls, subject: 'Subject') -> 'SandboxSubject':
        """Read a subject off whatever the caller had.

        A `Task` brings its project with it; a `Project` is its own
        subject. Anything else is a caller mistake worth failing on
        loudly, because the alternative is a sandbox attached to
        nothing that the reconciler then cannot reason about.
        """
        if isinstance(subject, SandboxSubject):
            return subject

        # Lazy, so this app keeps no module-level dependency on
        # `apps.sprints` — the model already refers to it by string.
        from apps.projects.models import Project
        from apps.sprints.models import ProjectSession, Task

        if isinstance(subject, Task):
            return cls(project=subject.sprint.project, task=subject)
        if isinstance(subject, ProjectSession):
            return cls(project=subject.project, session=subject)
        if isinstance(subject, Project):
            return cls(project=subject, task=None)
        raise TypeError(
            f'a sandbox is for a project, a task or a project session, not {type(subject).__name__}',
        )

    def owner(self, prefix: str = '') -> dict[str, object] | None:
        """The filter for the sandboxes kept for this ticket or project session, or None for a project's own: those
        are not kept for anyone. `prefix` reaches them through a relation, such as `sandbox__`."""
        if self.task is not None:
            return {f'{prefix}task': self.task}
        if self.session is not None:
            return {f'{prefix}session': self.session}
        return None

    def ids(self) -> dict[str, str | None]:
        """Its ticket's and its session's ids as text, one of them None: what a page's sandboxes are keyed by."""
        return kept_for(getattr(self.task, 'pk', None), getattr(self.session, 'pk', None))

    @property
    def code(self) -> str:
        """The ticket's code, for a label somebody reads in
        `docker ps`. Empty when there is no ticket."""
        return getattr(self.task, 'code', '') or ''
