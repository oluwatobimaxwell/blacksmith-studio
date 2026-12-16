"""Behaviour for `CanvasValidator`.

The validator is not the security boundary — the client sandbox is. Its
job is to hand the model a reason it can act on, because a document
that violates the sandbox's CSP renders blank rather than erroring, and
a blank frame teaches the model nothing.
"""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.ai.framework.canvas import (
    DEFAULT_CANVAS_WIDTH,
    MAX_CANVAS_WIDTH,
    MAX_HTML_CHARS,
    MIN_CANVAS_WIDTH,
    CanvasValidator,
)

CLEAN = (
    '<style>svg { width: 100%; }</style>'
    '<svg viewBox="0 0 100 40"><rect width="40" height="20"/></svg>'
    '<script>document.querySelector("rect").onclick = () => {};</script>'
)


class CanvasValidatorTests(SimpleTestCase):
    def setUp(self) -> None:
        self.validator = CanvasValidator()

    def _verdict(self, html: str, *, title: str = 'Topology'):
        return self.validator.validate(
            title=title, summary='How it fits', html=html,
        )

    def test_should_accept_a_self_contained_document(self) -> None:
        self.assertTrue(self._verdict(CLEAN).is_valid)

    def test_should_reject_an_empty_title(self) -> None:
        verdict = self._verdict(CLEAN, title='  ')
        self.assertFalse(verdict.is_valid)
        self.assertEqual(verdict.reason, 'validation_error')

    def test_should_reject_a_document_over_the_size_ceiling(self) -> None:
        verdict = self._verdict('<div>' + 'x' * MAX_HTML_CHARS + '</div>')
        self.assertFalse(verdict.is_valid)
        self.assertEqual(verdict.reason, 'too_large')

    def test_should_reject_plain_text_with_no_markup(self) -> None:
        verdict = self._verdict('just some prose about the architecture')
        self.assertFalse(verdict.is_valid)
        self.assertEqual(verdict.reason, 'validation_error')

    def test_should_reject_external_scripts(self) -> None:
        verdict = self._verdict(
            CLEAN + '<script src="https://cdn.example.com/d3.js"></script>',
        )
        self.assertFalse(verdict.is_valid)
        self.assertEqual(verdict.reason, 'sandbox_violation')

    def test_should_reject_external_stylesheets(self) -> None:
        verdict = self._verdict(
            '<link rel="stylesheet" href="https://fonts.example.com/x.css">'
            + CLEAN,
        )
        self.assertFalse(verdict.is_valid)
        self.assertEqual(verdict.reason, 'sandbox_violation')

    def test_should_reject_remote_images(self) -> None:
        verdict = self._verdict(CLEAN + '<img src="https://x.example/a.png">')
        self.assertFalse(verdict.is_valid)
        self.assertEqual(verdict.reason, 'sandbox_violation')

    def test_should_reject_nested_frames(self) -> None:
        verdict = self._verdict(CLEAN + '<iframe></iframe>')
        self.assertFalse(verdict.is_valid)
        self.assertEqual(verdict.reason, 'sandbox_violation')

    def test_should_allow_forms(self) -> None:
        """An interface without forms is not much of an interface. The
        sandbox grants `allow-forms` so submit events fire, while
        `form-action 'none'` refuses the submission itself."""
        verdict = self._verdict(
            CLEAN + '<form><input name="q"><button>Go</button></form>',
        )
        self.assertTrue(verdict.is_valid)

    def test_should_allow_ordinary_interface_markup(self) -> None:
        """The canvas is for any interface, not diagrams alone."""
        ui = (
            '<style>.row{display:flex;gap:8px}</style>'
            '<div class="row"><label>Search<input id="q"></label>'
            '<select><option>All</option></select>'
            '<button id="go">Go</button></div>'
            '<table><tr><td>row</td></tr></table>'
            '<script>document.getElementById("go")'
            '.addEventListener("click", function(){});</script>'
        )
        self.assertTrue(self._verdict(ui).is_valid)

    def test_should_reject_network_calls(self) -> None:
        verdict = self._verdict(
            CLEAN + '<script>fetch("/api/ai/conversations/")</script>',
        )
        self.assertFalse(verdict.is_valid)
        self.assertEqual(verdict.reason, 'sandbox_violation')

    def test_should_reject_storage_access(self) -> None:
        verdict = self._verdict(
            CLEAN + '<script>const t = localStorage.getItem("token")</script>',
        )
        self.assertFalse(verdict.is_valid)
        self.assertEqual(verdict.reason, 'sandbox_violation')

    def test_should_allow_data_uri_images(self) -> None:
        html = CLEAN + '<img src="data:image/png;base64,iVBORw0KGgo=">'
        self.assertTrue(self._verdict(html).is_valid)

    def test_should_ignore_forbidden_words_inside_comments(self) -> None:
        """A rule that fired on its own explanation would make the
        document unwritable — the model narrates what it avoided."""
        html = CLEAN + '<!-- deliberately no fetch( and no iframe here -->'
        self.assertTrue(self._verdict(html).is_valid)

    def test_should_name_the_fix_not_just_the_violation(self) -> None:
        verdict = self._verdict(
            CLEAN + '<script src="https://cdn.example.com/d3.js"></script>',
        )
        self.assertIn('inline', verdict.message.lower())


class CanvasWidthTests(SimpleTestCase):
    """A declared width is clamped, never rejected — losing a good
    document over a number we can bring into range would help nobody."""

    def test_should_keep_a_width_already_in_range(self) -> None:
        self.assertEqual(CanvasValidator.normalize_width(390), 390)
        self.assertEqual(CanvasValidator.normalize_width(1400), 1400)

    def test_should_clamp_a_width_that_is_too_wide(self) -> None:
        self.assertEqual(
            CanvasValidator.normalize_width(5000), MAX_CANVAS_WIDTH,
        )

    def test_should_clamp_a_width_that_is_too_narrow(self) -> None:
        self.assertEqual(CanvasValidator.normalize_width(10), MIN_CANVAS_WIDTH)

    def test_should_fall_back_when_no_width_was_given(self) -> None:
        self.assertEqual(
            CanvasValidator.normalize_width(None), DEFAULT_CANVAS_WIDTH,
        )

    def test_should_fall_back_on_a_value_that_is_not_a_number(self) -> None:
        for junk in ('900', [], {}, object()):
            self.assertEqual(
                CanvasValidator.normalize_width(junk), DEFAULT_CANVAS_WIDTH,
            )

    def test_should_fall_back_on_a_boolean(self) -> None:
        """`True` is an int in Python — without an explicit guard it
        would clamp to the minimum width rather than being ignored."""
        self.assertEqual(
            CanvasValidator.normalize_width(True), DEFAULT_CANVAS_WIDTH,
        )

    def test_should_fall_back_on_nan_and_infinity(self) -> None:
        for junk in (float('nan'), float('inf'), float('-inf')):
            self.assertEqual(
                CanvasValidator.normalize_width(junk), DEFAULT_CANVAS_WIDTH,
            )
