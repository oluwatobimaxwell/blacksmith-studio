from __future__ import annotations

from apps.scaffolds.models import ScaffoldRecord

__all__ = ['ScaffoldRecords']


class ScaffoldRecords:
    """Every kind of row that is owed starter code. A product adds its own when it starts."""

    _models: list[type[ScaffoldRecord]] = []

    @classmethod
    def register(cls, model: type[ScaffoldRecord]) -> None:
        cls._models.append(model)

    @classmethod
    def models(cls) -> tuple[type[ScaffoldRecord], ...]:
        return tuple(cls._models)

    @classmethod
    def names(cls) -> tuple[str, ...]:
        """What a project calls each kind, for loading them along with it."""
        return tuple(cls._name(model) for model in cls._models)

    @classmethod
    def of(cls, project) -> ScaffoldRecord | None:
        """The record this project carries, at no query where it was loaded along with it."""
        for model in cls._models:
            record = getattr(project, cls._name(model), None)
            if isinstance(record, model):
                return record
        return None

    @staticmethod
    def _name(model: type[ScaffoldRecord]) -> str:
        return model._meta.get_field('project').remote_field.related_name
