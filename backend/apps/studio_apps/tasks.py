"""Hosted backends, started, stopped and kept running on the worker that holds the launcher's address, and what they
kept, deleted once nothing will ask for it again."""

from __future__ import annotations

from celery import shared_task

__all__ = ['bring_up_backend', 'purge_app_data', 'reconcile_backends']


@shared_task(name='studio_apps.bring_up_backend', queue='codebase', soft_time_limit=300, time_limit=360)
def bring_up_backend(*, installation_id: str) -> dict:
    """The installation's backend as it should be now: started on its version, or stopped."""
    from apps.studio_apps.models import AppInstallation
    from apps.studio_apps.services.app_backend_runner import AppBackendRunner

    if not AppBackendRunner.is_available():
        return {'ok': False, 'reason': 'no launcher'}
    installation = AppInstallation.objects.select_related('version').filter(pk=installation_id).first()
    if installation is None:
        return {'ok': False, 'reason': 'gone'}
    backend = AppBackendRunner().bring_up(installation)
    return {'ok': True, 'state': backend.state if backend else 'none'}


@shared_task(name='studio_apps.reconcile_backends', queue='codebase', soft_time_limit=240, time_limit=300)
def reconcile_backends() -> dict:
    from apps.studio_apps.services.app_backend_reconciler import AppBackendReconciler
    from apps.studio_apps.services.app_backend_runner import AppBackendRunner

    if not AppBackendRunner.is_available():
        return {'ok': True, 'reason': 'no launcher'}
    return {'ok': True, **AppBackendReconciler().run()}


@shared_task(name='studio_apps.purge_app_data', soft_time_limit=600, time_limit=660)
def purge_app_data() -> dict:
    """The data of apps removed 30 days ago, and files granted a day ago and never put."""
    from apps.studio_apps.storage import AppDataPurger

    return {'ok': True, **AppDataPurger().run()}
