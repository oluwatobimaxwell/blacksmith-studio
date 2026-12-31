"""One agent job, reported as it happens.

The trail behind a piece of slow work, and the reporter that fills it.
Shared by the code review and the implementation run, which produce
the same kind of fact and are watched on the same kind of panel — so
these are tested once, here, rather than once per flow.

The failure worth ruling out runs through all of it: this callable is
handed to the loop reading somebody's repository, and a throw from it
would take down the work it was describing.
"""

from __future__ import annotations

import json
from unittest import mock

from django.test import SimpleTestCase

from services.developer.progress import WorkProgress, WorkTrail
from services.developer.progress.trail import STEP


class WorkTrailTests(SimpleTestCase):
    def _pushing(self, seq: int):
        client = mock.Mock()
        client.pipeline.return_value.execute.return_value = [seq, True]
        return client

    def test_should_number_a_step_from_the_counter(self) -> None:
        """Not from the list's length. The list is trimmed, so its
        length stops counting at the cap and a reader merging on it
        would see the numbers stall and then collide."""
        trail = WorkTrail('review', client=self._pushing(7))

        self.assertEqual(trail.push(11, 'reading `views.py`'), 7)

    def test_should_keep_the_step_under_its_own_key(self) -> None:
        client = self._pushing(1)

        WorkTrail('review', client=client).push(11, 'reading `views.py`')

        pushed = client.pipeline.return_value.rpush.call_args
        self.assertEqual(pushed.args[0], 'work:trail:review:11')
        self.assertIn('reading `views.py`', pushed.args[1])

    def test_should_cap_what_one_job_keeps(self) -> None:
        """A panel shows recent activity, not an audit log."""
        client = self._pushing(1)

        WorkTrail('review', client=client, max_steps=5).push(11, 'a step')

        self.assertEqual(
            client.pipeline.return_value.ltrim.call_args.args,
            ('work:trail:review:11', -5, -1),
        )

    def test_should_ignore_a_step_with_nothing_in_it(self) -> None:
        client = self._pushing(1)

        self.assertEqual(WorkTrail('review', client=client).push(11, '  '), 0)
        client.pipeline.return_value.rpush.assert_not_called()

    def test_should_read_the_steps_oldest_first(self) -> None:
        read = WorkTrail.steps([
            '{"seq": 1, "line": "reading `a.py`"}',
            '{"seq": 2, "line": "searching for `TODO`"}',
        ])

        self.assertEqual([step.seq for step in read], [1, 2])
        self.assertEqual(read[1].line, 'searching for `TODO`')

    def test_should_not_let_one_bad_entry_empty_the_panel(self) -> None:
        read = WorkTrail.steps(['not json', '{"seq": 2, "line": "ok"}'])

        self.assertEqual([step.line for step in read], ['ok'])

    def test_should_show_nothing_when_redis_is_unreachable(self) -> None:
        """The panel loses its contents and the work carries on."""
        client = mock.Mock()
        client.lrange.side_effect = OSError('no route')

        self.assertEqual(WorkTrail('review', client=client).for_key(11), [])

    def test_should_survive_a_broker_that_is_not_redis(self) -> None:
        """A test run's `memory://` never reaches the wire — it raises
        on the way to the client. The snapshot endpoint must not 500
        over a panel."""
        client = mock.Mock()
        client.lrange.side_effect = ValueError('bad scheme')

        self.assertEqual(WorkTrail('review', client=client).for_key(11), [])

    def test_should_read_every_key_in_one_trip(self) -> None:
        """A surface drawing three panels should not cost three
        round trips to answer one request."""
        client = mock.Mock()
        client.pipeline.return_value.execute.return_value = [
            ['{"seq": 1, "line": "reading `a.py`"}'],
            [],
        ]

        read = WorkTrail('review', client=client).for_keys([3, 8])

        self.assertEqual([step.line for step in read[3]], ['reading `a.py`'])
        self.assertEqual(read[8], [])

    def test_should_clear_every_key_for_a_job(self) -> None:
        """The counter as well as the list — a trail that kept its
        counter would number the next job's first step in the
        hundreds — and the outputs kept beside its steps."""
        client = mock.Mock()

        WorkTrail('review', client=client).clear(11)

        client.delete.assert_called_once_with(
            'work:trail:review:11', 'work:trail_seq:review:11', 'work:trail_output:review:11',
            'work:trail_file:review:11',
        )

    def test_should_keep_the_file_an_edit_left_and_read_it_back(self) -> None:
        change = {'path': 'api/views.py', 'status': 'modified', 'additions': 2, 'deletions': 0, 'patch': '@@ -1 +1,3 @@'}
        client = mock.Mock()
        client.hgetall.return_value = {'toolu_1': json.dumps(change), 'toolu_2': 'not json'}
        trail = WorkTrail('run', client=client)

        trail.keep_file(7, 'toolu_1', change)

        key, ref, kept = client.pipeline.return_value.hset.call_args.args
        self.assertEqual((key, ref, json.loads(kept)), ('work:trail_file:run:7', 'toolu_1', change))
        self.assertEqual(trail.files(7), {'toolu_1': change})

    def test_should_add_to_a_steps_output_and_keep_only_its_end(self) -> None:
        from services.developer.progress.trail import MAX_OUTPUT_CHARS

        client = mock.Mock()
        client.hget.return_value = 'x' * MAX_OUTPUT_CHARS

        WorkTrail('run', client=client).add_output(7, 'toolu_1', 'passed')

        key, ref, kept = client.pipeline.return_value.hset.call_args.args
        self.assertEqual((key, ref), ('work:trail_output:run:7', 'toolu_1'))
        self.assertEqual(len(kept), MAX_OUTPUT_CHARS)
        self.assertTrue(kept.endswith('passed'))

    def test_should_replace_a_steps_output_with_the_whole_of_it(self) -> None:
        client = mock.Mock()

        WorkTrail('run', client=client).add_output(7, 'toolu_1', 'all of it', whole=True)

        client.hget.assert_not_called()
        self.assertEqual(client.pipeline.return_value.hset.call_args.args[2], 'all of it')

    def test_should_keep_a_steps_tool_call(self) -> None:
        client = self._pushing(5)

        WorkTrail('run', client=client).push(7, 'running `pytest`', ref='toolu_1')

        stored = client.pipeline.return_value.rpush.call_args.args[1]
        self.assertIn('"ref": "toolu_1"', stored)


