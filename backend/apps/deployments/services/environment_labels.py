"""`EnvironmentLabels` — an environment's part of its address, also its Compose project's name on the server."""

from __future__ import annotations

import hashlib

from django.utils.text import slugify

from apps.projects.models import Project

from apps.deployments.enums import EnvironmentKind

__all__ = ['EnvironmentLabels']

NAME_PART = 24
#: What is left of an address part's 63 characters for a service's name, after the environment's.
SERVICE_PART = 30
#: A branch's label keeps to 31 characters, so a service's name still fits after it: the project's name and the
#: branch's, each shortened to this, the project's with a little of its id and the branch's with a little of its hash.
BRANCH_NAME_PART = 10


class EnvironmentLabels:
    """The project's name with a little of its id, so two projects called the same on one server never meet."""

    @classmethod
    def of(cls, project: Project, kind: str, branch: str = '') -> str:
        """`shop-3f9a` for staging, `shop-3f9a-prod` for production, `shop-3f9a-feat-pay-a1b2` for a feature
        environment's branch: there the project's part and the branch's are both shortened, the branch's hash telling
        apart two that shorten the same."""
        if kind == EnvironmentKind.FEATURE:
            part = cls.shortened(slugify(branch.replace('/', '-')), BRANCH_NAME_PART) or 'branch'
            return f'{cls._project_part(project, BRANCH_NAME_PART)}-{part}-{hashlib.sha1(branch.encode()).hexdigest()[:4]}'
        base = cls._project_part(project, NAME_PART)
        return f'{base}-prod' if kind == EnvironmentKind.PRODUCTION else base

    @staticmethod
    def for_service(environment_label: str, service: str, *, is_first: bool) -> str:
        """Where one of its web services is served: the first at the environment's own address, each other with its
        name added (`shop-3f9a-api`)."""
        if is_first:
            return environment_label
        # An address part holds letters, digits and dashes alone: `my_api` is served as `…-my-api`.
        part = slugify(service).replace('_', '-')[:SERVICE_PART].strip('-')
        return f"{environment_label}-{part or 'web'}"

    @classmethod
    def _project_part(cls, project: Project, limit: int) -> str:
        """The project's name shortened to `limit`, with a little of its id, so two projects called the same on one
        server never meet."""
        return f"{cls.shortened(slugify(project.name), limit) or 'project'}-{project.pk.hex[:4]}"

    @staticmethod
    def shortened(slug: str, limit: int = NAME_PART) -> str:
        """Within `limit`, ending on a whole word: `clinic-appointment`, not `clinic-appointment-booki`."""
        if len(slug) <= limit:
            return slug
        cut = slug[:limit + 1]
        return (cut.rsplit('-', 1)[0] if '-' in cut else slug[:limit]).strip('-')
