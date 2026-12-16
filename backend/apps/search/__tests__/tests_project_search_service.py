"""`ProjectSearchService` — the parts HTTP cannot reach.

Chiefly: what happens when a leg of the search is unavailable. The
vector leg needs pgvector and an embedding provider, and neither is
present under SQLite — so degrading well is not an edge case here, it
is the path every test run takes.
"""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase

from apps.search.services import ProjectSearchService
from apps.search.services.sources import TaskSource

from apps.search.__tests__._seed import seed_project


class ProjectSearchServiceTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.rows = seed_project()
        self.service = ProjectSearchService()

    def search(self, query: str, **kwargs):
        return self.service.search(
            user=self.user, project=self.project, query=query, **kwargs,
        )

    def test_should_return_nothing_for_an_empty_query(self) -> None:
        result = self.search('   ')

        self.assertEqual(result.hits, [])
        self.assertEqual(result.total, 0)

    def test_should_ignore_a_single_character(self) -> None:
        # One letter matches most of the corpus, which is the same as
        # matching none of it.
        self.assertEqual(self.search('a').total, 0)

    def test_should_rank_a_title_match_above_a_body_only_match(self) -> None:
        # 'refresh' is in the task's title and in the doc's body.
        hits = self.search('refresh').hits

        by_kind = {h.kind: h for h in hits}
        self.assertGreater(
            by_kind['task'].lexical_score, by_kind['doc'].lexical_score,
        )
        self.assertEqual(hits[0].kind, 'task')

    def test_should_report_lexical_when_embeddings_are_unavailable(self) -> None:
        result = self.search('token')

        # No pgvector under SQLite, so nothing can have matched on
        # meaning — saying "hybrid" here would be a claim about a leg
        # that never ran.
        self.assertEqual(result.strategy, 'lexical')
        self.assertTrue(all(h.match == 'lexical' for h in result.hits))

    def test_should_answer_lexically_when_the_embedder_raises(self) -> None:
        with patch(
            'apps.ai.services.embedding_service.EmbeddingService.embed_query',
            side_effect=RuntimeError('provider down'),
        ):
            result = self.search('token')

        # A provider outage degrades the search; it does not fail it.
        self.assertTrue(result.hits)
        self.assertEqual(result.strategy, 'lexical')

    def test_should_survive_one_source_failing(self) -> None:
        with patch.object(
            TaskSource, 'lexical', side_effect=RuntimeError('boom'),
        ):
            result = self.search('token')

        # One kind missing beats a 500.
        self.assertTrue(result.hits)

    def test_should_cap_rows_while_reporting_the_true_total(self) -> None:
        result = self.search('token', limit=1)

        self.assertEqual(len(result.hits), 1)
        self.assertGreater(result.total, 1)

    def test_should_count_facets_before_the_family_filter(self) -> None:
        wide = self.search('token').facets
        narrow = self.search('token', families=['knowledge']).facets

        self.assertEqual(wide['families'], narrow['families'])

    def test_should_narrow_to_one_kind(self) -> None:
        hits = self.search('token', kinds=['doc']).hits

        self.assertTrue(hits)
        self.assertTrue(all(h.kind == 'doc' for h in hits))

    def test_should_order_by_recency_when_asked(self) -> None:
        stamps = [h.updated_at for h in self.search('token', sort='recent').hits]

        self.assertEqual(stamps, sorted(stamps, reverse=True))
