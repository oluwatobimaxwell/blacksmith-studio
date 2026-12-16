"""`ProjectIdentityService` — what a new project inherits from the
person creating it.

Archetype and focus used to be answered per project, in the create
wizard, every time. They are facts about the apprentice, not about the
repo, so they now live on `CustomUser` and a new project takes its
copy from there.

The copy is the point. A project keeps the identity it was created
with, so someone who switches focus later reads their old projects as
they were and starts the next one as they are now. Nothing rewrites
history.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from rest_framework import serializers

from apps.projects.project_people import ProjectPeople

if TYPE_CHECKING:
    from apps.users.models import CustomUser


class ProjectIdentityService:
    def defaults_for(self, user: 'CustomUser') -> dict:
        """The archetype and focus held on the account. Empty strings
        when the person hasn't answered yet.

        Level is deliberately absent: a project starts at 1 by model
        default, and the account-wide level on `/me` is derived from
        shipped work rather than stored."""
        return {
            'archetype': user.archetype or '',
            'specialization': user.specialization or '',
        }

    def for_new_project(self, data: dict, *, user: 'CustomUser', organization) -> dict:
        """A new project's identity, filled in place, by the workspace it lands in. A team's project always takes the
        team archetype, whatever was sent, and the focus sent or full stack: nothing is read from the account, as a
        team's people are not asked who they train to be. Any other takes what was sent, else the account's."""
        from apps.projects.models import Specialization

        if self.is_team(organization):
            return self._team(data, specialization=Specialization.FULLSTACK)
        return self.apply_defaults(data, user=user)

    @staticmethod
    def is_team(organization) -> bool:
        """A team's workspace, whose people are never asked who they train to be, nor sent to an EM."""
        from apps.organizations.enums import OrganizationKind

        return organization is not None and not OrganizationKind(organization.kind).meets_em

    @staticmethod
    def _team(data: dict, *, specialization: str) -> dict:
        """The team archetype, whatever was sent, and the focus sent or `specialization`."""
        from apps.projects.models import TEAM_ARCHETYPE

        data['archetype'] = TEAM_ARCHETYPE
        data['specialization'] = data.get('specialization') or specialization
        return data

    def for_join(self, data: dict, *, user: 'CustomUser', project) -> dict:
        """A member's join answers, filled in place, with the archetype the
        project sets, if any, taking the place of theirs. Returns what is
        theirs to remember: one set for them was not their answer.

        A team's member takes the team archetype and, when they name no
        focus, the project's. Elsewhere only the focus is required: the
        entrance asks for focus alone.
        With no archetype from the project or the account, the member takes
        the default one, which was not their answer either."""
        from apps.projects.models import DEFAULT_ARCHETYPE

        if self.is_team(project.organization):
            # Only a focus they chose is theirs: not the project's, which the entrance fills in for them, nor the archetype.
            named = data.get('specialization') or ''
            self._team(data, specialization=project.specialization)
            chosen = named if named != project.specialization else ''
            return {**data, 'archetype': '', 'specialization': chosen}
        fixed_archetype = ProjectPeople.current().fixed_archetype(project)
        if fixed_archetype:
            data['archetype'] = fixed_archetype
        self.apply_defaults(data, user=user, required=('specialization',))
        chosen = not fixed_archetype and bool(data.get('archetype'))
        data['archetype'] = data.get('archetype') or DEFAULT_ARCHETYPE
        return data if chosen else {**data, 'archetype': ''}

    def apply_defaults(
        self, data: dict, *, user: 'CustomUser', required: tuple[str, ...] = ('archetype', 'specialization'),
    ) -> dict:
        """Fill anything the caller left out from the account, in
        place, and return it for callers that prefer the expression.
        An explicit value in `data` always wins — the API keeps
        working for callers that name the identity themselves.

        Raises when neither the request nor the account can answer a
        `required` field: creating a project against a blank identity
        would silently stamp a default nobody chose, and every agent
        prompt downstream reads it.
        """
        defaults = self.defaults_for(user)
        missing = []
        for field in ('archetype', 'specialization'):
            if data.get(field):
                continue
            if defaults[field]:
                data[field] = defaults[field]
            elif field in required:
                missing.append(field)
        if missing:
            raise serializers.ValidationError({
                field: (
                    'Set your archetype and focus on your profile, or '
                    'pass one with the project.'
                )
                for field in missing
            })
        return data

    def remember_for(self, user: 'CustomUser', data: dict) -> None:
        """Record an identity answered elsewhere onto a blank account.

        The join ceremony asks the same two questions as project
        creation. Someone whose first act is joining another person's
        project has answered them, and should not be asked again the
        first time they start something of their own.

        Only fills blanks: an account that already answered keeps its
        answer, so joining a project on someone else's terms never
        rewrites who you are training to become.
        """
        fields = [
            field
            for field in ('archetype', 'specialization')
            if data.get(field) and not getattr(user, field)
        ]
        if not fields:
            return
        for field in fields:
            setattr(user, field, data[field])
        user.save(update_fields=fields)
