"""`InstanceEmailBackend`: SMTP with the server and sender the instance was
given, read at each connection so a value saved in the setup wizard is used
without a restart.

A self-hosted instance sets `EMAIL_BACKEND=utils.instance.InstanceEmailBackend`.
"""

from __future__ import annotations

from django.conf import settings
from django.core.mail.backends.smtp import EmailBackend

from utils.instance.instance_values import InstanceValues


class InstanceEmailBackend(EmailBackend):
    #: The ports that say how to secure the connection, when nothing else does.
    SSL_PORT = 465
    STARTTLS_PORT = 587

    def __init__(self, host=None, port=None, username=None, password=None, **kwargs) -> None:
        port = port or int(InstanceValues.get('EMAIL_PORT') or settings.EMAIL_PORT)
        if 'use_tls' not in kwargs and 'use_ssl' not in kwargs and port in (self.SSL_PORT, self.STARTTLS_PORT):
            kwargs['use_ssl'] = port == self.SSL_PORT
            kwargs['use_tls'] = port == self.STARTTLS_PORT
        super().__init__(
            host=host or InstanceValues.get('EMAIL_HOST'),
            port=port,
            username=InstanceValues.get('EMAIL_HOST_USER') if username is None else username,
            password=InstanceValues.get('EMAIL_HOST_PASSWORD') if password is None else password,
            **kwargs,
        )

    def send_messages(self, email_messages):
        """Mail sent from the default sender goes from the instance's."""
        sender = InstanceValues.get('DEFAULT_FROM_EMAIL')
        for message in email_messages:
            if message.from_email == settings.DEFAULT_FROM_EMAIL:
                message.from_email = sender
        return super().send_messages(email_messages)
