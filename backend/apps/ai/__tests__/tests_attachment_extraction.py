"""Attachment extraction — conversion, routing, degradation, budget.

The conversions run for real against documents built in-process, so
these tests fail if MarkItDown's output shape changes rather than
passing against a mock that agrees with a stale assumption. Only the
orchestration around them is stubbed.
"""

from __future__ import annotations

import io
import zipfile

from django.test import SimpleTestCase, TestCase, override_settings

from apps.projects.models import Project
from apps.users.models import CustomUser

from apps.ai.extraction import (
    ExtractionResult,
    Extractor,
    ExtractorRouter,
    OfficeDocumentExtractor,
    PdfTextExtractor,
)
from apps.ai.framework.runner.attachment_inflater import AttachmentInflater
from apps.ai.framework.runner.extracted_block import ExtractedBlock
from apps.ai.models import (
    Conversation,
    ConversationKind,
    ExtractionStatus,
    Message,
    MessageAttachment,
    MessageRole,
)
from apps.ai.services.attachment_extraction_service import AttachmentExtractionService
from apps.ai.utils import AttachmentContent

DOCX_MIME = (
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
)
XLSX_MIME = (
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
)
EXTRACTION_ON = {'ATTACHMENT_EXTRACTION_ENABLED': True}


# ── fixtures ──────────────────────────────────────────────────────────

_W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
_CONTENT_TYPES = (
    '<?xml version="1.0" encoding="UTF-8"?>'
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    '<Default Extension="xml" ContentType="application/xml"/>'
    '<Override PartName="/word/document.xml" ContentType="application/vnd.'
    'openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
)
_RELS = (
    '<?xml version="1.0" encoding="UTF-8"?>'
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/'
    '2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'
)


def _docx_bytes() -> bytes:
    """A Word document assembled by hand, so the fixture needs no
    authoring library and states exactly what is being converted."""
    def para(text: str, style: str = '') -> str:
        prefix = f'<w:pPr><w:pStyle w:val="{style}"/></w:pPr>' if style else ''
        return f'<w:p>{prefix}<w:r><w:t>{text}</w:t></w:r></w:p>'

    def cell(text: str) -> str:
        return f'<w:tc><w:tcPr/>{para(text)}</w:tc>'

    document = (
        f'<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="{_W}"><w:body>'
        + para('Deployment specification', 'Heading1')
        + para('The deployment runs behind a connection pooler.')
        + para('Rollout', 'Heading2')
        + '<w:tbl><w:tblPr/>'
        + f'<w:tr>{cell("Environment")}{cell("Replicas")}</w:tr>'
        + f'<w:tr>{cell("staging")}{cell("2")}</w:tr>'
        + '</w:tbl></w:body></w:document>'
    )
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, 'w') as archive:
        archive.writestr('[Content_Types].xml', _CONTENT_TYPES)
        archive.writestr('_rels/.rels', _RELS)
        archive.writestr('word/document.xml', document)
    return buffer.getvalue()


def _pdf_bytes(html: str = '') -> bytes:
    from weasyprint import HTML

    return HTML(string=html or (
        '<html><body style="font-family: sans-serif; font-size: 11pt">'
        '<h1 style="font-size: 24pt">Deployment specification</h1>'
        '<p>The deployment runs behind a connection pooler.</p>'
        '<table><tr><td>Environment</td><td>Replicas</td></tr>'
        '<tr><td>staging</td><td>2</td></tr></table>'
        '</body></html>'
    )).write_pdf()


def _xlsx_bytes() -> bytes:
    from openpyxl import Workbook

    workbook = Workbook()
    sheet = workbook.active
    for row in (('Environment', 'Replicas'), ('staging', 2), ('production', 6)):
        sheet.append(row)
    buffer = io.BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()


def _pptx_bytes() -> bytes:
    from pptx import Presentation

    deck = Presentation()
    slide = deck.slides.add_slide(deck.slide_layouts[1])
    slide.shapes.title.text = 'Rollout plan'
    slide.placeholders[1].text_frame.text = 'Drain the queue'
    buffer = io.BytesIO()
    deck.save(buffer)
    return buffer.getvalue()


