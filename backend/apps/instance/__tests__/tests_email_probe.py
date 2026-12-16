"""The email step's test: a test email to the owner, and a plain reason when it cannot go."""

from __future__ import annotations

import smtplib
from unittest import mock

from django.core import mail
from django.test import TestCase, override_settings

from apps.billing.__tests__.factories import make_user

from apps.instance.models import InstanceSettings
from apps.instance.services.checks import CheckStatus
from apps.instance.services.setup.email_probe import EmailProbe

LOCMEM = 'django.core.mail.backends.locmem.EmailBackend'


class EmailProbeTests(TestCase):
    def _with_owner(self) -> None:
        row = InstanceSettings.load()
        row.owner = make_user('owner@acme.dev', 'Ada')
        row.save()

    def test_should_need_the_owner_first(self) -> None:
        self.assertEqual(EmailProbe().run().status, CheckStatus.FAILED)

    @override_settings(DEFAULT_FROM_EMAIL='studio@acme.dev')
    def test_should_send_the_owner_a_test_email(self) -> None:
        self._with_owner()
        with mock.patch('apps.instance.services.setup.email_probe.InstanceEmailBackend', return_value=mail.get_connection(LOCMEM)):
            found = EmailProbe().run()
        self.assertEqual(found.status, CheckStatus.PASSED)
        self.assertEqual((mail.outbox[0].to, mail.outbox[0].from_email), (['owner@acme.dev'], 'studio@acme.dev'))

    def test_should_say_the_server_refused_the_login_without_its_reply(self) -> None:
        self._with_owner()
        refused = smtplib.SMTPAuthenticationError(535, b'5.7.8 secret reply')
        with mock.patch('apps.instance.services.setup.email_probe.EmailMessage.send', side_effect=refused):
            found = EmailProbe().run()
        self.assertEqual(found.status, CheckStatus.FAILED)
        self.assertIn('user and password', found.finding)
        self.assertNotIn('secret reply', found.finding + found.fix)
