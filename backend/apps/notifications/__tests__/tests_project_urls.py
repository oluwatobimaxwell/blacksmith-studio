"""Every link into a project opens in the app that project lives in.

Two apps: a team workspace's project belongs to the team app, every
other to the main app. The choice is the workspace kind's
(`OrganizationKind.app`), made once by `ProjectUrls`.
"""

from __future__ import annotations

import uuid
from types import SimpleNamespace

from django.test import SimpleTestCase, TestCase, override_settings

from apps.notifications.utils.project_urls import ProjectUrls

APP = 'https://app.example.dev'
TEAM = 'https://team.example.dev'


def _stub(*, kind: str, org='w1', id='p1'):
    return SimpleNamespace(
        id=id, organization_id=org, organization=SimpleNamespace(pk=org, name='Acme', kind=kind),
    )


@override_settings(FRONTEND_URL=APP, TEAM_APP_URL=TEAM, INSTANCE_APPS='')
class WhichAppTests(SimpleTestCase):
    def test_should_open_a_team_project_in_the_team_app(self) -> None:
        urls = ProjectUrls(_stub(kind='team'))

        self.assertEqual(urls.sprint('s1'), f'{TEAM}/w1/projects/p1/sprints/s1')

    def test_should_open_every_other_kinds_project_in_the_main_app(self) -> None:
        for kind in ('personal', 'school', 'hiring'):
            with self.subTest(kind=kind):
                urls = ProjectUrls(_stub(kind=kind))

                self.assertEqual(urls.sprint('s1'), f'{APP}/w1/projects/p1/sprints/s1')

    def test_should_send_every_link_to_the_same_app(self) -> None:
        urls = ProjectUrls(_stub(kind='team'))

        for url in (
            urls.home(), urls.sprint('s1'), urls.task('s1', 't1'),
            urls.documents(), urls.document('d1'), urls.growth(),
            urls.pending_signals(), urls.teammate('adaeze'),
            urls.meeting('c1'), urls.meeting_live('c1'),
            urls.conversation('c1'), urls.call('c1'),
        ):
            with self.subTest(url=url):
                self.assertTrue(url.startswith(f'{TEAM}/'))

    @override_settings(TEAM_APP_URL='')
    def test_should_fall_back_when_no_team_app_is_configured(self) -> None:
        urls = ProjectUrls(_stub(kind='team'))

        self.assertEqual(urls.home(), f'{APP}/w1/projects/p1/')

    def test_should_open_the_main_app_without_a_project(self) -> None:
        urls = ProjectUrls(None)

        self.assertEqual(urls.sprint('s1'), APP)
        self.assertEqual(urls.app, APP)


@override_settings(FRONTEND_URL=APP, TEAM_APP_URL=TEAM, INSTANCE_APPS='')
class PathTests(SimpleTestCase):
    def setUp(self) -> None:
        self.urls = ProjectUrls(_stub(kind='personal'))

    def test_should_build_each_page_under_the_workspace_and_project(self) -> None:
        base = f'{APP}/w1/projects/p1'
        self.assertEqual(self.urls.home(), f'{base}/')
        self.assertEqual(self.urls.task('s1', 't1'), f'{base}/sprints/s1/tasks/t1')
        self.assertEqual(self.urls.documents(), f'{base}/docs')
        self.assertEqual(self.urls.document('d1'), f'{base}/docs/d1')
        self.assertEqual(self.urls.growth(), f'{base}/growth')
        self.assertEqual(self.urls.pending_signals(), f'{base}/growth')
        self.assertEqual(self.urls.teammate('adaeze'), f'{base}/team/adaeze')
        self.assertEqual(self.urls.meeting('c1'), f'{base}/meetings/c1')
        self.assertEqual(self.urls.meeting_live('c1'), f'{base}/meetings/c1/live')

    def test_should_keep_the_legacy_routes_on_their_shape(self) -> None:
        self.assertEqual(self.urls.conversation('c1'), f'{APP}/p1/conversations/c1')
        self.assertEqual(self.urls.call('c1'), f'{APP}/p1/calls/c1')

    def test_should_drop_a_missing_id_rather_than_leave_a_double_slash(self) -> None:
        """`{host}//projects/…` is protocol-relative: the browser reads
        `projects` as the host and the link dies."""
        urls = ProjectUrls(_stub(kind='personal', org=''))

        url = urls.task('s1', 't1')

        self.assertEqual(url, f'{APP}/projects/p1/sprints/s1/tasks/t1')
        self.assertEqual(url.count('//'), 1)


def _project(kind: str):
    from apps.organizations.__tests__.factories import make_academy, make_user
    from apps.projects.models import Project
    from apps.projects.models.project import Archetype, SetupPath, Specialization

    tag = uuid.uuid4().hex[:6]
    user = make_user(email=f'{kind}-{tag}@example.com')
    org = make_academy(owner=user, slug=f'{kind}-{tag}', kind=kind)
    return Project.objects.create(
        user=user, organization=org, name='Lendkit',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )


@override_settings(FRONTEND_URL=APP, TEAM_APP_URL=TEAM, INSTANCE_APPS='')
class LoadingTests(TestCase):
    def test_should_load_the_project_by_id(self) -> None:
        project = _project('team')

        urls = ProjectUrls.for_id(str(project.id))

        self.assertEqual(
            urls.home(), f'{TEAM}/{project.organization_id}/projects/{project.id}/',
        )

    def test_should_load_every_link_with_one_query(self) -> None:
        project = _project('team')

        with self.assertNumQueries(1):
            urls = ProjectUrls.for_id(str(project.id))
            urls.sprint('s1')
            urls.task('s1', 't1')
            urls.growth()

    def test_should_prefer_a_project_already_loaded(self) -> None:
        project = _project('personal')

        with self.assertNumQueries(0):
            urls = ProjectUrls.for_context({'project_id': 'ignored'}, project)

        self.assertTrue(urls.home().startswith(f'{APP}/'))

    def test_should_fall_back_to_the_contexts_project(self) -> None:
        project = _project('team')

        urls = ProjectUrls.for_context({'project_id': str(project.id)})

        self.assertTrue(urls.home().startswith(f'{TEAM}/'))

    def test_should_open_a_hiring_project_in_the_main_app(self) -> None:
        """A hiring project is professional, and still not the team's."""
        project = _project('hiring')

        urls = ProjectUrls.for_id(str(project.id))

        self.assertTrue(urls.home().startswith(f'{APP}/'))

    def test_should_read_a_placeholder_id_as_no_project_without_a_query(self) -> None:
        with self.assertNumQueries(0):
            urls = ProjectUrls.for_id('p1')

        self.assertIsNone(urls.project)

    def test_should_read_a_missing_project_as_the_main_app(self) -> None:
        urls = ProjectUrls.for_id(str(uuid.uuid4()))

        self.assertEqual(urls.home(), APP)
