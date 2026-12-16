"""An agent's calls through the gateway: tools turned off are hidden and refused, every call is logged."""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase

from apps.sprints.services.__tests__._factories import seed_project, seed_user

from apps.connectors.enums import CallOutcome
from apps.connectors.exceptions import ConnectorRefused
from apps.connectors.models import ConnectorCall
from apps.connectors.services import McpGateway
from apps.connectors.services.mcp_reply import McpReply
from apps.connectors.__tests__._factories import seed_connector

POST = 'apps.connectors.services.mcp_gateway.McpClient.post'


class McpGatewayTests(TestCase):
    def setUp(self) -> None:
        self.user = seed_user()
        self.project = seed_project(self.user)
        self.connector = seed_connector(self.project.organization)
        self.gateway = McpGateway(self.connector, project=self.project, actor=self.user)

    def test_should_leave_out_the_tools_turned_off(self) -> None:
        listed = {'jsonrpc': '2.0', 'id': 1, 'result': {'tools': [{'name': 'list_issues'}, {'name': 'create_issue'}]}}

        with patch(POST, return_value=McpReply(200, [listed], 's1')):
            answer = self.gateway.relay({'jsonrpc': '2.0', 'id': 1, 'method': 'tools/list'})

        self.assertEqual([tool['name'] for tool in answer.body['result']['tools']], ['list_issues'])
        self.assertEqual(answer.session_id, 's1')

    def test_should_refuse_a_tool_turned_off_without_calling_the_server(self) -> None:
        with patch(POST) as post:
            answer = self.gateway.relay({'jsonrpc': '2.0', 'id': 2, 'method': 'tools/call', 'params': {'name': 'create_issue'}})

        post.assert_not_called()
        self.assertTrue(answer.body['result']['isError'])
        self.assertEqual(ConnectorCall.objects.get().outcome, CallOutcome.REFUSED)

    def test_should_pass_on_a_tool_that_is_on_and_log_it(self) -> None:
        result = {'jsonrpc': '2.0', 'id': 3, 'result': {'content': [{'type': 'text', 'text': '2 issues'}]}}

        with patch(POST, return_value=McpReply(200, [result])) as post:
            answer = self.gateway.relay({'jsonrpc': '2.0', 'id': 3, 'method': 'tools/call', 'params': {'name': 'list_issues'}})

        post.assert_called_once()
        self.assertEqual(answer.body, result)
        call = ConnectorCall.objects.get()
        self.assertEqual((call.tool, call.outcome, call.actor), ('list_issues', CallOutcome.OK, self.user))

    def test_should_answer_each_request_when_the_server_cannot_be_reached(self) -> None:
        with patch(POST, side_effect=ConnectorRefused("The connector's server could not be reached.")):
            answer = self.gateway.relay({'jsonrpc': '2.0', 'id': 4, 'method': 'tools/call', 'params': {'name': 'list_issues'}})

        self.assertEqual(answer.body['error']['message'], "The connector's server could not be reached.")
        self.assertEqual(ConnectorCall.objects.get().outcome, CallOutcome.ERROR)

    def test_should_accept_a_notification_with_nothing_to_answer(self) -> None:
        with patch(POST, return_value=McpReply(202, [])):
            answer = self.gateway.relay({'jsonrpc': '2.0', 'method': 'notifications/initialized'})

        self.assertEqual((answer.status, answer.body), (202, None))
