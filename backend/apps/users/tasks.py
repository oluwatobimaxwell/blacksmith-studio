from __future__ import annotations

from celery import shared_task


@shared_task(name='users.erase_due_accounts', ignore_result=True)
def erase_due_accounts() -> dict:
    """Erase every account whose grace period has run out."""
    from apps.users.services import AccountEraser

    return {'erased': AccountEraser().erase_due()}
