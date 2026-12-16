"""Where we send somebody to put the Blacksmith App on their account.

One place, because the slug is the App's identity and two spellings of
it means one of them eventually points at somebody else's App — which
is what `'blacksmith'` was doing here as a fallback.
"""

from __future__ import annotations

from urllib.parse import urlencode

from utils.instance import InstanceValues

__all__ = ['app_install_url']


def app_install_url(*, state: str = '') -> str:
    """GitHub's install page for our App, or '' when no App is
    configured — an install link to nowhere is worse than no link.

    `state` rides through the install and comes back on the callback,
    which is how the project-scoped install ties itself to the project
    that asked for it.
    """
    slug = InstanceValues.get('GITHUB_APP_SLUG')
    if not slug:
        return ''
    url = f'https://github.com/apps/{slug}/installations/new'
    return f'{url}?{urlencode({"state": state})}' if state else url
