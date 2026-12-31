"""`App` — something that extends the studio: a tab, an artifact type, and later more (docs/apps-framework.md)."""

from __future__ import annotations

import hashlib

from django.conf import settings
from django.db import models

from utils.models import BaseModel

__all__ = ['App']


class App(BaseModel):
    #: Publisher and name, dotted: `studio.tickets`, `acme.roadmap`; a dev install's adds `.dev-<digest>`.
    key = models.CharField(max_length=120, unique=True)
    #: Ships with Studio: installed in every team workspace, on every project, and never turned off.
    is_built_in = models.BooleanField(default=False)
    #: What people see it called; a built-in's name is its manifest's, on the frontend.
    name = models.CharField(max_length=60, blank=True)
    #: The workspace that uploaded it, while it is its own and not in the Marketplace; none for a built-in.
    publisher = models.ForeignKey(
        'organizations.Organization', null=True, blank=True, on_delete=models.CASCADE, related_name='published_apps'
    )
    #: Whose machine runs it, for a dev install (`blacksmith-apps dev`); none for an uploaded or built-in app.
    developer = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.CASCADE, related_name='dev_apps'
    )
    #: For a dev install run in a code chat's sandbox: the chat whose `dev` connected last; none when it was a computer.
    dev_chat = models.ForeignKey(
        'sprints.ProjectSession', null=True, blank=True, on_delete=models.SET_NULL, related_name='+'
    )
    #: The project it was started in, for one made in Studio's builder.
    made_in = models.ForeignKey(
        'projects.Project', null=True, blank=True, on_delete=models.SET_NULL, related_name='made_apps'
    )
    #: The first label of its own origin on the apps domain: `<origin_label>.<apps domain>`.
    origin_label = models.CharField(max_length=24, unique=True)
    #: Where Studio keeps the icon its manifest's `logo` names, as of its latest save: a file of its own in Studio's
    #: storage, named by its sha256, so the icon shows while no machine runs the app. '' when it has none. A dev
    #: install has the one of the app it is built from.
    logo_key = models.CharField(max_length=200, blank=True, default='')

    class Meta:
        ordering = ['key']

    def __str__(self) -> str:
        return self.key

    def is_own_of(self, organization_id) -> bool:
        """The workspace's own app, whose code Studio keeps: one its chats can work on."""
        return self.publisher_id == organization_id

    @property
    def is_in_development(self) -> bool:
        return self.developer_id is not None

    @property
    def agent_name(self) -> str:
        """What the agent knows it by, in its tools' names: its key, dashed."""
        return self.key.replace('.', '-')

    @staticmethod
    def dev_key(app_id: str, organization_id, user_id) -> str:
        """A dev install's key: its manifest's id and one per developer and workspace."""
        digest = hashlib.sha256(f'{organization_id}:{user_id}'.encode()).hexdigest()[:10]
        return f'{App.dev_key_prefix(app_id)}{digest}'

    @staticmethod
    def dev_key_prefix(app_id: str) -> str:
        """What every dev install's key of the app `app_id` starts with."""
        return f'{app_id}.dev-'

    @staticmethod
    def own_of(app_id: str, publisher_id) -> App | None:
        """The workspace's own app with the manifest id `app_id`, the one its dev installs are built from."""
        return App.objects.filter(key=app_id, publisher_id=publisher_id, developer__isnull=True).first()

    def dev_installs(self):
        """The dev installs of this app, the workspace's own: its id's, in its workspace."""
        return App.objects.filter(
            key__startswith=self.dev_key_prefix(self.key), publisher_id=self.publisher_id, developer__isnull=False
        )

    @staticmethod
    def label_for(key: str) -> str:
        """The origin label an app with this key gets: the same every time, and never another app's."""
        return hashlib.sha256(key.encode()).hexdigest()[:24]

    def save(self, *args, **kwargs) -> None:
        if not self.origin_label:
            self.origin_label = self.label_for(self.key)
        super().save(*args, **kwargs)
