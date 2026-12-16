"""`LowBalanceAlertService` — one-shot low-credit-balance alert.

Fans a wallet's low-balance crossing out to the org's owner + billing
managers (inbox receipts) plus the workspace billing email, then stamps
`low_balance_alerted_at` so it fires once per crossing. The stamp is
cleared when the wallet is topped up (`CreditPurchaseService`), which
re-arms the alert for the next crossing.
"""

from __future__ import annotations

import logging

from django.utils import timezone

from apps.billing.emails import LowBalanceEmail
from apps.billing.models import CreditWallet
from apps.billing.services.credits.credit_balance import CreditBalance
from apps.billing.services.subjects.billing_subject_service import BillingSubjectService
from apps.organizations.workspace import Workspace

logger = logging.getLogger(__name__)


class LowBalanceAlertService:
    def alert(self, wallet: CreditWallet) -> bool:
        """Notify recipients + stamp the one-shot guard. Returns True if
        an alert was sent. No-op when the threshold is off, what the
        workspace can still spend (`CreditBalance.available`) is at or
        above it, or an alert is already outstanding."""
        threshold = wallet.low_balance_threshold
        if threshold <= 0 or wallet.low_balance_alerted_at is not None:
            return False
        org = wallet.organization
        available = CreditBalance.of(BillingSubjectService().for_organization(org)).available
        if available >= threshold:
            return False

        now = timezone.now()
        # Distinct crossing id so a re-armed alert (after a top-up) lands
        # a fresh inbox row instead of colliding with the prior receipt.
        crossing_id = f'{org.id}:{int(now.timestamp())}'
        self._notify_inbox(org, wallet, available, crossing_id)
        self._send_email(org, wallet, available)

        wallet.low_balance_alerted_at = now
        wallet.save(update_fields=['low_balance_alerted_at', 'updated_at'])
        return True

    @staticmethod
    def recipients(org):
        """Owner + active billing managers — the people who can act on a
        low balance."""
        from apps.organizations.enums import ManagerRole, ManagerStatus
        from apps.organizations.models import OrganizationManager
        from apps.users.models import CustomUser

        ids: set = set()
        if org.created_by_id:
            ids.add(org.created_by_id)
        ids.update(
            OrganizationManager.objects.filter(
                organization=org,
                status=ManagerStatus.ACTIVE,
                role__in=[
                    ManagerRole.OWNER,
                    ManagerRole.ADMIN,
                    ManagerRole.BILLING,
                ],
                user__isnull=False,
            ).values_list('user_id', flat=True)
        )
        return list(CustomUser.objects.filter(pk__in=ids))

    def _notify_inbox(self, org, wallet: CreditWallet, available: int, crossing_id: str) -> None:
        try:
            from apps.notifications.enums import NotificationEvent
            from apps.notifications.services import NotificationDispatcher
        except ImportError:
            return
        context = {
            'organization_id': str(org.id),
            'billing_url': Workspace(org).billing_url(),
            'subject_id': crossing_id,
            'balance': available,
            'threshold': wallet.low_balance_threshold,
        }
        for user in self.recipients(org):
            try:
                NotificationDispatcher().dispatch(
                    user=user,
                    event=NotificationEvent.LOW_BALANCE_WARNING,
                    subject_id=crossing_id,
                    context=context,
                )
            except Exception:  # noqa: BLE001
                logger.exception(
                    'low-balance inbox dispatch failed (org=%s user=%s)',
                    org.id, user.pk,
                )

    @staticmethod
    def _send_email(org, wallet: CreditWallet, available: int) -> None:
        if not org.billing_email:
            return
        try:
            subject = BillingSubjectService().for_organization(org)
            LowBalanceEmail(
                subject=subject,
                balance=available,
                threshold=wallet.low_balance_threshold,
            ).send()
        except Exception:  # noqa: BLE001
            logger.exception('low-balance email failed (org=%s)', org.id)
