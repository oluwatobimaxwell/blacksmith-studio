"""`CodebaseQuestionThread` — what the wait looks like."""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase

from apps.ai.models import (
    Conversation,
    ConversationKind,
    Message,
    MessageRole,
)
from apps.ai.services.codebase_question import (
    CodebaseQuestionThread,
)
from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser


def _tool(name: str, summary: str) -> dict:
    return {'kind': 'tool', 'name': name, 'summary': summary}


class DescribeTests(TestCase):
    """Pure: one line of plain English for a step."""

    def test_should_name_the_file_being_read(self) -> None:
        self.assertEqual(
            CodebaseQuestionThread.describe(
                _tool('Read', 'file_path=/workspace/abc-123/api/views.py'),
            ),
            'reading `api/views.py`',
        )

    def test_should_drop_the_workspace_and_the_project_id(self) -> None:
        """Neither means anything to the person reading, and the id is
        our bookkeeping rather than theirs."""
        line = CodebaseQuestionThread.describe(
            _tool('Read', 'file_path=/workspace/abc-123/a.py'),
        )

        self.assertNotIn('/workspace', line)
        self.assertNotIn('abc-123', line)

    def test_should_say_something_generic_for_the_project_root(
        self,
    ) -> None:
        self.assertEqual(
            CodebaseQuestionThread.describe(
                _tool('Read', 'file_path=/workspace/abc-123'),
            ),
            'looking through the code',
        )

    def test_should_read_each_tool_in_its_own_words(self) -> None:
        self.assertEqual(
            CodebaseQuestionThread.describe(_tool('Grep', 'pattern=TODO')),
            'searching for `TODO`',
        )
        self.assertEqual(
            CodebaseQuestionThread.describe(_tool('Glob', 'pattern=**/*.py')),
            'looking for `**/*.py`',
        )
        self.assertEqual(
            CodebaseQuestionThread.describe(
                _tool('Bash', 'command=git log -1'),
            ),
            'running `git log -1`',
        )

    def test_should_take_only_the_first_argument(self) -> None:
        self.assertEqual(
            CodebaseQuestionThread.describe(
                _tool('Grep', 'pattern=TODO, output_mode=content, -n=True'),
            ),
            'searching for `TODO`',
        )

    def test_should_shorten_a_runaway_argument(self) -> None:
        line = CodebaseQuestionThread.describe(
            _tool('Bash', f'command={"x" * 300}'),
        )

        self.assertIn('…', line)
        self.assertLess(len(line), 120)

    def test_should_say_nothing_for_a_step_not_worth_showing(self) -> None:
        for event in (
            {'kind': 'text', 'text': 'thinking'},
            {'kind': 'tool_result', 'failed': False, 'size': 40},
            {'kind': 'text_delta', 'text': 'a'},
            {'kind': 'status', 'subtype': 'init'},
        ):
            self.assertEqual(CodebaseQuestionThread.describe(event), '')


class ThreadTests(TestCase):
    def setUp(self) -> None:
        user = CustomUser.objects.create_user(
            email='owner@example.com', password='x', first_name='O',
        )
        project = Project.objects.create(
            user=user, name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        self.conversation = Conversation.objects.create(
            project=project, kind=ConversationKind.ONE_TO_ONE,
        )
        self.thread = CodebaseQuestionThread(self.conversation)

    @property
    def _text(self) -> str:
        return Message.objects.get(
            conversation=self.conversation,
        ).content_blocks[0]['text']

    def test_should_be_in_the_thread_before_any_work_starts(self) -> None:
        """The whole point: never a stretch where nothing is there."""
        self.thread.open()

        self.assertEqual(Message.objects.count(), 1)
        self.assertEqual(self._text, CodebaseQuestionThread.opening)
        self.assertEqual(
            Message.objects.get().role, MessageRole.ASSISTANT,
        )

    def test_should_grow_into_the_answer_rather_than_be_replaced(
        self,
    ) -> None:
        """One message throughout — the thread never shows two turns
        for one question."""
        self.thread.open()
        self.thread.close('It goes through `checkout.py:40`.')

        self.assertEqual(Message.objects.count(), 1)
        self.assertEqual(self._text, 'It goes through `checkout.py:40`.')

    def test_should_show_what_it_is_doing_as_it_goes(self) -> None:
        self.thread.open()
        self.thread._last_write = 0  # past the throttle
        self.thread.progress(_tool('Read', 'file_path=/workspace/a/x.py'))

        self.assertIn(CodebaseQuestionThread.opening, self._text)
        self.assertIn('reading `x.py`', self._text)

    def test_should_not_rewrite_faster_than_it_can_be_read(self) -> None:
        """A dozen files a second would make the line flicker."""
        self.thread.open()
        self.thread.progress(_tool('Read', 'file_path=/workspace/a/x.py'))

        self.assertEqual(self._text, CodebaseQuestionThread.opening)

    def test_should_not_rewrite_for_the_same_step_twice(self) -> None:
        self.thread.open()
        self.thread._last_write = 0
        self.thread.progress(_tool('Read', 'file_path=/workspace/a/x.py'))
        with patch.object(CodebaseQuestionThread, '_rewrite') as rewrite:
            self.thread.progress(_tool('Read', 'file_path=/workspace/a/x.py'))

        rewrite.assert_not_called()

    def test_should_say_so_rather_than_leave_it_reading_forever(
        self,
    ) -> None:
        self.thread.open()
        answered = self.thread.close(None)

        self.assertFalse(answered)
        self.assertEqual(self._text, CodebaseQuestionThread.unavailable)

    def test_should_treat_a_blank_answer_as_no_answer(self) -> None:
        self.thread.open()

        self.assertFalse(self.thread.close('   '))
        self.assertEqual(self._text, CodebaseQuestionThread.unavailable)

    def test_should_push_every_rewrite_after_the_first(self) -> None:
        """`message.created` carries the opening line; the post-save
        receiver deliberately does not fire again."""
        target = 'apps.ai.services.message_push.broadcast_message_updated'
        with patch(target) as updated:
            self.thread.open()
            self.thread.close('Done.')

        updated.assert_called_once()
