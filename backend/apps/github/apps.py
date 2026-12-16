from django.apps import AppConfig


class GithubConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.github'
    verbose_name = 'GitHub'

    def ready(self) -> None:
        # The former `openapi.py` module registered a drf-spectacular
        # extension for `ProjectTokenAuthentication`; both have been
        # deleted. No app-ready hook needed today.
        return None