class _FileStub:
    def __init__(self, raw: bytes) -> None:
        self._raw = raw

    def __bool__(self) -> bool:
        return True

    def open(self, mode: str = 'rb'):
        return io.BytesIO(self._raw)


class _FakeAttachment:
    """Enough of a `MessageAttachment` for the readers, which only ever
    touch the file and the two type hints."""

    def __init__(self, raw: bytes = b'', name: str = '', mime: str = '') -> None:
        self.file = _FileStub(raw)
        self.original_name = name
        self.content_type = mime
        self.size = len(raw)


class _StubExtractor(Extractor):
    def __init__(self, result: ExtractionResult, *, raises: bool = False):
        self.result = result
        self.raises = raises
        self.calls = 0

    def handles(self, attachment) -> bool:
        return True

    def extract(self, attachment) -> ExtractionResult:
        self.calls += 1
        if self.raises:
            raise RuntimeError('converter exploded')
        return self.result


def _seed_attachment(**kwargs) -> MessageAttachment:
    user = CustomUser.objects.create_user(
        email='apprentice@example.com', password='hunter22', first_name='Ap',
    )
    project = Project.objects.create(
        user=user, name='Lendkit', archetype='startup-senior',
        specialization='fullstack', setup_path='new',
    )
    conversation = Conversation.objects.create(
        project=project, kind=ConversationKind.CHANNEL, topic='builds',
    )
    message = Message.objects.create(
        conversation=conversation, role=MessageRole.USER,
        content_blocks=[{'type': 'text', 'text': 'look at this'}],
        sender_user=user,
    )
    defaults = {
        'message': message,
        'original_name': 'spec.docx',
        'content_type': DOCX_MIME,
        'size': 4096,
    }
    defaults.update(kwargs)
    return MessageAttachment.objects.create(**defaults)


# ── conversion ────────────────────────────────────────────────────────

class OfficeDocumentExtractorTests(SimpleTestCase):
    """Real conversions. These are the tests that would catch MarkItDown
    changing its output shape under us."""

    def _convert(self, raw: bytes, name: str, mime: str = '') -> str:
        result = OfficeDocumentExtractor().extract(
            _FakeAttachment(raw, name, mime),
        )
        self.assertTrue(result.ok, result.error)
        return result.text

    def test_should_recover_heading_levels_from_a_word_document(self) -> None:
        markdown = self._convert(_docx_bytes(), 'spec.docx', DOCX_MIME)
        self.assertIn('# Deployment specification', markdown)
        self.assertIn('## Rollout', markdown)

    def test_should_recover_a_word_table_as_markdown(self) -> None:
        markdown = self._convert(_docx_bytes(), 'spec.docx', DOCX_MIME)
        self.assertIn('| Environment | Replicas |', markdown)
        self.assertIn('| staging | 2 |', markdown)

    def test_should_convert_a_spreadsheet_to_a_markdown_table(self) -> None:
        markdown = self._convert(_xlsx_bytes(), 'envs.xlsx', XLSX_MIME)
        self.assertIn('| Environment | Replicas |', markdown)
        self.assertIn('| production | 6 |', markdown)

    def test_should_convert_a_deck(self) -> None:
        markdown = self._convert(_pptx_bytes(), 'plan.pptx')
        self.assertIn('Rollout plan', markdown)
        self.assertIn('Drain the queue', markdown)

    def test_should_trust_the_declared_mime_type_over_the_filename(self) -> None:
        """A browser knows what it uploaded; a user who renamed the file
        does not."""
        renamed = _FakeAttachment(b'', 'quarterly-report', DOCX_MIME)
        self.assertEqual(AttachmentContent.ooxml_suffix(renamed), '.docx')

    def test_should_fall_back_to_the_filename_when_no_mime_is_declared(self) -> None:
        self.assertEqual(
            AttachmentContent.ooxml_suffix(_FakeAttachment(b'', 'notes.pptx')),
            '.pptx',
        )

    def test_should_not_claim_a_pdf(self) -> None:
        """PDFs carry no structure to read, so routing them here would
        produce flat text under a name that promises markdown."""
        attachment = _FakeAttachment(b'%PDF-1.7', 'spec.pdf', 'application/pdf')
        self.assertFalse(OfficeDocumentExtractor().handles(attachment))

    def test_should_reject_bytes_that_are_not_an_office_container(self) -> None:
        """Left to itself MarkItDown falls back to a text converter and
        returns the junk as the document's contents — and for binary
        input, the literal string "None". Both would reach the model
        inside a `<document>` block."""
        for raw, label in ((b'not a zip at all', 'text'), (b'\x00\x01\xff', 'binary')):
            with self.subTest(label):
                result = OfficeDocumentExtractor().extract(
                    _FakeAttachment(raw, 'spec.docx', DOCX_MIME),
                )
                self.assertFalse(result.ok)
                self.assertTrue(result.error)

    def test_should_fail_cleanly_on_a_truncated_document(self) -> None:
        result = OfficeDocumentExtractor().extract(
            _FakeAttachment(_docx_bytes()[:200], 'spec.docx', DOCX_MIME),
        )
        self.assertFalse(result.ok)

    def test_should_fail_cleanly_when_the_object_cannot_be_read(self) -> None:
        result = OfficeDocumentExtractor().extract(
            _FakeAttachment(b'', 'spec.docx', DOCX_MIME),
        )
        self.assertFalse(result.ok)


