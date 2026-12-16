"""`/plan`: the turn is planned in Claude Code's plan mode, the plan waits on the developer's decision inside the
reply, and nothing is changed until they approve it."""

from __future__ import annotations

import asyncio
from types import SimpleNamespace
from unittest import mock

from django.test import SimpleTestCase

from services.claude_code.server.command_guard import CommandGuard
from services.claude_code.server.plan_command import PlanCommand
from services.claude_code.server.plan_decision import PlanDecision
from services.claude_code.server.plan_mode import PlanMode
from services.claude_code.server.planning_rules import PlanningRules
from services.claude_code.server.refusal import Refusal
from services.claude_code.server.question_gate import QuestionGate
from services.claude_code.server.read_only_command import ReadOnlyCommand
from services.claude_code.server.__tests__.permission_fakes import Asking, in_loop, until_open

PLAN = {'plan': '1. Add the login form.\n2. Test it.'}
READ_TICKET = 'mcp__blacksmith__read_ticket'


class Switches:
    """Stands in for the SDK's client: the modes it was switched to."""

    def __init__(self) -> None:
        self.modes: list[str] = []

    async def set_permission_mode(self, mode: str) -> None:
        self.modes.append(mode)


async def _planning(asking: Asking) -> tuple[QuestionGate, Switches]:
    client = Switches()
    await asking.session.plan.enter(client, asking.events.append)
    gate = QuestionGate(asking.session.questions, asking.events.append, plan=asking.session.plan, planning=PlanningRules(asking.session.plan, [READ_TICKET]))
    return gate, client


class PlanGateTests(SimpleTestCase):
    def test_should_build_in_the_same_reply_once_the_plan_is_approved(self) -> None:
        async def script(asking: Asking):
            gate, client = await _planning(asking)
            call = asyncio.create_task(gate('ExitPlanMode', PLAN, SimpleNamespace(tool_use_id='p-1')))
            await until_open(asking.session)
            taken = asking.session.questions.answer('p-1', {'approve': True})
            result = await call
            await asyncio.sleep(0)
            return taken, result, client.modes, asking.session.plan.is_on, asking.events

        taken, result, modes, is_on, events = in_loop(script)

        self.assertEqual(taken, 'taken')
        self.assertEqual(result.updated_input, PLAN)
        self.assertEqual((modes, is_on), (['plan', 'default'], False))
        self.assertEqual(
            [(event.kind, event.detail) for event in events],
            [('planning', {'on': True}), ('answered', {'id': 'p-1', 'approved': True}), ('planning', {'on': False})],
        )

    def test_should_send_the_plan_back_with_the_note_and_keep_planning(self) -> None:
        async def script(asking: Asking):
            gate, _ = await _planning(asking)
            call = asyncio.create_task(gate('ExitPlanMode', PLAN, SimpleNamespace(tool_use_id='p-1')))
            await until_open(asking.session)
            asking.session.put('Add a step for the error state')
            return await call, asking.session.plan.is_on

        result, is_on = in_loop(script)

        self.assertIn('Add a step for the error state', result.message)
        self.assertIn('present it again with ExitPlanMode', result.message)
        self.assertTrue(is_on)

    def test_should_change_nothing_but_let_tools_that_only_read_run_while_planning(self) -> None:
        async def script(asking: Asking):
            gate, _ = await _planning(asking)
            return (
                await gate('Write', {'file_path': 'a.py'}, SimpleNamespace(tool_use_id='w')),
                await gate('mcp__blacksmith__move_task', {}, SimpleNamespace(tool_use_id='m')),
                await gate(READ_TICKET, {'code': 'T-1'}, SimpleNamespace(tool_use_id='r')),
            )

        write, move, read = in_loop(script)

        self.assertEqual((write.message, move.message), (PlanMode.CHANGE_NOTHING, PlanMode.CHANGE_NOTHING))
        self.assertEqual(read.updated_input, {'code': 'T-1'})

    def test_should_refuse_a_plan_where_nobody_can_decide_on_it(self) -> None:
        async def script(asking: Asking):
            gate, _ = await _planning(asking)
            nobody = QuestionGate(None, asking.events.append, plan=asking.session.plan)
            return await nobody('ExitPlanMode', PLAN, SimpleNamespace(tool_use_id='p'))

        self.assertEqual(in_loop(script).message, QuestionGate.NO_PLAN)


