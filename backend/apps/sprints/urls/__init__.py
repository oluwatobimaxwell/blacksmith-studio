"""Per-resource URL modules.

Each sub-module is included separately by `config/urls.py` so every
resource lives at its own top-level prefix (`/api/sprints/`,
`/api/tasks/`, `/api/task-comments/`) — no shared bare `api/` mount.
"""
