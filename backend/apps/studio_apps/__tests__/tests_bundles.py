"""What an uploaded bundle and its manifest must be before Studio takes them."""

from __future__ import annotations

import io
import zipfile

from django.test import SimpleTestCase

from apps.studio_apps.bundles import BundleReader
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests import ManifestReader
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest

FILES = {'ui/index.html': b'<h1>Roadmap</h1>'}
SERVER = {'runtime': 'node22', 'entry': 'server/index.js'}
WITH_ITEMS = {**FILES, 'server/index.js': b'', 'skills/plan-quarter.md': b'# Plan'}


class BundleReaderTests(SimpleTestCase):
    def test_should_unpack_the_manifest_and_every_file(self) -> None:
        bundle = BundleReader().read(bundle_zip(files={'ui/index.html': 'hi', 'server/index.js': 'run()'}))

        self.assertEqual(bundle.manifest['id'], 'acme.roadmap')
        self.assertEqual(bundle.files, {'ui/index.html': b'hi', 'server/index.js': b'run()'})

    def test_should_refuse_what_is_not_a_zip(self) -> None:
        with self.assertRaisesMessage(AppRefused, 'The bundle is not a .zip file.'):
            BundleReader().read(b'not a zip')

    def test_should_refuse_a_file_that_cannot_be_unpacked(self) -> None:
        broken = bundle_zip().replace(b'<h1>Roadmap</h1>', b'<h1>Roadmaq</h1>')

        with self.assertRaisesMessage(AppRefused, 'could not be unpacked'):
            BundleReader().read(broken)

    def test_should_outline_a_bundle_by_its_manifest_and_file_names_alone(self) -> None:
        broken = bundle_zip().replace(b'<h1>Roadmap</h1>', b'<h1>Roadmaq</h1>')

        outline = BundleReader().outline(broken)

        self.assertEqual((outline.manifest['id'], outline.paths), ('acme.roadmap', frozenset({'ui/index.html'})))

    def test_should_refuse_to_outline_a_file_that_points_outside_the_bundle(self) -> None:
        with self.assertRaisesMessage(AppRefused, 'points outside it'):
            BundleReader().outline(bundle_zip(files={'../escape.html': 'x'}))

    def test_should_refuse_a_bundle_without_a_manifest(self) -> None:
        with self.assertRaisesMessage(AppRefused, 'The bundle has no manifest.json at its top.'):
            BundleReader().read(bundle_zip(raw_manifest=False))

    def test_should_refuse_a_file_that_points_outside_the_bundle(self) -> None:
        for name in ('../escape.html', '/etc/passwd', 'ui/../../x', 'ui\\x.html'):
            with self.subTest(name=name), self.assertRaisesMessage(AppRefused, 'which points outside it'):
                BundleReader().read(bundle_zip(files={name: 'x'}))

    def test_should_refuse_a_link(self) -> None:
        out = io.BytesIO()
        with zipfile.ZipFile(out, 'w') as archive:
            archive.writestr('manifest.json', '{}')
            link = zipfile.ZipInfo('ui/secret')
            link.external_attr = 0o120777 << 16
            archive.writestr(link, '/etc/passwd')

        with self.assertRaisesMessage(AppRefused, 'The bundle has a link, ui/secret.'):
            BundleReader().read(out.getvalue())