# ── routing ───────────────────────────────────────────────────────────

class ExtractorRouterTests(SimpleTestCase):
    def test_should_route_an_office_document(self) -> None:
        chosen = ExtractorRouter().route(_FakeAttachment(b'', 'spec.docx', DOCX_MIME))
        self.assertIsInstance(chosen, OfficeDocumentExtractor)

    def test_should_leave_text_attachments_alone(self) -> None:
        """They already reach the model verbatim through the text
        budget; converting them would replace working behaviour."""
        self.assertIsNone(
            ExtractorRouter().route(_FakeAttachment(b'', 'notes.md', 'text/markdown')),
        )

    def test_should_route_a_pdf_to_the_text_reader(self) -> None:
        chosen = ExtractorRouter().route(
            _FakeAttachment(b'', 'spec.pdf', 'application/pdf'),
        )
        self.assertIsInstance(chosen, PdfTextExtractor)

    def test_should_not_route_an_unknown_type(self) -> None:
        self.assertIsNone(
            ExtractorRouter().route(_FakeAttachment(b'', 'bundle.zip', 'application/zip')),
        )


# ── orchestration ─────────────────────────────────────────────────────

@override_settings(**EXTRACTION_ON)
class AttachmentExtractionServiceTests(TestCase):
    def test_should_persist_the_markdown_and_mark_it_succeeded(self) -> None:
        attachment = _seed_attachment()
        stub = _StubExtractor(ExtractionResult(text='# Deployment specification'))

        AttachmentExtractionService(ExtractorRouter([stub])).extract(attachment)

        attachment.refresh_from_db()
        self.assertEqual(attachment.extracted_text, '# Deployment specification')
        self.assertEqual(attachment.extracted_bytes, 26)
        self.assertEqual(attachment.extraction_status, ExtractionStatus.SUCCEEDED)

    def test_should_convert_a_real_document_end_to_end(self) -> None:
        attachment = _seed_attachment()
        attachment.file = _FileStub(_docx_bytes())

        AttachmentExtractionService().extract(attachment)

        attachment.refresh_from_db()
        self.assertIn('# Deployment specification', attachment.extracted_text)
        self.assertEqual(attachment.extraction_status, ExtractionStatus.SUCCEEDED)

    def test_should_mark_failed_without_raising_when_a_converter_crashes(self) -> None:
        attachment = _seed_attachment()
        stub = _StubExtractor(ExtractionResult.empty(), raises=True)

        result = AttachmentExtractionService(ExtractorRouter([stub])).extract(attachment)

        attachment.refresh_from_db()
        self.assertFalse(result.ok)
        self.assertEqual(attachment.extraction_status, ExtractionStatus.FAILED)
        self.assertEqual(attachment.extracted_text, '')

    def test_should_mark_failed_when_conversion_exceeds_the_timeout(self) -> None:
        attachment = _seed_attachment()

        class _Slow(_StubExtractor):
            def extract(self, attachment):
                import time
                time.sleep(0.5)
                return ExtractionResult(text='too late')

        with override_settings(ATTACHMENT_EXTRACTION_TIMEOUT=0.05):
            AttachmentExtractionService(
                ExtractorRouter([_Slow(ExtractionResult.empty())]),
            ).extract(attachment)

        attachment.refresh_from_db()
        self.assertEqual(attachment.extraction_status, ExtractionStatus.FAILED)

    def test_should_cap_stored_markdown_at_the_budget_ceiling(self) -> None:
        attachment = _seed_attachment()
        stub = _StubExtractor(ExtractionResult(text='x' * 200_000))

        with override_settings(ATTACHMENT_EXTRACTION_MAX_BYTES=1_000):
            AttachmentExtractionService(ExtractorRouter([stub])).extract(attachment)

        attachment.refresh_from_db()
        self.assertEqual(attachment.extracted_bytes, 1_000)
        self.assertTrue(attachment.extraction_truncated)

    def test_should_do_nothing_when_the_flag_is_off(self) -> None:
        attachment = _seed_attachment()
        stub = _StubExtractor(ExtractionResult(text='should not run'))

        with override_settings(ATTACHMENT_EXTRACTION_ENABLED=False):
            AttachmentExtractionService(ExtractorRouter([stub])).extract(attachment)

        attachment.refresh_from_db()
        self.assertEqual(stub.calls, 0)
        self.assertEqual(attachment.extraction_status, ExtractionStatus.SKIPPED)

    def test_should_not_clobber_an_attachment_already_converted(self) -> None:
        """The backfill task exists to run a second pass; a second pass
        that erased the first would defeat it."""
        attachment = _seed_attachment(extracted_text='# already done')
        stub = _StubExtractor(ExtractionResult(text='# fresh'))

        AttachmentExtractionService(ExtractorRouter([stub])).extract(attachment)

        attachment.refresh_from_db()
        self.assertEqual(stub.calls, 0)
        self.assertEqual(attachment.extracted_text, '# already done')


