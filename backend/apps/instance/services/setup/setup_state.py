from __future__ import annotations

from apps.instance.models import InstanceSettings
from apps.instance.services.setup.step_probes import STEP_PROBES
from apps.instance.services.setup.step_settings import REQUIRED_STEPS


class SetupState:
    """How far setup has got: the steps done, the owner made, the workspace
    named; and which steps Finish waits for and which have a test."""

    @staticmethod
    def read() -> dict:
        row = InstanceSettings.load()
        return {
            'steps_done': list(row.steps_done),
            'owner_email': row.owner.email if row.owner_id else '',
            'workspace_name': row.workspace_name,
            'required_steps': [step.value for step in REQUIRED_STEPS],
            'tested_steps': [step.value for step in STEP_PROBES],
        }
