from unittest.mock import patch

from django.db.utils import OperationalError
from django.test import TestCase


class HealthTests(TestCase):
    def test_should_answer_ok_while_the_database_is_reachable(self) -> None:
        response = self.client.get('/health/')

        self.assertEqual((response.status_code, response.json()), (200, {'ok': True}))

    def test_should_answer_unavailable_when_the_database_is_not(self) -> None:
        with patch('config.health.connection.cursor', side_effect=OperationalError('gone')):
            response = self.client.get('/health/')

        self.assertEqual((response.status_code, response.json()), (503, {'ok': False}))
