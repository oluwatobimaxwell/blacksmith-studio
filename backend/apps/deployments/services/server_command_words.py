"""`ServerCommandWords` — how a command the teammate asked for stands, in the words its tool answers with."""

from __future__ import annotations

from apps.deployments.enums import ServerCommandState
from apps.deployments.models import ServerCommand
from apps.deployments.services.server_commands import ANSWER_WITHIN

__all__ = ['ServerCommandWords']

#: Lines of its output answered at most, newest.
OUTPUT_LINES = 300


class ServerCommandWords:
    @staticmethod
    def is_open(command: ServerCommand) -> bool:
        """Still waiting for the person, or still running: the tool asks again."""
        return command.state in OPEN

    @staticmethod
    def told(command: ServerCommand) -> str:
        """What came of it, once it is answered or done."""
        if command.state == ServerCommandState.DECLINED:
            return (
                'The developer declined the command, so it did not run. Do not run it another way: say what you '
                'wanted it for and ask what they would rather do.'
            )
        if command.state == ServerCommandState.EXPIRED:
            minutes = int(ANSWER_WITHIN.total_seconds() // 60)
            return f'The developer did not allow the command within {minutes} minutes, so it did not run. Ask them about it in your reply.'
        lines = command.output.splitlines()
        cut = f'(the last {OUTPUT_LINES} of {len(lines)} lines)\n' if len(lines) > OUTPUT_LINES else ''
        printed = '\n'.join(lines[-OUTPUT_LINES:]) or 'It printed nothing.'
        ended = f'Exit code {command.exit_code}.' if command.exit_code is not None else 'It did not finish.'
        why = f' {command.error}' if command.error else ''
        return f'{ended}{why}\n{cut}{printed}'
