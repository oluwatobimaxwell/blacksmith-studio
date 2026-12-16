from rest_framework import serializers

from apps.sprints.models import TaskDomain, TaskPriority
from apps.sprints.services.sprint_studio import PlannedTask

__all__ = ['TaskDocumentInputSerializer']


class TaskDocumentInputSerializer(serializers.Serializer):
    """The task as the document saves it: its fields and the ids of the tasks on its sprint it waits on."""

    title = serializers.CharField(max_length=200)
    description = serializers.CharField(required=False, allow_blank=True, default='')
    priority = serializers.ChoiceField(choices=TaskPriority.choices, default=TaskPriority.MEDIUM)
    domain = serializers.ChoiceField(choices=TaskDomain.choices, default=TaskDomain.GENERIC)
    assignee_user = serializers.IntegerField(required=False, allow_null=True, default=None)
    waits_on = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)
    #: Whether it goes through design review: true, false, or null to follow its kind of work. Left out, unchanged.
    needs_design_review = serializers.BooleanField(required=False, allow_null=True)

    def design_review_choice(self) -> object:
        """What the page said about design review, or `UNCHANGED` when it said nothing."""
        from apps.sprints.services.task_document.task_document import UNCHANGED

        return self.validated_data.get('needs_design_review', UNCHANGED)

    def to_planned(self, task_id: str | None = None) -> PlannedTask:
        data = self.validated_data
        return PlannedTask(
            key=task_id or 'new',
            id=task_id,
            title=data['title'],
            description=data['description'],
            priority=data['priority'],
            domain=data['domain'],
            assignee_user_id=data['assignee_user'],
            depends_on=tuple(str(each) for each in data['waits_on']),
        )
