from django.apps import AppConfig


class ConnectorsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.connectors'
    verbose_name = 'Connectors (remote MCP servers)'

    def ready(self) -> None:
        from apps.connectors import signals  # noqa: F401
