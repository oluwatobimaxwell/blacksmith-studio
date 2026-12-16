from django.apps import AppConfig


class AiConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.ai'
    verbose_name = 'AI Agents'

    def ready(self) -> None:
        from apps.ai import checks, signals  # noqa: F401 — registers the check

        signals.connect()
