"""What the preview host refuses before anything reaches the daemon."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from services.preview_host.server.api import BuildRequest, RequestHostname
from services.preview_host.server.config import config
from services.preview_host.server.errors import HostError
from services.preview_host.server.releases import ServiceSpec


class HostnameTests(SimpleTestCase):
    @mock.patch.object(config, 'domain', 'preview.test')
    def test_should_own_only_hostnames_under_its_domain(self) -> None:
        self.assertTrue(config.owns_hostname('shop-1a2b.preview.test'))
        self.assertTrue(config.owns_hostname('shop-1a2b.preview.test:443'))
        self.assertFalse(config.owns_hostname('preview.test.evil.com'))
        self.assertFalse(config.owns_hostname('api.blacksmithexp.dev'))

    @mock.patch.object(config, 'domain', 'preview.test')
    def test_should_leave_a_deeper_name_under_its_domain_to_the_api(self) -> None:
        self.assertFalse(config.owns_hostname('api.node.preview.test'))
        self.assertFalse(config.owns_hostname('api.node.preview.test:443'))

    @mock.patch.object(config, 'domain', '')
    def test_should_own_nothing_without_a_domain(self) -> None:
        self.assertFalse(config.owns_hostname('shop.preview.test'))


class ServiceSpecTests(SimpleTestCase):
    def test_should_refuse_a_name_that_is_not_plainly_one(self) -> None:
        with self.assertRaises(HostError):
            ServiceSpec.parse({'name': 'web;rm', 'target': 'web', 'port': 80})

    def test_should_refuse_a_port_out_of_range(self) -> None:
        with self.assertRaises(HostError):
            ServiceSpec.parse({'name': 'web', 'target': 'web', 'port': 70000})

    def test_should_default_to_the_whole_host(self) -> None:
        spec = ServiceSpec.parse({'name': 'web', 'target': 'web', 'port': 8080})

        self.assertEqual(spec.paths, ['/'])


@mock.patch.object(config, 'domain', 'preview.test')
class RequestHostnameTests(SimpleTestCase):
    def test_should_accept_one_label_under_the_domain(self) -> None:
        self.assertEqual(RequestHostname.parse({'hostname': 'Shop-1a2b.preview.test'}), 'shop-1a2b.preview.test')

    def test_should_refuse_a_nested_name(self) -> None:
        with self.assertRaises(HostError):
            RequestHostname.parse({'hostname': 'a.b.preview.test'})


class BuildRequestTests(SimpleTestCase):
    def test_should_refuse_a_target_that_is_not_plainly_one(self) -> None:
        with self.assertRaises(HostError):
            BuildRequest.parse('r1', {'release': 'x1', 'targets': ['api && rm']})

    def test_should_carry_the_files_and_args_as_strings(self) -> None:
        job = BuildRequest.parse('r1', {
            'release': 'x1', 'targets': ['api'], 'files': {'.preview/Dockerfile': 'FROM x'},
            'build_args': {'VITE_API_URL': 'https://a.preview.test'},
        })

        self.assertEqual((job.ref, job.targets, job.dockerfile), ('r1', ['api'], 'Dockerfile'))
        self.assertEqual(job.build_args, {'VITE_API_URL': 'https://a.preview.test'})
