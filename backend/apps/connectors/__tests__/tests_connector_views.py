"""Who may see and change a workspace's connectors, and which a project and its agent get."""

from __future__ import annotations

from unittest.mock import patch

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.organizations.__tests__.factories import make_manager, make_user
from apps.organizations.enums import ManagerRole
from apps.sandboxes.__tests__._factories import open_task_grant
from apps.sprints.services.__tests__._factories import seed_project, seed_user

from apps.connectors.models import ProjectConnector
from apps.connectors.services.mcp_reply import McpReply
from apps.connectors.__tests__._factories import seed_connector, turn_on

CHECK = 'apps.connectors.services.connector_service.ConnectorAddress.check'
LIST_TOOLS = 'apps.connectors.services.connector_service.McpClient.list_tools'


class WorkspaceConnectorViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.organization = seed_project(self.owner).organization
        self.admin = make_user('admin@example.com')
        make_manager(self.organization, user=self.admin, role=ManagerRole.ADMIN)
        self.url = f'/api/organizations/{self.organization.pk}/connectors/'

    def test_should_let_an_admin_add_one_and_never_show_its_credential(self) -> None:
        self.client.force_authenticate(self.admin)
        body = {'name': 'Linear', 'url': 'https://mcp.linear.app/mcp', 'auth': 'header', 'header_name': 'Authorization', 'credential': 'Bearer s3cret'}

        with patch(CHECK), patch(LIST_TOOLS, return_value=[{'name': 'list_issues'}]):
            answer = self.client.post(self.url, body, format='json')

        self.assertEqual(answer.status_code, 201)
        self.assertTrue(answer.data['has_credential'])
        self.assertNotIn('s3cret', str(answer.data))

    def test_should_refuse_someone_who_does_not_manage_the_workspace(self) -> None:
        self.client.force_authenticate(make_user('stranger@example.com'))

        self.assertEqual(self.client.get(self.url).status_code, 403)

    @override_settings(CONNECTORS_ALLOW_PRIVATE_ADDRESSES=False)
    def test_should_say_why_a_connector_could_not_be_added(self) -> None:
        self.client.force_authenticate(self.admin)

        answer = self.client.post(self.url, {'name': 'Local', 'url': 'http://10.0.0.5/mcp'}, format='json')

        self.assertEqual(answer.status_code, 400)
        self.assertIn('public internet', answer.data['detail'])


class ProjectConnectorViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.project = seed_project(self.owner)
        self.connector = seed_connector(self.project.organization)
        self.url = f'/api/projects/{self.project.pk}/connectors/'

    def test_should_list_the_workspaces_connectors_off_until_turned_on(self) -> None:
        self.client.force_authenticate(self.owner)

        rows = self.client.get(self.url).data

        self.assertEqual([(row['slug'], row['is_enabled'], row['tools_on'], row['tools_total']) for row in rows], [('linear', False, 1, 2)])

    def test_should_let_whoever_manages_the_project_turn_one_on(self) -> None:
        self.client.force_authenticate(self.owner)

        answer = self.client.patch(f'{self.url}{self.connector.pk}/', {'is_enabled': True}, format='json')

        self.assertEqual(answer.status_code, 200)
        self.assertTrue(ProjectConnector.objects.get(project=self.project, connector=self.connector).is_enabled)

    def test_should_refuse_a_connector_from_another_workspace(self) -> None:
        other = seed_connector(seed_project(make_user('other@example.com')).organization, slug='sentry')
        self.client.force_authenticate(self.owner)

        answer = self.client.patch(f'{self.url}{other.pk}/', {'is_enabled': True}, format='json')

        self.assertEqual(answer.status_code, 400)


class AgentConnectorTests(APITestCase):
    """The sandbox's side, reached with its run's grant."""

    def setUp(self) -> None:
        self.opened = open_task_grant()
        self.project = self.opened.grant.project
        self.connector = seed_connector(self.project.organization)
        self.base = self.opened.agent_tools_url.split('/git-gate/', 1)[1]

    def test_should_list_only_the_connectors_the_project_has_on(self) -> None:
        seed_connector(self.project.organization, slug='sentry')
        turn_on(self.project, self.connector)

        listed = self.client.get(f'/git-gate/{self.base}/connectors').json()['connectors']

        self.assertEqual([each['name'] for each in listed], ['linear'])
        self.assertTrue(listed[0]['url'].endswith('/connectors/linear/mcp'))
        self.assertNotIn('mcp.example.com', listed[0]['url'])

    def test_should_name_the_tools_that_only_read_for_planning(self) -> None:
        self.connector.tools = [
            {'name': 'list_issues', 'read_only': True}, {'name': 'create_issue', 'read_only': False},
        ]
        self.connector.save(update_fields=['tools'])
        turn_on(self.project, self.connector)

        listed = self.client.get(f'/git-gate/{self.base}/connectors').json()['connectors']

        self.assertEqual(listed[0]['read_only_tools'], ['list_issues'])

    def test_should_keep_the_connectors_on_the_session_that_loaded_them(self) -> None:
        from apps.sprints.models import TaskRun, TaskRunState

        run = TaskRun.objects.create(task=self.opened.grant.sandbox.task, agent_slug='tunde', state=TaskRunState.RUNNING)
        turn_on(self.project, self.connector)

        self.client.get(f'/git-gate/{self.base}/connectors')

        run.refresh_from_db()
        self.assertEqual(run.connectors, [{'name': self.connector.name, 'catalogue_key': self.connector.catalogue_key}])

    def test_should_relay_a_call_to_a_connector_the_project_has_on(self) -> None:
        turn_on(self.project, self.connector)
        result = {'jsonrpc': '2.0', 'id': 1, 'result': {'content': []}}

        with patch('apps.connectors.services.mcp_gateway.McpClient.post', return_value=McpReply(200, [result], 's9')):
            answer = self.client.post(
                f'/git-gate/{self.base}/connectors/linear/mcp',
                {'jsonrpc': '2.0', 'id': 1, 'method': 'tools/call', 'params': {'name': 'list_issues'}}, format='json',
            )

        self.assertEqual((answer.status_code, answer.json(), answer['Mcp-Session-Id']), (200, result, 's9'))

    def test_should_refuse_a_connector_the_project_has_off(self) -> None:
        answer = self.client.post(f'/git-gate/{self.base}/connectors/linear/mcp', {'jsonrpc': '2.0', 'id': 1, 'method': 'tools/list'}, format='json')

        self.assertEqual(answer.status_code, 404)

    def test_should_refuse_a_grant_that_is_not_live(self) -> None:
        self.assertEqual(self.client.get('/git-gate/not-a-token/agent/connectors').status_code, 404)
