"""`DeployRules` — what a deploy may be called and where its Compose file may be. Ours, and the backend's too: it
imports them to refuse a deploy before sending it."""

from __future__ import annotations

import re
from pathlib import PurePosixPath

__all__ = ['DeployRules']

#: What Docker Compose accepts as a project name; a folder name on the server too.
PROJECT_NAME = re.compile(r'^[a-z0-9][a-z0-9_-]{0,62}$')
#: One part of an address: `shop` in `shop.box-1a2b.example.dev`.
ADDRESS_LABEL = re.compile(r'^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$')
#: An http(s) address with no spaces, commas or quotes, safe to put in a label.
WEB_ADDRESS = re.compile(r'^https?://[A-Za-z0-9.:\-]+(/[A-Za-z0-9._~/\-]*)?$')


class DeployRules:
    @staticmethod
    def problem(name: str, compose_file: str) -> str:
        """What is wrong, in a sentence, or nothing."""
        return DeployRules.name_problem(name) or DeployRules.compose_file_problem(compose_file)

    @staticmethod
    def name_problem(name: str) -> str:
        """What is wrong with a Compose project's name, which is a folder's on the server too, or nothing."""
        if not PROJECT_NAME.match(name or ''):
            return 'The name can only hold lowercase letters, digits, dashes and underscores.'
        return ''

    @staticmethod
    def compose_file_problem(compose_file: str) -> str:
        path = PurePosixPath(compose_file or '')
        if not compose_file or path.is_absolute() or '..' in path.parts:
            return 'The Compose file must be a path inside the repository, such as compose.yml.'
        return ''

    @staticmethod
    def service_problem(service: str, port: object, *, port_from_file: bool = False) -> str:
        """For the service that receives web traffic, and the port it listens on; with `port_from_file`, no port is
        one read from the Compose file at each deploy."""
        if not str(service or '').strip():
            return 'Say which service receives web traffic.'
        if port is None and port_from_file:
            return ''
        if not isinstance(port, int) or not 0 < port < 65536:
            return 'The web port must be a number from 1 to 65535.'
        return ''

    #: More would be a reason to look at the Compose file again, not a deploy.
    MOST_WEB_SERVICES = 8

    @staticmethod
    def services_problem(services: list, *, port_from_file: bool = False) -> str:
        """For the list of services that receive web traffic: at least one, each named once, each with a port."""
        if not services:
            return 'Add the service that receives web traffic.'
        if len(services) > DeployRules.MOST_WEB_SERVICES:
            return f'At most {DeployRules.MOST_WEB_SERVICES} services can receive web traffic.'
        names = [str(each.get('service') or '').strip() for each in services if isinstance(each, dict)]
        if len(names) != len(services) or len(set(names)) != len(names):
            return 'Name each service that receives web traffic once.'
        for each in services:
            problem = DeployRules.service_problem(each.get('service'), each.get('port'), port_from_file=port_from_file)
            if problem:
                return problem
        return ''

    @classmethod
    def routes_problem(cls, routes: list) -> str:
        """For the services a deploy routes, each with the address it is served at."""
        return cls.services_problem(routes) or next((problem for route in routes if (problem := cls.web_problem(route))), '')

    @staticmethod
    def web_problem(web: dict) -> str:
        """For the service the router sends web traffic to: its name, port, and the address it is served at."""
        problem = DeployRules.service_problem(web.get('service'), web.get('port'))
        if problem:
            return problem
        host = str(web.get('host') or '')
        if not host or len(host) > 253 or not all(ADDRESS_LABEL.match(part) for part in host.split('.')):
            return 'The address is not a valid domain name.'
        return DeployRules.review_problem(web.get('review'))

    @staticmethod
    def review_problem(review: object) -> str:
        """For a route under review: the snip script's address and the studio's origins, each a plain web address."""
        if review is None:
            return ''
        if not isinstance(review, dict):
            return 'The review settings are not valid.'
        origins = review.get('origins')
        addresses = [review.get('script'), *(origins if isinstance(origins, list) else [None])]
        if not origins or not all(isinstance(each, str) and WEB_ADDRESS.match(each) for each in addresses):
            return 'The review settings are not valid.'
        return ''

    @staticmethod
    def address_label(text: str) -> bool:
        """Whether `text` can be one part of an address."""
        return bool(ADDRESS_LABEL.match(text))
