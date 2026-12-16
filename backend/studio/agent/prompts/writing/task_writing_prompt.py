"""The agent beside a task open in its editor: writing it with the team, who check it and save it."""

from __future__ import annotations

from apps.projects.access import ProjectAccess
from apps.sprints.services.page_views.task_writing_page import TaskWritingPage

__all__ = ['TaskWritingPrompt']


class TaskWritingPrompt:
    """Added to the plain chat's prompt while its latest message came from a task's editor. The agent writes the task
    part by part with `update_task`, and nothing is saved until the team saves it."""

    INTRO = (
        'They have a task open in its editor beside this chat, and you help them write it. The page '
        'reads: the title, then who it is for, the kind of work and its priority, then Description, then Waits on '
        '(the tasks on the sprint that have to be done first). Nothing is saved until they save it there.'
    )

    WRITING = (
        '- If what the task is for is unclear, ask in one short round first: what it should do, and what is true '
        'when it is done. Skip what they have already said.',
        '- Read the codebase when it helps you write a task that fits what is already built.',
        '- Then write the task with `update_task`, giving the parts it needs: its title, who it is for, the kind of '
        'work and its priority, its description, and what it waits on (`depends_on`) when it truly waits on other '
        'tasks. The page scrolls to what it writes.',
        '- When they ask for a change, write only the parts that change. What they wrote themselves stays as it is.',
        '- Only the writing tools you call in this turn put anything on the page. Writing from earlier in this '
        'conversation may never have reached it: they may have reloaded or discarded it. When they ask you to write '
        'the task, or say the page is empty, write it again now. Say it is written only after this turn\'s writing '
        'tools have answered ok, then say in one sentence that they can save it.',
        '- If a tool refuses, fix what it says and call it again; never claim a part is written when it is not.',
        '- The title says what to do literally ("Implement the login page in the user app"), never a riddle or a '
        'metaphor. The description says what to do and what is true when it is done, plainly.',
        '- Give the task the kind of work it is (frontend, backend, design and the like); a task that is plainly one '
        'kind is never left generic.',
        '- Assign it to someone on the team, by their id, when they name who should take it or it plainly falls to '
        'one person; otherwise leave it for the team to assign.',
        '- Keep replies short: a sentence or two, then let the page speak.',
    )

    def for_view(self, ctx, view: dict) -> str:
        """For the task `view` names, '' when it is not on the project."""
        found = TaskWritingPage.open(ctx.project, view)
        return self.build(ctx.user, *found) if found is not None else ''

    def build(self, user, sprint, task) -> str:
        """For `task` on `sprint`; `task` is None for one not saved yet."""
        facts = [*self._sprint(sprint), *self._task(task), *self._others(sprint, task), self._roster(sprint)]
        if not ProjectAccess.can_manage_sprints(user, sprint.project):
            return '\n'.join([
                self.INTRO,
                '',
                'THE TASK',
                '- The person talking to you cannot change this project\'s tasks; only people who manage the project '
                'can. Talk about the task with them, but do not write in it.',
                *facts,
            ])
        return '\n'.join([self.INTRO, '', 'WRITING IT', *self.WRITING, '', 'THE TASK', *facts])

    @staticmethod
    def _sprint(sprint) -> list[str]:
        lines = [f'- On the sprint "{sprint.name}" ({sprint.status}), {sprint.start_date.isoformat()} to '
                 f'{sprint.end_date.isoformat()}.']
        if sprint.goal.strip():
            lines.append(f'- The sprint\'s goal: {sprint.goal.strip()}')
        return lines

    @staticmethod
    def _task(task) -> list[str]:
        """The task as last saved. Changes the team has made on the page since are not in it."""
        from utils.display_name import display_name

        if task is None:
            return ['- This is a new task, not saved yet.']
        owner = display_name(task.assignee_user) if task.assignee_user_id else 'unassigned'
        waits = ', '.join(str(link.depends_on_id) for link in task.dependencies.all()) or 'nothing'
        return [
            f'- As last saved: [{task.pk}] {task.code} "{task.title}", {task.status}, {task.priority} priority, '
            f'{task.domain}, {owner}, waits on {waits}.',
            f'- Description as last saved:\n{task.description.strip() or "(none yet)"}',
        ]

    @staticmethod
    def _others(sprint, task) -> list[str]:
        others = sprint.ordered_tasks().select_related('assignee_user')
        if task is not None:
            others = others.exclude(pk=task.pk)
        others = list(others)
        if not others:
            return ['- No other tasks on the sprint.']
        return [
            '- The other tasks on the sprint, which it can wait on by id ([id] code, status, kind of work: title):',
            *(f'  [{other.pk}] {other.code}, {other.status}, {other.domain}: {other.title}' for other in others),
        ]

    @staticmethod
    def _roster(sprint) -> str:
        from apps.projects.models import ProjectMembership
        from utils.display_name import display_name

        roster = ProjectMembership.objects.active().filter(project_id=sprint.project_id).select_related('user')
        people = ', '.join(f'{display_name(member.user)} (id {member.user_id})' for member in roster)
        return f'- The team, who it can be assigned to by id: {people or "nobody yet"}.'
