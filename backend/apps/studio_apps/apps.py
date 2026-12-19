from django.apps import AppConfig


class StudioAppsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.studio_apps'
    label = 'studio_apps'
    verbose_name = 'Apps (what extends the studio, installed per workspace)'

    def ready(self) -> None:
        from apps.studio_apps.events import DataEventReceiver, DataEventRegistry
        from apps.studio_apps.upload_owners import register as _register_upload_owners

        _register_upload_owners()
        for source in DataEventRegistry.SOURCES:
            DataEventReceiver(source).connect()