class PlanDecisionTests(SimpleTestCase):
    def test_should_read_an_approval_a_note_a_skip_and_refuse_anything_else(self) -> None:
        self.assertTrue(PlanDecision.parse({'approve': True}).is_approved)
        self.assertEqual(PlanDecision.parse({'note': ' Smaller steps '}).note, 'Smaller steps')
        self.assertEqual(PlanDecision.parse({'skip': True}), Refusal(PlanDecision.SKIPPED))
        self.assertIsNone(PlanDecision.parse({'note': '  '}))
        self.assertIsNone(PlanDecision.parse({'answers': {'Which?': 'A'}}))

    def test_should_stop_a_waiting_plan_with_the_reply(self) -> None:
        async def script(asking: Asking):
            gate, _ = await _planning(asking)
            call = asyncio.create_task(gate('ExitPlanMode', PLAN, SimpleNamespace(tool_use_id='p-1')))
            await until_open(asking.session)
            asking.session.questions.withdraw(Refusal.stopped())
            return await call

        result = in_loop(script)

        self.assertEqual((result.message, result.interrupt), (Refusal.STOPPED, True))


class PlanCommandTests(SimpleTestCase):
    def test_should_take_the_command_out_of_the_message(self) -> None:
        self.assertEqual(PlanCommand.split('/plan the login page'), (True, 'the login page'))
        self.assertEqual(PlanCommand.split('/plan'), (True, PlanCommand.DEFAULT))
        self.assertEqual(PlanCommand.split('/planner please'), (False, '/planner please'))
        self.assertEqual(PlanCommand.split('make a /plan'), (False, 'make a /plan'))

    def test_should_take_it_out_of_a_message_with_pictures(self) -> None:
        picture = {'type': 'image', 'source': {'type': 'url', 'url': 'https://b/shot'}}

        asked, content = PlanCommand.split([{'type': 'text', 'text': '/plan like this'}, picture])

        self.assertEqual((asked, content), (True, [{'type': 'text', 'text': 'like this'}, picture]))


class ReadOnlyCommandTests(SimpleTestCase):
    def test_should_let_commands_that_only_read_run(self) -> None:
        for command in ('ls -la src', 'git diff main...HEAD', 'grep -rn login src | head -20', 'cat a.py 2>/dev/null',
                        'find . -name "*.py" | wc -l', 'git log --oneline -5 && git status'):
            self.assertTrue(ReadOnlyCommand.allows(command), command)

    def test_should_hold_back_commands_that_change_something(self) -> None:
        for command in ('touch made-by-bash', 'echo hi > a.txt', 'cat a >> b', 'git commit -m x', 'rm -rf build',
                        'find . -name "*.pyc" -delete', 'ls && npm install', 'echo $(rm a)', 'git branch -D old',
                        'sed -i s/a/b/ a.py', ''):
            self.assertFalse(ReadOnlyCommand.allows(command), command)


class CommandGuardPlanningTests(SimpleTestCase):
    def _check(self, command: str, *, is_planning: bool) -> dict:
        plan = PlanMode()
        plan.is_on = is_planning
        guard = CommandGuard(also=PlanningRules(plan).command_refusal)
        with mock.patch.dict('sys.modules', {'claude_agent_sdk': SimpleNamespace()}):
            return asyncio.run(guard.check({'tool_input': {'command': command}}, 'tu-1', None))

    def test_should_refuse_a_command_that_changes_something_only_while_planning(self) -> None:
        refused = self._check('touch made-by-bash', is_planning=True)['hookSpecificOutput']

        self.assertEqual((refused['permissionDecision'], refused['permissionDecisionReason']), ('deny', PlanMode.CHANGE_NOTHING))
        self.assertEqual(self._check('ls', is_planning=True), {})
        self.assertEqual(self._check('touch made-by-bash', is_planning=False), {})


class ReadOnlyToolsTests(SimpleTestCase):
    def test_should_name_the_studio_and_connector_tools_that_only_read(self) -> None:
        from services.claude_code.server.app_tool_spec import AppToolSpec
        from services.claude_code.server.app_tools import AppTools
        from services.claude_code.server.connector_servers import ConnectorServers

        tools = AppTools('http://gate/agent')
        tools._specs = (AppToolSpec('read_ticket', '', {}, is_read_only=True), AppToolSpec('move_task', '', {}))
        connectors = ConnectorServers('http://gate/agent')
        connectors._connectors = [{'name': 'linear', 'url': 'u', 'read_only_tools': ['list_issues']}]

        self.assertEqual(tools.read_only(), ('mcp__blacksmith__read_ticket',))
        self.assertEqual(connectors.read_only(), ['mcp__linear__list_issues'])
