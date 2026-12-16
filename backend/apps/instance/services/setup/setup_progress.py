"""`SetupProgress`: whether an instance is still being set up, and how far."""

from __future__ import annotations

from utils.instance import Instance

from apps.instance.models import InstanceSettings
from apps.instance.services.setup.setup_step import SetupStep
from apps.instance.services.setup.step_settings import REQUIRED_STEPS


class SetupProgress:
    @staticmethod
    def needs_setup() -> bool:
        """Only a self-hosted instance is set up in the wizard; our own
        deployments never show it."""
        if not Instance.is_self_hosted():
            return False
        return not InstanceSettings.objects.filter(singleton=True, is_set_up=True).exists()

    @staticmethod
    def missing_steps(steps_done: list[str]) -> list[SetupStep]:
        """The required steps not done yet; Finish waits for none."""
        return [step for step in REQUIRED_STEPS if step.value not in steps_done]

    @staticmethod
    def mark_done(step: SetupStep) -> None:
        row = InstanceSettings.load()
        if step.value not in row.steps_done:
            row.steps_done = [*row.steps_done, step.value]
            row.save(update_fields=['steps_done', 'updated_at'])
