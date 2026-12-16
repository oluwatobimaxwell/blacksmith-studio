"""`ProjectScaffoldService` — asking for starter code without a road map.

The one door into `ProjectScaffold`, for the same reason `BuildStarter`
is the one door into a build: the row means "write into this
repository on the next sandbox build", and a caller that wrote it
directly could ask for a shape the CLI has never heard of, or ask a
second time over a scaffold that already landed.

Nothing here talks to GitHub or to the CLI. Wanting starter code is a
decision; writing it takes minutes and happens where there is a panel
to watch it.
"""

from __future__ import annotations

import logging

from apps.scaffolds.models import ProjectScaffold
from apps.scaffolds.services.scaffold_not_available import ScaffoldNotAvailable
from apps.scaffolds.services.scaffold_records import ScaffoldRecords
from apps.scaffolds.services.scaffold_spec import ScaffoldSpec

logger = logging.getLogger(__name__)

__all__ = ['ProjectScaffoldService']


class ProjectScaffoldService:
    def request(
        self,
        *,
        project,
        project_type: str,
        backend_framework: str = '',
        frontend_framework: str = '',
    ) -> ProjectScaffold:
        """Ask for starter code in this project's repository.

        Idempotent: asking twice returns the first answer rather than
        queueing a second write. A project that already has one is a
        double-submitted form far more often than it is somebody
        changing their mind, and changing their mind after the CLI has
        run is a new repository, not a second scaffold.

        `backend_framework` is normalised rather than stored as given:
        a shape with no backend keeps it blank, so the row cannot claim
        a framework for a project that has no API in it.
        """
        self._require_shape(project_type)
        self._require_frameworks(backend_framework, frontend_framework)
        self._require_no_other_scaffold(project)

        backend = ScaffoldSpec.backend_for(project_type, backend_framework)
        frontend = ScaffoldSpec.frontend_for(project_type, frontend_framework)
        scaffold, created = ProjectScaffold.objects.get_or_create(
            project=project,
            defaults={
                'project_type': project_type,
                'backend_framework': backend,
                'frontend_framework': frontend,
            },
        )
        if created:
            logger.info(
                'scaffolds: project %s asked for a %s scaffold%s',
                project.pk, project_type,
                f' on {backend}' if backend else '',
            )
        return scaffold

    @staticmethod
    def _require_shape(project_type: str) -> None:
        if project_type not in ScaffoldSpec.PROJECT_TYPES:
            raise ScaffoldNotAvailable(
                f'{project_type or "That"} is not a shape the CLI can '
                'write. Choose fullstack, backend or frontend.',
            )

    @staticmethod
    def _require_frameworks(backend_framework: str, frontend_framework: str) -> None:
        """Blank is an answer: a frontend-only scaffold names no backend,
        and so does a caller happy with the CLI's own default. Anything
        else has to be a framework the CLI knows, because the one it
        does not know is a run that exits 1 twenty minutes later."""
        refusal = ScaffoldSpec.refusal(backend_framework, frontend_framework)
        if refusal:
            raise ScaffoldNotAvailable(refusal)

    @staticmethod
    def _require_no_other_scaffold(project) -> None:
        """A project something else writes starter code for, such as a
        road map, gets that one.

        Two scaffolds over one repository is two `blacksmith init`
        runs racing for the same first commit, and the loser's push is
        rejected — a confusing way to find out the request should
        never have been accepted.
        """
        record = ScaffoldRecords.of(project)
        if record is not None and not isinstance(record, ProjectScaffold):
            raise ScaffoldNotAvailable('This project gets starter code of its own.')
