"""Tests for the project-documents HTTP read surface + model behaviour."""

from __future__ import annotations

from django.utils import timezone
from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype,
    DocumentKind,
    Project,
    ProjectDocument,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser


def _seed():
    user = CustomUser.objects.create_user(
        email='owner@example.com', password='x', first_name='O',
    )
    project = Project.objects.create(
        user=user, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    return user, project


def _make_doc(
    project,
    *,
    kind=DocumentKind.EXECUTIVE_SUMMARY,
    title='X',
    body='Y',
    agent_slug='adaeze',
) -> ProjectDocument:
    return ProjectDocument.objects.create(
        project=project, kind=kind, title=title, body=body,
        created_by_agent_slug=agent_slug,
    )


class ProjectDocumentViewTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.client.force_authenticate(user=self.user)

    def test_list_requires_project_id(self) -> None:
        r = self.client.get('/api/projects/documents/')
        self.assertEqual(r.status_code, 400)

    def test_list_returns_only_callers_project(self) -> None:
        _make_doc(self.project, kind=DocumentKind.GOALS, title='Mine')
        other_user = CustomUser.objects.create_user(
            email='other@example.com', password='x', first_name='O',
        )
        other_project = Project.objects.create(
            user=other_user, name='Other',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        _make_doc(other_project, kind=DocumentKind.GOALS, title='Theirs')

        r = self.client.get(
            f'/api/projects/documents/?project_id={self.project.id}',
        )
        self.assertEqual(r.status_code, 200, r.content)
        titles = [d['title'] for d in r.data['results']]
        self.assertEqual(titles, ['Mine'])

    def test_retrieve_renders_kind_display(self) -> None:
        doc = _make_doc(
            self.project,
            kind=DocumentKind.EXECUTIVE_SUMMARY, title='X', body='Y',
        )
        r = self.client.get(f'/api/projects/documents/{doc.id}/')
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['kind'], 'executive_summary')
        self.assertEqual(r.data['kind_display'], 'Executive summary')

    def test_kinds_action_lists_canonical_slots(self) -> None:
        r = self.client.get('/api/projects/documents/kinds/')
        self.assertEqual(r.status_code, 200, r.content)
        kinds = [row['kind'] for row in r.data]
        # `other` is freeform, not surfaced in the empty-state list.
        self.assertNotIn('other', kinds)
        self.assertIn('executive_summary', kinds)
        self.assertIn('goals', kinds)
        # First slot is the executive summary so the list reads top-down.
        self.assertEqual(kinds[0], 'executive_summary')

    def test_404_when_document_belongs_to_other_project(self) -> None:
        other_user = CustomUser.objects.create_user(
            email='stranger@example.com', password='x', first_name='S',
        )
        other_project = Project.objects.create(
            user=other_user, name='Other',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        doc = _make_doc(
            other_project, kind=DocumentKind.GOALS, title='Theirs',
        )
        r = self.client.get(f'/api/projects/documents/{doc.id}/')
        self.assertEqual(r.status_code, 404)


class ProjectDocumentMarkReadTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.client.force_authenticate(user=self.user)
        self.doc = _make_doc(
            self.project,
            kind=DocumentKind.EXECUTIVE_SUMMARY, title='X', body='Y',
        )

    def test_is_read_should_default_to_false(self) -> None:
        r = self.client.get(f'/api/projects/documents/{self.doc.id}/')
        self.assertFalse(r.data['is_read'])
        self.assertIsNone(r.data['last_read_at'])

    def test_mark_read_should_stamp_receipt(self) -> None:
        r = self.client.post(
            f'/api/projects/documents/{self.doc.id}/mark-read/',
        )
        self.assertEqual(r.status_code, 200, r.content)
        self.assertTrue(r.data['is_read'])
        self.assertIsNotNone(r.data['last_read_at'])

    def test_mark_read_should_be_idempotent(self) -> None:
        r1 = self.client.post(
            f'/api/projects/documents/{self.doc.id}/mark-read/',
        )
        r2 = self.client.post(
            f'/api/projects/documents/{self.doc.id}/mark-read/',
        )
        self.assertTrue(r1.data['is_read'])
        self.assertTrue(r2.data['is_read'])
        # `last_read_at` may bump to a fresher timestamp; what matters
        # is that the doc stays read across repeat calls.

    def test_doc_should_revert_to_unread_after_update(self) -> None:
        from time import sleep
        self.client.post(
            f'/api/projects/documents/{self.doc.id}/mark-read/',
        )
        sleep(0.01)
        self.doc.title = 'Revised'
        self.doc.save(update_fields=['title', 'updated_at'])
        r = self.client.get(f'/api/projects/documents/{self.doc.id}/')
        self.assertFalse(r.data['is_read'])
        self.assertIsNotNone(r.data['last_read_at'])


class ProjectDocumentReadBySeenByTests(APITestCase):
    def setUp(self) -> None:
        from apps.projects.models import ProjectMembership

        self.owner, self.project = _seed()
        self.mate = CustomUser.objects.create_user(
            email='mate@example.com', password='x', first_name='Mate',
        )
        ProjectMembership.objects.create(
            project=self.project, user=self.mate,
            specialization=Specialization.BACKEND,
        )
        self.doc = _make_doc(
            self.project,
            kind=DocumentKind.EXECUTIVE_SUMMARY, title='X', body='Y',
        )
        self.client.force_authenticate(user=self.owner)

    def _read_by(self):
        r = self.client.get(f'/api/projects/documents/{self.doc.id}/')
        self.assertEqual(r.status_code, 200, r.content)
        return r.data['read_by']

    def test_should_be_empty_when_nobody_has_read(self) -> None:
        self.assertEqual(self._read_by(), [])

    def test_should_include_every_teammate_who_read_current_version(self) -> None:
        self.client.post(f'/api/projects/documents/{self.doc.id}/mark-read/')
        self.client.force_authenticate(user=self.mate)
        self.client.post(f'/api/projects/documents/{self.doc.id}/mark-read/')
        self.client.force_authenticate(user=self.owner)

        read_by = self._read_by()
        ids = {entry['user']['id'] for entry in read_by}
        self.assertEqual(ids, {self.owner.id, self.mate.id})
        for entry in read_by:
            self.assertIn('name', entry['user'])
            self.assertIn('last_read_at', entry)

    def test_should_order_most_recent_reader_first(self) -> None:
        from time import sleep
        self.client.post(f'/api/projects/documents/{self.doc.id}/mark-read/')
        sleep(0.01)
        self.client.force_authenticate(user=self.mate)
        self.client.post(f'/api/projects/documents/{self.doc.id}/mark-read/')
        self.client.force_authenticate(user=self.owner)

        read_by = self._read_by()
        self.assertEqual(read_by[0]['user']['id'], self.mate.id)
        self.assertEqual(read_by[1]['user']['id'], self.owner.id)

    def test_should_drop_stale_receipts_after_doc_edit(self) -> None:
        from time import sleep
        self.client.post(f'/api/projects/documents/{self.doc.id}/mark-read/')
        self.client.force_authenticate(user=self.mate)
        self.client.post(f'/api/projects/documents/{self.doc.id}/mark-read/')
        sleep(0.01)
        self.doc.title = 'Revised'
        self.doc.save(update_fields=['title', 'updated_at'])
        self.client.force_authenticate(user=self.owner)
        self.client.post(f'/api/projects/documents/{self.doc.id}/mark-read/')

        read_by = self._read_by()
        ids = {entry['user']['id'] for entry in read_by}
        self.assertEqual(ids, {self.owner.id})


class ProjectDocumentManageTests(APITestCase):
    """Team members create, edit, and delete docs. Reads and writes are
    both team-wide; editing a doc makes the editor its owner."""

    _URL = '/api/projects/documents/'

    def setUp(self) -> None:
        from apps.projects.models import ProjectMembership

        self.owner, self.project = _seed()
        self.member = CustomUser.objects.create_user(
            email='member@example.com', password='x', first_name='Mem',
        )
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
            specialization=Specialization.BACKEND,
        )
        self.stranger = CustomUser.objects.create_user(
            email='stranger@example.com', password='x', first_name='Str',
        )

    def _detail(self, doc_id) -> str:
        return f'{self._URL}{doc_id}/'

    def _create(self, user, **over):
        self.client.force_authenticate(user)
        payload = {
            'project_id': str(self.project.id),
            'kind': DocumentKind.OTHER,
            'title': 'Design notes',
            'summary': 'How auth works',
            'body': '## Auth\n\nWe use JWT.',
        }
        payload.update(over)
        return self.client.post(self._URL, payload, format='json')

    # ── create ──────────────────────────────────────────────────────

    def test_member_can_create_a_doc(self) -> None:
        r = self._create(self.member)
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data['created_by_user'], self.member.id)
        self.assertEqual(r.data['created_by_agent_slug'], '')
        self.assertEqual(r.data['created_by']['id'], self.member.id)

    def test_create_rejects_a_duplicate_canonical_kind(self) -> None:
        _make_doc(self.project, kind=DocumentKind.GOALS, title='Goals')
        r = self._create(self.owner, kind=DocumentKind.GOALS)
        self.assertEqual(r.status_code, 400)

    def test_should_create_under_the_id_the_writing_page_chose_when_free(self) -> None:
        page = '7a1d2c3b-4e5f-4a6b-8c9d-0e1f2a3b4c5d'

        made = self._create(self.owner, id=page)
        again = self._create(self.owner, id=page)

        self.assertEqual((made.status_code, made.data['id']), (201, page))
        self.assertNotEqual(again.data['id'], page)

    def test_create_allows_multiple_other_docs(self) -> None:
        self.assertEqual(self._create(self.owner).status_code, 201)
        self.assertEqual(self._create(self.owner).status_code, 201)

    def test_create_requires_a_title(self) -> None:
        r = self._create(self.owner, title='   ')
        self.assertEqual(r.status_code, 400)

    def test_stranger_cannot_create(self) -> None:
        r = self._create(self.stranger)
        self.assertEqual(r.status_code, 404)

    # ── edit ────────────────────────────────────────────────────────

    def test_member_can_edit_and_takes_ownership(self) -> None:
        doc = _make_doc(
            self.project, kind=DocumentKind.PROJECT_PLAN,
            title='Plan', agent_slug='adaeze',
        )
        self.client.force_authenticate(self.member)
        r = self.client.patch(
            self._detail(doc.id), {'body': 'edited by human'}, format='json',
        )
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data['body'], 'edited by human')
        # Editing an agent doc reassigns ownership to the editor.
        self.assertEqual(r.data['created_by_user'], self.member.id)
        self.assertEqual(r.data['created_by_agent_slug'], '')

    def test_should_count_a_doc_its_writer_saved_as_read_by_them(self) -> None:
        made = self._create(self.member)
        self.client.force_authenticate(self.owner)
        seen_by_owner = self.client.get(self._detail(made.data['id'])).data

        self.assertTrue(made.data['is_read'])
        self.assertEqual([entry['user']['id'] for entry in made.data['read_by']], [self.member.id])
        self.assertFalse(seen_by_owner['is_read'])

    def test_should_count_an_edit_as_read_by_its_editor_only(self) -> None:
        doc = _make_doc(self.project, kind=DocumentKind.OTHER, title='Notes')
        self.client.force_authenticate(self.owner)
        self.client.post(f'{self._detail(doc.id)}mark-read/')
        self.client.force_authenticate(self.member)

        edited = self.client.patch(self._detail(doc.id), {'body': 'edited'}, format='json')
        self.client.force_authenticate(self.owner)

        self.assertTrue(edited.data['is_read'])
        self.assertEqual([entry['user']['id'] for entry in edited.data['read_by']], [self.member.id])
        self.assertFalse(self.client.get(self._detail(doc.id)).data['is_read'])

    def test_should_create_a_doc_from_markdown_for_its_editor_to_convert(self) -> None:
        r = self._create(self.owner)

        self.assertEqual((r.data['format'], r.data['content'], r.data['content_origin']), ('doc', {}, 'agent'))

    def test_should_keep_a_docs_blocks_with_their_markdown(self) -> None:
        blocks = {'blocks': [{'type': 'paragraph', 'content': 'We use JWT.'}]}

        r = self._create(self.owner, content=blocks, body='We use JWT.')

        self.assertEqual((r.status_code, r.data['content'], r.data['content_origin']), (201, blocks, 'native'))

    def test_should_refuse_to_write_an_uploaded_file_as_new(self) -> None:
        r = self._create(self.owner, format='file')

        self.assertEqual((r.status_code, r.data['format']), (400, ['File artifacts are uploaded, not written.']))

    def test_should_refuse_a_type_not_built_yet(self) -> None:
        r = self._create(self.owner, format='sheet')

        self.assertEqual(r.status_code, 400)
        self.assertIn('format', r.data)

    def test_should_refuse_content_its_type_does_not_take(self) -> None:
        r = self._create(self.owner, content={'cells': []})

        self.assertEqual(r.status_code, 400)
        self.assertIn('content', r.data)

    def test_should_drop_stale_blocks_when_only_markdown_is_saved(self) -> None:
        made = self._create(self.owner, content={'blocks': [{'type': 'paragraph'}]}, body='old')
        self.client.force_authenticate(self.owner)

        r = self.client.patch(self._detail(made.data['id']), {'body': 'new'}, format='json')

        self.assertEqual((r.data['body'], r.data['content'], r.data['content_origin']), ('new', {}, 'agent'))

    def test_should_keep_content_when_only_the_title_changes(self) -> None:
        blocks = {'blocks': [{'type': 'paragraph'}]}
        made = self._create(self.owner, content=blocks, body='kept')
        self.client.force_authenticate(self.owner)

        r = self.client.patch(self._detail(made.data['id']), {'title': 'Renamed'}, format='json')

        self.assertEqual((r.data['title'], r.data['content'], r.data['body']), ('Renamed', blocks, 'kept'))

    def test_edit_cannot_change_kind(self) -> None:
        doc = _make_doc(self.project, kind=DocumentKind.GOALS, title='Goals')
        self.client.force_authenticate(self.owner)
        r = self.client.patch(
            self._detail(doc.id),
            {'kind': DocumentKind.FEATURES}, format='json',
        )
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data['kind'], DocumentKind.GOALS)

    def test_stranger_cannot_edit(self) -> None:
        doc = _make_doc(self.project, title='X')
        self.client.force_authenticate(self.stranger)
        r = self.client.patch(
            self._detail(doc.id), {'title': 'hijacked'}, format='json',
        )
        self.assertEqual(r.status_code, 404)

    # ── delete ──────────────────────────────────────────────────────

    def test_member_can_delete(self) -> None:
        doc = _make_doc(self.project, title='X')
        self.client.force_authenticate(self.member)
        r = self.client.delete(self._detail(doc.id))
        self.assertEqual(r.status_code, 204)
        self.assertFalse(ProjectDocument.objects.filter(id=doc.id).exists())

    def test_stranger_cannot_delete(self) -> None:
        doc = _make_doc(self.project, title='X')
        self.client.force_authenticate(self.stranger)
        r = self.client.delete(self._detail(doc.id))
        self.assertEqual(r.status_code, 404)
        self.assertTrue(ProjectDocument.objects.filter(id=doc.id).exists())

    # ── byline ──────────────────────────────────────────────────────

    def test_should_show_when_and_by_whom_a_doc_was_made_until_someone_changes_it(self) -> None:
        r = self._create(self.owner)

        self.assertEqual(r.data['date'], timezone.localdate().isoformat())
        self.assertEqual(r.data['byline']['id'], str(self.owner.id))
        self.assertIsNone(r.data['dated_on'])

    def test_should_change_the_byline_and_keep_who_made_it(self) -> None:
        doc_id = self._create(self.owner).data['id']

        r = self.client.patch(
            self._detail(doc_id), {'dated_on': '2026-11-02', 'byline_user': self.member.id}, format='json'
        )

        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual((r.data['date'], r.data['byline']['id']), ('2026-11-02', str(self.member.id)))
        self.assertEqual(r.data['created_by_user'], self.owner.id)

    def test_should_go_back_to_the_maker_when_the_byline_is_cleared(self) -> None:
        doc_id = self._create(self.owner, byline_user=self.member.id).data['id']

        r = self.client.patch(self._detail(doc_id), {'byline_user': None, 'dated_on': None}, format='json')

        self.assertEqual(r.data['byline']['id'], str(self.owner.id))
        self.assertEqual(r.data['date'], timezone.localdate().isoformat())

    def test_should_keep_the_font_a_doc_is_read_in_through_the_agents_writes(self) -> None:
        doc_id = self._create(self.owner).data['id']
        self.client.patch(self._detail(doc_id), {'font': 'serif'}, format='json')

        r = self.client.patch(self._detail(doc_id), {'body': '## New'}, format='json')

        self.assertEqual(r.data['font'], 'serif')

    def test_should_refuse_a_byline_for_someone_off_the_project(self) -> None:
        r = self._create(self.owner, byline_user=self.stranger.id)

        self.assertEqual(r.status_code, 400)
        self.assertEqual(r.data['byline_user'], ['Pick someone on this project.'])


class DocAgentAuthorityTests(APITestCase):
    """An agent adds docs and changes one only by naming it."""

    def test_should_leave_a_canonical_doc_the_project_has_to_be_changed_by_its_id(self) -> None:
        from apps.projects.services import AgentDocuments

        owner, project = _seed()
        human_doc = ProjectDocument.objects.create(
            project=project, kind=DocumentKind.GOALS,
            title='Human goals', body='mine', created_by_user=owner,
        )
        _, status = AgentDocuments(project, 'adaeze').add(kind=DocumentKind.GOALS, title='Agent goals', body='agent body')

        self.assertEqual(status, 409)
        human_doc.refresh_from_db()
        self.assertEqual((human_doc.title, human_doc.body), ('Human goals', 'mine'))

    def test_should_change_a_doc_named_by_its_id(self) -> None:
        from apps.projects.services import AgentDocuments

        _, project = _seed()
        doc = ProjectDocument.objects.create(
            project=project, kind=DocumentKind.GOALS,
            title='Old', body='old', created_by_agent_slug='adaeze',
        )
        AgentDocuments(project, 'adaeze').update(str(doc.pk), title='New', body='new')

        doc.refresh_from_db()
        self.assertEqual((doc.title, doc.body), ('New', 'new'))
