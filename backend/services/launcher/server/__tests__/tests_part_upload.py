"""Sending a stream of unknown length in parts to signed URLs."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from services.launcher.server.errors import LauncherError
from services.launcher.server.part_upload import PartUpload


class _Answer:
    def __init__(self, etag: str) -> None:
        self.headers = {'ETag': etag}

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return False


class PartUploadTests(SimpleTestCase):
    def send(self, chunks, urls):
        sent = []

        def put(request, timeout):
            sent.append((request.full_url, request.data))
            return _Answer(f'"e{len(sent)}"')

        with mock.patch('urllib.request.urlopen', side_effect=put):
            etags = PartUpload(urls, part_bytes=10, timeout=5).send(chunks)
        return etags, sent

    def test_should_send_each_part_to_its_own_url(self) -> None:
        """Each part at least the part size, over it by less than a chunk."""
        etags, sent = self.send([b'a' * 7] * 5, ['https://b/1', 'https://b/2', 'https://b/3'])

        self.assertEqual(etags, ['"e1"', '"e2"', '"e3"'])
        self.assertEqual([len(body) for _, body in sent], [14, 14, 7])
        self.assertEqual([url for url, _ in sent], ['https://b/1', 'https://b/2', 'https://b/3'])

    def test_should_send_one_empty_part_for_nothing(self) -> None:
        etags, sent = self.send([], ['https://b/1'])

        self.assertEqual((len(etags), sent[0][1]), (1, b''))

    def test_should_refuse_to_outgrow_its_parts(self) -> None:
        with self.assertRaises(LauncherError):
            self.send([b'x' * 6] * 5, ['https://b/1', 'https://b/2'])
