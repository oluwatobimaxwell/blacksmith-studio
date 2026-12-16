"""`MemberProjectRow`: one project in a member's view, as the member projects serializer reads it, for someone on
the project or someone an invite will put on it."""

from __future__ import annotations


class MemberProjectRow:
    @staticmethod
    def of_member(project) -> dict:
        """A project they are on, annotated by `MemberInsightService.list_member_projects`."""
        return {
            **MemberProjectRow._project(project),
            'joined_at': project.member_joined_at,
            'membership_id': project.member_membership_id,
            'discipline': project.member_discipline or '',
            'is_project_owner': project.member_is_owner,
            'is_invited': False,
        }

    @staticmethod
    def of_invite(seat) -> dict:
        """A project their invite puts them on when they accept it; `joined_at` is when it was added to the invite."""
        return {
            **MemberProjectRow._project(seat.project),
            'joined_at': seat.created_at,
            'membership_id': None,
            'discipline': '',
            'is_project_owner': False,
            'is_invited': True,
        }

    @staticmethod
    def _project(project) -> dict:
        return {
            'project_id': project.id,
            'project_name': project.name,
            'project_repo_full_name': project.repo_full_name or '',
            'project_specialization': project.specialization or '',
            'project_archetype': project.archetype or '',
            'project_created_at': project.created_at,
        }
