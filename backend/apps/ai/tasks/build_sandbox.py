"""Celery wrapper for building a project's sandbox.

Routed to the `codebase` queue, which the codebase-explorer container
consumes — the only one with `/workspace` mounted writable.

Mechanical, and that is the point. This was `ai.codebase_study.run`: a
clone followed by an LLM pass that wrote a prose description of the
repository, with the description as the completion criterion. Setup
therefore could not finish until a model had finished writing, and it
cost 120 credits to say what the repository already says. Everything
that needs to know what is in the code now reads the code, in this
same checkout, at the moment it needs to.

Two directions through it, and one line decides which. An ordinary
project arrives with code and this clones it. A project following a
road map arrives with an empty repository, so the first commit is
written here — `blacksmith init` in the sidecar, pushed from this
container — and then cloned like any other. Still mechanical: no model
is involved either way.
"""

from __future__ import annotations

import logging

from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(
    name='ai.sandbox_build.run',
    queue='codebase',
    # A clone is fast, but it is a network call against a repository
    # we do not control. The soft limit raises inside the task so the
    # failure lands on the row the banner reads; the hard limit keeps
    # the queue honest if the soft handler is itself blocked.
    #
    # A road map's first build writes a scaffold before it clones,
    # which is an npm-shaped amount of work rather than a git-shaped
    # one. The planning jobs on this queue already run to 900.
    soft_time_limit=900,
    time_limit=960,
)
def run_sandbox_build(
    project_id: str, triggered_by_user_id: int | None = None,
) -> bool:
    """Clone or refresh the project's checkout. True when it is ready.

    False when the project vanished, when another job already holds the
    checkout, or when the repository could not be reached —
    `snapshot.failure_reason` carries the why.
    """
    from celery.exceptions import SoftTimeLimitExceeded

    from apps.projects.models import Project
    from apps.projects.services import SnapshotRecord
    from apps.projects.services.tech_stack import ProjectTechStack
    from apps.users.models import CustomUser
    from services.developer import ProjectSandboxDev, RepoUnavailable

    project = Project.objects.select_related('user').filter(
        pk=project_id,
    ).first()
    if project is None:
        logger.warning('sandbox build: project=%s vanished', project_id)
        return False

    actor = (
        CustomUser.objects.filter(pk=triggered_by_user_id).first()
        if triggered_by_user_id is not None else None
    )
    record = SnapshotRecord(project)

    if not _first_commit_written(project, record):
        return False

    try:
        dev = ProjectSandboxDev(project, user=actor)
        head_sha = dev.sync()
    except SoftTimeLimitExceeded:
        record.mark_failed('Building the sandbox timed out.')
        logger.warning('sandbox build: timed out for project=%s', project.id)
        return False
    except RepoUnavailable as exc:
        # The one exception here written to be read. `GithubManager`
        # promises a sentence, and logs the credential trail or the
        # git stderr behind it rather than handing either over.
        logger.warning(
            'sandbox build: could not reach the repository for '
            'project=%s — %s', project.id, exc,
        )
        record.mark_failed(str(exc))
        return False
    except Exception:
        # Anything else is ours rather than theirs, so the row gets a
        # sentence about us. Every exit writes a terminal status — the
        # row is what the banner and the setup step read, and a build
        # that dies silently leaves them saying "working" forever —
        # but a Python exception is not a status to put in front of
        # somebody, and a whole one went out under "that build didn't
        # finish" for as long as this caught everything the same way.
        logger.exception(
            'sandbox build: failed for project=%s', project.id,
        )
        record.mark_failed(
            'Something went wrong while we were building the sandbox. '
            'Try again, and tell us if it keeps happening.',
        )
        return False

    if not head_sha:
        # Another job holds the checkout and is making it current too.
        # Leaving the row alone is right: theirs will mark it ready.
        return False

    # Read after the sync rather than during it: a sync that lost
    # the lock returns early above, and there is no checkout of
    # ours to ask about in that case.
    record.mark_ready(
        head_sha=head_sha,
        branch=dev.head_branch(),
        tech_stack=ProjectTechStack.detect(dev.path),
    )
    return True


def _first_commit_written(project, record) -> bool:
    """True when there is something to clone.

    For a road map's first build this writes the scaffold and pushes
    it; for every other project it does nothing at all. A failure is
    written to the snapshot rather than raised, because the snapshot
    is what the setup panel reads — a build that dies silently leaves
    it saying "working" forever.
    """
    from apps.scaffolds.services import ScaffoldRunner

    outcome = ScaffoldRunner.run_if_pending(project)
    if outcome is None or outcome.ok:
        return True
    if outcome.is_busy:
        return False

    logger.warning(
        'sandbox build: could not write the first commit for project=%s '
        '— %s', project.id, outcome.reason,
    )
    # The reason is a slug for our logs, not a sentence for them.
    record.mark_failed(
        'We could not write the starter code into your repository. '
        'Try again.',
    )
    return False
