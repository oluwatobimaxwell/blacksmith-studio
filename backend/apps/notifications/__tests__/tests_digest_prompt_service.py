"""`DigestPromptService` — the single contextual AI suggestion the
morning digest carries, and the cases where it stays silent."""

from __future__ import annotations

from django.test import TestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.notifications.services import DigestPromptService

_WORKSPACE = 'ws-1'
_PROJECT = 'proj-1'
_ME = 'user-1'


def _sections(**overrides) -> dict:
    base = {
        'team_rows': [],
        'overdue_rows': [],
        'unclaimed_rows': [],
        'primary_project_id': _PROJECT,
    }
    base.update(overrides)
    return base


class DigestPromptServiceTests(StandInTeam, TestCase):
    def setUp(self) -> None:
        self.service = DigestPromptService()

    def _select(self, sections):
        return self.service.select(
            sections=sections, workspace_id=_WORKSPACE, recipient_id=_ME,
        )

    def test_should_offer_help_on_the_readers_own_blocker(self) -> None:
        from apps.sprints.__tests__.factories import make_project, make_user

        # A real project: the link is built from the project itself,
        # and an id that resolves to nothing links to the app's home.
        project_id = str(make_project(make_user()).id)
        prompt = self._select(_sections(team_rows=[{
            'developer_id': _ME,
            'project_id': project_id,
            'blocked': 'the auth migration',
            'shipped': 'some work',
        }]))
        self.assertIsNotNone(prompt)
        self.assertIn('auth migration', prompt['text'])
        self.assertEqual(prompt['agent_slug'], 'adaeze')
        self.assertIn(f'{project_id}/team/adaeze', prompt['cta_url'])

    def test_should_ignore_someone_elses_blocker(self) -> None:
        # Offering to unblock work that isn't theirs is noise — falls
        # through to the next signal instead of naming their problem.
        prompt = self._select(_sections(team_rows=[{
            'developer_id': 'someone-else',
            'project_id': _PROJECT,
            'blocked': 'their problem',
            'shipped': 'some work',
        }]))
        self.assertNotIn('their problem', prompt['text'])

    def test_should_rank_a_blocker_above_an_overdue_sprint(self) -> None:
        prompt = self._select(_sections(
            team_rows=[{
                'developer_id': _ME,
                'project_id': _PROJECT,
                'blocked': 'the auth migration',
                'shipped': 'some work',
            }],
            overdue_rows=[{
                'project_id': _PROJECT, 'sprint_code': 'ATL', 'days_over': 2,
            }],
        ))
        self.assertIn('auth migration', prompt['text'])

    def test_should_offer_a_replan_when_a_sprint_is_overdue(self) -> None:
        prompt = self._select(_sections(overdue_rows=[{
            'project_id': _PROJECT, 'sprint_code': 'ATL', 'days_over': 2,
        }]))
        self.assertIn('ATL', prompt['text'])
        self.assertEqual(prompt['agent_slug'], 'adaeze')

    def test_should_offer_a_breakdown_on_unclaimed_work(self) -> None:
        prompt = self._select(_sections(unclaimed_rows=[{
            'project_id': _PROJECT, 'title': 'Rework the nav',
        }]))
        self.assertIn('Rework the nav', prompt['text'])
        self.assertEqual(prompt['agent_slug'], 'maya')

    def test_should_offer_a_starting_point_when_the_reader_was_idle(
        self,
    ) -> None:
        prompt = self._select(_sections(team_rows=[{
            'developer_id': 'someone-else',
            'project_id': _PROJECT,
            'blocked': '',
            'shipped': 'their work',
        }]))
        self.assertIn('starting point', prompt['text'])

    def test_should_stay_silent_when_the_reader_had_a_good_day(self) -> None:
        # Nothing wrong and they were active — prompting here would be
        # an upsell, and readers discount the whole email for it.
        prompt = self._select(_sections(team_rows=[{
            'developer_id': _ME,
            'project_id': _PROJECT,
            'blocked': '',
            'shipped': 'Merged the auth PR',
        }]))
        self.assertIsNone(prompt)
