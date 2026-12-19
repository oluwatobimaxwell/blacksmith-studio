"""An app's tools and skills reaching the agent: Studio as each app's MCP server, in code chats through the gate and
in plain chats as the agent's own tools."""

from __future__ import annotations

import json
from types import SimpleNamespace
from unittest import mock

from django.core.cache import cache

from apps.ai.framework.channel import Channel
from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import Sandbox
from apps.sandboxes.services.git_gate import GitGrants
from apps.sprints.models import Task
from apps.studio_apps.__tests__._app_api_test_case import GRANTED
from apps.studio_apps.__tests__._app_backend_test_case import FILES, SERVER, AppBackendTestCase
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest
from apps.studio_apps.agent_tools import AppToolbox, AppToolGateway
from apps.studio_apps.models import AppAuditAction, AppAuditEntry, AppInstallation, InstallationStatus
from apps.studio_apps.proxying import AppServerAnswer
from apps.studio_apps.services.app_installation_service import AppInstallationService
from apps.studio_apps.tokens import AppTokenIssuer
from studio.agent.agent import StudioAgent

FORWARD = 'apps.studio_apps.services.app_server_proxy.AppServerProxy.forward'
ADDS = {
    'tab': {'ui': 'ui/index.html'},
    'tools': [
        {'name': 'list_plans', 'description': 'Lists the quarter plans.'},
        {'name': 'move_plan', 'description': 'Moves a plan.', 'callers': ['screen']},
    ],
    'skills': [{'name': 'plan-quarter', 'description': 'Plans a quarter.', 'file': 'skills/plan-quarter.md'}],
}
LISTED = [
    {
        'name': 'list_plans',
        'description': 'Its own words.',
        'inputSchema': {'type': 'object', 'properties': {'q': {'type': 'string'}}},
        'annotations': {'readOnlyHint': True},
    },
    {'name': 'move_plan', 'inputSchema': {'type': 'object'}},
    {'name': 'drop_everything', 'inputSchema': {'type': 'object'}},
]


class FakeMcpBackend:
    """Answers Studio's MCP requests as an app's backend would, and keeps what it was asked."""

    def __init__(self) -> None:
        self.asked: list[tuple[dict, object]] = []

    def __call__(self, backend, caller, **request) -> AppServerAnswer:
        message = json.loads(request['body'])
        self.asked.append((message, caller))
        if message['method'] == 'tools/list':
            result = {'tools': LISTED}
        else:
            result = {
                'content': [
                    {
                        'type': 'text',
                        'text': f'called {message["params"]["name"]} with {message["params"]["arguments"]}',
                    }
                ]
            }
        body = json.dumps({'jsonrpc': '2.0', 'id': message['id'], 'result': result}).encode()
        return AppServerAnswer(status=200, content_type='application/json', body=body)


