"""`SignInProbe`: the sign-in step's test. An instance with its own accounts
has nothing to try. One on Firebase asks its project, with the saved service
account, whether email and password sign-in is on and the instance's domain
is among its authorised domains."""

from __future__ import annotations

import json
import logging
from urllib.parse import urlsplit

import requests

from utils.instance import InstanceValues

from apps.users.services import SignIn

from apps.instance.services.checks.check_finding import CheckFinding

logger = logging.getLogger(__name__)

CONFIG_URL = 'https://identitytoolkit.googleapis.com/admin/v2/projects/{project}/config'
SCOPES = ['https://www.googleapis.com/auth/cloud-platform']


class SignInProbe:
    def run(self) -> CheckFinding:
        if not SignIn.uses_firebase():
            return CheckFinding.passed('People sign in with accounts kept on this Studio.')
        project = InstanceValues.get('FIREBASE_PROJECT_ID')
        try:
            account = json.loads(InstanceValues.get('FIREBASE_SERVICE_ACCOUNT') or '{}')
        except json.JSONDecodeError:
            return CheckFinding.failed(
                'The service account is not valid JSON.',
                'Paste the whole file Firebase downloads: Project settings, Service accounts, Generate new private key.',
            )
        if account.get('project_id') != project:
            return CheckFinding.failed(
                f'The service account belongs to {account.get("project_id") or "no project"}, not {project}.',
                'Generate the private key in the same Firebase project as the web config.',
            )
        try:
            config = self._project_config(account, project)
        except Exception:  # noqa: BLE001 — any failure is the finding
            logger.warning('sign-in check: the Firebase project config read failed', exc_info=True)
            return CheckFinding.failed(
                f'Firebase did not answer for {project}.',
                'Check the service account has the Firebase Admin role, and Authentication is started in the project.',
            )
        return self._judge(config)

    @staticmethod
    def _project_config(account: dict, project: str) -> dict:
        from google.auth.transport.requests import Request
        from google.oauth2 import service_account

        credentials = service_account.Credentials.from_service_account_info(account, scopes=SCOPES)
        credentials.refresh(Request())
        answer = requests.get(
            CONFIG_URL.format(project=project),
            headers={'Authorization': f'Bearer {credentials.token}'},
            timeout=10,
        )
        answer.raise_for_status()
        return answer.json()

    @staticmethod
    def _judge(config: dict) -> CheckFinding:
        if not config.get('signIn', {}).get('email', {}).get('enabled'):
            return CheckFinding.failed(
                'Email and password sign-in is off in the Firebase project.',
                'In Firebase: Authentication, Sign-in method, Email/Password, Enable.',
            )
        domain = urlsplit(InstanceValues.address('TEAM_APP_URL')).hostname or ''
        if domain not in (config.get('authorizedDomains') or []):
            return CheckFinding.failed(
                f'{domain} is not an authorised domain in the Firebase project.',
                f'In Firebase: Authentication, Settings, Authorised domains, Add domain: {domain}.',
            )
        return CheckFinding.passed('Email sign-in is on, and the instance\'s domain is authorised.')
