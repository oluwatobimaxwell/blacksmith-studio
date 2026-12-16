"""The preview sizes a database starts with. Plans name one by slug."""

from __future__ import annotations

from apps.billing.plans.definitions import PreviewSizeSpec

__all__ = ['PREVIEW_SIZES']

PREVIEW_SIZES: tuple[PreviewSizeSpec, ...] = (
    PreviewSizeSpec(slug='small', name='Small', cpus=0.5, memory_mb=512, database_mb=1_024, redis_mb=0, idle_minutes=30),
    PreviewSizeSpec(slug='medium', name='Medium', cpus=1, memory_mb=1_024, database_mb=5_120, redis_mb=64, idle_minutes=120),
    PreviewSizeSpec(slug='large', name='Large', cpus=2, memory_mb=2_048, database_mb=10_240, redis_mb=128, idle_minutes=120),
)
