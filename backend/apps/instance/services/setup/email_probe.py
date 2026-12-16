"""`EmailProbe`: the email step's test. Sends a test email to the owner
through the saved mail server."""

from __future__ import annotations

import logging
import smtplib
import socket

from django.core.mail import EmailMessage

from utils.instance import InstanceEmailBackend, InstanceValues

from apps.instance.models import InstanceSettings
from apps.instance.services.checks.check_finding import CheckFinding

logger = logging.getLogger(__name__)

TIMEOUT_SECONDS = 15


class EmailProbe:
    def run(self) -> CheckFinding:
        owner = InstanceSettings.load().owner
        if owner is None:
            return CheckFinding.failed('There is no owner to send the test to yet.', 'Make the owner account first.')
        message = EmailMessage(
            subject='Blacksmith Studio can send email',
            body='This is the test from the setup wizard. Mail from Blacksmith Studio will come from this address.',
            from_email=InstanceValues.get('DEFAULT_FROM_EMAIL'),
            to=[owner.email],
            connection=InstanceEmailBackend(timeout=TIMEOUT_SECONDS),
        )
        try:
            message.send()
        except smtplib.SMTPAuthenticationError:
            logger.warning('email check: the mail server refused the user and password', exc_info=True)
            return CheckFinding.failed('The mail server refused the user and password.', 'Check them, then save again.')
        except smtplib.SMTPSenderRefused:
            logger.warning('email check: the sender was refused', exc_info=True)
            return CheckFinding.failed(
                'The mail server would not send from that address.',
                'With Amazon SES, verify the address or its domain first.',
            )
        except smtplib.SMTPRecipientsRefused:
            logger.warning('email check: the owner was refused as a recipient', exc_info=True)
            return CheckFinding.failed(
                f'The mail server would not send to {owner.email}.',
                'Amazon SES in its sandbox only sends to verified addresses: verify it, or ask for production access.',
            )
        except (smtplib.SMTPException, socket.error, OSError):
            logger.warning('email check: the mail server could not be reached', exc_info=True)
            return CheckFinding.failed(
                'The mail server could not be reached.', 'Check the host and port, and that this server can reach it.',
            )
        return CheckFinding.passed(f'A test email went to {owner.email}.')
