"""`GithubAppManifest`: what GitHub is asked to make. The App's name,
addresses, permissions and the events it sends, built from the instance's
addresses."""

from __future__ import annotations

from urllib.parse import urlsplit

from apps.github.services.sign_in_callback import PATH as SIGN_IN_CALLBACK_PATH
from utils.instance import InstanceValues

#: What the App may do in the repositories it is installed on: make them, read and write their code, open and merge
#: pull requests, comment on them, push workflow files, and read CI.
PERMISSIONS = {
    'administration': 'write',
    'contents': 'write',
    'pull_requests': 'write',
    'issues': 'write',
    'workflows': 'write',
    'actions': 'read',
    'checks': 'read',
    'statuses': 'read',
    'metadata': 'read',
}

#: The events the webhook handles (installations are always sent).
EVENTS = [
    'pull_request', 'pull_request_review_comment', 'issue_comment', 'check_run', 'check_suite', 'status', 'push',
]

#: GitHub refuses an App name longer than this.
MAX_NAME_LENGTH = 34

WEBHOOK_PATH = '/api/webhooks/github'


class GithubAppManifest:
    @staticmethod
    def build() -> dict:
        app = InstanceValues.address('TEAM_APP_URL')
        api = InstanceValues.address('SITE_URL')
        host = urlsplit(app).hostname or 'self-hosted'
        return {
            'name': f'Blacksmith Studio {host}'[:MAX_NAME_LENGTH].strip(),
            'url': app,
            'hook_attributes': {'url': f'{api}{WEBHOOK_PATH}', 'active': True},
            'redirect_url': f'{app}/',
            'callback_urls': [f'{app}{SIGN_IN_CALLBACK_PATH}'],
            'setup_url': f'{app}/',
            'public': False,
            'default_permissions': PERMISSIONS,
            'default_events': EVENTS,
        }
