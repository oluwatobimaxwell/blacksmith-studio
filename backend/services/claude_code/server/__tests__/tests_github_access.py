"""The developer's own GitHub access, handed to a session's `gh`."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.github_access import GithubAccess


class GithubAccessTests(SimpleTestCase):
    def test_should_aim_gh_at_the_repository_without_the_token_in_the_environment(self) -> None:
        access = GithubAccess.parse({'repo': 'acme/atlas'})

        self.assertEqual(access.env()['GH_REPO'], 'acme/atlas')
        self.assertEqual(access.env()['GH_PROMPT_DISABLED'], '1')
        self.assertNotIn('GH_TOKEN', access.env())

    def test_should_refuse_anything_that_is_not_a_repository(self) -> None:
        for raw in (None, 'acme/atlas', {'repo': 'atlas'}, {'repo': 'acme/atlas; rm -rf /'}):
            with self.subTest(raw=raw):
                self.assertIsNone(GithubAccess.parse(raw))
