"""`DigestPromptService` — picks the one AI suggestion the morning
digest carries.

The digest offers a single contextual prompt, never a generic "chat
with your EM" banner: a suggestion earns its place by pointing at a
problem already visible in the same email. Signals are ranked so the
apprentice gets the most useful one, and a digest with nothing wrong in
it gets no prompt at all — prompting on a good day is an upsell, and
readers learn to discount the whole email.
"""

from __future__ import annotations

from typing import Any

from apps.ai.team_duties import TeamDuties, TeamDuty
from apps.ai.utils.agent_identity import duty_holder_name
from apps.notifications.utils.project_urls import ProjectUrls


class DigestPromptService:
    def select(
        self,
        *,
        sections: dict[str, Any],
        workspace_id: str,
        recipient_id: str,
    ) -> dict[str, str] | None:
        """Return `{text, cta_label, cta_url, agent_slug}` for the
        strongest signal, or `None` when nothing in the digest warrants
        one."""
        for build in self._candidates():
            candidate = build(sections, recipient_id)
            if candidate is None:
                continue
            project_id = candidate.pop('project_id')
            return {
                **candidate,
                'cta_url': ProjectUrls.for_id(project_id).teammate(
                    candidate['agent_slug'],
                ),
            }
        return None

    def _candidates(self):
        """Ranked strongest first. Every builder takes the same
        `(sections, recipient_id)` and returns a dict or `None`, so
        adding a signal is one entry here plus one method."""
        return (
            self._blocked_prompt,
            self._overdue_prompt,
            self._unclaimed_prompt,
            self._idle_prompt,
        )

    # ── candidates, strongest first ──────────────────────────────────

    @staticmethod
    def _blocked_prompt(sections, recipient_id):
        """The reader wrote down a blocker yesterday. This is the one
        suggestion that is unambiguously a service rather than a nudge,
        so it outranks everything else."""
        for row in sections.get('team_rows') or []:
            if row.get('developer_id') != recipient_id:
                continue
            blocked = (row.get('blocked') or '').strip()
            if not blocked:
                continue
            return {
                'project_id': row.get('project_id') or '',
                'agent_slug': TeamDuties.planner_slug(),
                'text': (
                    f'You logged a blocker yesterday: "{blocked}". '
                    f'{duty_holder_name(TeamDuty.PLAN_SPRINTS)} can work through it with you.'
                ),
                'cta_label': 'Talk it through',
            }
        return None

    @staticmethod
    def _overdue_prompt(sections, recipient_id):
        rows = sections.get('overdue_rows') or []
        if not rows:
            return None
        row = rows[0]
        return {
            'project_id': row.get('project_id') or '',
            'agent_slug': TeamDuties.planner_slug(),
            'text': (
                f'{row.get("sprint_code")} is {row.get("days_over")} day(s) '
                f'past its end date. {duty_holder_name(TeamDuty.PLAN_SPRINTS)} can re-plan what is left.'
            ),
            'cta_label': 'Re-plan the sprint',
        }

    @staticmethod
    def _unclaimed_prompt(sections, recipient_id):
        rows = sections.get('unclaimed_rows') or []
        if not rows:
            return None
        row = rows[0]
        return {
            'project_id': row.get('project_id') or '',
            'agent_slug': TeamDuties.slug_for(TeamDuty.UNBLOCK),
            'text': (
                f'Thinking of picking up "{row.get("title")}"? {duty_holder_name(TeamDuty.UNBLOCK)} can '
                f'break it down before you start.'
            ),
            'cta_label': 'Break it down',
        }

    @staticmethod
    def _idle_prompt(sections, recipient_id):
        """No row of their own in the roll-up means no tracked activity
        yesterday. Offered last and only when the digest is otherwise
        empty of problems."""
        rows = sections.get('team_rows') or []
        if any(row.get('developer_id') == recipient_id for row in rows):
            return None
        project_id = sections.get('primary_project_id') or ''
        if not project_id:
            return None
        return {
            'project_id': project_id,
            'agent_slug': TeamDuties.planner_slug(),
            'text': (
                f'Nothing tracked for you yesterday. {duty_holder_name(TeamDuty.PLAN_SPRINTS)} can help you '
                'find a starting point.'
            ),
            'cta_label': 'Find a starting point',
        }
