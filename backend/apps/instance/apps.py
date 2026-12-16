from django.apps import AppConfig


class InstanceConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.instance'

    def ready(self) -> None:
        from celery.signals import task_prerun
        from django.core.signals import request_started

        from utils.sentry_reporting import SentryReporting

        # A Sentry DSN saved in the setup wizard is taken up by each process
        # at its first request or task, so it needs no restart.
        request_started.connect(SentryReporting.start_saved, dispatch_uid='instance-saved-sentry')
        task_prerun.connect(SentryReporting.start_saved, dispatch_uid='instance-saved-sentry')
