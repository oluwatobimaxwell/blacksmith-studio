from django.test import SimpleTestCase

from apps.realtime_v2.channel import Channel
from apps.realtime_v2.utils import ChannelKind


class ChannelTests(SimpleTestCase):
    def test_should_parse_kind_and_key(self) -> None:
        channel = Channel.parse('project:42')

        self.assertEqual(channel, Channel(kind=ChannelKind.PROJECT, key='42'))
        self.assertIs(channel.kind, ChannelKind.PROJECT)
        self.assertEqual(channel.name, 'project:42')
        self.assertEqual(channel.group, 'rt2.project.42')

    def test_should_reject_malformed_names(self) -> None:
        for name in ('', 'project', 'project:', ':42', 'project:4 2', 'Project:42', 'a:b:c', 'nope:42'):
            with self.subTest(name=name):
                self.assertIsNone(Channel.parse(name))
