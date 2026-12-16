"""`SetupReview`: the last page: every check's result, every step's values
(secrets only as set or not), and what will be off."""

from __future__ import annotations

from apps.instance.services.checks import CheckContext, InstanceChecks
from apps.instance.services.setup.features_off import FeaturesOff
from apps.instance.services.setup.setup_progress import SetupProgress
from apps.instance.services.setup.setup_state import SetupState
from apps.instance.services.setup.step_settings import STEP_SETTINGS
from apps.instance.services.setup.step_values import StepValues


class SetupReview:
    def build(self, context: CheckContext) -> dict:
        checks = InstanceChecks().run(context=context)
        state = SetupState.read()
        missing = SetupProgress.missing_steps(state['steps_done'])
        return {
            **state,
            'checks': [check.as_dict() for check in checks],
            'steps': {step.value: StepValues.read(step) for step in STEP_SETTINGS},
            'missing_steps': [step.value for step in missing],
            'features_off': FeaturesOff.lines(checks),
            'can_finish': not missing and not any(check.blocks_setup for check in checks),
        }