# ── what the model receives ───────────────────────────────────────────

class InflaterTests(TestCase):
    """`prepare()` must fund a converted document out of the *text*
    budget. Before extraction existed, a `.docx` was neither text nor
    media and so was allocated nothing — leave that in place and the
    conversion produces perfectly good markdown the budget never funds,
    which is indistinguishable from the feature being switched off."""

    def test_should_fund_a_converted_document(self) -> None:
        attachment = _seed_attachment(
            extracted_text='# Deployment specification', extracted_bytes=26,
        )
        inflater = AttachmentInflater()
        inflater.prepare([attachment.message], media=False)

        self.assertEqual(inflater._text_allowance.get(attachment.pk), 26)

    def test_should_emit_the_document_block(self) -> None:
        attachment = _seed_attachment(
            extracted_text='# Deployment specification', extracted_bytes=26,
        )
        inflater = AttachmentInflater()
        inflater.prepare([attachment.message], media=False)
        blocks = inflater.blocks_for(attachment.message)

        self.assertEqual(len(blocks), 1)
        self.assertIn('<document name="spec.docx" type="docx">', blocks[0]['text'])
        self.assertIn('# Deployment specification', blocks[0]['text'])

    def test_should_reference_a_document_that_was_never_converted(self) -> None:
        attachment = _seed_attachment()
        inflater = AttachmentInflater()
        inflater.prepare([attachment.message], media=False)

        self.assertEqual(inflater.blocks_for(attachment.message), [{
            'type': 'text', 'text': '[attached file: spec.docx]',
        }])

    def test_should_leave_a_plain_text_attachment_on_its_own_path(self) -> None:
        attachment = _seed_attachment(
            original_name='notes.md', content_type='text/markdown',
        )
        inflater = AttachmentInflater()
        inflater.prepare([attachment.message], media=False)
        blocks = inflater.blocks_for(attachment.message)

        self.assertNotIn('<document', blocks[0]['text'])


