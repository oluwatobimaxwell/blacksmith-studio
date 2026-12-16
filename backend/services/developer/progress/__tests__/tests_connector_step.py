"""A call to one of the workspace's connectors, drawn with its name and logo rather than as a line about the code."""

from __future__ import annotations

import json
from unittest import mock

from django.test import TestCase

from apps.ai.services.progress_line import ProgressLine
from apps.sprints.services.__tests__._factories import seed_project, seed_user
from services.developer.progress import RunProgress
from services.developer.progress.connector_step import ConnectorStep

CALL = {
    'kind': 'tool', 'id': 'toolu_1', 'name': 'mcp__deepwiki__read_wiki_structure', 'summary': 'repoName=modelcontextprotocol/python-sdk', 'subject': 'modelcontextprotocol/python-sdk',
    'connector': {'title': 'DeepWiki', 'catalogue_key': 'deepwiki'},
}


class ConnectorStepTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_project(seed_user())

    def test_should_name_the_connector_its_logo_the_tool_and_what_it_was_about(self) -> None:
        self.assertEqual(ConnectorStep.of(CALL), {
            'name': 'DeepWiki', 'catalogue_key': 'deepwiki', 'tool': 'read_wiki_structure', 'detail': 'modelcontextprotocol/python-sdk',
        })

    def test_should_leave_a_call_the_sidecar_did_not_mark_to_its_line(self) -> None:
        unmarked = {key: value for key, value in CALL.items() if key != 'connector'}

        self.assertIsNone(ConnectorStep.of(unmarked))

    def test_should_keep_a_run_step_as_the_connectors_card(self) -> None:
        trail = mock.Mock()
        progress = RunProgress(key='run-1', project_id=self.project.pk, task_id='t', trail=trail)

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step(CALL)

        self.assertEqual(trail.push.call_args.kwargs['kind'], 'connector')
        self.assertEqual(json.loads(trail.push.call_args.args[1])['name'], 'DeepWiki')
        self.assertEqual(trail.push.call_args.kwargs['ref'], 'toolu_1')


class ToolSearchLineTests(TestCase):
    def test_should_say_nothing_of_the_cli_loading_a_tools_schema(self) -> None:
        self.assertEqual(ProgressLine.describe({'kind': 'tool', 'name': 'ToolSearch', 'summary': 'query=select:mcp__deepwiki__x'}), '')
