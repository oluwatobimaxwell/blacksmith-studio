"""`FlowDraftReading` — each part Flow drafts on a ticket, in the order it is drafted, for its page."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.drafts import DraftRegistry
from apps.sprints.models import Task
from utils.display_name import display_name


class FlowDraftReading:
    def of(self, task: Task) -> list[dict]:
        rows = []
        for draft in DraftRegistry.all():
            approved_by = getattr(task, draft.approved_by_field)
            rows.append(
                {
                    'part': draft.part,
                    'stage': draft.stage,
                    'text': draft.text(task),
                    'approved_at': getattr(task, draft.approved_at_field),
                    'approved_by_name': display_name(approved_by) if approved_by else '',
                }
            )
        return rows
