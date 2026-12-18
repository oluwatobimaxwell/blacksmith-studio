"""`StepValues`: a step's values as the wizard shows them, and saving them.

A secret is never sent back, only whether it is set. A value set by the
server's environment is shown as such and cannot be changed here.
"""

from __future__ import annotations

from utils.instance import InstanceValues, SettingSource

from apps.instance.exceptions import SetupRefused
from apps.instance.services.setup.setup_progress import SetupProgress
from apps.instance.services.setup.setup_step import SetupStep
from apps.instance.services.setup.step_settings import REQUIRED_SETTINGS, STEP_CHOICES, STEP_SETTINGS

SET_BY_SERVER = 'Set by the server: change it in .env.'
NEEDED = 'This is needed.'


class StepValues:
    @classmethod
    def read(cls, step: SetupStep) -> list[dict]:
        required = cls._marked(step)
        rows = []
        for setting in STEP_SETTINGS[step]:
            value, source = InstanceValues.read(setting.name)
            rows.append({
                'name': setting.name,
                'secret': setting.secret,
                'is_set': bool(value),
                'value': '' if setting.secret else value,
                'source': source.value,
                'required': setting.name in required,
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
        errors.update(cls._missing(step, to_save))
        if errors:
            raise SetupRefused(errors)
        InstanceValues.save(to_save)
        SetupProgress.mark_done(step)

    @classmethod
    def _missing(cls, step: SetupStep, to_save: dict[str, str]) -> dict[str, str]:
        """What the step would still lack after this save: its own values, then the option picked in it and what that
        option needs."""
        choice = STEP_CHOICES.get(step)
        picked = cls._kept(choice.name, to_save) if choice else ''
        needed = (*REQUIRED_SETTINGS.get(step, ()), *(choice.needed(picked) if choice else ()))
        missing = {name: NEEDED for name in needed if not cls._kept(name, to_save)}
        if choice and picked:
            missing.update(choice.refusal(picked))
        return missing

    @staticmethod
    def _kept(name: str, to_save: dict[str, str]) -> str:
        """A value as it will stand: what this save gives it, else what was saved before."""
        return to_save[name] if name in to_save else InstanceValues.get(name)

    @staticmethod
    def _marked(step: SetupStep) -> frozenset[str]:
        """The values the form marks as needed: the step's own, and any its choice's options need."""
        choice = STEP_CHOICES.get(step)
        return frozenset(REQUIRED_SETTINGS.get(step, ())) | (choice.any_needed if choice else frozenset())
