"""Announcing changes to connectors, however they are made: their open lists read again."""

from __future__ import annotations

from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from apps.connectors.models import Connector, ConnectorAccount, ProjectConnector


@receiver(post_save, sender=Connector, dispatch_uid='connectors.connector_saved')
@receiver(post_delete, sender=Connector, dispatch_uid='connectors.connector_deleted')
def _announce_connector(sender, instance: Connector, **kwargs) -> None:
    """Added, changed or removed: on the workspace's channel, which each of its projects' pages listens on."""
    from apps.realtime_v2.bus import RealtimeBus

    RealtimeBus.workspace_connector.publish(instance.organization_id, 'connectors_changed')


@receiver(post_save, sender=ConnectorAccount, dispatch_uid='connectors.account_saved')
@receiver(post_delete, sender=ConnectorAccount, dispatch_uid='connectors.account_deleted')
def _announce_account(sender, instance: ConnectorAccount, **kwargs) -> None:
    """Signed in or out, including a sign-in dropped once it could not be refreshed."""
    from apps.realtime_v2.bus import RealtimeBus

    organization_id = Connector.objects.filter(pk=instance.connector_id).values_list('organization_id', flat=True).first()
    if organization_id:
        RealtimeBus.workspace_connector.publish(organization_id, 'connectors_changed')


@receiver(post_save, sender=ProjectConnector, dispatch_uid='connectors.link_saved')
@receiver(post_delete, sender=ProjectConnector, dispatch_uid='connectors.link_deleted')
def _announce_link(sender, instance: ProjectConnector, **kwargs) -> None:
    """Turned on or off for one project: on that project's channel alone."""
    from apps.realtime_v2.bus import RealtimeBus

    RealtimeBus.connector.publish(instance.project_id, 'connectors_changed')