class ExtractedBlockTests(SimpleTestCase):
    class _Row:
        def __init__(self, **kwargs):
            self.original_name = kwargs.get('original_name', 'spec.docx')
            self.content_type = kwargs.get('content_type', DOCX_MIME)
            self.extracted_text = kwargs.get('extracted_text', '# Heading')
            self.extraction_truncated = kwargs.get('extraction_truncated', False)
            self.extracted_bytes = len(self.extracted_text.encode('utf-8'))

    def test_should_name_the_document_and_its_type(self) -> None:
        text = ExtractedBlock(self._Row(), 4096).build()['text']
        self.assertIn('<document name="spec.docx" type="docx">', text)
        self.assertTrue(text.endswith('</document>'))

    def test_should_label_a_spreadsheet_as_xlsx(self) -> None:
        row = self._Row(original_name='envs.xlsx', content_type=XLSX_MIME)
        self.assertIn('type="xlsx"', ExtractedBlock(row, 4096).build()['text'])

    def test_should_note_truncation_when_the_budget_clips_the_body(self) -> None:
        text = ExtractedBlock(self._Row(extracted_text='y' * 500), 100).build()['text']
        self.assertIn('truncated to fit the context budget', text)
        self.assertIn('y' * 100, text)
        self.assertNotIn('y' * 101, text)

    def test_should_note_truncation_recorded_at_conversion_time(self) -> None:
        row = self._Row(extraction_truncated=True)
        self.assertIn(
            'truncated to fit the context budget',
            ExtractedBlock(row, 4096).build()['text'],
        )


# ── pdf ───────────────────────────────────────────────────────────────

class PdfTextExtractorTests(SimpleTestCase):
    """Real PDFs, rendered in-process. A PDF gives up its words but not
    its layout, and these pin both halves of that."""

    def _extract(self, raw: bytes, name: str = 'spec.pdf') -> ExtractionResult:
        return PdfTextExtractor().extract(
            _FakeAttachment(raw, name, 'application/pdf'),
        )

    def test_should_recover_the_documents_words(self) -> None:
        result = self._extract(_pdf_bytes())
        self.assertTrue(result.ok, result.error)
        self.assertIn('Deployment specification', result.text)
        self.assertIn('connection pooler', result.text)

    def test_should_keep_a_tables_row_together(self) -> None:
        """The reason this uses pypdf rather than MarkItDown's PDF path:
        the alternative returns values in a separate block from their
        rows, which invites pairing staging with the wrong number."""
        text = self._extract(_pdf_bytes()).text
        row = next(l for l in text.splitlines() if l.startswith('staging'))
        self.assertIn('2', row)

    def test_should_mark_pages(self) -> None:
        self.assertIn('<!-- page 1 -->', self._extract(_pdf_bytes()).text)

    def test_should_reject_bytes_that_are_not_a_pdf(self) -> None:
        result = self._extract(b'PK\x03\x04 actually a zip')
        self.assertFalse(result.ok)
        self.assertEqual(result.error, 'not a valid pdf')

    def test_should_return_empty_for_a_pdf_with_no_text_layer(self) -> None:
        """A scan. Empty rather than failed — there is nothing wrong
        with the file, it simply has no text to give."""
        result = self._extract(_pdf_bytes('<html><body></body></html>'))
        self.assertFalse(result.ok)
        self.assertEqual(result.error, '')

    def test_should_not_claim_an_office_document(self) -> None:
        self.assertFalse(
            PdfTextExtractor().handles(
                _FakeAttachment(b'', 'spec.docx', DOCX_MIME),
            ),
        )