class ManifestReaderTests(SimpleTestCase):
    def test_should_read_what_studio_needs(self) -> None:
        read = ManifestReader().read(manifest(), FILES)

        self.assertEqual((read.id, read.version, read.name), ('acme.roadmap', '1.0.0', 'Roadmap'))
        self.assertEqual(
            (read.tab.ui, read.connect, read.shows_in), ('ui/index.html', ('api.acme.dev',), ('chat', 'session'))
        )

    def test_should_keep_studio_ids_for_built_in_apps(self) -> None:
        with self.assertRaisesMessage(AppRefused, '"id" must be your name'):
            ManifestReader().read(manifest(id='studio.roadmap'), FILES)

    def test_should_read_how_an_app_presents_itself(self) -> None:
        files = {**FILES, 'ui/logo.svg': b'<svg/>'}
        raw = manifest(author={'name': 'Acme Tools'}, logo='ui/logo.svg', description='Plans.', category='Planning')

        profile = ManifestReader().read(raw, files).profile

        self.assertEqual(
            (profile.author_name, profile.logo, profile.description), ('Acme Tools', 'ui/logo.svg', 'Plans.')
        )
        self.assertEqual((profile.category, profile.screenshots, profile.website), ('Planning', (), ''))

    def test_should_say_what_to_fix_in_how_an_app_presents_itself(self) -> None:
        cases = {
            '"author" needs a "name"': manifest(author={'url': 'https://acme.dev'}),
            '"logo" must name an image in the bundle under ui/': manifest(logo='logo.png'),
            'The bundle has no ui/logo.png, which "logo" names': manifest(logo='ui/logo.png'),
            '"screenshots" must list at most 6': manifest(screenshots=[{'path': 'ui/index.html'}] * 7),
            '"links" may name only': manifest(links={'twitter': 'https://x.com'}),
            '"links.support" must be an https:// address': manifest(links={'support': 'http://acme.dev'}),
            '"description" must be text of at most 4000': manifest(description='x' * 4001),
        }
        for said, raw in cases.items():
            with self.subTest(said=said), self.assertRaisesMessage(AppRefused, said):
                ManifestReader().read(raw, FILES)

    def test_should_read_the_tools_and_skills_an_app_adds(self) -> None:
        adds = {
            'tab': {'ui': 'ui/index.html'},
            'tools': [
                {'name': 'create_roadmap', 'description': 'Makes a roadmap. '},
                {'name': 'move_ticket', 'description': 'Moves a ticket.', 'callers': ['screen']},
            ],
            'skills': [{'name': 'plan-quarter', 'description': 'Plans a quarter.', 'file': 'skills/plan-quarter.md'}],
        }

        read = ManifestReader().read(manifest(adds=adds, server=SERVER), WITH_ITEMS)

        self.assertEqual(
            [(item.name, item.description, item.callers) for item in read.tools],
            [('create_roadmap', 'Makes a roadmap.', ('agent',)), ('move_ticket', 'Moves a ticket.', ('screen',))],
        )
        self.assertEqual([tool.name for tool in read.tools_for('agent')], ['create_roadmap'])
        self.assertEqual([(item.name, item.file) for item in read.skills], [('plan-quarter', 'skills/plan-quarter.md')])
        self.assertEqual(ManifestReader().read(manifest(), FILES).tools, ())

    def test_should_say_what_to_fix_in_the_tools_and_skills(self) -> None:
        tab = {'ui': 'ui/index.html'}
        tool = {'name': 'create_roadmap', 'description': 'Makes a roadmap.'}
        cases = {
            '"adds.tools" must be a list of at most 50': {'tab': tab, 'tools': [tool] * 51},
            'Each of "adds.tools" needs a lowercase "name", such as "create_roadmap"': {
                'tab': tab,
                'tools': [{'name': 'Create Roadmap', 'description': 'x'}],
            },
            'Each of "adds.skills" needs a lowercase "name", such as "plan-quarter"': {
                'tab': tab,
                'skills': [{'name': 'plan_quarter', 'description': 'x'}],
            },
            '"adds.tools" names "create_roadmap" twice': {'tab': tab, 'tools': [tool, tool]},
            '"create_roadmap" in "adds.tools" needs a "description"': {
                'tab': tab,
                'tools': [{'name': 'create_roadmap', 'description': ''}],
            },
            '"read_skill" is Studio\'s own tool': {'tab': tab, 'tools': [{'name': 'read_skill', 'description': 'x'}]},
            '"callers" of "create_roadmap" must list who may call it': {
                'tab': tab,
                'tools': [{**tool, 'callers': ['everyone']}],
            },
            '"plan-quarter" in "adds.skills" needs a "file": Markdown under "skills/"': {
                'tab': tab,
                'skills': [{'name': 'plan-quarter', 'description': 'x', 'file': 'ui/plan.md'}],
            },
            'The bundle has no "skills/other.md"': {
                'tab': tab,
                'skills': [{'name': 'plan-quarter', 'description': 'x', 'file': 'skills/other.md'}],
            },
        }
        for said, adds in cases.items():
            with self.subTest(said=said), self.assertRaisesMessage(AppRefused, said):
                ManifestReader().read(manifest(adds=adds, server=SERVER), WITH_ITEMS)

    def test_should_ask_for_a_server_to_give_tools(self) -> None:
        adds = {'tab': {'ui': 'ui/index.html'}, 'tools': [{'name': 'create_roadmap', 'description': 'x'}]}

        with self.assertRaisesMessage(AppRefused, '"adds.tools" are given by the app\'s backend: add a "server"'):
            ManifestReader().read(manifest(adds=adds), FILES)

    def test_should_say_what_to_fix(self) -> None:
        cases = {
            'three numbers': manifest(version='1.0'),
            '"studioApi" must be one Studio supports': manifest(studioApi='2020-01'),
            '"section" must be one of': manifest(group={**manifest()['group'], 'section': 'Play'}),
            '"shows.in" must list where it shows': manifest(shows={'in': ['everywhere']}),
            'The bundle has no ui/tab.html': manifest(adds={'tab': {'ui': 'ui/tab.html'}}),
            '"network.connect" must list host names': manifest(network={'connect': ['http://api.acme.dev']}),
        }
        for said, raw in cases.items():
            with self.subTest(said=said), self.assertRaisesMessage(AppRefused, said):
                ManifestReader().read(raw, FILES)
