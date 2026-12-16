from rest_framework import serializers

from apps.sprints.serializers.sprint_studio.studio_plan_task import StudioPlanTaskSerializer

__all__ = ['StudioPlanSerializer']


class StudioPlanSerializer(serializers.Serializer):
    """The whole sprint as the plan saves it: its fields and every task, in order."""

    name = serializers.CharField(max_length=200)
    goal = serializers.CharField(allow_blank=True, default='')
    brief = serializers.CharField(allow_blank=True, default='')
    start_date = serializers.DateField()
    end_date = serializers.DateField()
    tasks = StudioPlanTaskSerializer(many=True)

    def plan(self) -> dict:
        """The validated plan, as `SprintPlan.save` takes it."""
        data = dict(self.validated_data)
        task = StudioPlanTaskSerializer()
        data['tasks'] = [task.to_planned(each) for each in data['tasks']]
        return data
