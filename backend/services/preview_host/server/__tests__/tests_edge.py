"""The labels the preview host hands the edge, and how it rejoins networks."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from services.preview_host.server.config import config
from services.preview_host.server.edge import Edge
from services.preview_host.server.naming import Names


class EdgeTests(SimpleTestCase):
    def test_should_route_the_whole_host_to_a_root_service(self) -> None:
        self.assertEqual(Edge.rule('a.preview.test', ['/']), 'Host(`a.preview.test`)')

    def test_should_route_only_its_paths_to_a_prefixed_service(self) -> None:
        self.assertEqual(
            Edge.rule('a.preview.test', ['/api', '/admin']),
            'Host(`a.preview.test`) && (PathPrefix(`/api`) || PathPrefix(`/admin`))',
        )

    @mock.patch.object(config, 'domain', 'preview.test')
    @mock.patch.object(config, 'cert_resolver', 'le')
    def test_should_ask_for_the_wildcard_certificate(self) -> None:
        labels = Edge(mock.Mock()).labels(Names('r1'), hostname='a.preview.test', service='web', port=8080, paths=['/'])

        self.assertEqual(labels['traefik.docker.network'], 'pv-r1')
        self.assertEqual(labels['traefik.http.routers.pv-r1-web.tls.domains[0].sans'], '*.preview.test')
        self.assertEqual(labels['traefik.http.services.pv-r1-web.loadbalancer.server.port'], '8080')

    @mock.patch.object(config, 'cert_resolver', '')
    def test_should_serve_plain_http_without_a_resolver(self) -> None:
        labels = Edge(mock.Mock()).labels(Names('r1'), hostname='a.preview.test', service='web', port=8080, paths=['/'])

        self.assertNotIn('traefik.http.routers.pv-r1-web.tls', labels)


    @mock.patch.object(config, 'edge_middlewares', 'preview-retry@docker')
    def test_should_attach_the_edge_middlewares_to_every_router(self) -> None:
        labels = Edge(mock.Mock()).labels(Names('r1'), hostname='a.preview.test', service='api', port=8000, paths=['/api'])

        self.assertEqual(labels['traefik.http.routers.pv-r1-api.middlewares'], 'preview-retry@docker')

    @mock.patch.object(config, 'edge_container', 'preview-edge')
    def test_should_rejoin_every_environment_network(self) -> None:
        joined = mock.Mock(attrs={'Containers': {'x': {'Name': 'preview-edge'}}})
        missing = mock.Mock(attrs={'Containers': {}})
        client = mock.Mock()
        client.networks.list.return_value = [joined, missing]

        Edge(client).attach_all()

        joined.connect.assert_not_called()
        missing.connect.assert_called_once_with('preview-edge')
