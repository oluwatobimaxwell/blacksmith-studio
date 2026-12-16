"""A sandbox's CLI reaches the model through the gate, with its run's grant."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

GATE = {'url': 'http://backend:8000/model-gate', 'token': 'grant-t'}


class ModelEndpointTests(SimpleTestCase):
    def test_should_read_an_endpoint_from_a_runs_payload(self) -> None:
        from services.claude_code.server.model_endpoint import ModelEndpoint

        self.assertEqual(ModelEndpoint.parse(GATE), ModelEndpoint(url=GATE['url'], token='grant-t'))

    def test_should_refuse_anything_that_is_not_one(self) -> None:
        from services.claude_code.server.model_endpoint import ModelEndpoint

        for value in ('http://x', {'url': 'file:///etc', 'token': 't'}, {'url': GATE['url'], 'token': ''}):
            self.assertIsNone(ModelEndpoint.parse(value), value)


class CliEnvTests(SimpleTestCase):
    def test_should_point_a_sandboxs_cli_at_the_gate_with_its_grant(self) -> None:
        from services.claude_code.server.config import config
        from services.claude_code.server.model_endpoint import ModelEndpoint

        with mock.patch.object(config, 'auth_token', 'sk-real'):
            env = config.cli_env(model=ModelEndpoint.parse(GATE))

        self.assertEqual((env['ANTHROPIC_BASE_URL'], env['ANTHROPIC_AUTH_TOKEN']), (GATE['url'], 'grant-t'))
        self.assertNotIn('sk-real', env.values())

    def test_should_keep_the_shared_sidecars_own_credential(self) -> None:
        from services.claude_code.server.config import config

        with mock.patch.object(config, 'auth_token', 'sk-real'):
            env = config.cli_env()

        self.assertEqual(env['ANTHROPIC_AUTH_TOKEN'], 'sk-real')
        self.assertEqual(env['ANTHROPIC_BASE_URL'], config.BASE_URL)
