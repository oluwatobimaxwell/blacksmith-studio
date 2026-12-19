"""`DeveloperSignIns` — the apps CLI's sign-in: the CLI begins it and polls; the person approves or denies it in
Studio, choosing the workspace the key is for."""

from __future__ import annotations

from typing import ClassVar

from django.db import transaction

from apps.organizations.models import Organization
from apps.organizations.workspace.workspace import Workspace
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import DeveloperSignIn, DeveloperSignInState
from apps.studio_apps.services.begun_sign_in import BegunSignIn
from apps.studio_apps.services.collected_sign_in import CollectedSignIn
from apps.studio_apps.services.developer_keys import DeveloperKeys
from apps.studio_apps.services.developer_workspaces import DeveloperWorkspaces
from utils.secret_token import SecretToken

__all__ = ['DeveloperSignIns']


class DeveloperSignIns:
    #: Seconds the CLI waits between polls.
    INTERVAL: ClassVar[int] = 5
    #: The team app's page where the person approves a code.
    APPROVE_PAGE: ClassVar[str] = '/developer/sign-in'

    def begin(self, name: str) -> BegunSignIn:
        """A new sign-in, with its device code for the CLI alone and the link the person approves it at."""
        sign_in, device_code = DeveloperSignIn.begin(name)
        return BegunSignIn(
            device_code=device_code,
            user_code=sign_in.shown_code,
            verification_url=f'{Workspace.team_app_url()}{self.APPROVE_PAGE}?code={sign_in.shown_code}',
            expires_in=int(DeveloperSignIn.LASTS.total_seconds()),
            interval=self.INTERVAL,
        )

    def waiting(self, typed_code: str) -> DeveloperSignIn:
        """The sign-in waiting for this code, or a refusal that says why there is none."""
        found = DeveloperSignIn.objects.filter(user_code=DeveloperSignIn.code_of(typed_code)).first()
        if found is None or found.state != DeveloperSignInState.PENDING:
            raise AppRefused('No sign-in is waiting for this code. Run the sign-in again for a new one.')
        if found.expired:
            raise AppRefused('This code has run out. Run the sign-in again for a new one.')
        return found

    def approve(self, sign_in: DeveloperSignIn, *, user, organization: Organization) -> DeveloperSignIn:
        if not DeveloperWorkspaces(user).manages(organization):
            raise AppRefused(f'You cannot manage apps in {organization.name}.')
        return self._decide(sign_in, DeveloperSignInState.APPROVED, user=user, organization=organization)

    def deny(self, sign_in: DeveloperSignIn, *, user) -> DeveloperSignIn:
        return self._decide(sign_in, DeveloperSignInState.DENIED, user=user, organization=None)

    @transaction.atomic
    def collect(self, device_code: str) -> CollectedSignIn | None:
        """Where the sign-in stands; once approved, its key, made and handed over once. None for no such
        sign-in."""
        sign_in = DeveloperSignIn.objects.select_for_update().filter(device_hash=SecretToken.hash(device_code)).first()
        if sign_in is None:
            return None
        if sign_in.state == DeveloperSignInState.PENDING and sign_in.expired:
            return CollectedSignIn(CollectedSignIn.EXPIRED)
        if sign_in.state != DeveloperSignInState.APPROVED:
            return CollectedSignIn(sign_in.state)
        key, shown = DeveloperKeys().issue(user=sign_in.user, organization=sign_in.organization, name=sign_in.name)
        sign_in.state = DeveloperSignInState.COLLECTED
        sign_in.save(update_fields=['state', 'updated_at'])
        return CollectedSignIn(DeveloperSignInState.APPROVED, key=key, shown=shown)

    @staticmethod
    def _decide(sign_in: DeveloperSignIn, state: str, *, user, organization: Organization | None) -> DeveloperSignIn:
        sign_in.state, sign_in.user, sign_in.organization = state, user, organization
        sign_in.save(update_fields=['state', 'user', 'organization', 'updated_at'])
        return sign_in
