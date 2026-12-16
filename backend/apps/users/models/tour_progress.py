"""`UserTourProgress` — how far one person got through one guided tour.

Per user rather than per project: a tour teaches how the product
works, and somebody who has been shown the sprint board once should
not be shown it again because they started a second repository.

`tour_key` is a free string, and deliberately not a choices field.
The tours themselves are declared in the client as data — an array of
steps and the elements they point at — so adding one is a frontend
change with nothing behind it. A `choices` list here would make every
new tour a migration, and a stale one would refuse to record progress
for a tour that already shipped.

Three endings, and the difference is worth keeping. Finished means
they read it through; skipped means they closed it; neither means
they are part-way and `step_index` says where. A tour nobody finishes
is worth knowing about, and that is only answerable if the two
endings are separate columns.
"""

from __future__ import annotations

from django.conf import settings
from django.core.validators import RegexValidator
from django.db import models

from utils.models import BaseModel

__all__ = ['UserTourProgress']


class UserTourProgress(BaseModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='tour_progress',
    )

    #: Which tour. Matches the key the client declares its steps
    #: under — `first-day`, `first-task`. The shape is stated here
    #: rather than only in the URL that happens to carry it.
    tour_key = models.CharField(
        max_length=64,
        validators=[RegexValidator(r'^[a-z0-9-]+$')],
    )

    #: The step they are on, zero-based. Where they stopped when the
    #: tour is unfinished, and the last step when it is.
    step_index = models.PositiveSmallIntegerField(default=0)

    #: Read through to the end.
    finished_at = models.DateTimeField(null=True, blank=True)
    #: Closed part-way. Not a failure: somebody who already knows the
    #: product should be able to say so once and never see it again.
    skipped_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-updated_at']
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'tour_key'],
                name='unique_tour_progress_per_user',
            ),
        ]

    @property
    def is_done(self) -> bool:
        """Finished or skipped. What the client asks before starting a
        tour on its own, so both endings mean "do not show this again"
        without the caller having to know there are two."""
        return self.finished_at is not None or self.skipped_at is not None

    def __str__(self) -> str:
        state = 'finished' if self.finished_at else (
            'skipped' if self.skipped_at else f'step {self.step_index}'
        )
        return f'UserTourProgress({self.user_id}, {self.tour_key}, {state})'
