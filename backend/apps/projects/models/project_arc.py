"""`ProjectArc` — the EM's evolving long-view narrative of one
member's apprenticeship on a project.

Scoped per (project, member). Each member has their own arc — it's a
personal growth trajectory (their starting level toward L5), not a
project-wide artifact. Versioned monotonically per member: v1 is seeded
at that member's plan-accept from their interview's `expected_arc_text`;
later versions are written after a sprint completes so the arc reflects
what actually happened for them. We only read the latest version; older
rows are kept for audit.

Unlike `DevelopmentPlan.expected_arc_text`, which is the EM's
pre-accept calibration paragraph from inside the setup interview, the
arc lives outside the interview and accompanies the member through the
project's whole life. Same author, different surface.

Kept deliberately short (see `MAX_ARC_CHARS`) because it is re-read into
prompts on every relevant turn — every extra sentence is a recurring
token cost for the life of the project.
"""

from django.conf import settings
from django.db import models

from utils.models import BaseModel

# Length bounds for the arc narrative. The floor rejects empty stubs;
# the ceiling keeps the arc to ~2 sentences so its recurring
# prompt-injection cost stays bounded. Enforced by `write_arc_narrative`
# and `MemberArcService`.
MIN_ARC_CHARS = 80
MAX_ARC_CHARS = 400


class ProjectArc(BaseModel):
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='arcs',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='project_arcs',
    )

    narrative = models.TextField()

    version = models.PositiveIntegerField()

    class Meta:
        ordering = ['-version']
        constraints = [
            models.UniqueConstraint(
                fields=['project', 'user', 'version'],
                name='unique_arc_version_per_project_member',
            ),
        ]
        indexes = [
            models.Index(
                fields=['project', 'user', '-version'],
                name='projects_arc_proj_user_ver_idx',
            ),
        ]

    def __str__(self) -> str:
        return (
            f'Arc v{self.version} for user {self.user_id} '
            f'on project {self.project_id}'
        )
