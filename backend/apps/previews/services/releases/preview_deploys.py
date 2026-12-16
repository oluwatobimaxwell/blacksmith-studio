"""Asking for a release: by hand, again for an earlier one, or by a push; and stopping one."""

from __future__ import annotations

import logging

from django.db import transaction
from django.utils import timezone

from apps.billing.exceptions import BILLING_REFUSALS
from apps.projects.models import Project

from apps.previews.enums import IN_FLIGHT_RELEASE_STATES, PreviewState, ReleaseState, ReleaseTrigger
from apps.previews.models import PreviewEnvironment, PreviewRelease
from apps.previews.services.environments import (
    PreviewEligibility,
    PreviewEnvironments,
    PreviewHostname,
    PreviewLifecycle,
    PreviewPlan,
)
from apps.previews.services.errors import PreviewMissing, PreviewUnavailable
from apps.previews.services.messages import PreviewMessages
from apps.previews.services.preview_config import PreviewConfig
from apps.previews.services.source import PreviewSource, SourceCommit
from apps.previews.services.releases.in_flight_releases import InFlightReleases

logger = logging.getLogger(__name__)

__all__ = ['PreviewDeploys']


class PreviewDeploys:
    def __init__(self, config: PreviewConfig | None = None) -> None:
        self._config = config or PreviewConfig.load()
        self._eligibility = PreviewEligibility(self._config)

    def request(
        self, project: Project, *, trigger: str = ReleaseTrigger.MANUAL, user=None,
        commit: SourceCommit | None = None,
    ) -> PreviewRelease:
        """A release of `commit`, or of the default branch's head."""
        reason = self._eligibility.reason(project)
        if reason:
            raise PreviewUnavailable(reason)
        PreviewPlan.for_project(project).require(project)
        commit = commit or PreviewSource(project).head()
        held = PreviewEnvironment.objects.filter(project=project, held=True).first()
        if held is not None:
            # The plan allows it again and the sync hasn't noticed yet.
            PreviewLifecycle().hold(held, False)
        with transaction.atomic():
            environment = self.environment_for(project)
            release = PreviewRelease.objects.create(
                environment=environment, commit_sha=commit.sha, branch=commit.branch,
                commit_message=commit.title, commit_author=commit.author[:100],
                trigger=trigger, requested_by=user,
            )
            # Anything still in flight gives way, a stuck one included: its
            # next step sees it is finished and does nothing.
            environment.releases.filter(state__in=IN_FLIGHT_RELEASE_STATES).exclude(pk=release.pk).update(
                state=ReleaseState.SUPERSEDED, finished_at=timezone.now(),
            )
            if environment.state in (PreviewState.IDLE, PreviewState.FAILED):
                environment.state = PreviewState.DEPLOYING
                environment.save(update_fields=['state', 'updated_at'])
        self._dispatch(release)
        return release

    def redeploy(self, project: Project, release_id: str, *, user=None) -> PreviewRelease:
        """The same commit as an earlier release, built again."""
        earlier = PreviewRelease.objects.filter(environment__project=project, pk=release_id).first()
        if earlier is None:
            raise PreviewMissing()
        return self.request(project, user=user, commit=SourceCommit(
            sha=earlier.commit_sha, branch=earlier.branch,
            message=earlier.commit_message, author=earlier.commit_author,
        ))

    def stop(self, project: Project) -> int:
        """Stops whatever is in flight, such as a release stuck starting, so
        another can be tried. Its next step, if one ever runs, sees it is
        finished and does nothing. Returns how many were stopped."""
        environment = PreviewEnvironments.require(project)
        return InFlightReleases.fail(environment.releases.all(), PreviewMessages.STOPPED)

    def on_push(self, *, repo_full_name: str, ref: str, default_branch: str, commit: SourceCommit) -> list[PreviewRelease]:
        """Every project on this repository that already has a preview, with
        deploy-on-push left on, follows its pushes. Two workspaces can link
        the same repository."""
        if not (self._config.push_deploys and commit.sha and default_branch):
            return []
        if ref != f'refs/heads/{default_branch}':
            return []
        environments = PreviewEnvironment.objects.filter(
            project__repo_full_name__iexact=repo_full_name, auto_deploy=True,
        ).select_related('project')
        releases = []
        for environment in environments:
            try:
                releases.append(self.request(environment.project, trigger=ReleaseTrigger.PUSH, commit=commit))
            except (PreviewUnavailable, *BILLING_REFUSALS) as exc:
                logger.info('previews: push to %s not deployed for %s: %s', repo_full_name, environment.slug, exc)
        return releases

    @staticmethod
    def environment_for(project: Project) -> PreviewEnvironment:
        existing = PreviewEnvironments.find(project)
        if existing is not None:
            return existing
        return PreviewEnvironment.objects.create(project=project, slug=PreviewHostname().slug_for(project))

    @staticmethod
    def _dispatch(release: PreviewRelease) -> None:
        from apps.previews.tasks import start_release

        release_id = str(release.pk)
        transaction.on_commit(lambda: start_release.delay(release_id))
