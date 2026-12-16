"""A change to the connectors a project's agents can use is pushed to the pages that list them, however it is made."""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase

from apps.sprints.services.__tests__._factories import seed_project, seed_user

from apps.connectors.services import ConnectorService, ProjectConnectors
from apps.connectors.__tests__._factories import seed_connector

PROJECT = 'apps.realtime_v2.bus.RealtimeBus.connector.publish'
WORKSPACE = 'apps.realtime_v2.bus.RealtimeBus.workspace_connector.publish'


class ConnectorEventsTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_project(seed_user())
        self.connector = seed_connector(self.project.organization)

    def test_should_tell_the_project_alone_a_connector_was_turned_on_for_it(self) -> None:
        with patch(PROJECT) as project, patch(WORKSPACE) as workspace:
            ProjectConnectors.set_enabled(self.project, self.connector, True)

        project.assert_called_once_with(self.project.pk, 'connectors_changed')
        workspace.assert_not_called()

    def test_should_tell_the_workspace_once_a_connector_was_removed(self) -> None:
        with patch(WORKSPACE) as workspace:
            ConnectorService().remove(self.connector)

        workspace.assert_called_once_with(self.project.organization_id, 'connectors_changed')
