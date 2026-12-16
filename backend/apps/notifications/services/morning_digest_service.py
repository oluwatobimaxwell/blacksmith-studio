"""`MorningDigestService` — assembles one recipient's morning digest.

Replaces the four separate morning emails (team activity, unread DMs,
unread docs, and the overdue-sprint nudge that previously had no
notification at all) with a single `MORNING_DIGEST` send. The per-org
sections are built once by the caller and shared across recipients; the
per-user sections are built here.

Returns `None` when a recipient has nothing worth an email, so a quiet
day stays quiet rather than shipping an empty digest.
"""

from __future__ import annotations

from itertools import chain
from typing import Any

from apps.organizations.workspace import Workspace
from apps.sprints.services import DigestSectionService
from apps.standups.services import DigestBuilder

from apps.notifications.services.digest_prompt_service import DigestPromptService
from apps.notifications.services.dm_unread_service import DmUnreadService
from apps.notifications.services.doc_unread_service import DocUnreadService


class MorningDigestService:
    def __init__(self) -> None:
        self._digests = DigestBuilder()
        self._sprints = DigestSectionService()
        self._dms = DmUnreadService()
        self._docs = DocUnreadService()
        self._prompts = DigestPromptService()

    def org_sections(self, *, organization, summary_date) -> dict[str, Any]:
        """The parts every recipient in the org shares. Built once per
        org so a 20-person workspace doesn't run the same three
        queries 20 times."""
        team = self._digests.team_digest(
            organization=organization, summary_date=summary_date,
        )
        workspace = Workspace(organization)
        return {
            'date': team['date'],
            'org_id': team['org_id'],
            'org_name': team['org_name'],
            # Its links, on the app the workspace is used in.
            'site_url': workspace.app_url,
            'team_projects_url': workspace.team_projects_url(),
            'developer_count': team['developer_count'],
            'team_rows': team['rows'],
            'unclaimed_rows': self._sprints.unclaimed_rows(
                organization=organization,
            ),
            'unclaimed_total': self._sprints.unclaimed_total(
                organization=organization,
            ),
            'overdue_rows': self._sprints.overdue_rows(
                organization=organization,
            ),
        }

    def recipients_for(self, organization):
        """Every active human member of the org's active, set-up
        projects. Deduped — someone on three projects still gets one
        digest."""
        from apps.projects.models import Project, ProjectMembership
        from apps.users.models import CustomUser

        user_ids = (
            ProjectMembership.objects.active()
            .filter(project__in=Project.objects.live_for(organization))
            .values_list('user_id', flat=True)
        )
        return CustomUser.objects.filter(pk__in=user_ids, is_active=True)

    def context_for(
        self, *, user, organization, org_sections: dict[str, Any],
    ) -> dict[str, Any] | None:
        """Full render context for one recipient, or `None` when the
        digest would be empty for them."""
        context: dict[str, Any] = {
            **org_sections,
            'dm_rows': self._dms.rows_for(user),
            'doc_rows': self._docs.rows_for(user, organization=organization),
        }
        if not self._has_content(context):
            return None

        context['primary_project_id'] = self._primary_project_id(
            context, str(user.pk),
        )
        context['ai_prompt'] = self._prompts.select(
            sections=context,
            workspace_id=str(organization.pk),
            recipient_id=str(user.pk),
        )
        return context

    # ── internals ────────────────────────────────────────────────────

    @staticmethod
    def _has_content(context: dict[str, Any]) -> bool:
        """A digest earns its send when at least one section has
        something in it. Overdue sprints and unclaimed work count —
        they are the reasons to open the app even on a quiet day."""
        return any((
            context.get('team_rows'),
            context.get('dm_rows'),
            context.get('doc_rows'),
            context.get('overdue_rows'),
            context.get('unclaimed_rows'),
        ))

    @staticmethod
    def _primary_project_id(context: dict[str, Any], user_id: str) -> str:
        """Best-effort project for CTAs that aren't row-specific.
        Prefers a project the recipient was actually active on."""
        mine = (
            row for row in context.get('team_rows') or []
            if row.get('developer_id') == user_id
        )
        rest = chain.from_iterable(
            context.get(key) or []
            for key in ('overdue_rows', 'unclaimed_rows', 'doc_rows')
        )
        return next(
            (
                str(row['project_id'])
                for row in chain(mine, rest) if row.get('project_id')
            ),
            '',
        )
