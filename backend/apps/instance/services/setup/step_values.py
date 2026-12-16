"""`StepValues`: a step's values as the wizard shows them, and saving them.

A secret is never sent back, only whether it is set. A value set by the
server's environment is shown as such and cannot be changed here.
"""

from __future__ import annotations

from utils.instance import InstanceValues, SettingSource

from apps.instance.exceptions import SetupRefused
from apps.instance.services.setup.setup_progress import SetupProgress
from apps.instance.services.setup.setup_step import SetupStep
from apps.instance.services.setup.step_settings import REQUIRED_SETTINGS, STEP_SETTINGS

SET_BY_SERVER = 'Set by the server: change it in .env.'
NEEDED = 'This is needed.'


class StepValues:
    @staticmethod
    def read(step: SetupStep) -> list[dict]:
        rows = []
        for setting in STEP_SETTINGS[step]:
            value, source = InstanceValues.read(setting.name)
            rows.append({
                'name': setting.name,
                'secret': setting.secret,
                'is_set': bool(value),
                'value': '' if setting.secret else value,
                'source': source.value,
                'required': setting.name in REQUIRED_SETTINGS.get(step, ()),
            })
        return rows

    @classmethod
    def save(cls, step: SetupStep, values: dict[str, str]) -> None:
        """Saves what was given. A secret left blank keeps what was saved."""
        names = {setting.name: setting for setting in STEP_SETTINGS[step]}
        errors = {name: 'Not part of this step.' for name in values if name not in names}
        to_save: dict[str, str] = {}
        for name, setting in names.items():
            if name not in values:
                continue
            value = (values[name] or '').strip()
            if InstanceValues.source(name) is SettingSource.SERVER:
                if value and value != InstanceValues.get(name):
                    errors[name] = SET_BY_SERVER
                continue
            if setting.secret and not value:
                continue
            to_save[name] = value
        for name in REQUIRED_SETTINGS.get(step, ()):
            if not (to_save.get(name) or (name not in to_save and InstanceValues.get(name))):
                errors[name] = NEEDED
        if errors:
            raise SetupRefused(errors)
        InstanceValues.save(to_save)
        SetupProgress.mark_done(step)
