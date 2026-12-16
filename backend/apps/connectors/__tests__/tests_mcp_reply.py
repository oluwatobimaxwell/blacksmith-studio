"""A server's answer, as JSON or as a stream of events."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.connectors.services.mcp_reply import McpReply


class McpReplyTests(SimpleTestCase):
    def test_should_read_a_json_answer(self) -> None:
        reply = McpReply.read(200, 'application/json', '{"jsonrpc":"2.0","id":1,"result":{}}', 'abc')

        self.assertEqual((reply.messages, reply.session_id), ([{'jsonrpc': '2.0', 'id': 1, 'result': {}}], 'abc'))

    def test_should_read_each_message_of_an_event_stream(self) -> None:
        body = 'event: message\ndata: {"jsonrpc":"2.0","method":"notifications/progress"}\n\ndata: {"jsonrpc":"2.0","id":2,"result":{"ok":true}}\n\n'

        reply = McpReply.read(200, 'text/event-stream', body)

        self.assertEqual([message.get('id') for message in reply.messages], [None, 2])

    def test_should_find_the_answer_past_a_progress_notification(self) -> None:
        body = 'data: {"jsonrpc":"2.0","method":"notifications/progress"}\n\ndata: {"jsonrpc":"2.0","id":7,"result":{}}\n\n'

        reply = McpReply.read(200, 'text/event-stream', body)

        self.assertEqual((reply.answer_to(7), reply.answers()), ({'jsonrpc': '2.0', 'id': 7, 'result': {}}, [{'jsonrpc': '2.0', 'id': 7, 'result': {}}]))

    def test_should_read_nothing_from_an_accepted_notification(self) -> None:
        self.assertEqual(McpReply.read(202, '', '').messages, [])
