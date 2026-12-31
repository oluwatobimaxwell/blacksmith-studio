"""The app tools the developer sees as cards: the runner names them to draw each one's call."""

from __future__ import annotations

__all__ = [
    'APP_TOOLS',
    'ARTIFACT_TOOLS',
    'ASK_TOOL',
    'FLOW_TOOLS',
    'GITHUB_RECONNECT_TOOL',
    'PLAN_TOOL',
    'PREVIEW_TOOLS',
    'RUN_ON_SERVER_TOOL',
    'SECURITY_TOOLS',
    'TASK_CREATE',
    'TASK_TOOLS',
    'TASK_UPDATE',
    'TESTING_TOOLS',
    'app_tool_of',
    'artifact_tool_of',
    'flow_tool_of',
    'preview_tool_of',
    'security_tool_of',
    'testing_tool_of',
]

#: Asking the developer, with Claude Code's own tool: shown to them as a card they answer, inside the agent's turn.
ASK_TOOL = 'AskUserQuestion'
#: Presenting a plan, with Claude Code's own tool, after planning under `/plan`: a card the developer approves or
#: sends back, inside the agent's turn.
PLAN_TOOL = 'ExitPlanMode'
#: A command for the project's server: shown to the developer as a card they allow or decline.
RUN_ON_SERVER_TOOL = 'run_on_server'
#: The agent's list of its turn's work, with Claude Code's own tools: a new task, whose result names the number it
#: was given; a task changed, by that number; and the two that read the list. Shown as one checklist, never as calls.
TASK_CREATE = 'TaskCreate'
TASK_UPDATE = 'TaskUpdate'
TASK_TOOLS = (TASK_CREATE, TASK_UPDATE, 'TaskList', 'TaskGet')
#: Getting the work showing in Previews: each drawn as a card of its own, with what it answered.
PREVIEW_TOOLS = ('deploy_branch', 'watch_deploy', 'server_health', 'check_preview')
#: Writing the project's artifacts: each drawn as a card of the artifact, with what it answered (the new one's id).
ARTIFACT_TOOLS = ('write_document', 'update_document', 'write_page', 'write_whiteboard', 'write_board')
#: Making a Studio app, opening its tab and offering Publish: drawn on the app's card, with what they answered.
APP_TOOLS = ('start_app', 'open_app', 'offer_publish')
#: Acting on the project's security findings: each kept with the findings it acted on, for the chat's details.
SECURITY_TOOLS = ('mute_security_findings', 'write_fix_ticket')
#: Working a Flow ticket: writing its intent or spec, reviewing it, moving it to a stage, or handing it back to its
#: owner. Each drawn as a card of the ticket, with what it answered (a refusal says why).
FLOW_TOOLS = (
    'write_ticket_draft',
    'approve_ticket_draft',
    'ask_for_draft_changes',
    'hand_ticket_back',
    'set_task_status',
)
#: Testing a ticket's work: writing its test cases, trying its preview in a browser, and marking a case passed or
#: failed. Each drawn as a card, with what it answered.
TESTING_TOOLS = ('save_test_cases', 'use_preview', 'mark_test_case')
#: GitHub refused the developer's access: a card with the way to reconnect it.
GITHUB_RECONNECT_TOOL = 'reconnect_github'


def _tool_of(tools: tuple[str, ...], name: str) -> str | None:
    """Which of `tools` a called tool's full name (`mcp__<server>__<tool>`) is, or None."""
    return next((each for each in tools if name.endswith(f'__{each}')), None)


def preview_tool_of(name: str) -> str | None:
    return _tool_of(PREVIEW_TOOLS, name)


def artifact_tool_of(name: str) -> str | None:
    return _tool_of(ARTIFACT_TOOLS, name)


def app_tool_of(name: str) -> str | None:
    return _tool_of(APP_TOOLS, name)


def security_tool_of(name: str) -> str | None:
    return _tool_of(SECURITY_TOOLS, name)


def flow_tool_of(name: str) -> str | None:
    return _tool_of(FLOW_TOOLS, name)


def testing_tool_of(name: str) -> str | None:
    return _tool_of(TESTING_TOOLS, name)
