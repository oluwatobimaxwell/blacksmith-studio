"""Hosted backends, started, stopped and kept running on the worker that holds the launcher's address, the events
they are sent, and what they kept, deleted once nothing will ask for it again; and an app's `dev` stopped in a chat's
sandbox once the chat no longer works on it."""

from __future__ import annotations

from celery import shared_task

__all__ = [
    'bring_up_backend',
    'deliver_app_events',
    'purge_app_data',
    'reconcile_backends',
    'send_app_email',
    'start_app_dev',
    'stop_app_dev',
]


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
    from apps.studio_apps.services.app_event_delivery import AppEventDelivery

    if not AppBackendRunner.is_available():
        return {'ok': True, 'reason': 'no launcher'}
    return {'ok': True, **AppBackendReconciler().run(), **AppEventDelivery().deliver_waiting()}


@shared_task(
    bind=True,
    name='studio_apps.deliver_app_events',
    queue='codebase',
    max_retries=4,
    soft_time_limit=240,
    time_limit=300,
)
def deliver_app_events(self, *, installation_id: str) -> dict:
    """An installation's waiting events, sent to its backend; tried again soon while some wait, as a backend that has
    just started may not be listening yet. The reconciler sends any still waiting after that."""
    from apps.studio_apps.services.app_event_delivery import AppEventDelivery

    if AppEventDelivery().deliver(installation_id):
        raise self.retry(countdown=15 * 2**self.request.retries)
    return {'ok': True}


@shared_task(name='studio_apps.purge_app_data', soft_time_limit=600, time_limit=660)
def purge_app_data() -> dict:
    """The data of apps removed 30 days ago, files granted a day ago and never put, audit entries past keeping, and
    dev installs whose CLI has not connected for two weeks."""
    from apps.studio_apps.services.app_audit import AppAudit
    from apps.studio_apps.services.app_dev_installs import AppDevInstalls
    from apps.studio_apps.storage import AppDataPurger

    return {
        'ok': True,
        **AppDataPurger().run(),
        'audit': AppAudit().purge(),
        'dev_installs': AppDevInstalls().sweep(),
    }


@shared_task(name='studio_apps.stop_app_dev', queue='codebase', soft_time_limit=30, time_limit=40)
def stop_app_dev(*, session_id: str, app_id: str, sandbox_id: str) -> dict:
    """The app's `dev` stopped in the sandbox the chat had when it stopped working on the app: under the lock that
    taking the chat's apps for a run holds, and only while the chat still does not work on the app and that sandbox
    is still the one up, so a late job never stops a `dev` started since."""
    from django.db import transaction

    from apps.sandboxes.services.branch_sync import BranchSync
    from apps.sandboxes.services.sandbox_service import SandboxService
    from apps.sprints.models import ProjectSession
    from apps.studio_apps.builds.app_builds import AppBuilds
    from apps.studio_apps.builds.app_dev_runner import AppDevRunner
    from apps.studio_apps.models import App

    session = ProjectSession.objects.filter(pk=session_id).first()
    app = App.objects.filter(pk=app_id).first()
    if session is None or app is None:
        return {'ok': False, 'reason': 'gone'}
    with transaction.atomic():
        AppBuilds.lock(session)
        if session.apps.filter(pk=app_id).exists():
            return {'ok': False, 'reason': 'works on it again'}
        machine = BranchSync.machine(session)
        if machine is None or str(machine.pk) != sandbox_id:
            return {'ok': False, 'reason': 'not up'}
        AppDevRunner(session).stop(SandboxService.attach(machine), app)
    return {'ok': True}


