"""The plain-text version of an HTML email: what a text-only client
shows, so no stylesheet, no hidden preview, and every link's address."""

from __future__ import annotations

from django.test import SimpleTestCase

from utils.email_text import EmailText

HTML = """<html><head><title>Hi</title><style>body { color: #000; }</style></head>
<body><div style="display:none; max-height:0;">Inbox preview&#847;&zwnj;</div>
<table><tr><td><h1>Your sprint is live</h1></td></tr>
<tr><td><p>The board is   ready.</p></td></tr>
<tr><td><a href="https://app.example/board">Open the board</a></td></tr>
<tr><td><a href="https://app.example/help">https://app.example/help</a></td></tr></table></body></html>"""


class EmailTextTests(SimpleTestCase):
    def setUp(self) -> None:
        self.text = EmailText.from_html(HTML)

    def test_should_leave_out_the_stylesheet_title_and_hidden_preview(self) -> None:
        self.assertNotIn('color', self.text)
        self.assertNotIn('Inbox preview', self.text)
        self.assertNotIn('Hi', self.text.split('\n')[0])

    def test_should_keep_blocks_apart_and_tidy_their_spacing(self) -> None:
        self.assertTrue(self.text.startswith('Your sprint is live\n\nThe board is ready.'))
        self.assertNotIn('\n\n\n', self.text)

    def test_should_write_each_link_beside_its_words_once(self) -> None:
        self.assertIn('Open the board: https://app.example/board', self.text)
        self.assertEqual(self.text.count('https://app.example/help'), 1)
