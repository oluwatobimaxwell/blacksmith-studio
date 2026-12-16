"""GitHub Celery tasks."""

from __future__ import annotations

import logging

from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(name='github.grant_project_repo_access', ignore_result=True)
def grant_project_repo_access(project_id: str, member_user_id: int) -> dict:
    """Add a project member as a collaborator on the project's repo.
    Fired when a member finishes onboarding. Idempotent; silently
    no-ops when a precondition (repo, GitHub connections) is missing —
    a later GitHub connect re-drives it."""
    from apps.projects.models import Project
    from apps.users.models import CustomUser

    from apps.github.services.repo_access_service import RepoAccessService

    project = (
        Project.objects.filter(pk=project_id).select_related('user').first()
    )
    member = CustomUser.objects.filter(pk=member_user_id).first()
    if project is None or member is None:
        return {'granted': False, 'reason': 'project_or_member_missing'}

    granted = RepoAccessService.grant(project=project, member=member)
    return {'granted': granted}


@shared_task(name='github.revoke_project_repo_access', ignore_result=True)
def revoke_project_repo_access(project_id: str, member_user_id: int) -> dict:
    """Remove a former project member from the project's repo. Fired
    when a project membership is soft-removed (per-project remove or
    org-level enrollment revoke). Idempotent; silently no-ops when a
    precondition (repo, GitHub connections) is missing."""
    from apps.projects.models import Project
    from apps.users.models import CustomUser

    from apps.github.services.repo_access_service import RepoAccessService

    project = (
        Project.objects.filter(pk=project_id).select_related('user').first()
    )
    member = CustomUser.objects.filter(pk=member_user_id).first()
    if project is None or member is None:
        return {'revoked': False, 'reason': 'project_or_member_missing'}

    revoked = RepoAccessService.revoke(project=project, member=member)
    return {'revoked': revoked}


@shared_task(name='github.grant_repo_access_for_user', ignore_result=True)
def grant_repo_access_for_user(user_id: int) -> dict:
    """Grant repo access across all of a user's active projects. Fired
    when the user connects GitHub, so projects they joined before
    connecting get linked up."""
    from apps.users.models import CustomUser

    from apps.github.services.repo_access_service import RepoAccessService

    user = CustomUser.objects.filter(pk=user_id).first()
    if user is None:
        return {'granted': 0, 'reason': 'user_missing'}
    return {'granted': RepoAccessService.grant_all_memberships(member=user)}


@shared_task(name='github.refresh_stale_pull_requests', ignore_result=True)
def refresh_stale_pull_requests() -> dict:
    """Re-read pull requests behind done tickets we have not confirmed
    lately, so a missed webhook cannot leave a standing "merge this"
    warning on work that already merged. Quiet: a healthy fleet writes
    nothing and tells nobody."""
    from apps.github.services.stale_pr_refresh import StalePrRefreshService

    return {'corrected': StalePrRefreshService().run()}


@shared_task(
    name='github.refresh_pull_request_checks', bind=True, ignore_result=True,
    max_retries=3, default_retry_delay=15,
)
def refresh_pull_request_checks(self, pull_request_id: str) -> None:
    """Read a pull request's state and checks from GitHub, and send them
    to its ticket. Asked again shortly while GitHub is still working out
    whether it can merge."""
    from apps.github.models import PullRequest
    from apps.github.services.pull_request_checks import PullRequestChecks

    pr = PullRequest.objects.select_related('project').filter(pk=pull_request_id).first()
    if pr is None:
        return
    unsettled = PullRequestChecks().refresh(pr)
    if (pr.task_id or pr.session_id) and self.request.retries == 0:
        from apps.sprints.utils.subject_ids import live_ids

        # A push moves the head commit, which carries no QA check until it is given one.
        publish_qa_status.delay(**live_ids(pr))
    if unsettled and self.request.retries < self.max_retries:
        raise self.retry()


@shared_task(name='github.publish_qa_status', ignore_result=True)
def publish_qa_status(task_id: str = '', session_id: str = '') -> None:
    """The ticket's or the project session's QA, reported on its pull request as the "Blacksmith QA" check."""
    from apps.sprints.utils.subject_ids import subject_by_id

    from apps.github.services.qa_commit_status import QaCommitStatus

    task = subject_by_id(task_id=task_id, session_id=session_id)
    if task is not None:
        QaCommitStatus().publish(task)



@shared_task(name='github.refresh_repo_visibility', ignore_result=True)
def refresh_repo_visibility() -> dict:
    """Ask GitHub, once a day per project, whether its repository is
    public, so profiles only link visitors to code they can open."""
    from apps.github.services.repo_visibility import RepoVisibilityService

    return {'checked': RepoVisibilityService().refresh_stale()}


@shared_task(name='github.refresh_repo_visibility_for_user', ignore_result=True)
def refresh_repo_visibility_for_user(user_id: int) -> dict:
    """The same question for one person's projects, straight away, for
    when they have just published their profile."""
    from apps.github.services.repo_visibility import RepoVisibilityService

    return {'checked': RepoVisibilityService().refresh_for_user(user_id)}
