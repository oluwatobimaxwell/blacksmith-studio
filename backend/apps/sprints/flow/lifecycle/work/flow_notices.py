"""`FlowNotices` — a stage action telling people about the ticket: its owner, or everyone on the project. One notice
per person, event and `occasion`, so a run sent again never tells anyone twice."""

from __future__ import annotations

from apps.sprints.models import Task


class FlowNotices:
    @staticmethod
    def entry(task: Task) -> str:
        """This time the ticket came into the stage it is in: its latest status change, so a notice is sent once each
        time, and again when it comes back later."""
        from apps.sprints.models import TaskStatusChange

        change = TaskStatusChange.objects.filter(task=task, to_status=task.status).order_by('-created_at').first()
        return f'{task.status}:{change.pk if change else ""}'

    @staticmethod
    def context(task: Task) -> dict[str, str]:
        return {'task_id': str(task.pk), 'project_id': str(task.sprint.project_id), 'sprint_id': str(task.sprint_id)}

    def tell_owner(self, task: Task, event: str, *, occasion: str = '') -> bool:
        """Whether it had an owner to tell. `occasion` defaults to this entry into the ticket's stage."""
        from apps.notifications.services import NotificationService

        if task.assignee_user is None:
            return False
        NotificationService().notify(
            user=task.assignee_user, event=event, context=self.context(task), subject_id=self._subject(task, occasion)
        )
        return True

    def tell_project(self, task: Task, event: str, *, occasion: str = '') -> None:
        from apps.notifications.services import NotificationService

        NotificationService().notify_project_members(
            project=task.sprint.project,
            event=event,
            context=self.context(task),
            subject_id=self._subject(task, occasion),
        )

    def _subject(self, task: Task, occasion: str) -> str:
        return f'{task.pk}:{occasion or self.entry(task)}'
