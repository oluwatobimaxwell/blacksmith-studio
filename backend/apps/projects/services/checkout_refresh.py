"""`CheckoutRefresh` — the clones a push to a repository makes stale."""

from __future__ import annotations

from apps.projects.models import Project

__all__ = ['CheckoutRefresh']


class CheckoutRefresh:
    def on_push(self, repo_full_name: str) -> int:
        """Asks for every project on the repository with a clone to fetch it again, so its branches, the one just
        pushed among them, are current where the studio searches them. How many were asked."""
        from apps.ai.tasks.refresh_codebase import run_codebase_refresh
        from services.developer import ProjectSandboxDev

        if not repo_full_name:
            return 0
        asked = 0
        for project_id in Project.objects.filter(repo_full_name__iexact=repo_full_name).values_list('pk', flat=True):
            if (ProjectSandboxDev.checkout_for(project_id) / '.git').exists():
                run_codebase_refresh.delay(str(project_id))
                asked += 1
        return asked
