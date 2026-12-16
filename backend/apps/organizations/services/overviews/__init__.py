"""Workspace dashboards for the kinds of workspace this app owns."""

from .recent_projects import RecentProjects
from .work import VisibleProjects, WorkOverview, WorkRows

__all__ = ['RecentProjects', 'VisibleProjects', 'WorkOverview', 'WorkRows']
