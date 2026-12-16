"""Whether a kept sandbox runs an older image than its role's current one."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase


def _container(image_id: str, *, role: str = '', started_from: str = '') -> mock.Mock:
    from services.launcher.server.config import config

    labels = {config.OWNER_LABEL: config.OWNER_VALUE, **({config.ROLE_LABEL: role} if role else {})}
    return mock.Mock(labels=labels, attrs={'Image': image_id, 'Config': {'Image': started_from}})


def _freshness(current: dict[str, str]):
    from services.launcher.server.image_freshness import ImageFreshness

    client = mock.Mock()

    def get(reference: str):
        if reference not in current:
            raise LookupError(reference)
        return mock.Mock(id=current[reference])

    client.images.get.side_effect = get
    return ImageFreshness(client), client


class ImageFreshnessTests(SimpleTestCase):
    def setUp(self) -> None:
        from services.launcher.server import config as config_module

        images = mock.patch.dict(config_module.IMAGES, {'agent': 'ghcr.io/acme/agent:new', 'scanner': 'scanner:1'})
        images.start()
        self.addCleanup(images.stop)

    def test_should_say_a_container_on_its_roles_current_image_is_current(self) -> None:
        freshness, _ = _freshness({'ghcr.io/acme/agent:new': 'sha256:new'})

        self.assertFalse(freshness.is_outdated(_container('sha256:new', role='agent')))

    def test_should_say_a_container_on_an_older_build_of_its_image_is_outdated(self) -> None:
        freshness, _ = _freshness({'ghcr.io/acme/agent:new': 'sha256:new'})

        self.assertTrue(freshness.is_outdated(_container('sha256:old', role='agent')))

    def test_should_count_a_current_image_not_pulled_yet_as_newer(self) -> None:
        freshness, _ = _freshness({})

        self.assertTrue(freshness.is_outdated(_container('sha256:old', role='agent')))

    def test_should_match_an_unlabelled_container_by_its_images_repository(self) -> None:
        """Started before the role label: a deploy's new tag of the same repository is still newer."""
        freshness, _ = _freshness({'ghcr.io/acme/agent:new': 'sha256:new'})

        self.assertTrue(freshness.is_outdated(_container('sha256:old', started_from='ghcr.io/acme/agent:old')))

    def test_should_leave_a_container_of_no_known_image_alone(self) -> None:
        freshness, _ = _freshness({})

        self.assertFalse(freshness.is_outdated(_container('sha256:x', started_from='someone/else:1')))

    def test_should_read_each_current_image_once_a_listing(self) -> None:
        freshness, client = _freshness({'ghcr.io/acme/agent:new': 'sha256:new'})

        for _ in range(3):
            freshness.is_outdated(_container('sha256:new', role='agent'))

        self.assertEqual(client.images.get.call_count, 1)


class RepositoryTests(SimpleTestCase):
    def test_should_take_the_tag_off_but_keep_a_registrys_port(self) -> None:
        from services.launcher.server.config import Config

        self.assertEqual(Config._repository('ghcr.io/acme/agent:abc123'), 'ghcr.io/acme/agent')
        self.assertEqual(Config._repository('localhost:5000/agent'), 'localhost:5000/agent')
        self.assertEqual(Config._repository('blacksmith-experience-claude-code'), 'blacksmith-experience-claude-code')
        self.assertEqual(Config._repository('agent@sha256:abc'), 'agent')
