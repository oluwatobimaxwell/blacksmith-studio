"""A workspace's infrastructures and their machines, mounted under `/api/organizations/` beside its other admin
routes."""

from django.urls import path

from apps.machines.views import (
    InfrastructureAttachView, InfrastructureDetailView, InfrastructureListView, InfrastructureMainView,
    InfrastructureNodesView, MachineCommandView, MachineDetailView, MachineDiskCleanView, MachineDiskSurveyView, MachineDiskView,
    MachineListView, MachineMetricsView, MachineUpdateView,
)

urlpatterns = [
    path('<uuid:org_id>/infrastructures/', InfrastructureListView.as_view(), name='organization-infrastructures'),
    path('<uuid:org_id>/infrastructures/<uuid:infrastructure_id>/', InfrastructureDetailView.as_view(), name='organization-infrastructure'),
    path('<uuid:org_id>/infrastructures/<uuid:infrastructure_id>/attach/', InfrastructureAttachView.as_view(), name='organization-infrastructure-attach'),
    path('<uuid:org_id>/infrastructures/<uuid:infrastructure_id>/nodes/', InfrastructureNodesView.as_view(), name='organization-infrastructure-nodes'),
    path('<uuid:org_id>/infrastructures/<uuid:infrastructure_id>/main/', InfrastructureMainView.as_view(), name='organization-infrastructure-main'),
    path('<uuid:org_id>/machines/', MachineListView.as_view(), name='organization-machines'),
    path('<uuid:org_id>/machines/<uuid:machine_id>/', MachineDetailView.as_view(), name='organization-machine'),
    path('<uuid:org_id>/machines/<uuid:machine_id>/command/', MachineCommandView.as_view(), name='organization-machine-command'),
    path('<uuid:org_id>/machines/<uuid:machine_id>/update/', MachineUpdateView.as_view(), name='organization-machine-update'),
    path('<uuid:org_id>/machines/<uuid:machine_id>/metrics/', MachineMetricsView.as_view(), name='organization-machine-metrics'),
    path('<uuid:org_id>/machines/<uuid:machine_id>/disk/', MachineDiskView.as_view(), name='organization-machine-disk'),
    path('<uuid:org_id>/machines/<uuid:machine_id>/disk/survey/', MachineDiskSurveyView.as_view(), name='organization-machine-disk-survey'),
    path('<uuid:org_id>/machines/<uuid:machine_id>/disk/clean/', MachineDiskCleanView.as_view(), name='organization-machine-disk-clean'),
]
