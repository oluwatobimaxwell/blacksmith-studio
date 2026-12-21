"""`AppBackend` — the backend Studio runs for one installation of an outside app, in a container of its own."""

from __future__ import annotations

from django.db import models
from django.utils.crypto import salted_hmac

from apps.studio_apps.models.enums.backend_state import BackendState
from utils.models import BaseModel
from utils.secret_token import SecretToken

__all__ = ['AppBackend']


class AppBackend(BaseModel):
    """One per installation, so one workspace's data never shares a process with another's. It runs the installation's
    version, and is started again on a new one. Its container answers to the secret it was started with, which it
    shows Studio to fetch its code and reach its storage; only the secret's hash is kept."""

    installation = models.OneToOneField('studio_apps.AppInstallation', on_delete=models.CASCADE, related_name='backend')
    version = models.ForeignKey('studio_apps.AppVersion', on_delete=models.CASCADE, related_name='backends')
    state = models.CharField(max_length=16, choices=BackendState.choices, default=BackendState.STARTING)
    container_id = models.CharField(max_length=128, blank=True)
    #: Where Studio reaches it, on the apps' network.
    endpoint = models.CharField(max_length=255, blank=True)
    secret_hash = models.CharField(max_length=64, blank=True)
    #: Why it failed, for the app's page.
    message = models.TextField(blank=True)
    started_at = models.DateTimeField(null=True, blank=True)

    def __str__(self) -> str:
        return f'{self.installation_id} backend ({self.state})'

    @property
    def ref(self) -> str:
        """What its container is named after."""
        return f'app-{self.pk}'

    def url(self, path: str) -> str:
        """A path on its server, where Studio reaches it."""
        return f'{self.endpoint.rstrip("/")}/{path}'

    def new_token(self) -> str:
        """What the container about to start shows Studio: this backend's id and a secret no earlier container
        shares. Letters, digits and dashes only, as the launcher takes. Saved by the caller."""
        secret, self.secret_hash = SecretToken.mint()
        return f'{self.pk.hex}-{secret}'

    @classmethod
    def serving(cls, installation) -> AppBackend | None:
        """The installation's backend while it runs the version installed."""
        return (
            cls.objects.filter(installation=installation, version=installation.version, state=BackendState.RUNNING)
            .select_related('installation__app')
            .first()
        )

    @staticmethod
    def split(token: str) -> tuple[str, str]:
        """The backend's id and the secret, from a container's token: the id's hex has no dash."""
        backend_id, _, secret = token.partition('-')
        return backend_id, secret

    def answers_to(self, secret: str) -> bool:
        return SecretToken.matches(self.secret_hash, secret)

    @property
    def call_key(self) -> str:
        """What Studio signs its calls to this backend with: worked out from Studio's own secret and this container's,
        so it is kept nowhere and changes as the backend starts again. The container is given it as it boots."""
        return salted_hmac('studio-app-calls', f'{self.pk}:{self.secret_hash}', algorithm='sha256').hexdigest()
