from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from apps.projects.models import Project


@dataclass(frozen=True)
class ProjectDashboardQuery:
    project: Project
    date_from: date
    date_to: date
