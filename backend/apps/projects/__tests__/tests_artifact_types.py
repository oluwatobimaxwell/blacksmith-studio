"""Each artifact type deciding what a document keeps of a write."""

from __future__ import annotations

from unittest.mock import patch

from django.test import SimpleTestCase

from apps.organizations.enums import OrganizationKind
from apps.organizations.models import Organization

from apps.uploads.__tests__.fakes import FakeBucket

from apps.projects.artifacts import ArtifactContent, ArtifactRefused, ArtifactType, ArtifactTypes, ArtifactWriter
from apps.projects.models import ContentOrigin, DocumentFormat, Project, ProjectDocument


class DocTypeTests(SimpleTestCase):
    def setUp(self) -> None:
        self.doc = ArtifactTypes.of(DocumentFormat.DOC)
        self.saved = ProjectDocument(
            body='## Old',
            content={'blocks': [{'type': 'heading'}]},
            content_origin=ContentOrigin.NATIVE,
        )

    def test_should_keep_blocks_and_their_markdown_from_the_editor(self) -> None:
        kept = self.doc.write(content={'blocks': [{'type': 'paragraph'}]}, body='Hi', current=None)

        self.assertEqual(
            (kept.content, kept.body, kept.origin), ({'blocks': [{'type': 'paragraph'}]}, 'Hi', ContentOrigin.NATIVE)
        )

    def test_should_make_markdown_alone_the_source_and_drop_stale_blocks(self) -> None:
        kept = self.doc.write(content=None, body='## New', current=self.saved)

        self.assertEqual((kept.content, kept.body, kept.origin), ({}, '## New', ContentOrigin.AGENT))

    def test_should_keep_what_the_document_has_when_nothing_is_sent(self) -> None:
        kept = self.doc.write(content=None, body=None, current=self.saved)

        self.assertEqual((kept.content, kept.body, kept.origin), (self.saved.content, '## Old', ContentOrigin.NATIVE))

    def test_should_refuse_blocks_without_their_markdown(self) -> None:
        with self.assertRaises(ArtifactRefused):
            self.doc.write(content={'blocks': []}, body=None, current=None)

    def test_should_refuse_content_that_is_not_blocks(self) -> None:
        with self.assertRaises(ArtifactRefused):
            self.doc.write(content={'cells': []}, body='x', current=None)


class FileTypeTests(SimpleTestCase):
    def test_should_refuse_content_for_an_uploaded_file(self) -> None:
        with self.assertRaises(ArtifactRefused):
            ArtifactTypes.of(DocumentFormat.FILE).write(content={'html': 'x'}, body=None, current=None)


class SheetStandIn(ArtifactType):
    """A team-only type, standing in until the sheet type is built."""

    format = DocumentFormat.SHEET

    def write(self, *, content, body, current) -> ArtifactContent:
        return ArtifactContent(body=body or '', origin=ContentOrigin.NATIVE, content=content or {})


def _project(kind: str) -> Project:
    return Project(organization=Organization(kind=kind))