@shared_task(name='studio_apps.start_app_dev', queue='codebase', soft_time_limit=120, time_limit=150)
def start_app_dev(*, session_id: str, app_id: str, sandbox_id: str) -> dict:
    """An app just added to a chat brought into the chat's sandbox and its `dev` started, so its tab runs without
    waiting for the chat's next message: only while the chat still works on it and that sandbox is still the one up. A
    run open on the chat meanwhile is no bar: the folder's lock keeps this apart from its saves, and `dev` starts once."""
    from django.db import transaction

    from apps.sandboxes.services.branch_sync import BranchSync
    from apps.sandboxes.services.sandbox_service import SandboxService
    from apps.sprints.models import ProjectSession
    from apps.studio_apps.builds.app_builds import AppBuilds
    from apps.studio_apps.builds.app_dev_runner import AppDevRunner
    from apps.studio_apps.builds.app_folder import AppFolder

    session = ProjectSession.objects.select_related('project__organization', 'user').filter(pk=session_id).first()
    if session is None:
        return {'ok': False, 'reason': 'gone'}
    with transaction.atomic():
        AppBuilds.lock(session)
        app = session.apps.filter(pk=app_id).first()
        machine = BranchSync.machine(session)
        if app is None:
            return {'ok': False, 'reason': 'no longer works on it'}
        if machine is None or str(machine.pk) != sandbox_id:
            return {'ok': False, 'reason': 'not up'}
        box = SandboxService.attach(machine)
        folder = AppFolder.of_owner(session, app)
        folder.ready(box, say=lambda _said: None)
        if folder.folder is None:
            return {'ok': False, 'reason': 'not brought in'}
        AppDevRunner(session).start(box, [folder.folder])
    return {'ok': True}


@shared_task(name='studio_apps.publish_app', queue='codebase', soft_time_limit=900, time_limit=960)
def publish_app(*, publish_id: str) -> dict:
    """An app built in Studio built in a build box and published, as the admin who pressed Publish asked."""
    from apps.studio_apps.models import AppPublish, AppPublishState
    from apps.studio_apps.publishing.app_publishing import AppPublishing

    publish = (
        AppPublish.objects.select_related('app__publisher', 'app__made_in', 'by', 'source')
        .filter(pk=publish_id)
        .first()
    )
    if publish is None or publish.state != AppPublishState.BUILDING:
        return {'ok': False, 'reason': 'gone'}
    AppPublishing().run(publish)
    return {'ok': True, 'state': publish.state}


@shared_task(name='studio_apps.end_abandoned_publishes', soft_time_limit=60, time_limit=90)
def end_abandoned_publishes(*, app_id: str) -> dict:
    """An app's publishes left building past their time ended, so a dialog open on one hears it ended."""
    from apps.studio_apps.models import App
    from apps.studio_apps.publishing.app_publishing import AppPublishing

    app = App.objects.filter(pk=app_id).first()
    if app is None:
        return {'ok': False, 'reason': 'gone'}
    AppPublishing().end_abandoned(app)
    return {'ok': True}


#: Tries a mail server's refusal gets before the email is marked failed, a minute further apart each time.
APP_EMAIL_TRIES = 4


@shared_task(name='studio_apps.send_app_email', bind=True, max_retries=APP_EMAIL_TRIES - 1)
def send_app_email(self, email_id: str) -> None:
    """One email an app sent, sent with Studio's mail. See `AppEmailDelivery`."""
    from apps.studio_apps.services.app_email_delivery import AppEmailDelivery

    try:
        AppEmailDelivery().deliver(email_id)
    except Exception as error:  # noqa: BLE001 — SMTP can raise anything
        if self.request.retries >= self.max_retries:
            AppEmailDelivery().fail(email_id, str(error) or type(error).__name__)
            return
        raise self.retry(countdown=60 * (self.request.retries + 1)) from error


@shared_task(name='studio_apps.keep_app_icon', queue='codebase', soft_time_limit=60, time_limit=90)
def keep_app_icon(*, source_id: str) -> dict:
    """The icon of an app's save kept by Studio, while that save is still the app's latest."""
    from apps.studio_apps.models import AppSource
    from apps.studio_apps.sources.app_icon_keeper import AppIconKeeper
    from apps.studio_apps.sources.app_source_history import AppSourceHistory

    source = AppSource.objects.select_related('app').filter(pk=source_id).first()
    if source is None or AppSourceHistory.latest(source.app) != source:
        return {'ok': False, 'reason': 'not_latest'}
    return {'ok': True, 'key': AppIconKeeper().keep(source)}