class PdfBlockTests(TestCase):
    def test_should_tell_the_model_the_layout_was_not_preserved(self) -> None:
        attachment = _seed_attachment(
            original_name='spec.pdf', content_type='application/pdf',
            extracted_text='Deployment specification', extracted_bytes=24,
        )
        inflater = AttachmentInflater()
        inflater.prepare([attachment.message], media=False)
        text = inflater.blocks_for(attachment.message)[0]['text']

        self.assertIn('<document name="spec.pdf" type="pdf" structure="flat">', text)
        self.assertIn('Layout was not preserved', text)

    def test_should_not_claim_flat_structure_for_an_office_document(self) -> None:
        attachment = _seed_attachment(
            extracted_text='# Deployment specification', extracted_bytes=26,
        )
        inflater = AttachmentInflater()
        inflater.prepare([attachment.message], media=False)
        text = inflater.blocks_for(attachment.message)[0]['text']

        self.assertNotIn('structure="flat"', text)
        self.assertNotIn('Layout was not preserved', text)

    def test_should_fund_a_converted_pdf_out_of_the_text_budget(self) -> None:
        """PDFs are `is_media`, so they short-circuit into the media
        path. Without the fall-through they get no allowance and the
        conversion is silently unused."""
        attachment = _seed_attachment(
            original_name='spec.pdf', content_type='application/pdf',
            extracted_text='Deployment specification', extracted_bytes=24,
        )
        inflater = AttachmentInflater()
        inflater.prepare([attachment.message], media=False)

        self.assertEqual(inflater._text_allowance.get(attachment.pk), 24)

    def test_should_still_send_a_native_pdf_block_to_a_vision_model(self) -> None:
        """A model that reads PDFs natively must keep doing so — the
        conversion is a fallback, not a replacement."""
        attachment = _seed_attachment(
            original_name='spec.pdf', content_type='application/pdf',
            extracted_text='Deployment specification', extracted_bytes=24,
        )
        inflater = AttachmentInflater()
        inflater.prepare([attachment.message], media=True)

        self.assertIn(attachment.pk, inflater._media_allowed)
        self.assertNotIn(attachment.pk, inflater._text_allowance)


class DocumentKindTests(SimpleTestCase):
    def test_should_label_each_supported_format(self) -> None:
        cases = [
            ('spec.docx', DOCX_MIME, 'docx'),
            ('envs.xlsx', XLSX_MIME, 'xlsx'),
            ('plan.pptx', '', 'pptx'),
            ('spec.pdf', 'application/pdf', 'pdf'),
            ('bundle.zip', 'application/zip', 'document'),
        ]
        for name, mime, expected in cases:
            with self.subTest(name):
                self.assertEqual(
                    AttachmentContent.document_kind(_FakeAttachment(b'', name, mime)),
                    expected,
                )

    def test_should_clip_on_a_character_boundary(self) -> None:
        """Slicing bytes mid-character would drop it, leaving the
        reported length disagreeing with the text."""
        text, length, clipped = AttachmentContent.clip_utf8('äää', 3)
        self.assertTrue(clipped)
        self.assertEqual(text, 'ä')
        self.assertEqual(length, 2)
        self.assertEqual(len(text.encode('utf-8')), length)


class NativePathFallbackTests(TestCase):
    """An attachment holding a media slot has no text budget, so the
    native path's dead ends stop at a reference — pinned so the
    conversion isn't later wired in on the assumption it can be spent."""

    def test_should_reference_a_pdf_too_large_to_inline(self) -> None:
        attachment = _seed_attachment(
            original_name='huge.pdf', content_type='application/pdf',
            size=AttachmentInflater.MAX_PDF_BYTES + 1,
        )
        inflater = AttachmentInflater()
        inflater.prepare([attachment.message], media=True)

        self.assertEqual(inflater.blocks_for(attachment.message), [{
            'type': 'text', 'text': '[attached file: huge.pdf — too large to send]',
        }])
