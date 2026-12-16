from __future__ import annotations

from apps.instance.services.checks import CheckContext, CheckResult, InstanceChecks
from apps.instance.services.setup.setup_progress import SetupProgress
from apps.instance.services.setup.setup_step import SetupStep


class SystemCheckStep:
    """The wizard's system check: every check, and the step marked done once
    no required check fails."""

    @staticmethod
    def run(context: CheckContext) -> list[CheckResult]:
        results = InstanceChecks().run(context=context)
        if not any(result.blocks_setup for result in results):
            SetupProgress.mark_done(SetupStep.CHECKS)
        return results
