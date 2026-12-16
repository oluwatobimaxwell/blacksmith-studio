"""A workspace's infrastructures: `/api/organizations/<org_id>/infrastructures/`."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response

from apps.deployments.errors import DeployRefused
from apps.organizations.models import Organization
from apps.deployments.services import InfrastructureAttachments

from apps.machines.errors import MachineRefused
from apps.machines.models import Infrastructure
from apps.machines.serializers import (
    InfrastructureAttachSerializer, InfrastructureCreateSerializer, InfrastructureMainSerializer, InfrastructureSerializer, MachineCommandSerializer,
    MachineNameSerializer,
)
from apps.machines.services import Infrastructures, MachineLinks, MainHandover
from apps.machines.views.machines import OrgMachines

__all__ = [
    'InfrastructureAttachView', 'InfrastructureDetailView', 'InfrastructureListView', 'InfrastructureMainView',
    'InfrastructureNodesView',
]


class _OrgInfrastructures(OrgMachines):
    def _infrastructure(self, org_id, infrastructure_id) -> Infrastructure:
        return get_object_or_404(Infrastructures.of_workspace(org_id), pk=infrastructure_id)


class InfrastructureListView(_OrgInfrastructures):
    @extend_schema(responses={200: InfrastructureSerializer(many=True)})
    def get(self, request: Request, org_id) -> Response:
        """The workspace's infrastructures, oldest first, each with its nodes and what each last said."""
        return Response(InfrastructureSerializer(Infrastructures.listed(org_id), many=True).data)

    @extend_schema(request=InfrastructureCreateSerializer, responses={201: InfrastructureSerializer})
    def post(self, request: Request, org_id) -> Response:
        """Make one, empty: servers are added to it after, and projects point their environments at it."""
        body = InfrastructureCreateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        infrastructure = Infrastructures.create(
            get_object_or_404(Organization, pk=org_id), name=body.validated_data['name'], user=request.user,
            project=self._project(org_id, body.validated_data.get('project')),
        )
        return Response(InfrastructureSerializer(self._infrastructure(org_id, infrastructure.pk)).data, status=status.HTTP_201_CREATED)


class InfrastructureDetailView(_OrgInfrastructures):
    @extend_schema(request=MachineNameSerializer, responses={200: InfrastructureSerializer})
    def patch(self, request: Request, org_id, infrastructure_id) -> Response:
        body = MachineNameSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        infrastructure = Infrastructures.rename(self._infrastructure(org_id, infrastructure_id), body.validated_data['name'])
        return Response(InfrastructureSerializer(infrastructure).data)


class InfrastructureAttachView(_OrgInfrastructures):
    @extend_schema(request=InfrastructureAttachSerializer, responses={200: InfrastructureSerializer, 400: None})
    def post(self, request: Request, org_id, infrastructure_id) -> Response:
        """Make it one project's own, or, given none, shared by the whole workspace again."""
        body = InfrastructureAttachSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            infrastructure = InfrastructureAttachments.attach(
                self._infrastructure(org_id, infrastructure_id), self._project(org_id, body.validated_data['project']),
            )
        except DeployRefused as refused:
            return Response({'detail': str(refused)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(InfrastructureSerializer(infrastructure).data)


class InfrastructureNodesView(_OrgInfrastructures):
    @extend_schema(request=MachineNameSerializer, responses={201: MachineCommandSerializer, 400: None})
    def post(self, request: Request, org_id, infrastructure_id) -> Response:
        """Add a server to it: it waits to join until the command given back is run on it, then joins its swarm."""
        body = MachineNameSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            machine, command = MachineLinks().add_node(
                self._infrastructure(org_id, infrastructure_id), user=request.user, name=body.validated_data['name'],
            )
        except MachineRefused as refused:
            return Response({'detail': str(refused)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(MachineCommandSerializer({'machine': machine, 'command': command}).data, status=status.HTTP_201_CREATED)


class InfrastructureMainView(_OrgInfrastructures):
    @extend_schema(request=InfrastructureMainSerializer, responses={202: InfrastructureSerializer, 400: None})
    def post(self, request: Request, org_id, infrastructure_id) -> Response:
        """Make another of its managers its main server: what is pinned to the main is copied there, and its addresses
        follow. It moves in the background; `handing_to` says it is under way."""
        body = InfrastructureMainSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        infrastructure = self._infrastructure(org_id, infrastructure_id)
        try:
            MainHandover.start(infrastructure, infrastructure.nodes.filter(pk=body.validated_data['machine']).first())
        except MachineRefused as refused:
            return Response({'detail': str(refused)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(InfrastructureSerializer(self._infrastructure(org_id, infrastructure_id)).data, status=status.HTTP_202_ACCEPTED)
