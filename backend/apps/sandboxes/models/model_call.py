"""`ModelCall` — one answer the model gate passed back, and what it cost."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

__all__ = ['ModelCall']


class ModelCall(BaseModel):
    """The gate's meter. One row per answer, counted as it streamed past.

    Written before the answer's last bytes reach the sandbox, so a run
    that has its answer has its row. Settled into the ledger when the
    run closes its grant, one settlement per model, the way a run was
    billed before; the reconciler settles whatever a run left behind.
    Credits round up per ledger row, which is why these are summed rather
    than settled one by one.
    """

    grant = models.ForeignKey(
        'sandboxes.ModelGrant', on_delete=models.CASCADE, related_name='calls',
    )
    model = models.CharField(max_length=120, blank=True, default='')
    input_tokens = models.PositiveIntegerField(default=0)
    output_tokens = models.PositiveIntegerField(default=0)
    cached_input_tokens = models.PositiveIntegerField(default=0)
    cache_creation_input_tokens = models.PositiveIntegerField(default=0)
    settled_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        indexes = [models.Index(fields=['settled_at'])]

    def __str__(self) -> str:
        return f'{self.model} → {self.grant_id}'
