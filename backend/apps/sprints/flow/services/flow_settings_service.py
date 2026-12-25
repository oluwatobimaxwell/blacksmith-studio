from __future__ import annotations

from django.db import transaction

from apps.projects.access import ProjectAccess
from apps.projects.models import Project
from apps.sprints.flow.services.flow_auto_pull import FlowAutoPull
from apps.sprints.flow.services.flow_board_live import FlowBoardLive
from apps.sprints.flow.services.flow_mode import FlowMode
from apps.sprints.models import FlowSettings


class FlowSettingsService:
    """A Flow project's own choices: a fixed number for a stage's limit, or none to work it out from the team, and
    automatic pulling. Anyone on the project reads them; somebody who manages its sprints changes them."""

    #: What may be changed.
    FIELDS: tuple[str, ...] = (
        'plan_limit',
        'specs_limit',
        'build_limit',
        'test_limit',
        'deploy_limit',
        'auto_pull',
        'advance_on_approval',
    )

    @staticmethod
    def of(project: Project) -> FlowSettings:
        """The project's settings, or the defaults while nobody has changed any."""
        return FlowSettings.objects.filter(project=project).first() or FlowSettings(project=project)

    @transaction.atomic
    def update(self, *, user, project: Project, **changes) -> FlowSettings:
        FlowMode.require(project)
        ProjectAccess.require_can_manage_sprints(user, project)
        settings, _ = FlowSettings.objects.select_for_update().get_or_create(project=project)
        fields = [name for name in self.FIELDS if name in changes and changes[name] != getattr(settings, name)]
        for name in fields:
            setattr(settings, name, changes[name])
        if fields:
            settings.save(update_fields=[*fields, 'updated_at'])
            transaction.on_commit(lambda: FlowBoardLive().publish(project))
            # Switched on, or a limit raised: Build may take more now.
            FlowAutoPull.after_change(project)
        return settings
