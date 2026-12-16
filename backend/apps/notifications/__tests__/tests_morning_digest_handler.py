"""`MorningDigestNotification` rendering — the copy the digest derives
from its context, and the layout invariants the redesign depends on."""

from __future__ import annotations

from django.test import TestCase

from apps.sprints.__tests__.factories import make_user

from apps.notifications.handlers import get_handler_class
from apps.notifications.models import NotificationReceipt

_ME = 'me-1'


def _context(**overrides) -> dict:
    base = {
        'date': '2026-07-27',
        'org_id': 'ws-1',
        'org_name': 'Atlas',
        'developer_count': 0,
        'primary_project_id': 'proj-1',
        'team_rows': [],
        'unclaimed_rows': [],
        'unclaimed_total': 0,
        'overdue_rows': [],
        'dm_rows': [],
        'doc_rows': [],
        'ai_prompt': None,
    }
    base.update(overrides)
    return base


def _team_row(**overrides) -> dict:
    row = {
        'developer_id': 'u2',
        'developer_name': 'Ada Nwosu',
        'project_id': 'proj-1',
        'project_name': 'Atlas',
        'shipped': 'Shipped the billing webhook retry',
        'blocked': '',
        'next_up': '',
        'stats_line': '3 PRs opened',
    }
    row.update(overrides)
    return row


class _RenderCase(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='me@x.io')

    def render(self, context: dict):
        receipt = NotificationReceipt(
            user=self.user,
            event_kind='morning_digest',
            context=context,
            title='t',
            body='b',
        )
        return get_handler_class('morning_digest')(receipt).render()

    def html(self, context: dict) -> str:
        return self.render(context).email_html


class HeadlineTests(_RenderCase):
    def test_should_lead_with_an_overdue_sprint(self) -> None:
        payload = self.render(_context(
            overdue_rows=[{'sprint_code': 'ATL-3', 'days_over': 2,
                           'open_count': 4, 'project_id': 'proj-1',
                           'project_name': 'Atlas'}],
            unclaimed_total=7,
        ))
        self.assertEqual(payload.email_subject, 'Atlas · ATL-3 is overdue')

    def test_should_fall_back_to_unclaimed_work(self) -> None:
        payload = self.render(_context(unclaimed_total=7))
        self.assertEqual(
            payload.email_subject, 'Atlas · 7 tasks up for grabs',
        )

    def test_should_fall_back_to_the_team_roll_up(self) -> None:
        payload = self.render(_context(
            developer_count=3, team_rows=[_team_row()],
        ))
        self.assertEqual(
            payload.email_subject, 'Atlas · 3 developers active yesterday',
        )

    def test_should_distinguish_two_workspaces_on_the_same_morning(
        self,
    ) -> None:
        # Dedupe is per `<org_id>:<date>`, so someone in two workspaces
        # gets two digests a morning. Without the prefix these two
        # subjects are identical and unreadable in an inbox.
        first = self.render(_context(org_name='Atlas', unclaimed_total=7))
        second = self.render(_context(org_name='Beacon', unclaimed_total=7))
        self.assertNotEqual(first.email_subject, second.email_subject)
        self.assertTrue(first.email_subject.startswith('Atlas'))
        self.assertTrue(second.email_subject.startswith('Beacon'))


class LedeTests(_RenderCase):
    def test_should_name_everything_waiting(self) -> None:
        html = self.html(_context(
            overdue_rows=[{'sprint_code': 'ATL-3', 'days_over': 2,
                           'open_count': 4, 'project_id': 'proj-1',
                           'project_name': 'Atlas'}],
            unclaimed_total=7,
            dm_rows=[{'agent_label': 'Adaeze', 'unread_count': 2,
                      'preview': 'hi', 'project_id': 'proj-1'}],
            doc_rows=[{'title': 'Spec', 'kind_label': 'Requirements',
                       'agent_label': 'Naledi', 'project_name': 'Atlas'}],
        ))
        self.assertIn(
            '1 sprint running late, 7 tasks up for grabs, '
            '2 unread messages and 1 doc to read',
            html,
        )

    def test_should_say_so_when_nothing_is_waiting(self) -> None:
        html = self.html(_context(
            developer_count=1, team_rows=[_team_row()],
        ))
        self.assertIn('A clean morning at Atlas', html)

    def test_should_render_the_covered_day_as_an_eyebrow(self) -> None:
        self.assertIn('Monday, 27 July', self.html(_context()))


