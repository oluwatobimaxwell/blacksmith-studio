"""`InstanceSettings`: what the setup wizard saved, in one row.

Read only through `utils.instance.InstanceValues`, which puts the
environment first. Secrets are kept sealed (`SecretBox`) and opened only
when read.
"""

from __future__ import annotations

from django.db import models, transaction

from utils.models import BaseModel

__all__ = ['InstanceSettings']


class InstanceSettings(BaseModel):
    CACHE_KEY = 'instance-settings'

    #: Always true: a unique constant, so the table can hold one row.
    singleton = models.BooleanField(default=True, unique=True, editable=False)
    values = models.JSONField(default=dict, blank=True)
    sealed = models.JSONField(default=dict, blank=True)
    #: The setup steps finished, by name, in the order they were done.
    steps_done = models.JSONField(default=list, blank=True)
    is_set_up = models.BooleanField(default=False)
    #: SHA-256 of the setup code `manage.py setup_code` printed last.
    setup_code_hash = models.CharField(max_length=64, blank=True, default='')
    #: The account made in the wizard's owner step: the instance's admin and
    #: the first workspace's owner.
    owner = models.ForeignKey(
        'users.CustomUser', null=True, blank=True, on_delete=models.SET_NULL, related_name='+',
    )
    #: The first workspace's name, made when setup finishes.
    workspace_name = models.CharField(max_length=200, blank=True, default='')

    class Meta:
        verbose_name_plural = 'instance settings'

    def __str__(self) -> str:
        return 'Instance settings'

    @classmethod
    def load(cls) -> 'InstanceSettings':
        row, _ = cls.objects.get_or_create(singleton=True)
        return row

    def save(self, *args, **kwargs) -> None:
        from utils.instance import InstanceValues

        super().save(*args, **kwargs)
        # Now for this process, and again at commit, past any reader that cached the old row meanwhile.
        InstanceValues.forget()
        transaction.on_commit(InstanceValues.forget)
