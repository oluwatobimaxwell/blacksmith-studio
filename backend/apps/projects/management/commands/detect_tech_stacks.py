"""Read every ready checkout's stack onto its snapshot.

The sandbox build does this on each run; this is for the projects whose
last build came before it did. Safe to run again: it only reads.

Run it where the checkouts are, the codebase explorer:

    python manage.py detect_tech_stacks
"""

from __future__ import annotations

from django.core.management.base import BaseCommand

from apps.projects.models import ProjectCodebaseSnapshot
from apps.projects.models.project_codebase_snapshot import SnapshotStatus
from apps.projects.services.tech_stack import ProjectTechStack
from services.developer import ProjectSandboxDev


class Command(BaseCommand):
    help = 'Detect the tech stack of every ready project checkout.'

    def handle(self, *args, **options) -> None:
        read = missing = 0
        for snapshot in ProjectCodebaseSnapshot.objects.filter(status=SnapshotStatus.READY):
            root = ProjectSandboxDev.checkout_for(snapshot.project_id)
            if not root.is_dir():
                missing += 1
                continue
            snapshot.tech_stack = ProjectTechStack.detect(root)
            snapshot.save(update_fields=['tech_stack', 'updated_at'])
            read += 1
        self.stdout.write(f'Read {read} checkout(s); {missing} not on disk.')
