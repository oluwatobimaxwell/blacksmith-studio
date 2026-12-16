"""A workspace's machines: `/api/organizations/<org_id>/machines/`."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.models import Organization
from apps.organizations.permissions import CanManageMachinesPermission

from apps.machines.enums import MachineState
from apps.machines.errors import MachineRefused
from apps.machines.models import Machine
from apps.projects.models import Project

from apps.machines.serializers import (
    MachineCommandSerializer, MachineDiskCleanSerializer, MachineDiskSerializer, MachineLinkSerializer, MachineMetricsQuerySerializer,
    MachineMetricsSerializer, MachineNameSerializer, MachineSerializer,
)
from apps.machines.services import AgentUpdates, MachineDisk, MachineLinks, MachineSamples

__all__ = ['MachineCommandView', 'MachineDiskCleanView', 'MachineDiskSurveyView', 'MachineDiskView', 'OrgMachines', 'MachineDetailView', 'MachineListView', 'MachineMetricsView', 'MachineUpdateView']


class OrgMachines(APIView):
    permission_classes = [IsAuthenticated, CanManageMachinesPermission]

    def _machine(self, org_id, machine_id) -> Machine:
        return get_object_or_404(Machine.objects.select_related('infrastructure__project'), pk=machine_id, organization_id=org_id)

    @staticmethod
    def _project(org_id, project_id) -> Project | None:
        """One of the workspace's projects, by its id; none for none."""
        return get_object_or_404(Project, pk=project_id, organization_id=org_id) if project_id else None


class MachineListView(OrgMachines):
    @extend_schema(responses={200: MachineSerializer(many=True)})
    def get(self, request: Request, org_id) -> Response:
        """The workspace's machines, oldest first, with what each last said."""
        machines = Machine.objects.filter(organization_id=org_id).select_related('infrastructure__project')
        return Response(MachineSerializer(machines, many=True).data)

    @extend_schema(request=MachineLinkSerializer, responses={201: MachineCommandSerializer})
    def post(self, request: Request, org_id) -> Response:
        """Link a machine: it waits to join until the command given back is run on it. Linked for a project, it is
        that project's own."""
        body = MachineLinkSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        organization = get_object_or_404(Organization, pk=org_id)
        project = self._project(org_id, body.validated_data.get('project'))
        machine, command = MachineLinks().link(organization=organization, user=request.user, name=body.validated_data['name'], project=project)
        return Response(MachineCommandSerializer({'machine': machine, 'command': command}).data, status=status.HTTP_201_CREATED)


class MachineDetailView(OrgMachines):
    @extend_schema(request=MachineNameSerializer, responses={200: MachineSerializer})
    def patch(self, request: Request, org_id, machine_id) -> Response:
        body = MachineNameSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        machine = MachineLinks.rename(self._machine(org_id, machine_id), body.validated_data['name'])
        return Response(MachineSerializer(machine).data)

    @extend_schema(responses={202: None, 204: None, 400: None})
    def delete(self, request: Request, org_id, machine_id) -> Response:
        """Remove it: its agent takes itself off the server. The main server of several is handed over to another
        manager first, and removed once it is: 202 until then."""
        try:
            removed = MachineLinks.remove(self._machine(org_id, machine_id))
        except MachineRefused as refused:
            return Response({'detail': str(refused)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_204_NO_CONTENT if removed else status.HTTP_202_ACCEPTED)


class MachineCommandView(OrgMachines):
    @extend_schema(request=None, responses={200: MachineCommandSerializer})
    def post(self, request: Request, org_id, machine_id) -> Response:
        """A fresh command for a machine that has not joined yet; the one before stops working."""
        machine = self._machine(org_id, machine_id)
        if machine.state != MachineState.WAITING:
            return Response({'detail': 'This machine has joined already.'}, status=status.HTTP_400_BAD_REQUEST)
        command = MachineLinks().command(machine)
        return Response(MachineCommandSerializer({'machine': machine, 'command': command}).data)


class MachineUpdateView(OrgMachines):
    @extend_schema(request=None, responses={202: None, 400: None})
    def post(self, request: Request, org_id, machine_id) -> Response:
        """Update its agent now: it replaces itself with the latest between deploys, or this says why it cannot."""
        problem = AgentUpdates.request(self._machine(org_id, machine_id))
        if problem:
            return Response({'detail': problem}, status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_202_ACCEPTED)


class MachineMetricsView(OrgMachines):
    @extend_schema(parameters=[MachineMetricsQuerySerializer], responses={200: MachineMetricsSerializer})
    def get(self, request: Request, org_id, machine_id) -> Response:
        """How busy it has been across the last hour, day or week."""
        query = MachineMetricsQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        span = query.validated_data['span']
        points = MachineSamples.graph(self._machine(org_id, machine_id), span)
        return Response(MachineMetricsSerializer({'span': span, 'points': points}).data)


class MachineDiskView(OrgMachines):
    @extend_schema(responses={200: MachineDiskSerializer})
    def get(self, request: Request, org_id, machine_id) -> Response:
        """Its disk as last surveyed, what the runner is doing about it now, and the last cleanup's result."""
        return Response(MachineDiskSerializer(MachineDisk.state(self._machine(org_id, machine_id))).data)


class MachineDiskSurveyView(OrgMachines):
    @extend_schema(request=None, responses={202: MachineDiskSerializer, 400: None})
    def post(self, request: Request, org_id, machine_id) -> Response:
        """Read what Docker takes up on it now; the survey arrives pushed, and on this record."""
        try:
            disk = MachineDisk.survey(self._machine(org_id, machine_id))
        except MachineRefused as refused:
            return Response({'detail': str(refused)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(MachineDiskSerializer(disk).data, status=status.HTTP_202_ACCEPTED)


class MachineDiskCleanView(OrgMachines):
    @extend_schema(request=MachineDiskCleanSerializer, responses={202: MachineDiskSerializer, 400: None})
    def post(self, request: Request, org_id, machine_id) -> Response:
        """Free what was chosen: unused images, build cache, stopped containers, and the unused volumes named from its
        latest survey. Removed volumes cannot be had back."""
        body = MachineDiskCleanSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            disk = MachineDisk.clean(self._machine(org_id, machine_id), **body.validated_data)
        except MachineRefused as refused:
            return Response({'detail': str(refused)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(MachineDiskSerializer(disk).data, status=status.HTTP_202_ACCEPTED)
