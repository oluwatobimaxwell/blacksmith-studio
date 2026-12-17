import logging
import socket
import ssl
from urllib.parse import urlsplit

from utils.instance import InstanceValues

from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.instance_check import InstanceCheck

logger = logging.getLogger(__name__)


class HttpsCheck(InstanceCheck):
    key = 'https'
    title = 'HTTPS certificate'
    group = CheckGroup.HTTPS
    kind = CheckKind.RECOMMENDED
    timeout = 8

    def run(self, context):
        address = urlsplit(InstanceValues.address('TEAM_APP_URL'))
        if address.scheme != 'https' or not address.hostname:
            return CheckFinding.warning(
                'The instance runs on plain HTTP, so sign-in and keys cross the network unencrypted.',
                'Give the installer a domain that points at this server; Caddy then gets a certificate for it.',
            )
        tls = ssl.create_default_context()
        tls.minimum_version = ssl.TLSVersion.TLSv1_2
        try:
            with socket.create_connection((address.hostname, address.port or 443), timeout=5) as raw:
                with tls.wrap_socket(raw, server_hostname=address.hostname):
                    pass
        except (OSError, ssl.SSLError):
            logger.warning('https check: TLS to the site failed', exc_info=True)
            return CheckFinding.warning(
                f'No valid certificate answered for {address.hostname}.',
                'Check the domain points at this server and ports 80 and 443 are open; Caddy retries on its own.',
            )
        return CheckFinding.passed(f'{address.hostname} has a valid certificate.')
