"""`FirebaseAuthService` — Firebase ID-token verification + local
user resolution.

The exchange endpoint accepts a Firebase ID token from the SPA, calls
`verify_id_token` here, and then `get_or_create_user_for_claims` to
land on a `CustomUser`. Admin SDK init is lazy + idempotent — the
first verify call boots it; subsequent calls reuse the same app.

Credentials load from `GOOGLE_APPLICATION_CREDENTIALS` (the path of a
service-account JSON), else the service account saved in the setup
wizard (`FIREBASE_SERVICE_ACCOUNT`), else Google's Application Default
Credentials. A newly saved service account is picked up at the next
sign-in, without a restart.
"""

from __future__ import annotations

import json
import logging
import threading
from pathlib import Path
from typing import Any

import firebase_admin
from django.conf import settings
from django.db import transaction
from firebase_admin import auth as firebase_auth
from firebase_admin import credentials

from utils.instance import InstanceValues
from utils.refusal import Refusal

from apps.users.models import CustomUser
from apps.users.services.display_name import DisplayName
from apps.users.services.firebase_setup_error import FirebaseSetupError
from apps.users.services.sign_up_policy import INVITE_ONLY_MESSAGE, SignUpPolicy

logger = logging.getLogger(__name__)


#: Said when an account reaches us with no email to make it with.
NO_EMAIL_MESSAGE = 'We couldn’t get an email address from that account. Make your email visible on it, or sign in another way.'


class FirebaseAuthError(Refusal):
    """Raised when the Firebase Admin SDK rejects the token, in a sentence for the person. Mapped to 400 by the exchange
    view. A server that is not set up raises `FirebaseSetupError` instead."""


# Process-wide lazy-init state. Lives at module level (not on the
# service class) because the Admin SDK itself is a process singleton —
# multiple service instances must share the same `firebase_admin._apps`.
_init_lock = threading.Lock()
#: The saved service account the Admin SDK was started with ('' for none), or
#: None before it was started.
_started_with: str | None = None


