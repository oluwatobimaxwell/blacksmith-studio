"""Connecting to the address we checked, and not to a second lookup.

`_public_address` resolves a name and judges what it finds; the request
then has to reach *that* machine. If the name is resolved a second time
by `requests`, a host whose DNS answers publicly once and
`169.254.169.254` the next second walks straight through the check —
that is DNS rebinding, and it is the one bypass a refusal list cannot
close.

These run a real TLS server on loopback and point the probe at a made-up
hostname, so what is proved is what the socket actually did: the
certificate is checked against the name, and the connection lands on the
pinned address rather than wherever the name resolves at connect time.
"""

from __future__ import annotations

import http.server
import ipaddress
import socket
import ssl
import threading
from datetime import datetime, timedelta, timezone
from unittest import mock

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import NameOID
from django.test import SimpleTestCase

from utils.deployment_probe import DeploymentProbe

HOSTNAME = 'deploy.blacksmith-probe.test'


def _certificate(tmpdir, hostname: str) -> tuple[str, str]:
    """A self-signed certificate for `hostname`, and the file holding
    it — used both as the server's identity and as the only CA the
    client trusts, so an unpinned connection cannot quietly pass."""
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    name = x509.Name([
        x509.NameAttribute(NameOID.COMMON_NAME, hostname),
    ])
    now = datetime.now(timezone.utc)
    cert = (
        x509.CertificateBuilder()
        .subject_name(name)
        .issuer_name(name)
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now - timedelta(minutes=5))
        .not_valid_after(now + timedelta(hours=1))
        .add_extension(
            x509.SubjectAlternativeName([x509.DNSName(hostname)]),
            critical=False,
        )
        .sign(key, hashes.SHA256())
    )
    cert_path = f'{tmpdir}/cert.pem'
    key_path = f'{tmpdir}/key.pem'
    with open(cert_path, 'wb') as handle:
        handle.write(cert.public_bytes(serialization.Encoding.PEM))
    with open(key_path, 'wb') as handle:
        handle.write(key.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.TraditionalOpenSSL,
            encryption_algorithm=serialization.NoEncryption(),
        ))
    return cert_path, key_path


class _Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self) -> None:  # noqa: N802 — stdlib API
        self.send_response(200)
        self.send_header('Content-Length', '2')
        self.end_headers()
        self.wfile.write(b'ok')

    def log_message(self, *_args) -> None:
        pass


class ProbePinningTests(SimpleTestCase):
    """A real socket, so the assertions are about what happened rather
    than about what was passed."""

    @classmethod
    def setUpClass(cls) -> None:
        super().setUpClass()
        import tempfile

        cls._tmp = tempfile.TemporaryDirectory()
        cls.cert, key = _certificate(cls._tmp.name, HOSTNAME)

        context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        context.minimum_version = ssl.TLSVersion.TLSv1_2
        context.load_cert_chain(cls.cert, key)
        cls.server = http.server.HTTPServer(('127.0.0.1', 0), _Handler)
        cls.server.socket = context.wrap_socket(
            cls.server.socket, server_side=True,
        )
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(
            target=cls.server.serve_forever, daemon=True,
        )
        cls.thread.start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()
        cls._tmp.cleanup()
        super().tearDownClass()

    def setUp(self) -> None:
        # Trust only this certificate, so nothing here can pass by
        # accident against the system trust store.
        patcher = mock.patch.dict(
            'os.environ', {'REQUESTS_CA_BUNDLE': self.cert},
        )
        patcher.start()
        self.addCleanup(patcher.stop)

    def _resolving(self, *addresses: str):
        """`getaddrinfo` answering differently each time it is asked
        about the *name* — and answering honestly about an address.

        Host-aware on purpose. A mock that returns the next scripted
        answer whatever it was asked resolves the pinned address
        itself, which would make a pinned connection look unpinned and
        the test prove nothing.
        """
        scripted = list(addresses)

        def resolve(host, port, *args, **kwargs):
            try:
                ipaddress.ip_address(host)
            except ValueError:
                pass
            else:
                # Already an address. This is the pinned connection
                # being made, and it goes where it says.
                return [(
                    socket.AF_INET, socket.SOCK_STREAM, 6, '',
                    (host, port or self.port),
                )]
            answer = scripted.pop(0) if len(scripted) > 1 else scripted[0]
            return [(
                socket.AF_INET, socket.SOCK_STREAM, 6, '',
                (answer, port or self.port),
            )]

        return resolve

    def test_should_reach_the_address_it_checked(self) -> None:
        # The happy path, over a real socket: the name never resolves
        # publicly here, so this only works because the probe dialled
        # the address the check handed it.
        with mock.patch(
            'utils.deployment_probe'
            '.DeploymentProbe._public_address',
            return_value='127.0.0.1',
        ):
            result = DeploymentProbe().check(
                f'https://{HOSTNAME}:{self.port}/',
            )

        self.assertTrue(result.ok, result.reason)
        self.assertEqual(result.status, 200)

    def test_should_not_follow_a_name_that_changes_under_it(self) -> None:
        # The rebinding case. The first lookup answers with a public
        # address and passes the check; a second lookup would answer
        # with loopback. Pinning means the second answer is never
        # asked for — the connection goes to the address that was
        # judged, which here is a public one nothing is listening on.
        with (
            mock.patch(
                'socket.getaddrinfo',
                self._resolving('93.184.216.34', '127.0.0.1'),
            ),
            # Short, because the point is that the connection goes to
            # an address nothing answers on — not to wait for it.
            mock.patch(
                'utils.deployment_probe.TIMEOUT_SECONDS',
                2,
            ),
        ):
            result = DeploymentProbe().check(
                f'https://{HOSTNAME}:{self.port}/',
            )

        # It must not have reached the loopback server.
        self.assertFalse(result.ok)
        self.assertIsNone(result.status)

    def test_should_check_the_certificate_against_the_name(self) -> None:
        # Pinning the address must not cost the TLS guarantee: the
        # certificate names the host, not the IP we dialled.
        with mock.patch(
            'utils.deployment_probe'
            '.DeploymentProbe._public_address',
            return_value='127.0.0.1',
        ):
            wrong = DeploymentProbe().check(
                f'https://other.blacksmith-probe.test:{self.port}/',
            )

        self.assertFalse(wrong.ok)
        self.assertIsNone(wrong.status)
