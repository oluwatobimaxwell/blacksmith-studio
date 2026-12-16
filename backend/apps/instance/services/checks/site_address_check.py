from urllib.parse import urlsplit

from utils.instance import InstanceValues
from utils.spoken_list import spoken_list

from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.instance_check import InstanceCheck


class SiteAddressCheck(InstanceCheck):
    """Sign-in, GitHub's webhook and every email link are built from these
    addresses, so they must be the ones people reach the instance on."""

    key = 'site_address'
    title = 'Site address'
    group = CheckGroup.SERVER
    kind = CheckKind.REQUIRED

    def run(self, context):
        addresses = {name: InstanceValues.address(name) for name in ('SITE_URL', 'TEAM_APP_URL')}
        missing = [name for name, url in addresses.items() if not urlsplit(url).hostname]
        if missing:
            return CheckFinding.failed(
                f'{spoken_list(missing)} is not set.',
                'Set SITE_URL and TEAM_APP_URL in .env to the address of this server, then restart.',
            )
        hosts = {urlsplit(url).hostname for url in addresses.values()}
        browser = (context.request_host or '').split(':', 1)[0].lower()
        if browser and browser not in hosts:
            return CheckFinding.failed(
                f'You opened {browser}, but the instance is set up for {", ".join(sorted(hosts))}.',
                'Open the instance at its address, or set SITE_URL and TEAM_APP_URL in .env to this one and restart.',
            )
        return CheckFinding.passed(f'The instance answers on {", ".join(sorted(hosts))}.')
