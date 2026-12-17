from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Callable
from uuid import UUID

from utils.refusal import Refusal

if TYPE_CHECKING:
    from django.contrib.contenttypes.models import ContentType
    from django.db.models import Model

    from apps.comments.subjects.base import CommentSubject


SubjectResolver = Callable[[UUID], 'CommentSubject | None']


class UnknownSubjectType(Refusal):
    pass


class SubjectNotFound(Refusal):
    pass


@dataclass(frozen=True)
class _SubjectBinding:
    resolver: SubjectResolver
    model: 'type[Model]'


class SubjectRegistry:
    def __init__(self) -> None:
        self._bindings: dict[str, _SubjectBinding] = {}

    def register(
        self,
        slug: str,
        resolver: SubjectResolver,
        *,
        model: 'type[Model]',
    ) -> None:
        self._bindings[slug] = _SubjectBinding(resolver=resolver, model=model)

    def resolve(self, slug: str, subject_id: UUID) -> 'CommentSubject':
        binding = self._bindings.get(slug)
        if binding is None:
            raise UnknownSubjectType(f'No comment subject registered for {slug!r}')
        subject = binding.resolver(subject_id)
        if subject is None:
            raise SubjectNotFound(
                f'{slug!r} subject {subject_id!r} does not exist',
            )
        return subject

    def content_type(self, slug: str) -> 'ContentType':
        binding = self._bindings.get(slug)
        if binding is None:
            raise UnknownSubjectType(f'No comment subject registered for {slug!r}')
        # Lazy import — contenttypes isn't ready when subjects.py first
        # loads via AppConfig.ready.
        from django.contrib.contenttypes.models import ContentType

        return ContentType.objects.get_for_model(binding.model)

    def slugs(self) -> list[str]:
        return sorted(self._bindings)

    def slug_for_model(self, model_cls: 'type[Model]') -> str | None:
        for slug, binding in self._bindings.items():
            if binding.model is model_cls:
                return slug
        return None


subjects = SubjectRegistry()
