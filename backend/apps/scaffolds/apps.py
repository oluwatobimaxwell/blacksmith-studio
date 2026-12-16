from django.apps import AppConfig


class ScaffoldsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.scaffolds'
    verbose_name = 'Scaffolds (starter code for an empty repository)'

    def ready(self) -> None:
        from apps.scaffolds.models import ProjectScaffold
        from apps.scaffolds.services.scaffold_records import ScaffoldRecords

        ScaffoldRecords.register(ProjectScaffold)