class TeamSectionTests(_RenderCase):
    def test_should_mark_the_readers_own_row(self) -> None:
        html = self.html(_context(
            developer_count=2,
            team_rows=[
                _team_row(developer_id=str(self.user.pk),
                          developer_name='Tobi Sholanke'),
                _team_row(),
            ],
        ))
        self.assertIn('Tobi Sholanke (you)', html)
        self.assertNotIn('Ada Nwosu (you)', html)

    def test_should_give_a_blocker_its_own_line(self) -> None:
        # The blocker used to be crammed into an em-dash run-on with
        # `shipped` and `next_up`; it now renders as a separate note.
        html = self.html(_context(
            developer_count=1,
            team_rows=[_team_row(
                blocked='the session token migration',
                next_up='Write the regression tests',
            )],
        ))
        self.assertIn('Blocked on the session token migration', html)
        self.assertIn('Next up: Write the regression tests', html)
        self.assertNotIn('— Blocked:', html)

    def test_should_carry_stats_without_a_pill_column(self) -> None:
        html = self.html(_context(
            developer_count=1, team_rows=[_team_row()],
        ))
        self.assertIn('3 PRs opened', html)
        # The redesign dropped the right-aligned pill cell; stats ride
        # the meta line instead.
        self.assertNotIn('white-space:nowrap', html)


class SectionIsolationTests(_RenderCase):
    def test_should_not_leak_a_section_note_into_later_sections(self) -> None:
        # Django's `{% include with %}` inherits the parent context
        # unless `only` is passed, so the "+N more unclaimed" note
        # would reappear under "Docs to read".
        html = self.html(_context(
            unclaimed_rows=[{'title': 'Rate-limit the preview endpoint',
                             'priority': 'high', 'sprint_code': 'ATL-4',
                             'project_id': 'proj-1',
                             'project_name': 'Atlas'}],
            unclaimed_total=7,
            doc_rows=[{'title': 'Spec', 'kind_label': 'Requirements',
                       'agent_label': 'Naledi', 'project_name': 'Atlas'}],
        ))
        self.assertEqual(html.count('more unclaimed on the board'), 1)

    def test_should_only_count_what_it_is_not_showing(self) -> None:
        html = self.html(_context(
            unclaimed_rows=[{'title': 'A task', 'priority': 'high',
                             'sprint_code': 'ATL-4', 'project_id': 'proj-1',
                             'project_name': 'Atlas'}],
            unclaimed_total=1,
        ))
        self.assertNotIn('more unclaimed on the board', html)


class NoLeakedCommentaryTests(_RenderCase):
    def test_should_not_render_template_commentary(self) -> None:
        # Django's `{# #}` is single-line only — a multi-line one is
        # not a comment, and its prose ships to the reader. Both the
        # blocker note and the prompt panel shipped that way once.
        html = self.html(_context(
            developer_count=1,
            team_rows=[_team_row(blocked='the session token migration')],
            ai_prompt={
                'text': 'Adaeze can work through it with you.',
                'cta_label': 'Talk it through',
                'cta_url': 'https://example.test/team/adaeze',
                'agent_slug': 'adaeze',
            },
        ))
        for phrase in (
            'earns emphasis',
            'reads as quiet, not as an alert',
            'The single accent in the email',
            'undoes the calm',
            'Usage — always include with',
            'read as five competing objects',
            'narrative rather than a priority queue',
            'silently mislabels itself',
            'second control for a destination',
        ):
            self.assertNotIn(phrase, html)


class QuietMorningTests(_RenderCase):
    def test_should_render_without_a_prompt_or_a_global_cta(self) -> None:
        html = self.html(_context(
            developer_count=1, team_rows=[_team_row()],
        ))
        self.assertNotIn('Open your workspace', html)
        self.assertNotIn('Button not working', html)

    def test_should_keep_an_action_url_for_the_inbox_row(self) -> None:
        # No button in the email, but the in-app receipt still needs
        # somewhere to point.
        from apps.sprints.__tests__.factories import make_project

        project_id = str(make_project(self.user).id)
        payload = self.render(_context(
            developer_count=1, team_rows=[_team_row()],
            primary_project_id=project_id,
        ))
        self.assertIn(project_id, payload.action_url)
