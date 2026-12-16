"""`update_sprint` — a sprint changed: only the parts given. The plan open in its editor beside the chat is written into
the page for the team to save; another sprint is saved at once."""

from __future__ import annotations

from datetime import date
from typing import ClassVar

from pydantic import Field

from apps.sprints.services import SprintService, SprintTransitionError
from apps.sprints.services.actor import HumanActorRejected
from utils.uuid_text import UuidText

from studio.agent.tools.base import (
    Effect,
    Permissions,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.writing.support import PageWrite, SprintPlanPage
from studio.agent.tools.planning.support import AuditActor, SprintLookup, SprintPayload

__all__ = ['UpdateSprintTool']


class UpdateSprintTool(StudioTool):
    name: ClassVar[str] = 'update_sprint'
    description: ClassVar[str] = (
        'Changes a sprint: only the parts you give (its name, dates, goal and brief), the others kept. The sprint plan '
        'open in its editor beside the chat is written into the page for the team to check and save; any other sprint, '
        'named by its id, is saved at once. A completed or archived sprint keeps its name, dates and goal.'
    )
    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_SPRINTS]
    #: Where on the plan each part lands, in the order the page reads.
    sections: ClassVar[dict[str, str]] = {
        'name': 'heading', 'start_date': 'heading', 'end_date': 'heading', 'goal': 'goal', 'brief': 'brief',
    }

    class Arguments(ToolArguments):
        sprint_id: str = Field(default='', description='The sprint to change, by its id; left out for the plan open beside the chat.')
        name: str | None = Field(default=None, max_length=200)
        start_date: date | None = Field(default=None, description='YYYY-MM-DD.')
        end_date: date | None = Field(default=None, description='YYYY-MM-DD, after the start.')
        goal: str | None = Field(
            default=None, description='One or two plain sentences: what the sprint delivers, and how the team knows it is done.',
        )
        brief: str | None = Field(
            default=None,
            description='Markdown, given whole: why this sprint, what is in and out of scope, and anything the team '
            'should know before they start.',
        )

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        parts = args.model_dump(mode='json', exclude_unset=True, exclude={'sprint_id'})
        if not parts:
            return ToolResult.refused('bad_arguments', 'Give the name, the dates, the goal or the brief to change.')
        if 'name' in parts and not (args.name or '').strip():
            return PageWrite.invalid('Give the sprint a name.')
        if 'goal' in parts and not (args.goal or '').strip():
            return PageWrite.invalid('Write the goal.')
        page = SprintPlanPage.open(ctx)
        if page is not None and (not args.sprint_id or UuidText.same(args.sprint_id, str(page.sprint.pk))):
            return self._out_of_order(args, page.sprint) or PageWrite.of(parts, self.sections, page.view)
        if not args.sprint_id:
            return ToolResult.refused('no_sprint', 'No sprint plan is open in its editor: name the sprint by its id.')
        sprint = SprintLookup.sprint_for(ctx, args.sprint_id)
        if sprint is None:
            return ToolResult.refused('sprint_not_found', 'No sprint with that id.')
        return self._out_of_order(args, sprint) or self._saved(ctx, args, sprint)

    @staticmethod
    def _out_of_order(args: Arguments, sprint) -> ToolResult | None:
        if (args.start_date or sprint.start_date) >= (args.end_date or sprint.end_date):
            return PageWrite.invalid('The sprint has to end after it starts.')
        return None

    @staticmethod
    def _saved(ctx: StudioContext, args: Arguments, sprint) -> ToolResult:
        actor, service = AuditActor.of(ctx), SprintService()
        details = {key: getattr(args, key) for key in ('name', 'goal', 'start_date', 'end_date') if key in args.model_fields_set}
        try:
            if details:
                sprint = service.update_sprint(actor=actor, sprint=sprint, **details)
            if 'brief' in args.model_fields_set:
                sprint = service.set_brief(actor=actor, sprint=sprint, brief=args.brief or '')
        except (SprintTransitionError, HumanActorRejected) as exc:
            return ToolResult.refused('invalid_transition', str(exc))
        return ToolResult.ok(sprint=SprintPayload.of(sprint))
