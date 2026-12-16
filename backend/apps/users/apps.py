from django.apps import AppConfig


class UsersConfig(AppConfig):
    name = 'apps.users'
    label = 'users'

    def ready(self) -> None:
        from apps.users.upload_owners import register as _register_upload_owners

        _register_upload_owners()

        from apps.users.authentication import schema  # noqa: F401, registers how the schema names it
