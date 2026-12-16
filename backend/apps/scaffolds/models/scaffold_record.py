"""`ScaffoldRecord` — a row that is owed starter code, and how it ends.

Two rows are: a `Build`, whose road map decides the stack, and a
`ProjectScaffold`, where the apprentice decided it. Everything else
about them is the same — which project, which shape, what state the
first commit is in and why it failed — so it is written once here and
the runner reads one interface rather than two.

The fields live in the abstract base rather than on each model so the
names cannot drift apart. They already had: the same two columns were
called `scaffold_state`/`scaffold_error` on one and `state`/`error` on
the other, which bought a pair of adapter classes whose only
difference was which name to write.
"""

from __future__ import annotations

from typing import ClassVar

from django.db import models

from utils.models import BaseModel

from apps.scaffolds.models.scaffold_state import ScaffoldState
from apps.scaffolds.starter import Starter

__all__ = ['ScaffoldRecord']


class ScaffoldRecord(BaseModel):
    """Abstract. Adds the first commit's state to whatever owns it."""

    #: Which project's repository is written into. Declared on the
    #: subclasses, because one is a one-to-one and the other could
    #: not be.
    project = None

    #: Whether a project this writes has a preview.
    has_preview: ClassVar[bool] = False

    #: How much of the stack to write, in the CLI's own words. Blank
    #: means "whatever the definition assumes", which is what a build
    #: started before the choice existed reads as.
    project_type = models.CharField(max_length=16, blank=True, default='')

    #: What the API half is written in: `django`, `express`, `fastapi`
    #: or `spring`. Blank for a shape that writes no backend, and blank
    #: on every row written before the question existed, which
    #: `ScaffoldSpec` reads as the CLI's own default. Stored rather than
    #: re-derived because it is the apprentice's answer: it decides the
    #: tree, the README beside it and the local setup instructions, and
    #: all three have to still be describing the repository a year later.
    backend_framework = models.CharField(
        max_length=16, blank=True, default='',
    )

    #: What the screens are written in: `react` or `vue`. Blank for a
    #: shape with no frontend, and on every row written before the
    #: question existed, which `ScaffoldSpec` reads as React: the only
    #: frontend the CLI wrote until 0.1.24.
    frontend_framework = models.CharField(
        max_length=16, blank=True, default='',
    )

    scaffold_state = models.CharField(
        max_length=16,
        choices=ScaffoldState.choices,
        default=ScaffoldState.PENDING,
    )
    #: What to tell them when it did not work. Shown on the setup
    #: panel, so it is a sentence rather than a traceback.
    scaffold_error = models.TextField(blank=True, default='')

    class Meta:
        abstract = True

    def starter(self) -> Starter | None:
        """What to write, or None when there is nothing to write it from."""
        raise NotImplementedError

    def scaffold_landed(self) -> None:
        """The first commit was just pushed."""

    def mark_scaffold_ready(self) -> None:
        self.scaffold_state = ScaffoldState.READY
        self.scaffold_error = ''
        self._save_scaffold()

    @property
    def is_scaffold_written(self) -> bool:
        return self.scaffold_state == ScaffoldState.READY

    def owe_scaffold_again(self) -> bool:
        """A failed scaffold set back to owed, so the next run writes it.
        True when there was one to set back."""
        if self.scaffold_state != ScaffoldState.FAILED:
            return False
        self.scaffold_state = ScaffoldState.PENDING
        self.scaffold_error = ''
        self._save_scaffold()
        return True

    def mark_scaffold_failed(self, reason: str) -> None:
        self.scaffold_state = ScaffoldState.FAILED
        self.scaffold_error = reason
        self._save_scaffold()

    def _save_scaffold(self) -> None:
        self.save(update_fields=[
            'scaffold_state', 'scaffold_error', 'updated_at',
        ])

    def scaffold_label(self) -> str:
        """How this names itself in a log line."""
        return f'{type(self).__name__.lower()} {self.pk}'
