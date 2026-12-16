"""Which steps' saved values can be tried out, and the probe that tries them."""

from __future__ import annotations

from apps.instance.services.setup.ai_probe import AiProbe
from apps.instance.services.setup.email_probe import EmailProbe
from apps.instance.services.setup.setup_step import SetupStep
from apps.instance.services.setup.sign_in_probe import SignInProbe
from apps.instance.services.setup.storage_probe import StorageProbe

STEP_PROBES = {
    SetupStep.STORAGE: StorageProbe, SetupStep.SIGN_IN: SignInProbe, SetupStep.AI: AiProbe,
    SetupStep.EMAIL: EmailProbe,
}
