"""`InstanceEmailBackend`: SMTP from the values the setup wizard saved."""

from __future__ import annotations

from unittest import mock

from django.core.mail import EmailMessage
from django.test import TestCase, override_settings

from utils.instance import InstanceEmailBackend, InstanceValues

EMAIL_NAMES = ('EMAIL_HOST', 'EMAIL_PORT', 'EMAIL_HOST_USER', 'EMAIL_HOST_PASSWORD', 'DEFAULT_FROM_EMAIL')


@override_settings(DEFAULT_FROM_EMAIL='noreply@default.example')
class InstanceEmailBackendTests(TestCase):
    def setUp(self) -> None:
        InstanceValues.save({
            'EMAIL_HOST': 'smtp.saved.example', 'EMAIL_PORT': '2525', 'EMAIL_HOST_USER': 'mailer',
            'EMAIL_HOST_PASSWORD': 'hunter2', 'DEFAULT_FROM_EMAIL': 'team@saved.example',
        })

    def test_should_connect_with_the_saved_server(self) -> None:
        backend = InstanceEmailBackend()
        self.assertEqual(
            (backend.host, backend.port, backend.username, backend.password),
            ('smtp.saved.example', 2525, 'mailer', 'hunter2'),
        )

    def test_should_send_default_mail_from_the_saved_sender(self) -> None:
        backend = InstanceEmailBackend()
        message = EmailMessage(subject='Hi', body='Hello', to=['a@example.com'])
        with mock.patch('django.core.mail.backends.smtp.EmailBackend.send_messages', return_value=1):
            backend.send_messages([message])
        self.assertEqual(message.from_email, 'team@saved.example')

    def test_should_keep_a_sender_chosen_by_the_caller(self) -> None:
        backend = InstanceEmailBackend()
        message = EmailMessage(subject='Hi', body='Hello', from_email='billing@other.example', to=['a@example.com'])
        with mock.patch('django.core.mail.backends.smtp.EmailBackend.send_messages', return_value=1):
            backend.send_messages([message])
        self.assertEqual(message.from_email, 'billing@other.example')