class AppToolsTests(AppBackendTestCase):
    def setUp(self) -> None:
        super().setUp()
        cache.clear()
        files = {**FILES, 'skills/plan-quarter.md': '# Planning a quarter\nStart from the open tickets.'}
        self._publish(bundle_zip(manifest(version='1.2.0', permissions=GRANTED, server=SERVER, adds=ADDS), files))
        self.installation = AppInstallation.objects.select_related('app', 'version').get(app__key='acme.roadmap')
        self.runner.bring_up(self.installation)
        self.backend = FakeMcpBackend()
        self.gateway = AppToolGateway(
            AppTokenIssuer().caller_for(user=self.member, project=self.project, installation=self.installation)
        )

    def _rpc(self, method: str, **params):
        with mock.patch(FORWARD, side_effect=self.backend):
            return self.gateway.relay({'jsonrpc': '2.0', 'id': 7, 'method': method, 'params': params})

    def test_should_keep_each_skill_with_its_version(self) -> None:
        self.assertEqual(
            self.installation.version.skills, {'plan-quarter': '# Planning a quarter\nStart from the open tickets.'}
        )

    def test_should_list_only_the_tools_declared_for_the_agent_and_the_skill_reader(self) -> None:
        tools = self._rpc('tools/list')['result']['tools']

        self.assertEqual([tool['name'] for tool in tools], ['list_plans', 'read_skill'])
        self.assertEqual(tools[0]['description'], 'Lists the quarter plans.')
        self.assertEqual(tools[0]['inputSchema'], LISTED[0]['inputSchema'])
        self.assertTrue(tools[0]['annotations']['readOnlyHint'])
        self.assertIn('`plan-quarter`: Plans a quarter.', tools[1]['description'])

    def test_should_pass_a_call_on_as_the_person_with_their_token(self) -> None:
        result = self._rpc('tools/call', name='list_plans', arguments={'q': 'Q1'})['result']

        self.assertEqual(
            result, {'content': [{'type': 'text', 'text': "called list_plans with {'q': 'Q1'}"}], 'isError': False}
        )
        message, caller = self.backend.asked[-1]
        self.assertEqual((message['method'], caller.user, caller.project), ('tools/call', self.member, self.project))
        entry = AppAuditEntry.objects.get(action=AppAuditAction.TOOL_CALL)
        self.assertEqual(
            (entry.target, entry.outcome, entry.details, entry.user),
            ('list_plans', 'done', {'by': 'agent', 'arguments': ['q']}, self.member),
        )

    def test_should_refuse_a_tool_not_declared_for_the_agent_without_asking_the_backend(self) -> None:
        for name in ('move_plan', 'drop_everything'):
            with self.subTest(name=name):
                result = self._rpc('tools/call', name=name, arguments={})['result']

                self.assertTrue(result['isError'])
        self.assertEqual(self.backend.asked, [])
        outcomes = AppAuditEntry.objects.filter(action=AppAuditAction.TOOL_CALL).values_list('target', 'outcome')
        self.assertEqual(sorted(outcomes), [('drop_everything', 'refused'), ('move_plan', 'refused')])

    def test_should_read_a_skill_from_the_version(self) -> None:
        read = self._rpc('tools/call', name='read_skill', arguments={'name': 'plan-quarter'})['result']
        unknown = self._rpc('tools/call', name='read_skill', arguments={'name': 'other'})['result']

        self.assertEqual(read['content'][0]['text'], '# Planning a quarter\nStart from the open tickets.')
        self.assertTrue(unknown['isError'])
        self.assertEqual(self.backend.asked, [])

    def test_should_say_when_the_backend_is_not_running(self) -> None:
        self.runner.stop(self.installation.backend)

        result = self._rpc('tools/call', name='list_plans', arguments={})['result']

        self.assertTrue(result['isError'])
        self.assertIn('not running', result['content'][0]['text'])
        self.assertEqual([tool['name'] for tool in self._rpc('tools/list')['result']['tools']], ['read_skill'])

    def test_should_answer_the_protocol_itself(self) -> None:
        started = self._rpc('initialize', protocolVersion='2025-06-18')['result']

        self.assertEqual(started['serverInfo'], {'name': 'acme.roadmap', 'version': '1.2.0'})
        self.assertIsNone(self.gateway.relay({'jsonrpc': '2.0', 'method': 'notifications/initialized'}))
        self.assertEqual(self._rpc('resources/list')['error']['code'], -32601)

    def test_should_give_a_plain_chat_the_apps_tools(self) -> None:
        ctx = SimpleNamespace(user=self.member, project=self.project, channel=Channel.CHAT)

        with mock.patch(FORWARD, side_effect=self.backend):
            tools = {tool.name: tool for tool in StudioAgent().turn_tools(ctx)}
            said = tools['acme-roadmap__list_plans'].handle(ctx, q='Q1')

        self.assertEqual(sorted(tools), ['acme-roadmap__list_plans', 'acme-roadmap__read_skill'])
        self.assertFalse(tools['acme-roadmap__list_plans'].is_write)
        self.assertIn('From the app Roadmap', tools['acme-roadmap__list_plans'].description)
        self.assertEqual(said, "called list_plans with {'q': 'Q1'}")

    def test_should_read_a_version_uploaded_before_skills_had_files(self) -> None:
        version = self.installation.version
        version.manifest['adds']['skills'] = [{'name': 'plan-quarter', 'description': 'Plans a quarter.'}]
        version.skills = {}
        version.save(update_fields=['manifest', 'skills'])
        gateway = AppToolGateway(
            AppTokenIssuer().caller_for(
                user=self.member,
                project=self.project,
                installation=AppInstallation.objects.get(pk=self.installation.pk),
            )
        )

        with mock.patch(FORWARD, side_effect=self.backend):
            tools = gateway.relay({'jsonrpc': '2.0', 'id': 1, 'method': 'tools/list'})['result']['tools']

        self.assertEqual([tool['name'] for tool in tools], ['list_plans'])

    def test_should_give_no_tools_of_an_app_that_is_off(self) -> None:
        AppInstallationService().set_status(self.installation, InstallationStatus.SUSPENDED, by=None)

        self.assertEqual(AppToolbox().gateways(user=self.member, project=self.project), [])

    def test_should_give_a_code_chat_each_app_at_its_address_on_the_gate(self) -> None:
        task = Task.objects.create(sprint=self.sprint, title='Plan', code='ATL-9')
        sandbox = Sandbox.objects.create(project=self.project, task=task, state=SandboxState.READY)
        base = (
            GitGrants()
            .open(sandbox=sandbox, branch='feat/x', actor=self.member)
            .agent_tools_url.split('/git-gate/', 1)[1]
        )

        with mock.patch(FORWARD, side_effect=self.backend):
            [listed] = self.client.get(f'/git-gate/{base}/apps').json()['apps']
            called = self.client.post(
                f'/git-gate/{base}/apps/acme.roadmap/mcp',
                {'jsonrpc': '2.0', 'id': 1, 'method': 'tools/call', 'params': {'name': 'list_plans', 'arguments': {}}},
                content_type='application/json',
            ).json()

        self.assertEqual(
            (listed['name'], listed['title'], listed['read_only_tools']),
            ('app-acme-roadmap', 'Roadmap', ['list_plans', 'read_skill']),
        )
        self.assertTrue(listed['url'].endswith('/apps/acme.roadmap/mcp'))
        self.assertEqual(called['result']['content'][0]['text'], 'called list_plans with {}')
        self.assertEqual(
            self.client.post(f'/git-gate/{base}/apps/acme.other/mcp', {}, content_type='application/json').status_code,
            404,
        )
