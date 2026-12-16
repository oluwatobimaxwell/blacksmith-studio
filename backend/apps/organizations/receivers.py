"""What the organizations app does when its own signals fire."""

from __future__ import annotations

from django.dispatch import receiver

from apps.organizations.signals import enrollment_accepted


@receiver(enrollment_accepted)
def grant_invited_team_role(sender, invite, enrollment, user, **kwargs) -> None:
    """An invite to a team carries the role it gives: given as it is accepted."""
    from apps.organizations.services.team_roles import TeamRoles

    TeamRoles().grant_invited(invite=invite, user=user)
