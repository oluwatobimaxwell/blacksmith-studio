"""`SkipPolicy` — whether someone may skip the talks a workspace asks of them."""

from __future__ import annotations

__all__ = ['SkipPolicy']


class SkipPolicy:
    """The calibration interview and the meetings after it can be skipped
    unless the workspace requires them (`interview_required`). Whoever can
    change that setting is exempt from it: otherwise they could turn it
    off, skip, and turn it back on, and someone running a workspace of
    their own would be trapped by their own setting."""

    def __init__(self, user, organization) -> None:
        self.user = user
        self.organization = organization

    def is_required(self) -> bool:
        """Whether this person is held to the talks and may not skip them."""
        from utils.capabilities.org import CanManageOrgSettings

        from apps.organizations.enums import OrganizationKind

        if self.organization is None or not self.organization.interview_required:
            return False
        if not OrganizationKind(self.organization.kind).meets_em:
            return False
        return not CanManageOrgSettings().evaluate(self.user, organization=self.organization)
