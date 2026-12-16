"""Mounted under `/api/organizations/`: a workspace's connectors."""

from django.urls import path

from apps.connectors.views import (
    ConnectorCatalogueAddView, ConnectorCatalogueView, ConnectorDetailView, ConnectorListView, ConnectorRefreshView,
    ConnectorSignInStartView, ConnectorToolSettingView,
)

urlpatterns = [
    path('<uuid:org_id>/connectors/', ConnectorListView.as_view(), name='organization-connectors'),
    path('<uuid:org_id>/connectors/sign-in/', ConnectorSignInStartView.as_view(), name='organization-connector-sign-in'),
    path('<uuid:org_id>/connectors/catalogue/', ConnectorCatalogueView.as_view(), name='organization-connector-catalogue'),
    path('<uuid:org_id>/connectors/catalogue/<slug:key>/', ConnectorCatalogueAddView.as_view(), name='organization-connector-catalogue-add'),
    path('<uuid:org_id>/connectors/<uuid:connector_id>/', ConnectorDetailView.as_view(), name='organization-connector'),
    path('<uuid:org_id>/connectors/<uuid:connector_id>/refresh/', ConnectorRefreshView.as_view(), name='organization-connector-refresh'),
    path('<uuid:org_id>/connectors/<uuid:connector_id>/tools/', ConnectorToolSettingView.as_view(), name='organization-connector-tools'),
]
