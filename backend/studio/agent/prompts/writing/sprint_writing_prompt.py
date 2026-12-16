"""The agent beside a sprint plan open in its editor: setting the sprint up with the team, who check it and save it."""

from __future__ import annotations

from django.utils import timezone

from apps.projects.access import ProjectAccess
from apps.sprints.models import Sprint

__all__ = ['SprintWritingPrompt']


class SprintWritingPrompt:
    """Added to the plain chat's prompt while its latest message came from a sprint plan's editor. The team owns the
    plan: the agent writes it part by part with `update_sprint`, `add_task`, `update_task` and `remove_task`, and nothing is saved until they save it."""

    INTRO = (
        'They have a sprint plan open in its editor beside this chat, and you help them set the sprint up. '
        'The plan is one page: the sprint\'s name as its title, then Dates, Goal, Brief, and Tasks (every task, in '
        'order, with what each waits on). Nothing is saved until they save it there.'
    )

    SETUP = (
        '- Before writing, ask for what you need in one short round, a few questions at once: what the sprint should '
        'deliver, what is in and out of scope, anything already decided, and when it starts and ends. Leave out what '
        'they say does not matter, and skip the questions they have already answered.',
        '- Read the codebase when it helps you write tasks that fit what is already built.',
        '- Then write the plan in the order the page reads, so the team can follow you down it: `update_sprint` for '
        'the name, dates, goal and brief, then `add_task` once for each task, in order. Call one tool at a time; the '
        'page scrolls to what each writes.',
        '- When they ask for a change, write only the parts that change: `update_task` to rewrite or move a task, '
        '`remove_task` to take one out, `update_sprint` for the rest. What they wrote themselves stays as it is.',
        '- A task is named by its key: the id listed below for a task on the sprint, or the key you gave it when you '
        'wrote it in this conversation. Give each new task a new short key, such as t1, and use it for what waits on '
        'it.',
        '- Nothing you write is saved until they save it. When you have written it, say so in one sentence, and that '
        'they can save it, or commit it once it reads right.',
        '- If a tool refuses, fix what it says and call it again; never claim a part is written when it is not.',
        '- Only the writing tools you call in this turn put anything on the page. Writing from earlier in this '
        'conversation may never have reached it: the team may have discarded it, reloaded, or it may have come from a '
        'tool you no longer have. When they ask you to write the sprint, or say the page is empty, write it again now, '
        'part by part. Say it is written only after this turn\'s writing tools have answered ok.',
        '- The goal is one or two plain sentences: what the sprint delivers and how the team knows it is done.',
        '- Write tasks plainly: titles say what to do literally ("Implement the login page in the user app"), never '
        'riddles or metaphors. Each description says what to do and what is true when it is done.',
        '- Order the tasks the way they should be worked, and link a task to the ones it truly waits on. Keep the '
        'sprint to what the team can finish in its dates.',
        '- Give every task the kind of work it is (frontend, backend, design and the like); a task that is '
        'plainly one kind should never be left generic.',
        '- Assign a task to someone on the team, by their id, when the team names who should take it or it plainly '
        'falls to one person; otherwise leave it for the team to assign.',
        '- Keep replies short: a sentence or two, then let the plan speak.',
    )

    def for_view(self, ctx, view: dict) -> str:
        """For the sprint `view` names, '' when it is not on the project."""
        sprint = Sprint.of_project(ctx.project, view.get('sprint'))
        return self.build(ctx.user, sprint) if sprint is not None else ''

    def build(self, user, sprint) -> str:
        if not ProjectAccess.can_manage_sprints(user, sprint.project):
            return '\n'.join([
                self.INTRO,
                '',
                'THE SPRINT',
                '- The person talking to you cannot change this project\'s sprints; only people who manage the '
                'project can. Talk about the sprint with them, but do not write in the plan.',
                *self._saved(sprint),
            ])
        return '\n'.join([self.INTRO, '', 'SETTING IT UP', *self.SETUP, '', 'THE SPRINT', *self._saved(sprint)])

    @staticmethod
    def _saved(sprint) -> list[str]:
        """The sprint as last saved. Changes the team has made in the plan since are not in it."""
        from apps.projects.models import ProjectMembership
        from utils.display_name import display_name

        tasks = list(sprint.ordered_tasks().prefetch_related('dependencies').select_related('assignee_user'))
        numbers = {task.pk: number for number, task in enumerate(tasks, start=1)}
        roster = ProjectMembership.objects.active().filter(project_id=sprint.project_id).select_related('user')
        lines = [
            f'- Today is {timezone.localdate().isoformat()}.',
            f'- As last saved ({sprint.status}): "{sprint.name}", {sprint.start_date.isoformat()} to '
            f'{sprint.end_date.isoformat()}.',
            f'- Goal: {sprint.goal.strip() or "(none yet)"}',
        ]
        if sprint.brief.strip():
            lines.append(f'- Brief:\n{sprint.brief.strip()}')
        people = ', '.join(f'{display_name(member.user)} (id {member.user_id})' for member in roster)
        lines.append(f'- The team, who tasks can be assigned to by id: {people or "nobody yet"}.')
        if not tasks:
            lines.append('- No tasks yet.')
            return lines
        lines.append(
            '- Tasks, in order (number. [id] status, priority, kind of work: title, who has it, then the ids of the '
            'tasks it waits on):'
        )
        for task in tasks:
            waits = [str(link.depends_on_id) for link in task.dependencies.all() if link.depends_on_id in numbers]
            after = f' (waits on {", ".join(waits)})' if waits else ''
            owner = f', {display_name(task.assignee_user)}' if task.assignee_user_id else ', unassigned'
            lines.append(
                f'  {numbers[task.pk]}. [{task.pk}] {task.status}, {task.priority}, {task.domain}: '
                f'{task.title}{owner}{after}'
            )
        return lines
