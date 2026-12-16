"""What the preview page shows for a project, whether or not it has one."""

from __future__ import annotations

from apps.projects.models import Project

from apps.previews.enums import PreviewState
from apps.previews.models import PreviewEnvironment
from apps.previews.services.messages import PreviewMessages
from apps.previews.services.preview_config import PreviewConfig
from apps.previews.services.recipes import PreviewLink, RecipeResolver
from apps.previews.services.environments.preview_eligibility import PreviewEligibility
from apps.previews.services.environments.preview_environments import PreviewEnvironments
from apps.previews.services.environments.preview_lifecycle import PreviewLifecycle
from apps.previews.services.environments.preview_plan import PreviewPlan
from apps.previews.services.environments.preview_snapshot import PreviewSnapshot

__all__ = ['PreviewOverview']


class PreviewOverview:
    def __init__(self, config: PreviewConfig | None = None) -> None:
        self._config = config or PreviewConfig.load()

    def for_project(self, project: Project, *, can_manage: bool = False, can_see_billing: bool = False) -> PreviewSnapshot:
        """`can_see_billing`: whether the reader may be told why the plan
        stops a deploy. Anyone else is asked to see their administrator."""
        plan = PreviewPlan.for_project(project)
        environment = PreviewEnvironments.find(project)
        shared = {
            **self._block(project, plan, can_see_billing),
            'can_manage': can_manage,
            'idle_minutes': plan.idle_minutes,
            'size': plan.size,
        }
        if environment is None:
            return PreviewSnapshot(
                **shared, state=PreviewState.IDLE, url='', hostname='', links=[], branch='', auto_deploy=True,
                live_release=None, latest_release=None,
                last_deployed_at=None, database='postgres', database_bytes=0,
            )
        PreviewLifecycle().notice_waking(environment)
        latest = environment.releases.defer('build_log').first()
        return PreviewSnapshot(
            **shared,
            branch=latest.branch if latest else '',
            state=environment.state,
            url=environment.url if environment.live_release_id else '',
            hostname=environment.hostname,
            links=self._links(project, environment) if environment.live_release_id else [],
            auto_deploy=environment.auto_deploy,
            live_release=environment.live_release,
            latest_release=latest,
            last_deployed_at=environment.last_deployed_at,
            database=environment.database,
            database_bytes=environment.database_bytes,
        )

    def _block(self, project: Project, plan: PreviewPlan, can_see_billing: bool) -> dict:
        reason = PreviewEligibility(self._config).reason(project)
        if reason:
            return {'available': False, 'reason': reason, 'blocked_by': 'project', 'plan_block': ''}
        refusal = plan.deploy_refusal(project)
        if refusal is None:
            return {'available': True, 'reason': '', 'blocked_by': '', 'plan_block': ''}
        if not can_see_billing:
            return {
                'available': False, 'reason': PreviewMessages.ASK_ADMINISTRATOR,
                'blocked_by': 'plan', 'plan_block': 'restricted',
            }
        return {
            'available': False, 'reason': plan.describe(refusal),
            'blocked_by': 'plan', 'plan_block': plan.block_code(refusal),
        }

    @staticmethod
    def _links(project: Project, environment: PreviewEnvironment) -> list[PreviewLink]:
        recipe = RecipeResolver().for_project(project)
        return recipe.links(environment.url) if recipe else []
