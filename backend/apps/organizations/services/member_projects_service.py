"""`PageProjectsService` — the org's projects each member of a page
is on.

Scoped to the page, never to the roster: one query for the five rows
about to be serialized, whatever the size of the organisation.
"""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['PageProject', 'MemberProjectsService']


@dataclass(frozen=True, slots=True)
class PageProject:
    id: str
    name: str
    level: int | None
    discipline: str = ''


class MemberProjectsService:
    def attach(self, *, org_id, rows: list) -> list:
        """Hang `projects` and `level` on each row of a page."""
        user_ids = [row.user_id for row in rows if row.user_id is not None]
        by_user = self._by_user(org_id, user_ids)

        for row in rows:
            projects = by_user.get(row.user_id, [])
            row.projects = projects
            row.level = max(
                (p.level for p in projects if p.level is not None),
                default=None,
            )
        return rows

    @staticmethod
    def _by_user(org_id, user_ids: list[int]) -> dict[int, list[PageProject]]:
        """Owned or joined, deduped — a member who owns a project and
        is also a member of it is on it once."""
        from apps.projects.models import Project, ProjectMembership

        by_user: dict[int, list[PageProject]] = {}
        if not user_ids:
            return by_user

        owned = Project.objects.filter(
            organization_id=org_id, user_id__in=user_ids,
        ).values('id', 'name', 'user_id', 'level')
        for row in owned:
            by_user.setdefault(row['user_id'], []).append(
                PageProject(
                    id=str(row['id']), name=row['name'], level=row['level'],
                )
            )

        joined = (
            ProjectMembership.objects
            .filter(
                project__organization_id=org_id,
                user_id__in=user_ids,
                removed_at__isnull=True,
            )
            .values('project_id', 'project__name', 'user_id', 'level', 'discipline')
        )
        for row in joined:
            existing = by_user.setdefault(row['user_id'], [])
            project = PageProject(
                id=str(row['project_id']), name=row['project__name'], level=row['level'], discipline=row['discipline'] or '',
            )
            owned_at = next((i for i, p in enumerate(existing) if p.id == project.id), None)
            if owned_at is None:
                existing.append(project)
            elif project.discipline:
                existing[owned_at] = project
        return by_user
