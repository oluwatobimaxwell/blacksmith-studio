"""Startup checks for the system providers.

`AI_PROVIDER` and `REALTIME_PROVIDER` each name a vendor, and each
vendor needs its own key. Nothing connects the two at deploy time: the
stack carries all four key names and requires none of them, so a deploy
missing the one key that matters is indistinguishable from a healthy
one until somebody sends a message.

That is the failure `CLAUDE_CODE_AUTH_TOKEN` is spelled `${VAR:?}` to
avoid, and the same argument applies here — a platform whose agents
cannot answer is not usefully up, it is up and broken, discovered by a
user rather than by the deploy.

Compose interpolation cannot express "require this key only when that
provider is selected", so the check lives here, where both halves are
known. It resolves at `manage.py` time, which means `migrate` in the
web container's entrypoint fails the deploy rather than passing it.
"""

from __future__ import annotations

import os

from django.conf import settings
from django.core.checks import Error, register

from utils.instance import InstanceValues

#: Which setting holds the key for each vendor that can be selected as
#: a system provider. Keyed by the strings `AI_PROVIDER` and
#: `REALTIME_PROVIDER` actually take — see the two registries in
#: `framework/models/providers/__init__.py`.
KEY_BY_VENDOR = {
    'anthropic': 'ANTHROPIC_API_KEY',
    'deepseek': 'DEEPSEEK_API_KEY',
    'openai': 'OPENAI_API_KEY',
    'xai': 'XAI_API_KEY',
}

SYSTEM_PROVIDER_SETTINGS = ('AI_PROVIDER', 'REALTIME_PROVIDER')


def is_production() -> bool:
    """Read the same way `config/settings/__init__.py` reads it, and
    for the same reason: it is the switch that decides which settings
    module is in force, so it is the one thing that reliably separates
    a deploy from a laptop.

    `DEBUG` cannot do this job. Development leaves it false unless
    somebody sets `DJANGO_DEBUG`, so CI — which has no vendor keys and
    wants none — looked exactly like production to an earlier version
    of this check, and failed every run before a single test executed.
    """
    return os.environ.get('DJANGO_ENV', 'development') == 'production'


def provider_key_errors() -> list[Error]:
    """Every selected provider that has no key to call with."""
    errors = []
    for name in SYSTEM_PROVIDER_SETTINGS:
        vendor = (getattr(settings, name, '') or '').strip().lower()
        key = KEY_BY_VENDOR.get(vendor)
        if key is None:
            # An unknown vendor is the provider registry's error to
            # raise, with the list of what it does know. Repeating a
            # worse version of it here would just get out of date.
            continue
        if not InstanceValues.get(key):
            errors.append(Error(
                f'{name} is {vendor!r} but {key} is empty.',
                hint=(
                    f'Set {key} in the deploy environment, or point '
                    f'{name} at a vendor whose key is set. Every call '
                    f'through this provider will fail until one of the '
                    f'two is true.'
                ),
                id='ai.E001',
            ))
    return errors


@register()
def check_system_provider_keys(app_configs, **kwargs) -> list[Error]:
    """Production only. Dev and CI run the providers mocked, and a
    local `migrate` should not need four secrets it never calls."""
    if not is_production():
        return []
    from utils.instance import Instance

    # A self-hosted instance is given its key in the setup wizard, after it
    # starts; the wizard's own checks hold it to having one.
    if Instance.is_self_hosted():
        return []
    return provider_key_errors()
