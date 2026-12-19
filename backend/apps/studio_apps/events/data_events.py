"""`DataEvents` — one data area whose changes an app's backend can be sent."""

from __future__ import annotations

from typing import Any, ClassVar
from uuid import UUID

from django.apps import apps
from django.utils.module_loading import import_string

__all__ = ['DataEvents']


class DataEvents:
    """Which model's saves and deletes become events, what each is called, and what of the row an app is sent: the row
    as Studio's API gives it to apps, or only its id once it is deleted. Models and serializers are named, not
    imported, so nothing here loads them before Django has."""

    area: ClassVar[str]
    #: The model, as `app_label.Model`.
    sender: ClassVar[str]
    #: Its serializer in Studio's API for apps, as a dotted path.
    serializer: ClassVar[str]
    #: What `project_id_of` and the serializer reach through.
    related: ClassVar[tuple[str, ...]] = ()
    created: ClassVar[str]
    updated: ClassVar[str]
    deleted: ClassVar[str]

    def project_id_of(self, instance: Any) -> UUID | None:
        raise NotImplementedError

    def load(self, pk: Any) -> Any:
        """The row as it is now, or none once deleted."""
        return apps.get_model(self.sender).objects.select_related(*self.related).filter(pk=pk).first()

    def data_of(self, instance: Any) -> dict[str, Any]:
        return dict(import_string(self.serializer)(instance).data)