class WorkProgressTests(SimpleTestCase):
    def _progress(self):
        trail = mock.Mock()
        trail.push.return_value = 1
        return WorkProgress(
            key=11, project_id='p', task_id='t', trail=trail,
        ), trail

    def test_should_render_a_tool_step_as_plain_english(self) -> None:
        progress, trail = self._progress()

        with mock.patch.object(WorkProgress, '_publish'):
            progress.step({
                'kind': 'tool', 'name': 'Read',
                'summary': 'file_path=/workspace/p-1/api/views.py',
            })

        self.assertEqual(
            trail.push.call_args.args, (11, 'reading `api/views.py`'),
        )

    def test_should_keep_the_agents_task_list_as_a_todo_step(self) -> None:
        progress, trail = self._progress()
        tasks = {'tasks': [{'id': '1', 'subject': 'Run the tests', 'active_form': '', 'status': 'in_progress'}]}

        with mock.patch.object(WorkProgress, '_publish'):
            progress.step({'kind': 'tool', 'id': 'tu-1', 'name': 'TaskUpdate', 'todo': tasks})

        self.assertEqual(trail.push.call_args.args, (11, json.dumps(tasks)))
        self.assertEqual(trail.push.call_args.kwargs['kind'], 'todo')

    def test_should_pass_the_agents_own_lines_through(self) -> None:
        progress, trail = self._progress()

        with mock.patch.object(WorkProgress, '_publish'):
            progress.step({'kind': 'log', 'line': 'cloning the tree'})

        self.assertEqual(
            trail.push.call_args.args, (11, 'cloning the tree'),
        )

    def test_should_drop_a_step_it_has_no_sentence_for(self) -> None:
        progress, trail = self._progress()

        with mock.patch.object(WorkProgress, '_publish'):
            progress.step({'kind': 'result'})

        trail.push.assert_not_called()

    def test_should_keep_the_same_command_run_twice(self) -> None:
        """Two runs of one command are two steps, each with its own output."""
        progress, trail = self._progress()

        with mock.patch.object(WorkProgress, '_publish'):
            progress.step({'kind': 'tool', 'id': 'toolu_1', 'name': 'Bash', 'summary': 'command=pytest'})
            progress.step({'kind': 'tool', 'id': 'toolu_2', 'name': 'Bash', 'summary': 'command=pytest'})

        self.assertEqual([c.kwargs['ref'] for c in trail.push.call_args_list], ['toolu_1', 'toolu_2'])

    def test_should_not_repeat_itself(self) -> None:
        """An agent reading one long file emits the same summary
        several times over. Four identical lines read as a stutter,
        not as progress."""
        progress, trail = self._progress()
        step = {
            'kind': 'tool', 'name': 'Read',
            'summary': 'file_path=/workspace/p-1/api/views.py',
        }

        with mock.patch.object(WorkProgress, '_publish'):
            progress.step(step)
            progress.step(step)

        self.assertEqual(trail.push.call_count, 1)

    def test_should_take_a_sentence_somebody_already_wrote(self) -> None:
        """The container coming up is not the agent, and reads to a
        person exactly like the steps that are."""
        progress, trail = self._progress()

        with mock.patch.object(WorkProgress, '_publish'):
            progress.note('starting the sandbox')

        self.assertEqual(
            trail.push.call_args.args, (11, 'starting the sandbox'),
        )

    def test_should_never_raise_into_the_agent_loop(self) -> None:
        """This callable is handed to the loop reading the change. A
        throw from it would take down the read it was describing."""
        progress, trail = self._progress()
        trail.push.side_effect = OSError('no route')

        with mock.patch.object(WorkProgress, '_publish'):
            progress.step({'kind': 'tool', 'name': 'Read', 'summary': 'x'})

    def test_should_carry_the_step_and_its_number_to_the_reader(self) -> None:
        from services.developer.progress import ReviewProgress

        trail = mock.Mock()
        trail.push.return_value = 4
        progress = ReviewProgress(project_id='p', pr_number=11, task_id='t', trail=trail)

        with mock.patch('apps.realtime_v2.RealtimeBus') as bus:
            progress.note('starting the sandbox')

        bus.code_review_step.publish.assert_called_once_with(
            'p', 'step', pr_number=11, task_id='t', line='starting the sandbox', seq=4, kind=STEP, at=mock.ANY,
        )

    def test_should_not_let_a_broadcast_failure_stop_the_read(self) -> None:
        from services.developer.progress import ReviewProgress

        progress = ReviewProgress(project_id='p', pr_number=11, trail=mock.Mock())

        with mock.patch('apps.realtime_v2.RealtimeBus') as bus:
            bus.code_review_step.publish.side_effect = RuntimeError('no layer')
            progress.note('starting the sandbox')
