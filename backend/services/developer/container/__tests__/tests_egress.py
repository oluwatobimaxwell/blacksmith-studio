from django.test import SimpleTestCase

from services.developer.container.egress import EgressProxy


class EgressProxyTests(SimpleTestCase):
    def test_should_route_through_the_proxy_but_reach_the_gate_directly(self) -> None:
        env = EgressProxy.env(proxy='http://egress:8888', direct='backend')

        self.assertEqual((env['HTTPS_PROXY'], env['http_proxy']), ('http://egress:8888', 'http://egress:8888'))
        self.assertEqual(env['no_proxy'], 'backend')

    def test_should_add_nothing_without_a_proxy(self) -> None:
        self.assertEqual(EgressProxy.env(proxy='', direct='backend'), {})