class FirebaseAuthService:
    def end_sessions(self, firebase_uid: str) -> None:
        """Sign them out of Firebase on every device: only a fresh sign-in gets them back. Logged when it fails,
        since the account's own sessions have ended already."""
        try:
            self._ensure_initialized()
            firebase_auth.revoke_refresh_tokens(firebase_uid)
        except Exception:  # noqa: BLE001 — logged for support
            logger.exception('could not end the Firebase sessions of %s', firebase_uid)

    def put_password_user(self, *, email: str, password: str, display_name: str) -> str:
        """An email and password sign-in for `email`: made, or given this
        password when the project has it already. Returns its uid. For the
        setup wizard's owner, who holds the project's service account."""
        self._ensure_initialized()
        try:
            record = firebase_auth.create_user(email=email, password=password, display_name=display_name)
        except firebase_auth.EmailAlreadyExistsError:
            existing = firebase_auth.get_user_by_email(email)
            record = firebase_auth.update_user(existing.uid, password=password, display_name=display_name)
        return record.uid

    def delete_user(self, firebase_uid: str) -> None:
        """Remove their Firebase sign-in, so the account cannot be signed into again. One already gone is fine;
        any other failure is logged, since the account itself is already erased."""
        try:
            self._ensure_initialized()
            firebase_auth.delete_user(firebase_uid)
        except firebase_auth.UserNotFoundError:
            return
        except Exception:  # noqa: BLE001 — logged for support to finish by hand
            logger.exception('account deletion: could not delete Firebase user %s', firebase_uid)

    def verify_id_token(self, id_token: str) -> dict[str, Any]:
        """Verify the token; return decoded claims. Raises
        `FirebaseAuthError` for any verification failure so callers
        can map it onto a single 400 response."""
        if not id_token:
            raise FirebaseAuthError('Missing Firebase ID token.')
        self._ensure_initialized()
        try:
            # Revoked tokens are refused, so a device still holding a sign-in from before its sessions were ended
            # (an account set to be deleted) cannot slip back in without signing in afresh.
            return firebase_auth.verify_id_token(id_token, check_revoked=True)
        except (
            firebase_auth.ExpiredIdTokenError,
            firebase_auth.RevokedIdTokenError,
            firebase_auth.UserDisabledError,
            firebase_auth.InvalidIdTokenError,
            ValueError,
        ) as exc:
            logger.info('firebase token refused: %s', exc)
            raise FirebaseAuthError('Your sign-in didn’t go through. Please sign in again.') from exc

    @transaction.atomic
    def get_or_create_user_for_claims(
        self,
        claims: dict[str, Any],
        *,
        timezone: str = '',
        bypass_sign_up_policy: bool = False,
    ) -> tuple[CustomUser, bool]:
        """Resolve a `CustomUser` from verified Firebase claims.

        Lookup is `firebase_uid` first (stable across email changes),
        then email (so users created via the old email-password flow
        get linked on their first federated sign-in). New users get an
        unusable password so they can't accidentally authenticate
        against the legacy login endpoint. Someone `SignUpPolicy` does not
        allow gets no new account, unless the caller is making the
        instance's owner (`bypass_sign_up_policy`).
        """
        firebase_uid = claims.get('uid') or claims.get('sub') or ''
        if not firebase_uid:
            raise FirebaseAuthError('Firebase token has no uid.')

        email = (claims.get('email') or '').lower().strip()
        name = (claims.get('name') or '').strip()
        display_name = DisplayName(name)

        user = CustomUser.objects.filter(firebase_uid=firebase_uid).first()
        if user is None and email:
            user = CustomUser.objects.filter(email__iexact=email).first()

        if user is None:
            if not bypass_sign_up_policy and not SignUpPolicy.allows(email):
                raise FirebaseAuthError(INVITE_ONLY_MESSAGE)
            return self._create_for_claims(
                firebase_uid=firebase_uid, email=email,
                name=display_name,
                timezone=timezone,
            ), True

        self._backfill_existing(user, firebase_uid=firebase_uid, timezone=timezone)
        return user, False

    # ── helpers ────────────────────────────────────────────────────────

    @staticmethod
    def _create_for_claims(
        *, firebase_uid: str, email: str,
        name: DisplayName, timezone: str,
    ) -> CustomUser:
        if not email:
            raise FirebaseAuthError(NO_EMAIL_MESSAGE)
        user = CustomUser.objects.create(
            email=email,
            firebase_uid=firebase_uid,
            first_name=(name.first or email.split('@', 1)[0]) if name.is_a_persons else '',
            last_name=name.last if name.is_a_persons else '',
            timezone=timezone,
        )
        user.set_unusable_password()
        user.save(update_fields=['password'])
        return user

    @staticmethod
    def _backfill_existing(
        user: CustomUser, *, firebase_uid: str, timezone: str,
    ) -> None:
        updates: dict[str, Any] = {}
        if not user.firebase_uid:
            updates['firebase_uid'] = firebase_uid
        if timezone and user.timezone != timezone:
            updates['timezone'] = timezone
        if not updates:
            return
        for k, v in updates.items():
            setattr(user, k, v)
        user.save(update_fields=list(updates))

    @staticmethod
    def _ensure_initialized() -> None:
        """Boot the Admin SDK once per process. Safe under concurrent
        calls via double-checked locking."""
        global _started_with
        saved = InstanceValues.get('FIREBASE_SERVICE_ACCOUNT')
        if _started_with == saved:
            return
        with _init_lock:
            if _started_with == saved:
                return
            if firebase_admin._apps:
                if _started_with is None and not saved:
                    # Started elsewhere in this process, with nothing saved to replace it.
                    _started_with = saved
                    return
                firebase_admin.delete_app(firebase_admin.get_app())
            firebase_admin.initialize_app(_load_credentials(saved))
            _started_with = saved


def _load_credentials(saved_account: str) -> credentials.Base:
    # Explicit Certificate load so a missing/empty file fails loudly
    # here instead of silently degrading into ADC fallback (metadata
    # server / no project ID).
    path = getattr(settings, 'GOOGLE_APPLICATION_CREDENTIALS', '') or ''
    if path and Path(path).is_file():
        try:
            return credentials.Certificate(path)
        except Exception as exc:  # noqa: BLE001
            raise FirebaseSetupError(
                f'Failed to load Firebase service-account JSON at {path}: {exc}',
            ) from exc
    if saved_account:
        try:
            return credentials.Certificate(json.loads(saved_account))
        except Exception as exc:  # noqa: BLE001
            raise FirebaseSetupError(f'The saved Firebase service account could not be loaded: {exc}') from exc

    try:
        return credentials.ApplicationDefault()
    except Exception as exc:  # noqa: BLE001
        raise FirebaseSetupError(
            'Firebase credentials are not configured. Set '
            'GOOGLE_APPLICATION_CREDENTIALS to the path of your service-'
            f'account JSON (got {path!r}, which is not a readable file).',
        ) from exc
