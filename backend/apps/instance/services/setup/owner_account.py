"""`OwnerAccount`: the wizard's owner step. Makes the owner's account the way the instance signs in, and keeps it as the
instance's owner."""

from __future__ import annotations

from apps.users.models.enums import SignInMethod
from apps.users.services import SignIn

from apps.instance.models import InstanceSettings
from apps.instance.services.setup.owners import FirebaseOwner, PasswordOwner
from apps.instance.services.setup.setup_progress import SetupProgress
from apps.instance.services.setup.setup_step import SetupStep

#: Who makes the owner's account, by how the instance signs in.
OWNERS = {SignInMethod.PASSWORD: PasswordOwner, SignInMethod.FIREBASE: FirebaseOwner}


class OwnerAccount:
    def create(self, *, name: str, email: str, password: str):
        user = OWNERS[SignIn.method()]().make(name=name, email=email.lower(), password=password)
        row = InstanceSettings.load()
        row.owner = user
        row.save(update_fields=['owner', 'updated_at'])
        SetupProgress.mark_done(SetupStep.OWNER)
        return user
