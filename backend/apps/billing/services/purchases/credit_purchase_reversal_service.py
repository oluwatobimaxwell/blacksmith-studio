"""`CreditPurchaseReversalService` — the one way credits come back out
of a wallet because a purchase stopped counting.

Two callers, one rule. An admin undoing a manual sale calls
`reverse_manual`; the `charge.refunded` webhook calls
`apply_provider_refund`. They differ in what they are allowed to touch
and in the status they leave behind, and in nothing else — the clamp,
the ledger row and the lock order are written once here, because two
copies of "take credits back out of a wallet" is two places for the
balance and the statement to disagree.

The clamp is the part worth knowing. A wallet floors at zero, and by
the time a purchase is reversed its credits may already be spent. We
take what is there and record the shortfall rather than refusing:
the sale is not coming back, so leaving it `SUCCEEDED` because the
customer was quick would be the worse lie. `credits_short` goes to the
caller and to the log so somebody can decide whether to chase it.

Only manual rows can be reversed by hand. A Stripe purchase reversed
in our database is a customer who still has their money and a set of
books that says otherwise; that one is refunded at the provider, and
the webhook lands here by the other door.
"""

from __future__ import annotations

import logging

from django.db import transaction

from apps.billing.enums import CreditPurchaseStatus, CreditTransactionKind, PaymentProvider
from apps.billing.models import CreditPurchase, CreditWallet
from apps.billing.services.credits.credit_wallet_ledger import CreditWalletLedger
from apps.billing.services.credits.wallet_debit import WalletDebit
from apps.billing.services.purchases.purchase_not_reversible import PurchaseNotReversible
from apps.billing.services.purchases.reversal_outcome import ReversalOutcome

logger = logging.getLogger(__name__)

__all__ = ['CreditPurchaseReversalService']


class CreditPurchaseReversalService:
    #: The only provider an admin may reverse by hand. Everything else
    #: is somebody else's ledger as well as ours.
    REVERSIBLE_BY_HAND = frozenset({PaymentProvider.MANUAL})

    @transaction.atomic
    def reverse_manual(
        self, *, purchase: CreditPurchase, reason: str,
    ) -> ReversalOutcome:
        """An admin undoing a sale we recorded ourselves.

        `reason` is required and ends up on the statement line: a
        balance that dropped by 500 with no explanation is a support
        ticket, and the person who could answer it is the one running
        this.
        """
        if not reason.strip():
            raise ValueError('reason is required.')

        locked = self._locked(purchase)
        if locked.provider not in self.REVERSIBLE_BY_HAND:
            raise PurchaseNotReversible(
                'Only manually recorded purchases can be reversed here. '
                f'Refund this one at {locked.get_provider_display()} — the '
                'webhook writes the reversal back to us.',
            )
        if locked.status != CreditPurchaseStatus.SUCCEEDED:
            raise PurchaseNotReversible(
                f'This purchase is {locked.get_status_display().lower()}, '
                'so there is nothing to reverse.',
            )
        return self._debit(
            locked,
            status=CreditPurchaseStatus.REVERSED,
            reason=f'Reversal of manual purchase: {reason.strip()}',
        )

    @transaction.atomic
    def apply_provider_refund(
        self, *, purchase: CreditPurchase,
    ) -> ReversalOutcome:
        """The provider sent the money back and told us about it.

        Idempotent, because webhooks are delivered more than once: a
        purchase already refunded comes back with nothing removed
        rather than debited twice.
        """
        locked = self._locked(purchase)
        if locked.status == CreditPurchaseStatus.REFUNDED:
            return ReversalOutcome(
                purchase=locked,
                credits_removed=0,
                credits_short=0,
                balance_after=self._balance_of(locked),
            )
        return self._debit(
            locked,
            status=CreditPurchaseStatus.REFUNDED,
            reason=f'Refunded at {locked.get_provider_display()}',
        )

    # ── internals ──────────────────────────────────────────────────

    @staticmethod
    def _locked(purchase: CreditPurchase) -> CreditPurchase:
        """The row again, this time held for the length of the
        transaction. Re-read rather than trusted: the caller's copy was
        fetched before the lock, and two admins on the same row is
        exactly the case this exists for."""
        return CreditPurchase.objects.select_for_update().get(pk=purchase.pk)

    @staticmethod
    def _balance_of(purchase: CreditPurchase) -> int:
        wallet = CreditWallet.objects.filter(
            organization_id=purchase.organization_id,
        ).first()
        return wallet.purchased_balance if wallet else 0

    def _debit(
        self, purchase: CreditPurchase, *, status: str, reason: str,
    ) -> ReversalOutcome:
        purchase.status = status
        purchase.save(update_fields=['status', 'updated_at'])

        try:
            debit = CreditWalletLedger(purchase.organization).take(
                purchase.credits_added, kind=CreditTransactionKind.ADJUSTMENT, reason=reason,
            )
        except CreditWallet.DoesNotExist:
            # The purchase still stops counting.
            logger.warning(
                'credit reversal: no wallet for organization=%s — purchase '
                '%s marked %s with no balance to adjust.',
                purchase.organization_id, purchase.pk, status,
            )
            debit = WalletDebit(taken=0, balance_after=0)

        short = purchase.credits_added - debit.taken
        if short:
            logger.warning(
                'credit reversal: purchase %s was %d credits, %d of them already spent.',
                purchase.pk, purchase.credits_added, short,
            )
        return ReversalOutcome(
            purchase=purchase, credits_removed=debit.taken, credits_short=short, balance_after=debit.balance_after,
        )
