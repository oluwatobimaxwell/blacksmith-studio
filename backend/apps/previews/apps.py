from django.apps import AppConfig


class PreviewsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.previews'
    verbose_name = 'Previews (a project, live on the preview node)'

    def ready(self) -> None:
        from apps.previews import signals

        signals.connect()
