"""Phase 5 coverage: DOC_PUBLISHED dispatch when an agent adds a doc +
DOC_DIGEST sweep + handler render. Also pins that DOC_PUBLISHED is
in-app only (email channel skipped wholesale)."""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.projects.models import (
    Archetype,
    Project,
    ProjectDocument,
    SetupPath,
    Specialization,
)
from apps.projects.models.document import DocumentKind
from apps.users.models import CustomUser

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.messaging.helpers import digest_subject_id
from apps.notifications.models import NotificationReceipt
from apps.notifications.services import NotificationDispatcher
from apps.notifications.tasks import deliver_notification


def _seed_user_and_project() -> tuple[CustomUser, Project]:
    user = CustomUser.objects.create_user(
        email='ph5@example.com', password='x', first_name='Mae',
    )
    project = Project.objects.create(
        user=user, name='Lendkit',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    return user, project


def _seed_doc(
    project: Project, *, kind: str = DocumentKind.GOALS,
    title: str = 'Goals', updated_offset: timedelta | None = None,
    last_read_offset: timedelta | None = None,
) -> ProjectDocument:
    doc = ProjectDocument.objects.create(
        project=project, kind=kind, title=title,
        body='body', summary='summary',
        created_by_agent_slug='adaeze',
    )
    now = timezone.now()
    updates = {}
    if updated_offset is not None:
        updates['updated_at'] = now + updated_offset
    if last_read_offset is not None:
        updates['last_read_at'] = now + last_read_offset
    if updates:
        ProjectDocument.objects.filter(pk=doc.pk).update(**updates)
        doc.refresh_from_db()
    if last_read_offset is not None:
        # Read state is per-member now — stamp the owner's receipt so
        # the digest (which reads receipts) sees the doc as read.
        from apps.projects.models import ProjectDocumentReadReceipt

        ProjectDocumentReadReceipt.objects.update_or_create(
            document=doc, user=project.user,
            defaults={'last_read_at': now + last_read_offset},
        )
    return doc


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class DocPublishedDispatchTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()

    def test_should_tell_the_members_when_an_agent_adds_a_doc(self) -> None:
        from apps.projects.services import AgentDocuments

        AgentDocuments(self.project, 'adaeze').add(kind=DocumentKind.GOALS, title='Goals', body='Body', summary='Summary')
        receipts = NotificationReceipt.objects.filter(
            user=self.user,
            event_kind=NotificationEvent.DOC_PUBLISHED.value,
        )
        self.assertEqual(receipts.count(), 1)

    def test_should_not_tell_them_again_when_the_doc_changes(self) -> None:
        from apps.projects.services import AgentDocuments

        docs = AgentDocuments(self.project, 'adaeze')
        docs.add(kind=DocumentKind.GOALS, title='Goals', body='Body')
        doc = self.project.documents.get(kind=DocumentKind.GOALS)
        docs.update(str(doc.pk), body='Changed')
        self.assertEqual(
            NotificationReceipt.objects.filter(
                user=self.user,
                event_kind=NotificationEvent.DOC_PUBLISHED.value,
            ).count(),
            1,
        )


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class DocPublishedDeliveryTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()
        from django.core import mail
        mail.outbox = []

    def test_email_channel_is_skipped_for_in_app_only_event(self) -> None:
        from django.core import mail

        doc = _seed_doc(self.project)
        receipt = NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.DOC_PUBLISHED,
            subject_id=str(doc.pk),
            context={
                'document_id': str(doc.pk),
                'project_id': str(self.project.pk),
                'kind': doc.kind,
                'title': doc.title,
                'created_by_agent_slug': 'adaeze',
            },
        )
        self.assertIsNotNone(receipt)
        mail.outbox = []
        result = deliver_notification(str(receipt.id))
        self.assertEqual(result['status'], 'in_app_only')
        self.assertEqual(len(mail.outbox), 0)
        receipt.refresh_from_db()
        self.assertIsNone(receipt.email_dispatched_at)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class DocDigestSweepTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()

    def test_dispatches_one_digest_per_user_for_stale_unread_docs(
        self,
    ) -> None:
        from apps.notifications.tasks.doc_digest import doc_digest_sweep

        _seed_doc(
            self.project,
            kind=DocumentKind.GOALS,
            title='Goals',
            updated_offset=timedelta(days=-2),
        )
        result = doc_digest_sweep()
        self.assertEqual(result['users_notified'], 1)
        receipts = NotificationReceipt.objects.filter(
            user=self.user,
            event_kind=NotificationEvent.DOC_DIGEST.value,
        )
        self.assertEqual(receipts.count(), 1)
        receipt = receipts.first()
        self.assertEqual(receipt.subject_id, digest_subject_id(timezone.now()))

    def test_skips_users_whose_docs_are_already_read(self) -> None:
        from apps.notifications.tasks.doc_digest import doc_digest_sweep

        _seed_doc(
            self.project,
            kind=DocumentKind.GOALS,
            updated_offset=timedelta(days=-2),
            last_read_offset=timedelta(hours=-1),
        )
        result = doc_digest_sweep()
        self.assertEqual(result['users_notified'], 0)

    def test_skips_docs_younger_than_24h(self) -> None:
        from apps.notifications.tasks.doc_digest import doc_digest_sweep

        # Just published — not stale yet, even though unread.
        _seed_doc(self.project, kind=DocumentKind.GOALS)
        result = doc_digest_sweep()
        self.assertEqual(result['users_notified'], 0)

    def test_re_runs_same_day_are_idempotent(self) -> None:
        from apps.notifications.tasks.doc_digest import doc_digest_sweep

        _seed_doc(
            self.project,
            kind=DocumentKind.GOALS,
            updated_offset=timedelta(days=-2),
        )
        doc_digest_sweep()
        doc_digest_sweep()
        self.assertEqual(
            NotificationReceipt.objects.filter(
                user=self.user,
                event_kind=NotificationEvent.DOC_DIGEST.value,
            ).count(),
            1,
        )


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class Phase5HandlerRenderTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()

    def test_doc_published_renders(self) -> None:
        doc = _seed_doc(self.project)
        receipt = NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.DOC_PUBLISHED,
            subject_id=str(doc.pk),
            context={
                'document_id': str(doc.pk),
                'project_id': str(self.project.pk),
                'kind': doc.kind,
                'title': doc.title,
                'created_by_agent_slug': 'adaeze',
            },
        )
        self.assertIsNotNone(receipt)
        self.assertIn('published', receipt.title.lower())
        self.assertIn(str(doc.pk), receipt.action_url)

    def test_doc_digest_renders(self) -> None:
        today = digest_subject_id(timezone.now())
        receipt = NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.DOC_DIGEST,
            subject_id=today,
            context={
                'date': today,
                'total_unread': 2,
                'rows': [
                    {
                        'document_id': 'x', 'project_id': str(self.project.pk),
                        'project_name': 'Lendkit',
                        'title': 'Goals',
                        'kind_label': 'Goals & objectives',
                        'agent_label': 'Adaeze',
                    },
                    {
                        'document_id': 'y', 'project_id': str(self.project.pk),
                        'project_name': 'Lendkit',
                        'title': 'Requirements',
                        'kind_label': 'Requirements',
                        'agent_label': 'Tunde',
                    },
                ],
            },
        )
        self.assertIsNotNone(receipt)
        self.assertIn('waiting', receipt.title.lower())
        self.assertIn('Adaeze', receipt.body)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class HandlerRegistryPhase5Tests(TestCase):
    def test_registry_includes_phase5_events(self) -> None:
        from apps.notifications.handlers.registry import registered_events
        events = set(registered_events())
        self.assertIn('doc_published', events)
        self.assertIn('doc_digest', events)
