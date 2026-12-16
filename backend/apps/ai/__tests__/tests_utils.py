"""Unit tests for AI-app utilities."""

from django.test import RequestFactory, SimpleTestCase

from apps.ai.utils import resolve_avatar_url, text_from_blocks


class TextFromBlocksTests(SimpleTestCase):
    def test_joins_text_blocks(self) -> None:
        self.assertEqual(
            text_from_blocks([
                {'type': 'text', 'text': 'hello'},
                {'type': 'text', 'text': 'world'},
            ]),
            'hello world',
        )

    def test_skips_non_text_blocks(self) -> None:
        self.assertEqual(
            text_from_blocks([
                {'type': 'text', 'text': 'keep'},
                {'type': 'tool_use', 'id': 'x', 'name': 'y', 'input': {}},
                {'type': 'tool_result', 'tool_use_id': 'x', 'content': 'res'},
            ]),
            'keep',
        )

    def test_strips_per_block_whitespace(self) -> None:
        self.assertEqual(
            text_from_blocks([{'type': 'text', 'text': '  hi  '}]),
            'hi',
        )

    def test_returns_empty_for_non_list(self) -> None:
        self.assertEqual(text_from_blocks(None), '')
        self.assertEqual(text_from_blocks('not a list'), '')
        self.assertEqual(text_from_blocks({}), '')

    def test_returns_empty_for_no_text_blocks(self) -> None:
        self.assertEqual(
            text_from_blocks([
                {'type': 'tool_use', 'id': 'x', 'name': 'y', 'input': {}},
            ]),
            '',
        )


class ResolveAvatarUrlTests(SimpleTestCase):
    def test_should_return_absolute_https_url_untouched(self) -> None:
        url = 'https://api.dicebear.com/9.x/notionists/svg?seed=Adaeze'
        self.assertEqual(resolve_avatar_url(url), url)

    def test_should_return_absolute_http_url_untouched(self) -> None:
        url = 'http://cdn.example.com/avatars/maya.webp'
        self.assertEqual(resolve_avatar_url(url), url)

    def test_should_return_protocol_relative_url_untouched(self) -> None:
        url = '//cdn.example.com/avatars/lars.webp'
        self.assertEqual(resolve_avatar_url(url), url)

    def test_should_build_static_url_for_relative_path_without_request(self) -> None:
        resolved = resolve_avatar_url('agents/adaeze.webp')
        self.assertTrue(resolved.endswith('/static/agents/adaeze.webp'))

    def test_should_build_absolute_url_when_request_is_provided(self) -> None:
        request = RequestFactory().get('/api/ai/agents/')
        resolved = resolve_avatar_url('agents/adaeze.webp', request=request)
        self.assertTrue(resolved.startswith('http://testserver'))
        self.assertTrue(resolved.endswith('/static/agents/adaeze.webp'))
