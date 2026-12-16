"""`GET /api/search/` over HTTP.

The fence is the thing worth hammering here: most of what a federated
search must get right is what it refuses to return.
"""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.search.__tests__._seed import seed_project


class SearchViewTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.rows = seed_project()
        self.client.force_authenticate(self.user)

    def search(self, **params):
        params.setdefault('project_id', str(self.project.id))
        return self.client.get('/api/search/', params)

    # ── The fence ────────────────────────────────────────────────────

    def test_should_refuse_an_anonymous_reader(self) -> None:
        self.client.force_authenticate(None)

        self.assertEqual(self.search(q='token').status_code, 401)

    def test_should_require_a_project(self) -> None:
        response = self.client.get('/api/search/', {'q': 'token'})

        self.assertEqual(response.status_code, 400)

    def test_should_refuse_a_project_the_caller_is_not_in(self) -> None:
        _, theirs, _ = seed_project('stranger@example.com')

        response = self.search(q='token', project_id=str(theirs.id))

        # A project that does not exist and one that is not yours answer
        # alike — which of the two it is, is not the caller's to learn.
        self.assertEqual(response.status_code, 404)

    def test_should_not_reach_into_another_project(self) -> None:
        seed_project('stranger@example.com')

        hits = self.search(q='token').json()['hits']

        self.assertTrue(hits)
        for hit in hits:
            project_id = hit['trail']['project_id']
            self.assertIn(project_id, ('', str(self.project.id)))

    # ── The envelope ─────────────────────────────────────────────────

    def test_should_return_the_documented_envelope(self) -> None:
        body = self.search(q='token').json()

        self.assertEqual(
            sorted(body),
            ['facets', 'hits', 'strategy', 'took_ms', 'total'],
        )
        self.assertIn(body['strategy'], ('lexical', 'semantic', 'hybrid'))

    def test_should_describe_a_hit_without_naming_a_url(self) -> None:
        hit = self._find(self.search(q='token').json()['hits'], 'doc')

        # Ids and names, never paths: which screen this opens is the
        # client's routing decision, not the API's.
        self.assertNotIn('href', hit)
        self.assertEqual(hit['title'], 'Auth flow — decisions and dead ends')
        self.assertEqual(hit['trail']['project_name'], 'Atlas')

    def test_should_report_the_terms_it_actually_matched(self) -> None:
        hit = self._find(self.search(q='token').json()['hits'], 'doc')

        self.assertEqual(hit['match'], 'lexical')
        self.assertEqual(hit['matched_terms'], ['token'])

    def test_should_give_a_task_its_sprint_so_the_client_can_link_it(self) -> None:
        hit = self._find(self.search(q='refresh').json()['hits'], 'task')

        self.assertEqual(hit['trail']['parent_id'], str(self.rows['sprint'].id))
        self.assertEqual(hit['trail']['parent_label'], self.rows['sprint'].name)

    # ── Ranking and filters ──────────────────────────────────────────

    def test_should_rank_a_title_match_above_a_body_only_match(self) -> None:
        hits = self.search(q='auth').json()['hits']

        self.assertEqual(hits[0]['kind'], 'doc')

    def test_should_span_several_kinds(self) -> None:
        kinds = {h['kind'] for h in self.search(q='token').json()['hits']}

        self.assertGreaterEqual(len(kinds), 2)

    def test_should_narrow_to_one_family(self) -> None:
        hits = self.search(q='token', family='knowledge').json()['hits']

        self.assertTrue(hits)
        self.assertTrue(all(h['kind'] in ('doc', 'note') for h in hits))

    def test_should_count_facets_before_the_family_filter(self) -> None:
        wide = self.search(q='token').json()['facets']
        narrow = self.search(q='token', family='knowledge').json()['facets']

        # The counts are how the reader gets back out of a filter, so a
        # chosen family must not zero its siblings.
        self.assertEqual(wide['families'], narrow['families'])

    def test_should_cap_the_rows_while_reporting_the_true_total(self) -> None:
        body = self.search(q='token', limit=1).json()

        self.assertEqual(len(body['hits']), 1)
        self.assertGreater(body['total'], 1)

    def test_should_drop_everything_outside_the_recency_window(self) -> None:
        from datetime import timedelta

        from django.utils import timezone

        from apps.projects.models import ProjectDocument

        ProjectDocument.objects.filter(pk=self.rows['doc'].pk).update(
            updated_at=timezone.now() - timedelta(days=400),
        )

        kinds = {
            h['kind'] for h in self.search(q='token', window='7d').json()['hits']
        }

        self.assertNotIn('doc', kinds)

    def test_should_find_a_channel_by_its_name(self) -> None:
        from apps.ai.models import ConversationParticipant

        ConversationParticipant.objects.create(
            conversation=self.rows['channel'], user=self.user,
        )

        hit = self._find(self.search(q='review').json()['hits'], 'channel')

        self.assertEqual(hit['title'], '#code-review')

    def test_should_return_nothing_for_an_empty_query(self) -> None:
        body = self.search(q='   ').json()

        self.assertEqual(body['hits'], [])
        self.assertEqual(body['total'], 0)

    @staticmethod
    def _find(hits: list[dict], kind: str) -> dict:
        for hit in hits:
            if hit['kind'] == kind:
                return hit
        raise AssertionError(f'no {kind} in {[h["kind"] for h in hits]}')
