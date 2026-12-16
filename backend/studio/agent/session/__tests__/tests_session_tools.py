"""The code session's tools, from the backend's side: one address lists them, one calls each by name, and one asks
again after what a tool waits on; the grant decides the ticket."""

from __future__ import annotations

import json
from unittest import mock

from django.test import TestCase, override_settings

from apps.sandboxes.__tests__._factories import (
    open_task_grant,
    project_owner,
    seed_user,
)


@override_settings(GIT_GATE_URL='http://backend:8000/git-gate')
class SessionToolsTests(TestCase):
    def setUp(self) -> None:
        self.opened = open_task_grant(actor=project_owner)
        project = self.opened.grant.sandbox.project
        project.repo_full_name = 'acme/atlas'
        project.save(update_fields=['repo_full_name'])
        self.base = f"{self.opened.agent_tools_url.removeprefix('http://backend:8000')}/tools"

    def call(self, name: str, body: dict | None = None):
        return self.client.post(f'{self.base}/{name}', data=json.dumps(body or {}), content_type='application/json')

    def test_should_list_the_tools_of_the_code_session_and_leave_out_the_chats_own(self) -> None:
        tools = {each['name']: each for each in json.loads(self.client.get(self.base).content)['tools']}

        self.assertTrue({'ci_report', 'deployments', 'run_on_server', 'add_task', 'documents'} <= set(tools))
        self.assertFalse({'read_file', 'offer_studio', 'read_url', 'offer_studio'} & set(tools))
        self.assertEqual(tools['security_findings']['input_schema']['properties']['status']['enum'], ['open', 'muted', 'fixed'])
        self.assertEqual((tools['security_findings']['read_only'], tools['add_task']['read_only']), (True, False))

    def test_should_run_a_tool_for_the_grants_ticket_and_answer_in_its_words(self) -> None:
        with mock.patch('apps.github.services.ci_report.CiReport.for_task', return_value='All 2 CI checks passed.') as report:
            response = self.call('ci_report')

        self.assertEqual((response.status_code, response.content.decode().strip()), (200, 'All 2 CI checks passed.'))
        self.assertEqual(report.call_args.args[0], self.opened.grant.sandbox.task)

    def test_should_refuse_arguments_the_tool_does_not_take(self) -> None:
        response = self.call('run_on_server', {'why': 'To see the disk.'})

        self.assertEqual(response.status_code, 400)
        self.assertIn('command', response.content.decode())

    def test_should_refuse_a_tool_it_does_not_have_and_a_token_of_no_grant(self) -> None:
        unknown = self.call('no_such_tool')
        chat_only = self.call('offer_studio', {'brief': 'Fix it.'})
        no_grant = self.client.get('/git-gate/not-a-token/agent/tools')

        self.assertEqual((unknown.status_code, chat_only.status_code, no_grant.status_code), (404, 404, 404))

    def test_should_refuse_once_the_grant_is_revoked(self) -> None:
        from apps.sandboxes.services.git_gate import GitGrants

        GitGrants.revoke(self.opened.grant)

        self.assertEqual(self.call('ci_report').status_code, 404)

    def test_should_wait_for_the_developer_to_confirm_a_change_then_say_what_came_of_it(self) -> None:
        from apps.deployments.models import AgentProposal
        from apps.deployments.services.agent import AgentProposals

        asked = self.call('add_environment', {'name': 'Production', 'kind': 'production'})
        waiting = self.client.get(asked['Location'])
        proposal = AgentProposal.objects.get()
        AgentProposals().confirm(proposal, proposal.project.user)
        done = self.client.get(asked['Location'])

        self.assertEqual((asked.status_code, waiting.status_code, done.status_code), (202, 202, 200))
        self.assertEqual(asked['Location'], f'{self.base}/add_environment/waiting/proposal/{proposal.pk}')
        self.assertIn('deploys nowhere yet', done.content.decode())

    def test_should_refuse_a_tool_to_someone_without_its_permission(self) -> None:
        from apps.sandboxes.services.git_gate import GitGrants

        stranger = GitGrants().open(sandbox=self.opened.grant.sandbox, branch='feat/x', actor=seed_user(email='stranger@example.com'))
        base = f"{stranger.agent_tools_url.removeprefix('http://backend:8000')}/tools"

        response = self.client.post(f'{base}/add_environment', data=json.dumps({'name': 'Demo', 'kind': 'other'}), content_type='application/json')

        self.assertEqual(response.status_code, 403)
        self.assertIn("may not change the project's environments", response.content.decode())
