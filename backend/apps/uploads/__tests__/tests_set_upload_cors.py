"""Setting the bucket's CORS for direct uploads, without touching other rules."""

from __future__ import annotations

from io import StringIO
from unittest.mock import MagicMock, patch

from django.core.management import call_command
from django.test import SimpleTestCase, override_settings

OTHER = {'ID': 'someone-elses', 'AllowedMethods': ['GET'], 'AllowedOrigins': ['*']}


@override_settings(AWS_STORAGE_BUCKET_NAME='b', CORS_ALLOWED_ORIGINS=['https://app.test'])
class SetUploadCorsTests(SimpleTestCase):
    def _run(self, existing: list[dict]) -> MagicMock:
        client = MagicMock()
        client.get_bucket_cors.return_value = {'CORSRules': existing}
        storage = MagicMock(bucket_name='b')
        storage.connection.meta.client = client
        with patch('apps.uploads.management.commands.set_upload_cors.default_storage', storage):
            call_command('set_upload_cors', stdout=StringIO())
        return client

    def test_should_let_the_apps_origins_put_and_nothing_else(self) -> None:
        client = self._run([])

        [rule] = client.put_bucket_cors.call_args.kwargs['CORSConfiguration']['CORSRules']
        self.assertEqual(
            (rule['AllowedMethods'], rule['AllowedOrigins'], rule['AllowedHeaders']),
            (['PUT', 'GET'], ['https://app.test'], ['Content-Type']),
        )

    def test_should_keep_other_rules_and_replace_its_own(self) -> None:
        client = self._run([OTHER, {'ID': 'direct-uploads', 'AllowedOrigins': ['https://old.test']}])

        rules = client.put_bucket_cors.call_args.kwargs['CORSConfiguration']['CORSRules']
        self.assertEqual([rule['ID'] for rule in rules], ['someone-elses', 'direct-uploads'])
        self.assertEqual(rules[1]['AllowedOrigins'], ['https://app.test'])
