from django.apps import AppConfig


class BillingConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.billing'
    verbose_name = 'Billing & Subscriptions'

    def ready(self) -> None:
        # Hook the billing signals: the plan catalog cache, the default
        # catalog, and workspace expiry. Import inside `ready` to avoid
        # importing the model at module load.
        from apps.billing import signals  # noqa: F401

        # Registers the startup checks. A payment provider that does
        # not exist should stop a deploy, not a customer's purchase.
        from apps.billing import checks  # noqa: F401

