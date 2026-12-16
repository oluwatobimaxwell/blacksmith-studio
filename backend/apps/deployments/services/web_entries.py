"""`WebEntries` — the web services an environment serves, each at its part of the address: the first at the
environment's own, each other with its name added."""

from __future__ import annotations

from typing import Iterable

from apps.deployments.web_entry import WebEntry
from apps.deployments.services.environment_labels import EnvironmentLabels

__all__ = ['WebEntries']


class WebEntries:
    @staticmethod
    def of(label: str, web_services: Iterable[dict]) -> list[WebEntry]:
        """`web_services` as Settings name them, `[{'service', 'port'}]`, for the environment labelled `label`."""
        return [
            WebEntry(each['service'], each['port'], EnvironmentLabels.for_service(label, each['service'], is_first=index == 0))
            for index, each in enumerate(web_services)
        ]
