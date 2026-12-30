"""Every email in the brand: each one renders, its plain-text version is
clean, its copy has no em dashes, and its colours come from the palette
rather than being written into the template."""

from __future__ import annotations

import re
from pathlib import Path

from django.conf import settings
from django.template.loader import render_to_string
from django.test import SimpleTestCase

from utils.email_text import EmailText

APPS = Path(settings.BASE_DIR) / 'apps'
EMAIL_DIRS = sorted(APPS.glob('*/templates/*/email'))
HEX = re.compile(r'#[0-9a-fA-F]{6}\b')
COMMENT = re.compile(r'\{% comment %\}.*?\{% endcomment %\}|\{#.*?#\}|<!--.*?-->', re.S)


def emails() -> list[Path]:
    return sorted(p for d in EMAIL_DIRS for p in d.glob('*.html') if p.name != 'base.html')


def template_name(path: Path) -> str:
    return str(path.relative_to(path.parents[2]))


CONTEXT = {
    'site_url': 'https://app.example', 'cta_url': 'https://app.example/x', 'cta_label': 'Open it',
    'first_name': 'Ada', 'org_name': 'Acme', 'subject': 'Hello', 'headline': 'Hello',
}


#: How an email closes where it is not with the reader's preferences: an app's email may reach someone with no
#: account, so it closes with the way to stop it.
CLOSES = {'app_email.html': 'Unsubscribe'}


class EmailTemplateTests(SimpleTestCase):
    def test_should_find_every_email(self) -> None:
        self.assertGreater(len(emails()), 40)

    def test_should_render_each_into_clean_plain_text(self) -> None:
        for path in emails():
            with self.subTest(email=path.name):
                text = EmailText.from_html(render_to_string(template_name(path), CONTEXT))
                self.assertNotIn('{%', text)
                self.assertNotIn('{{', text)
                self.assertNotIn('font-family', text)
                self.assertIn(CLOSES.get(path.name, 'Email preferences'), text)

    def test_should_write_no_em_dash_in_any_copy(self) -> None:
        for path in emails():
            with self.subTest(email=path.name):
                text = EmailText.from_html(render_to_string(template_name(path), CONTEXT))
                self.assertNotIn('—', text)

    def test_should_take_every_colour_from_the_palette(self) -> None:
        partials = list((APPS / 'notifications/templates/notifications/email/_partials').glob('*.html'))
        for path in [*emails(), *partials, APPS / 'notifications/templates/notifications/email/base.html']:
            with self.subTest(email=path.name):
                source = COMMENT.sub('', path.read_text())
                self.assertEqual(HEX.findall(source), [])
