"""`InstallCommand` — the one line that links a machine, and the script it runs."""

from __future__ import annotations

from django.conf import settings
from django.template.loader import render_to_string

from utils.instance import InstanceValues

__all__ = ['InstallCommand']


class InstallCommand:
    @staticmethod
    def line(join_token: str) -> str:
        """Run on the machine as a user who can use Docker. The token is the script's argument, never part of a URL
        a log might keep."""
        return f'curl -fsSL {InstanceValues.address('SITE_URL')}/api/machines/install.sh | sh -s -- {join_token}'

    @classmethod
    def update_line(cls) -> str:
        """Run on a machine already linked, to replace its agent with the latest: the agent keeps its secret in its
        volume, so it reconnects as itself and the script's token is never used."""
        return cls.line('update')

    @staticmethod
    def script() -> str:
        """Starts the agent with the Docker socket, the token, and a volume of its own to keep its secret in."""
        return render_to_string('machines/install.sh', {
            'site_url': InstanceValues.address('SITE_URL'),
            'agent_url': settings.MACHINE_AGENT_URL,
            'image': settings.MACHINE_AGENT_IMAGE,
        })
