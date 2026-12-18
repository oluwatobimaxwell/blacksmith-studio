from django.apps import AppConfig


class StudioAppsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.studio_apps'
    label = 'studio_apps'
    verbose_name = 'Apps (what extends the studio, installed per workspace)'
