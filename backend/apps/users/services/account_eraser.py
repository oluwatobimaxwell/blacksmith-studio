"""`AccountEraser` — erasing an account whose grace period is over.

The person goes and the records others rely on stay: what was theirs alone is deleted (`PersonalContent`), their
details are blanked, they leave every shared project and workspace, and what they did in shared places (messages,
moves, invoices) stays under a nameless account."""

from __future__ import annotations

import logging

from django.contrib.auth.hashers import make_password
from django.db import transaction
from django.utils import timezone

from apps.github.models import GithubConnection
from apps.notifications.emails import AccountDeletedEmail
from apps.notifications.models import NotificationPreference, NotificationReceipt
from apps.projects.models import Project, ProjectMembership, ProjectStatus
from apps.projects.services.project_membership_service import ProjectMembershipService

from apps.users.models import AccountDeletion, UserTourProgress
from apps.users.signals import account_erased
from apps.users.services.departing_workspaces import DepartingWorkspaces
from apps.users.services.firebase_service import FirebaseAuthService
from apps.users.services.personal_content import PersonalContent
from apps.users.services.user_cv_service import UserCvService
from apps.users.services.user_photo_service import UserPhotoService

__all__ = ['AccountEraser']

logger = logging.getLogger(__name__)

#: Where an erased account's email points: unique per account, and never delivered.
ERASED_EMAIL = 'deleted-{pk}@deleted.invalid'


class AccountEraser:
    def erase_due(self) -> int:
        """Every account whose grace period is over, each in its own transaction so one failure stops no other."""
        due = AccountDeletion.objects.filter(erased_at__isnull=True, scheduled_for__lte=timezone.now()).select_related('user')
        erased = 0
        for deletion in due:
            try:
                self.erase(deletion)
                erased += 1
            except Exception:  # noqa: BLE001 — the next run tries again
                logger.exception('account deletion: could not erase user %s', deletion.user_id)
        return erased

    @transaction.atomic
    def erase(self, deletion: AccountDeletion) -> None:
        user = deletion.user
        email, first_name, firebase_uid = user.email, user.first_name, user.firebase_uid
        DepartingWorkspaces().leave_all(user)
        Project.objects.filter(user=user).update(status=ProjectStatus.ARCHIVED)
        self._leave_shared_projects(user)
        PersonalContent().erase(user)
        account_erased.send(sender=type(user), user=user)
        for model in (GithubConnection, UserTourProgress, NotificationPreference, NotificationReceipt):
            model.objects.filter(user=user).delete()
        UserPhotoService().replace(user, None)
        UserCvService().replace(user, None)
        self._blank(user)
        deletion.erased_at = timezone.now()
        deletion.save(update_fields=['erased_at', 'updated_at'])
        transaction.on_commit(lambda: self._after(email, first_name, firebase_uid))

    @staticmethod
    def _leave_shared_projects(user) -> None:
        """Off every project someone else owns, as removing a member does: their channels and repo access go too."""
        service = ProjectMembershipService()
        for membership in ProjectMembership.objects.active().filter(user=user).exclude(project__user=user).select_related('project', 'user'):
            service.remove(membership)

    @staticmethod
    def _blank(user) -> None:
        user.email = ERASED_EMAIL.format(pk=user.pk)
        user.first_name = ''
        user.last_name = ''
        user.firebase_uid = ''
        user.availability = {}
        user.is_active = False
        user.password = make_password(None)
        user.save()

    @staticmethod
    def _after(email: str, first_name: str, firebase_uid: str) -> None:
        """Their sign-in goes with the account, then the last email we send them."""
        if firebase_uid:
            FirebaseAuthService().delete_user(firebase_uid)
        AccountDeletedEmail.to(email, first_name).send()
