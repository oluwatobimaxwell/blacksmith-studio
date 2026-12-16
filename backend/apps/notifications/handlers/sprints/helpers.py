"""Shared lookup + summary-row helpers used by every sprint-scoped
handler. Kept here so the per-event handler classes stay focused on
copy + URL."""

from __future__ import annotations


def fetch_sprint(sprint_id):
    if not sprint_id:
        return None
    from apps.sprints.models import Sprint  # cycle-safe

    return (
        Sprint.objects
        .filter(pk=sprint_id)
        .select_related('project__organization')
        .first()
    )


def sprint_summary_rows(
    *,
    sprint,
    project_name: str,
    repo: str,
    include_end_date: bool = False,
) -> list[dict]:
    rows: list[dict] = []
    if sprint is not None:
        rows.append({
            'label': 'Sprint',
            'value': f'#{sprint.number} · {sprint.name}',
            'mono': False,
        })
    if project_name:
        rows.append({'label': 'Project', 'value': project_name, 'mono': False})
    if include_end_date and sprint is not None and sprint.end_date:
        rows.append({
            'label': 'Ends',
            'value': sprint.end_date.strftime('%a %b %d'),
            'mono': False,
        })
    if repo:
        rows.append({'label': 'Repository', 'value': repo, 'mono': True})
    return rows


def project_repo(project) -> str:
    if project is None:
        return ''
    return (
        getattr(project, 'github_full_name', '')
        or getattr(project, 'repo_full_name', '')
        or ''
    )
