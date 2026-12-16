"""Putting an environment to sleep, and noticing it woke."""

from __future__ import annotations

from apps.projects.models import Project

from apps.previews.enums import IN_FLIGHT_RELEASE_STATES, PreviewState
from apps.previews.models import PreviewEnvironment
from apps.previews.services.errors import PreviewDeployRunning, PreviewHostError, PreviewNotLive
from apps.previews.services.host import PreviewHostClient
from apps.previews.services.environments.preview_environments import PreviewEnvironments

__all__ = ['PreviewLifecycle']


class PreviewLifecycle:
    def __init__(self, host: PreviewHostClient | None = None) -> None:
        self._host = host or PreviewHostClient()

    def sleep(self, environment: PreviewEnvironment) -> None:
        """Refused while a release is on its way in: stopping the
        environment would stop that release too."""
        if environment.releases.filter(state__in=IN_FLIGHT_RELEASE_STATES).exists():
            raise PreviewDeployRunning()
        self._host.sleep(environment.ref)
        environment.mark_asleep()

    def hold(self, environment: PreviewEnvironment, held: bool) -> None:
        """Held, it sleeps and a visit can't wake it; released, a visit
        can again. A release on its way in is let finish: the next sync
        holds it."""
        if held and environment.releases.filter(state__in=IN_FLIGHT_RELEASE_STATES).exists():
            return
        self._host.hold(environment.ref, held)
        environment.held = held
        environment.save(update_fields=['held', 'updated_at'])
        if held and environment.state == PreviewState.LIVE:
            environment.mark_asleep()

    def notice_waking(self, environment: PreviewEnvironment) -> None:
        """A visit wakes an environment on the node without telling us."""
        if environment.held or environment.state != PreviewState.SLEEPING:
            return
        try:
            services = self._host.services(environment.ref)
        except PreviewHostError:
            return
        if any(one.get('role') == 'app' and one.get('state') == 'running' for one in services):
            environment.mark_awake()

    def sleep_project(self, project: Project) -> None:
        environment = PreviewEnvironments.find(project)
        if environment is None or environment.state != PreviewState.LIVE:
            raise PreviewNotLive()
        self.sleep(environment)
