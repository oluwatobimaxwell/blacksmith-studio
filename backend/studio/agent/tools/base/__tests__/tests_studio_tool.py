"""A studio tool: its schema from its arguments, and the base's checks before it acts."""

from __future__ import annotations

from types import SimpleNamespace

from django.test import SimpleTestCase
from pydantic import Field

from studio.agent.tools.base import (
    Clearable,
    Needs,
    Permissions,
    StudioContext,
    StudioTool,
    Surface,
    ToolArguments,
    ToolRegistry,
    ToolResult,
    checked,
)
from studio.agent.tools.base.tool_schema import ToolSchema


class _Arguments(ToolArguments):
    title: str = Field(description='The ticket title.')
    points: int = 1
    note: str | None = Field(default=None, description='A note.')


class _AssignArguments(ToolArguments):
    assignee_user_id: int | None = Clearable(description='Who has it, or null for nobody.')


class _EchoTool(StudioTool):
    name = 'echo'
    description = 'Echo the title.'
    Arguments = _Arguments

    @checked
    def act(self, ctx, args, found):
        return ToolResult.ok(title=args.title, points=args.points)


class _TicketTool(_EchoTool):
    name = 'ticket_echo'
    needs = (Needs.PROJECT, Needs.TICKET)


class _RepositoryTool(_EchoTool):
    name = 'repository_echo'
    needs = (Needs.PROJECT, Needs.REPOSITORY)


class _ManagersTool(_EchoTool):
    name = 'managers_echo'
    permissions = [Permissions.MANAGE_PROJECT]


class _EnvironmentManagersTool(_EchoTool):
    name = 'environment_managers_echo'
    permissions = [Permissions.VIEW_ENVIRONMENT, Permissions.MANAGE_ENVIRONMENT]


def context(**fields) -> StudioContext:
    return StudioContext(**{'user': None, 'project': SimpleNamespace(id=1), 'surface': Surface.CHAT, **fields})


def holding(*capabilities: str):
    return lambda capability: capability in capabilities


class StudioToolTests(SimpleTestCase):
    def test_should_show_the_agent_a_schema_made_from_its_arguments(self) -> None:
        schema = _EchoTool.schema()
        self.assertEqual(schema['required'], ['title'])
        self.assertEqual(schema['properties']['title'], {'description': 'The ticket title.', 'type': 'string'})
        self.assertNotIn('title', {key for key in schema if key != 'properties'})
        self.assertEqual(schema['properties']['note'], {'type': 'string', 'description': 'A note.'})
        self.assertFalse(schema['additionalProperties'])

    def test_should_let_a_clearable_argument_be_null_and_tell_it_from_one_left_out(self) -> None:
        self.assertEqual(
            ToolSchema.of(_AssignArguments)['properties']['assignee_user_id'],
            {'type': ['integer', 'null'], 'description': 'Who has it, or null for nobody.'},
        )
        self.assertEqual(_AssignArguments.model_validate({}).model_fields_set, set())
        self.assertEqual(_AssignArguments.model_validate({'assignee_user_id': None}).model_fields_set, {'assignee_user_id'})

    def test_should_act_with_the_arguments_it_was_given(self) -> None:
        result = _EchoTool().call(context(), {'title': 'Login', 'points': 3})
        self.assertEqual(result.to_chat(), {'ok': True, 'title': 'Login', 'points': 3})

    def test_should_refuse_arguments_it_does_not_take(self) -> None:
        result = _EchoTool().call(context(), {'points': 'many'})
        self.assertEqual(result.reason, 'bad_arguments')
        self.assertIn('title', result.message)

    def test_should_refuse_without_a_project(self) -> None:
        result = _EchoTool().call(context(project=None), {'title': 'Login'})
        self.assertEqual(result.to_chat()['reason'], 'no_project')

    def test_should_refuse_a_ticket_tool_outside_a_ticket(self) -> None:
        self.assertEqual(_TicketTool().call(context(), {'title': 'Login'}).reason, 'not_a_ticket')
        self.assertTrue(_TicketTool().call(context(task=object()), {'title': 'Login'}).is_ok)

    def test_should_refuse_with_the_first_need_not_in_place(self) -> None:
        self.assertEqual(_RepositoryTool().call(context(project=None), {'title': 'Login'}).reason, 'no_project')
        self.assertEqual(_RepositoryTool().call(context(), {'title': 'Login'}).reason, 'no_repository')
        connected = SimpleNamespace(id=1, repo_full_name='acme/atlas')
        self.assertTrue(_RepositoryTool().call(context(project=connected), {'title': 'Login'}).is_ok)

    def test_should_refuse_someone_without_the_permission(self) -> None:
        result = _ManagersTool().call(context(), {'title': 'Login'})
        self.assertEqual((result.reason, result.message), ('not_allowed', Permissions.MANAGE_PROJECT.refusal))
        self.assertTrue(_ManagersTool().call(context(holds=holding('can_manage_project')), {'title': 'Login'}).is_ok)

    def test_should_need_every_permission_and_refuse_with_the_first_missing(self) -> None:
        call = _EnvironmentManagersTool().call
        self.assertEqual(call(context(), {'title': 'Login'}).message, Permissions.VIEW_ENVIRONMENT.refusal)
        only_view = context(holds=holding('can_view_project_environment'))
        self.assertEqual(call(only_view, {'title': 'Login'}).message, Permissions.MANAGE_ENVIRONMENT.refusal)
        both = context(holds=holding('can_view_project_environment', 'can_manage_project_environment'))
        self.assertTrue(call(both, {'title': 'Login'}).is_ok)

    def test_should_say_a_waiting_answer_is_still_coming(self) -> None:
        answer = ToolResult.waiting('deploy-1', 'The deploy is still running.').to_chat()
        self.assertEqual(answer, {'ok': True, 'waiting': True, 'waiting_on': 'deploy-1', 'message': 'The deploy is still running.'})

    def test_should_keep_tools_outside_a_capability_folder_out_of_the_registry(self) -> None:
        self.assertIsNone(ToolRegistry.named('echo'))
