"""`GithubAppSetup`: the GitHub step. GitHub's app manifest flow: the
wizard posts the manifest to GitHub, GitHub makes the App in the owner's
account or organisation and comes back with a code, and the code is
traded for the App's id, key and secrets, which are saved."""

from __future__ import annotations

import logging
from urllib.parse import quote, urlencode

from django.core.signing import BadSignature, SignatureExpired

from apps.github.services.app_links import app_install_url
from clients.github import GithubClient, GithubClientError
from utils.instance import InstanceValues
from utils.signed_state import SignedState

from apps.instance.exceptions import SetupRefused
from apps.instance.services.setup.github_app_manifest import GithubAppManifest
from apps.instance.services.setup.setup_progress import SetupProgress
from apps.instance.services.setup.setup_step import SetupStep

logger = logging.getLogger(__name__)

#: The owner has an hour on GitHub's page before the round trip expires.
STATE = SignedState('instance-setup-github', 60 * 60)


class GithubAppSetup:
    def start(self, organization: str = '') -> dict:
        """Where to post the manifest, and the manifest. An organisation's App when one is named, else the owner's."""
        state = STATE.issue()
        page = (
            f'https://github.com/organizations/{quote(organization.strip())}/settings/apps/new'
            if organization.strip()
            else 'https://github.com/settings/apps/new'
        )
        return {'post_url': f'{page}?{urlencode({"state": state})}', 'manifest': GithubAppManifest.build()}

    def finish(self, code: str, state: str) -> str:
        """The App GitHub made, saved; returns its install page."""
        self._check_state(state)
        try:
            app = GithubClient.anonymous().convert_manifest(code)
        except GithubClientError as exc:
            logger.warning('github step: the manifest code could not be traded', exc_info=True)
            raise SetupRefused({'code': 'GitHub did not hand the App over. Start the GitHub step again.'}) from exc
        InstanceValues.save({
            'GITHUB_APP_ID': str(app['id']),
            'GITHUB_APP_SLUG': app['slug'],
            'GITHUB_APP_PRIVATE_KEY': app['pem'],
            'GITHUB_WEBHOOK_SECRET': app['webhook_secret'],
            'GITHUB_CLIENT_ID': app['client_id'],
            'GITHUB_CLIENT_SECRET': app['client_secret'],
        })
        SetupProgress.mark_done(SetupStep.GITHUB)
        return app_install_url()

    @staticmethod
    def _check_state(state: str) -> None:
        try:
            STATE.check(state)
        except SignatureExpired as exc:
            raise SetupRefused({'state': 'That took over an hour. Start the GitHub step again.'}) from exc
        except BadSignature as exc:
            raise SetupRefused({'state': 'That did not come from this setup. Start the GitHub step again.'}) from exc
