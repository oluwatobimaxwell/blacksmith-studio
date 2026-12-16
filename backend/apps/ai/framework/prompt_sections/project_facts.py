"""The facts an agent is told about the person's project."""

from __future__ import annotations

from utils.by_mode import ByMode
from utils.level_titles import LevelTitles

from apps.ai.framework.context import AgentContext

#: A training project carries the archetype the person trains as and
#: their level; on the job only the focus matters.
_SHOWN = ByMode(
    apprenticeship=('Archetype', 'Specialization', 'Level'),
    professional=('Specialization',),
)


def project_facts(ctx: AgentContext) -> list[tuple[str, str]]:
    """`(label, value)` pairs for `ctx.project`, which must be set.

    Archetype and focus are the member's own, from their membership, so
    two people on one project each get their own; the project's are the
    fallback."""
    from apps.projects.access import ProjectAccess

    archetype, specialization = ProjectAccess.training_identity_display(ctx.user, ctx.project)
    values = {'Archetype': archetype, 'Specialization': specialization, 'Level': f'L{ctx.project.level} ({LevelTitles.of(ctx.project.level)})'}
    return [(label, values[label]) for label in _SHOWN.of(ctx.mode)]
