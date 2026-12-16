"""A link's preview: read from the page's head, only from public https pages, and kept a day."""

from __future__ import annotations

from types import SimpleNamespace
from unittest import mock

from django.core.cache import cache
from django.test import SimpleTestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from apps.search.services.link_search.link_search import LinkSearch
from apps.search.services.link_search.page_meta import PageMeta
from apps.search.services.link_search.page_reader import PageReader
from apps.search.views import LinkSearchView

PAGE = """<html><head>
<title>Fallback title</title>
<meta property="og:title" content="Agent substrate in Blacksmith Studio">
<meta name="description" content="How the agent's machines   work.">
<meta property="og:image" content="/covers/substrate.png">
<meta property="og:site_name" content="Blacksmith Studio">
</head><body><meta property="og:title" content="Not this"></body></html>"""


class PageMetaTests(SimpleTestCase):
    def test_should_read_the_open_graph_tags_from_the_head(self) -> None:
        fields = PageMeta.of(PAGE, 'https://www.theblacksmith.studio/blog/substrate')

        self.assertEqual(fields['title'], 'Agent substrate in Blacksmith Studio')
        self.assertEqual(fields['description'], "How the agent's machines work.")
        self.assertEqual(fields['image'], 'https://www.theblacksmith.studio/covers/substrate.png')
        self.assertEqual(fields['site_name'], 'Blacksmith Studio')

    def test_should_fall_back_to_the_title_and_the_host(self) -> None:
        fields = PageMeta.of('<head><title> Plain  page </title></head>', 'https://www.example.com/a')

        self.assertEqual(fields['title'], 'Plain page')
        self.assertEqual(fields['site_name'], 'example.com')
        self.assertEqual(fields['image'], '')

    def test_should_drop_an_image_that_is_not_https(self) -> None:
        html = '<head><title>t</title><meta property="og:image" content="http://cdn.example.com/a.png"></head>'

        self.assertEqual(PageMeta.of(html, 'https://example.com')['image'], '')


class PageReaderTests(SimpleTestCase):
    def test_should_not_read_plain_http(self) -> None:
        self.assertIsNone(PageReader().html('http://example.com'))

    def test_should_not_reach_a_private_address(self) -> None:
        with mock.patch('apps.search.services.link_search.page_reader.PublicAddress.of', return_value=None):
            self.assertIsNone(PageReader().html('https://internal.example.com'))


class LinkSearchTests(SimpleTestCase):
    def setUp(self) -> None:
        cache.clear()

    def test_should_read_a_page_once_and_keep_its_preview(self) -> None:
        with mock.patch.object(PageReader, 'html', return_value=(PAGE, 'https://example.com/a')) as read:
            first = LinkSearch().of('https://example.com/a')
            second = LinkSearch().of('https://example.com/a')

        self.assertEqual(first, second)
        self.assertEqual(first['title'], 'Agent substrate in Blacksmith Studio')
        read.assert_called_once()

    def test_should_have_no_preview_for_a_page_that_cannot_be_read(self) -> None:
        with mock.patch.object(PageReader, 'html', return_value=None):
            self.assertIsNone(LinkSearch().of('https://example.com/down'))


class LinkSearchViewTests(SimpleTestCase):
    def _get(self, query: str):
        request = APIRequestFactory().get(f'/api/search/link/{query}')
        force_authenticate(request, user=SimpleNamespace(is_authenticated=True, is_active=True))
        return LinkSearchView.as_view()(request)

    def test_should_answer_with_the_preview_or_null(self) -> None:
        with mock.patch.object(LinkSearch, 'of', return_value=None):
            response = self._get('?url=https://example.com/a')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {'preview': None})

    def test_should_refuse_something_that_is_not_a_link(self) -> None:
        self.assertEqual(self._get('?url=not-a-link').status_code, 400)