class ArtifactTypesTests(SimpleTestCase):
    def test_should_have_a_type_for_every_stored_format(self) -> None:
        self.assertEqual(set(ArtifactTypes._types), set(DocumentFormat.values))

    def test_should_name_the_app_for_every_type_as_the_frontend_does_but_an_uploaded_file(self) -> None:
        apps = {kind.format: kind.app for kind in ArtifactTypes._types.values()}

        self.assertIsNone(apps.pop(DocumentFormat.FILE))
        self.assertEqual(apps[DocumentFormat.DOC], 'studio.doc')
        self.assertEqual(apps[DocumentFormat.DESIGN_SYSTEM], 'studio.design-system')
        self.assertEqual(len(set(apps.values())), len(apps))

    def test_should_refuse_a_format_not_built_yet(self) -> None:
        with self.assertRaisesMessage(ArtifactRefused, 'Sheet artifacts are not available yet.'):
            ArtifactTypes.of(DocumentFormat.SHEET)

    def test_should_let_any_workspace_write_a_doc(self) -> None:
        ArtifactTypes.check_new(DocumentFormat.DOC, _project(OrganizationKind.SCHOOL))

    def test_should_refuse_to_write_an_uploaded_file(self) -> None:
        with self.assertRaisesMessage(ArtifactRefused, 'File artifacts are uploaded, not written.'):
            ArtifactTypes.check_new(DocumentFormat.FILE, _project(OrganizationKind.TEAM))

    def test_should_let_a_team_workspace_write_a_team_only_type(self) -> None:
        with patch.dict(ArtifactTypes._types, {DocumentFormat.SHEET: SheetStandIn()}):
            ArtifactTypes.check_new(DocumentFormat.SHEET, _project(OrganizationKind.TEAM))

    def test_should_refuse_a_team_only_type_outside_a_team_workspace(self) -> None:
        with patch.dict(ArtifactTypes._types, {DocumentFormat.SHEET: SheetStandIn()}):
            for kind in (OrganizationKind.PERSONAL, OrganizationKind.SCHOOL, OrganizationKind.HIRING):
                with self.subTest(kind=kind), self.assertRaisesMessage(ArtifactRefused, 'team workspaces only'):
                    ArtifactTypes.check_new(DocumentFormat.SHEET, _project(kind))


class PageTypeTests(SimpleTestCase):
    def setUp(self) -> None:
        self.page = ArtifactTypes.of(DocumentFormat.PAGE)
        self.bucket = FakeBucket()
        patcher = patch('apps.projects.artifacts.artifact_files.Bucket', return_value=self.bucket)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.project = Project(organization=Organization(kind=OrganizationKind.TEAM))
        self.server = ArtifactWriter(user=None, project=self.project, is_server=True)

    def test_should_write_html_from_the_server_to_storage_and_read_its_text_out(self) -> None:
        html = '<html><head><style>h1{}</style></head><body><h1>Rota</h1><p>Mon: Ada</p><script>go()</script></body></html>'

        kept = self.page.write(content={'html': html}, body=None, current=None, writer=self.server)

        self.assertEqual((kept.content, kept.body, kept.file.text), ({}, 'Rota\n\nMon: Ada', html))
        self.assertEqual(self.bucket.texts[kept.file.key], html)
        self.assertEqual(self.bucket.objects[kept.file.key].content_type, 'text/plain')
        self.assertEqual(kept.fields()['content_type'], 'text/html')

    def test_should_refuse_html_sent_from_the_app_rather_than_put_in_storage(self) -> None:
        app = ArtifactWriter(user=None, project=self.project)

        with self.assertRaisesMessage(ArtifactRefused, 'send its upload'):
            self.page.write(content={'html': '<p>x</p>'}, body=None, current=None, writer=app)

    def test_should_refuse_a_page_over_a_megabyte(self) -> None:
        with self.assertRaisesMessage(ArtifactRefused, 'over 1 MB'):
            self.page.write(content={'html': 'x' * (1024 * 1024 + 1)}, body=None, current=None, writer=self.server)
        self.assertEqual(self.bucket.objects, {})

    def test_should_refuse_text_sent_beside_the_html(self) -> None:
        with self.assertRaises(ArtifactRefused):
            self.page.write(content={'html': '<p>x</p>'}, body='x', current=None, writer=self.server)

    def test_should_refuse_content_that_is_not_html_or_an_upload(self) -> None:
        with self.assertRaises(ArtifactRefused):
            self.page.write(content={'blocks': []}, body=None, current=None, writer=self.server)

    def test_should_keep_what_the_page_has_when_nothing_is_sent(self) -> None:
        saved = ProjectDocument(body='Rota', content={}, content_origin=ContentOrigin.NATIVE)

        kept = self.page.write(content=None, body=None, current=saved)

        self.assertEqual((kept.body, kept.file), ('Rota', None))

    def test_should_be_made_in_team_workspaces_only(self) -> None:
        ArtifactTypes.check_new(DocumentFormat.PAGE, _project(OrganizationKind.TEAM))
        with self.assertRaisesMessage(ArtifactRefused, 'Page artifacts are made in team workspaces only.'):
            ArtifactTypes.check_new(DocumentFormat.PAGE, _project(OrganizationKind.SCHOOL))
