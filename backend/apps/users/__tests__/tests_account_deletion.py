"""Deleting one's own account: why they leave, fourteen days to change their mind, nothing sent meanwhile, then erased."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.core import mail
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken
from rest_framework_simplejwt.tokens import RefreshToken

from apps.ai.models import Conversation, ConversationParticipant
from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationReceipt
from apps.notifications.services import NotificationService
from apps.organizations.__tests__.factories import make_academy, make_manager, make_user
from apps.organizations.enums import ManagerRole, ManagerStatus, OrganizationKind
from apps.organizations.models import OrganizationManager
from apps.organizations.services.default_organization_service import DefaultOrganizationService
from apps.projects.models import ProjectMembership
from apps.sprints.__tests__.factories import make_project
from apps.uploads.models import Upload

from apps.users.models import AccountDeletion, AccountExitFeedback, CustomUser
from apps.users.services import AccountEraser, FirebaseAuthService

URL = '/api/auth/account-deletion/'


class AccountDeletionTests(APITestCase):
    def setUp(self) -> None:
        # Firebase is never called from a test: ending sessions is checked by its call, not by reaching Google.
        patcher = patch('apps.users.services.account_deletion_scheduler.FirebaseAuthService.end_sessions')
        self.end_sessions = patcher.start()
        self.addCleanup(patcher.stop)
        self.user = make_user(email='ada@dev.test', first_name='Ada')
        self.user.firebase_uid = 'firebase-ada'
        self.user.save(update_fields=['firebase_uid'])
        self.client.force_authenticate(self.user)

    def leave(self, **fields):
        with self.captureOnCommitCallbacks(execute=True):
            return self.client.post(URL, {'reason': 'not_using', 'confirm_email': 'ada@dev.test', **fields}, format='json')

    def test_should_offer_the_reasons_to_pick_from(self) -> None:
        response = self.client.get(URL)

        self.assertEqual(response.status_code, 200)
        self.assertIn({'value': 'other', 'label': 'Something else'}, response.data['reasons'])
        self.assertIsNone(response.data['scheduled_for'])
        self.assertEqual(response.data['grace_days'], 14)

    def test_should_set_the_account_to_go_in_fourteen_days_and_keep_why_apart_from_them(self) -> None:
        session = RefreshToken.for_user(self.user)

        response = self.leave(reason='found_another', details='Went with a bootcamp.')

        self.end_sessions.assert_called_once_with('firebase-ada')
        self.assertEqual(response.status_code, 201, response.data)
        deletion = AccountDeletion.objects.get(user=self.user)
        self.assertAlmostEqual(deletion.scheduled_for, timezone.now() + timedelta(days=14), delta=timedelta(minutes=1))
        feedback = AccountExitFeedback.objects.get()
        self.assertEqual((feedback.reason, feedback.details), ('found_another', 'Went with a bootcamp.'))
        self.assertTrue(BlacklistedToken.objects.filter(token__jti=session['jti']).exists())
        self.assertEqual([m.subject for m in mail.outbox], ['Your account will be deleted'])
        self.assertEqual(mail.outbox[0].bcc, ['ada@dev.test'])

    def test_should_ask_for_their_own_email_to_confirm(self) -> None:
        response = self.leave(confirm_email='someone@else.test')

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['detail'], 'Type the email address you sign in with to confirm.')
        self.assertFalse(AccountDeletion.objects.exists())

    def test_should_ask_what_else_when_they_pick_something_else(self) -> None:
        self.assertEqual(self.leave(reason='other', details='  ').status_code, 400)
        self.assertEqual(self.leave(reason='other', details='Too many emails.').status_code, 201)

    def test_should_send_nothing_more_while_the_account_waits(self) -> None:
        self.leave()

        NotificationService().notify(user=self.user, event=NotificationEvent.PASSWORD_RESET, context={'reset_url': 'https://x.test'})

        self.assertFalse(NotificationReceipt.objects.filter(user=self.user).exists())

    def test_should_keep_the_account_when_they_sign_in_again(self) -> None:
        self.leave()
        mail.outbox.clear()
        self.client.force_authenticate(None)

        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.post('/api/auth/login/', {'email': 'ada@dev.test', 'password': 'hunter22'}, format='json')

        self.assertEqual(response.status_code, 200, response.data)
        self.assertFalse(AccountDeletion.objects.exists())
        self.assertEqual([m.subject for m in mail.outbox], ['Your account is staying'])


class RevokedSignInTests(APITestCase):
    def test_should_refuse_a_firebase_sign_in_from_before_the_sessions_ended(self) -> None:
        with patch.object(FirebaseAuthService, '_ensure_initialized'), \
                patch('apps.users.services.firebase_service.firebase_auth.verify_id_token', return_value={'uid': 'u'}) as verify:
            FirebaseAuthService().verify_id_token('token')

        verify.assert_called_once_with('token', check_revoked=True)


class AccountEraserTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user(email='ada@dev.test', first_name='Ada')
        self.user.firebase_uid = 'firebase-ada'
        self.user.save(update_fields=['firebase_uid'])
        self.personal = DefaultOrganizationService.default_for(self.user)
        self.deletion = AccountDeletion.objects.create(user=self.user, scheduled_for=timezone.now() - timedelta(minutes=1))

    def erase(self) -> int:
        with patch('apps.users.services.account_eraser.FirebaseAuthService.delete_user') as delete_user, self.captureOnCommitCallbacks(execute=True):
            erased = AccountEraser().erase_due()
        self.delete_user = delete_user
        return erased

    def test_should_erase_who_they_were_and_tell_them_at_the_old_address(self) -> None:
        self.assertEqual(self.erase(), 1)

        self.user.refresh_from_db()
        self.assertEqual(self.user.email, f'deleted-{self.user.pk}@deleted.invalid')
        self.assertEqual((self.user.first_name, self.user.firebase_uid, self.user.is_active), ('', '', False))
        self.assertFalse(self.user.has_usable_password())
        self.assertIsNotNone(AccountDeletion.objects.get(user=self.user).erased_at)
        self.delete_user.assert_called_once_with('firebase-ada')
        self.assertEqual([(m.subject, m.bcc) for m in mail.outbox], [('Your account has been deleted', ['ada@dev.test'])])

    def test_should_close_the_workspaces_they_alone_own_and_leave_the_rest_running(self) -> None:
        alone = make_academy(owner=self.user, slug='alone', kind=OrganizationKind.TEAM)
        shared = make_academy(owner=self.user, slug='shared', kind=OrganizationKind.TEAM)
        other_owner = make_manager(shared, user=make_user(email='bisi@dev.test'), role=ManagerRole.OWNER)

        self.erase()

        for workspace in (self.personal, alone, shared):
            workspace.refresh_from_db()
        self.assertIsNotNone(self.personal.archived_at)
        self.assertIsNotNone(alone.archived_at)
        self.assertIsNone(shared.archived_at)
        self.assertEqual(OrganizationManager.objects.get(organization=shared, user=self.user).status, ManagerStatus.REMOVED)
        self.assertEqual(OrganizationManager.objects.get(pk=other_owner.pk).status, ManagerStatus.ACTIVE)

    def test_should_leave_an_account_whose_fourteen_days_are_not_over(self) -> None:
        self.deletion.scheduled_for = timezone.now() + timedelta(days=1)
        self.deletion.save(update_fields=['scheduled_for'])

        self.assertEqual(self.erase(), 0)
        self.user.refresh_from_db()
        self.assertEqual(self.user.email, 'ada@dev.test')

    def test_should_delete_what_was_theirs_alone_and_keep_what_others_shared(self) -> None:
        bisi = make_user(email='bisi@dev.test')
        private = Conversation.objects.create(kind='one_to_one')
        ConversationParticipant.objects.create(conversation=private, user=self.user)
        ConversationParticipant.objects.create(conversation=private, agent_slug='maya')
        shared = Conversation.objects.create(kind='group')
        ConversationParticipant.objects.create(conversation=shared, user=self.user)
        ConversationParticipant.objects.create(conversation=shared, user=bisi)
        Upload.objects.create(user=self.user, purpose='chat_attachment', owner_id='c1', key='chat/ada.pdf', content_type='application/pdf', size=10, expires_at=timezone.now())

        with patch('apps.users.services.personal_content.Bucket') as bucket:
            self.erase()

        self.assertFalse(Conversation.objects.filter(pk=private.pk).exists())
        self.assertTrue(Conversation.objects.filter(pk=shared.pk).exists())
        self.assertFalse(Upload.objects.filter(user=self.user).exists())
        bucket.return_value.delete.assert_called_once_with('chat/ada.pdf')

    def test_should_remove_the_cv_on_their_profile(self) -> None:
        CustomUser.objects.filter(pk=self.user.pk).update(cv='cv/ada-profile.pdf', cv_text='Backend engineer at Acme.')

        with patch('apps.uploads.services.file_swap.Bucket') as bucket:
            self.erase()

        self.user.refresh_from_db()
        self.assertEqual((self.user.cv.name, self.user.cv_text), ('', ''))
        bucket.return_value.delete.assert_any_call('cv/ada-profile.pdf')

    def test_should_take_them_off_projects_others_own(self) -> None:
        project = make_project(make_user(email='bisi@dev.test'))
        membership = ProjectMembership.objects.create(project=project, user=self.user)

        self.erase()

        membership.refresh_from_db()
        self.assertIsNotNone(membership.removed_at)

    def test_should_tell_the_people_of_a_workspace_that_closes(self) -> None:
        team = make_academy(owner=self.user, slug='team', kind=OrganizationKind.TEAM, name='Ledger Labs')
        make_manager(team, user=make_user(email='bisi@dev.test'), role=ManagerRole.ADMIN)

        self.erase()

        closed = [m for m in mail.outbox if m.subject == 'Ledger Labs has closed']
        self.assertEqual(len(closed), 1)
        self.assertEqual(closed[0].bcc, ['bisi@dev.test'])
