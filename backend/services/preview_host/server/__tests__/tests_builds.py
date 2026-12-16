"""A build's source and its log."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.preview_host.server.builds import BuildJob, SourceContext
from services.preview_host.server.errors import HostError


class SourceTests(SimpleTestCase):
    def test_should_refuse_a_file_outside_the_tree(self) -> None:
        with SourceContext() as source:
            source.root.mkdir()
            with self.assertRaises(HostError):
                source.add({'../escape': 'x'})

    def test_should_refuse_a_link_to_another_host(self) -> None:
        with SourceContext() as source:
            with self.assertRaises(HostError):
                source.fetch('https://example.com/source.tar.gz')

    def test_should_refuse_plain_http(self) -> None:
        with SourceContext() as source:
            with self.assertRaises(HostError):
                source.fetch('http://codeload.github.com/o/r/tar.gz/abc')


class BuildLogTests(SimpleTestCase):
    def job(self) -> BuildJob:
        return BuildJob(ref='r', release='x', source_url='', files={}, dockerfile='D', targets=['api'], build_args={})

    def test_should_return_only_lines_after_the_cursor(self) -> None:
        job = self.job()
        for line in ('one', 'two', 'three'):
            job.write(line)

        lines, cursor = job.since(1)

        self.assertEqual(lines, ['two', 'three'])
        self.assertEqual(cursor, 3)

    def test_should_skip_lines_that_fell_off_the_front(self) -> None:
        job = self.job()
        job.lines = type(job.lines)(maxlen=2)
        for line in ('one', 'two', 'three'):
            job.write(line)

        lines, _ = job.since(0)

        self.assertEqual(lines, ['two', 'three'])
