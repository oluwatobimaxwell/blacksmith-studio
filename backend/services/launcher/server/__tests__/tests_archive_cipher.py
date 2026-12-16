"""Sealing an archive in frames, with one box's own key."""

from __future__ import annotations

import os

from django.test import SimpleTestCase

from services.launcher.server.archive_cipher import FRAME_BYTES, ArchiveCipher
from services.launcher.server.errors import LauncherError


def _chunks(data: bytes, size: int = 7000):
    return [data[i:i + size] for i in range(0, len(data), size)]


class ArchiveCipherTests(SimpleTestCase):
    def setUp(self) -> None:
        self.key = os.urandom(32)
        self.data = os.urandom(FRAME_BYTES * 2 + 12345)

    def test_should_open_what_it_sealed(self) -> None:
        sealed = b''.join(ArchiveCipher(self.key).seal(_chunks(self.data)))

        self.assertEqual(b''.join(ArchiveCipher(self.key).open(_chunks(sealed))), self.data)

    def test_should_seal_an_empty_stream(self) -> None:
        sealed = b''.join(ArchiveCipher(self.key).seal([]))

        self.assertEqual(b''.join(ArchiveCipher(self.key).open([sealed])), b'')

    def test_should_refuse_another_key(self) -> None:
        sealed = b''.join(ArchiveCipher(self.key).seal(_chunks(self.data)))

        with self.assertRaises(LauncherError):
            b''.join(ArchiveCipher(os.urandom(32)).open([sealed]))

    def test_should_refuse_an_archive_cut_short_at_a_frame(self) -> None:
        frames = list(ArchiveCipher(self.key).seal(_chunks(self.data)))

        with self.assertRaises(LauncherError):
            b''.join(ArchiveCipher(self.key).open(frames[:-1]))

    def test_should_refuse_a_changed_byte(self) -> None:
        sealed = bytearray(b''.join(ArchiveCipher(self.key).seal(_chunks(self.data))))
        sealed[100] ^= 1

        with self.assertRaises(LauncherError):
            b''.join(ArchiveCipher(self.key).open([bytes(sealed)]))
