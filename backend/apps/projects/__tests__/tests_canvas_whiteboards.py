"""Whiteboards in our own format: the agent's edits checked by element type, built by the renderer and drawn for the
agent, and the tools it is given for them."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase, TestCase

from apps.ai.agent_slugs import AgentSlug
from apps.ai.framework.context import AgentContext
from apps.organizations.__tests__.factories import make_workspace
from apps.organizations.enums import OrganizationKind
from apps.projects.artifacts import ArtifactRefused, ArtifactTypes
from apps.projects.artifacts.types.canvas.canvas_agent_activity import CanvasAgentActivity
from apps.projects.artifacts.types.canvas.canvas_board import CanvasBoard
from apps.projects.artifacts.types.canvas.canvas_edits import CanvasEdits
from apps.projects.artifacts.types.canvas.canvas_whiteboard_type import CanvasWhiteboardType
from apps.projects.artifacts.types.canvas.elements import CanvasElementTypes
from apps.projects.artifacts.types.canvas.whiteboard_images import WhiteboardImages
from apps.projects.models import (
    Archetype,
    ContentOrigin,
    DocumentFormat,
    Project,
    ProjectDocument,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser
from studio.agent.bridge import FrameworkTool
from studio.agent.tools.base.capability import Capability
from studio.agent.tools.base.surface import Surface
from studio.agent.tools.base.tool_registry import ToolRegistry
from studio.agent.tools.writing.docs.write_board import WriteBoardTool
from studio.agent.tools.writing.support.canvas_look import CanvasLook
from utils.renderer import Renderer

WriteBoard = FrameworkTool.of(WriteBoardTool)

BOARD = {
    'elements': {
        'api': {'id': 'api', 'type': 'shape', 'kind': 'rounded', 'text': '**API**', 'x': 0, 'y': 0, 'w': 200, 'h': 100},
        'db': {
            'id': 'db',
            'type': 'shape',
            'kind': 'database',
            'text': 'Postgres',
            'x': 300,
            'y': 0,
            'w': 200,
            'h': 100,
        },
        'q': {
            'id': 'q',
            'type': 'arrow',
            'from': 'api',
            'to': 'db',
            'label': 'SQL',
            'x': 0,
            'y': 0,
            'end': {'x': 0, 'y': 0},
        },
    },
    'order': ['api', 'db', 'q'],
}


def _edits(batch: dict) -> dict:
    return CanvasEdits(CanvasBoard(BOARD)).checked(batch)


class CanvasEditsTests(SimpleTestCase):
    def test_should_keep_an_added_box_with_its_cell_and_fields(self) -> None:
        checked = _edits(
            {'add': [{'id': 'cache', 'type': 'shape', 'kind': 'rounded', 'text': 'Redis', 'row': 0, 'col': 2}]}
        )

        self.assertEqual(
            checked['add'], [{'id': 'cache', 'type': 'shape', 'kind': 'rounded', 'text': 'Redis', 'row': 0, 'col': 2}]
        )

    def test_should_refuse_a_field_the_type_does_not_take(self) -> None:
        with self.assertRaisesMessage(ArtifactRefused, '`t`: a text has no `kind`.'):
            _edits({'add': [{'id': 't', 'type': 'text', 'text': 'Title', 'kind': 'database'}]})

    def test_should_refuse_a_kind_the_board_does_not_know(self) -> None:
        with self.assertRaisesMessage(ArtifactRefused, '`c`: `kind` is one of'):
            _edits({'add': [{'id': 'c', 'type': 'shape', 'kind': 'cylinder'}]})

    def test_should_take_a_line_style_for_an_arrow(self) -> None:
        look = {'route': 'curved', 'color': 'blue', 'pattern': 'dotted', 'weight': 'thick', 'animated': True}
        ends = [{'id': 'a', 'type': 'note'}, {'id': 'b', 'type': 'note'}]
        checked = _edits({'add': [*ends, {'id': 'r', 'type': 'arrow', 'from': 'a', 'to': 'b', **look}]})

        self.assertEqual({key: checked['add'][2][key] for key in look}, look)
        with self.assertRaisesMessage(ArtifactRefused, '`elbow`, `straight`, `curved`'):
            _edits({'add': [*ends, {'id': 'r', 'type': 'arrow', 'from': 'a', 'to': 'b', 'route': 'wavy'}]})

    def test_should_take_a_fill_strength_from_0_to_100(self) -> None:
        checked = _edits({'add': [{'id': 'c', 'type': 'note', 'color': 'blue', 'tint': 80}]})

        self.assertEqual(checked['add'][0]['tint'], 80)
        with self.assertRaisesMessage(ArtifactRefused, 'from 0 for the page to 100'):
            _edits({'add': [{'id': 'c', 'type': 'shape', 'tint': 140}]})

    def test_should_take_a_custom_colour_by_its_code(self) -> None:
        checked = _edits({'add': [{'id': 'c', 'type': 'shape', 'color': '#3b82f6'}]})

        self.assertEqual(checked['add'][0]['color'], '#3b82f6')
        with self.assertRaisesMessage(ArtifactRefused, 'or a code such as `#3b82f6`'):
            _edits({'add': [{'id': 'c', 'type': 'shape', 'color': 'teal'}]})

    def test_should_take_a_tables_column_widths(self) -> None:
        checked = _edits({'add': [{'id': 't', 'type': 'table', 'rows': [['Name', 'Role']], 'widths': [240, 120]}]})

        self.assertEqual(checked['add'][0]['widths'], [240, 120])
        with self.assertRaisesMessage(ArtifactRefused, "a table's column widths in pixels"):
            _edits({'add': [{'id': 't', 'type': 'table', 'rows': [['Name']], 'widths': ['wide']}]})

    def test_should_bring_elements_to_the_front_or_send_them_back_by_their_ids(self) -> None:
        checked = _edits({'add': [{'id': 'n', 'type': 'note'}], 'order': {'front': ['api', 'n'], 'back': ['db']}})

        self.assertEqual(checked['order'], {'front': ['api', 'n'], 'back': ['db']})
        self.assertEqual(CanvasEdits.touched(checked), {'n', 'api', 'db'})

    def test_should_refuse_to_reorder_what_is_not_on_the_board(self) -> None:
        with self.assertRaisesMessage(
            ArtifactRefused, 'There is no `ghost` on the board to bring forward or send back.'
        ):
            _edits({'order': {'front': ['ghost']}})
        with self.assertRaisesMessage(ArtifactRefused, 'not both'):
            _edits({'order': {'front': ['api'], 'back': ['api']}})

    def test_should_refuse_an_arrow_to_what_is_not_there(self) -> None:
        with self.assertRaisesMessage(ArtifactRefused, '`a`: `to` is the id of a shape, text or note'):
            _edits({'add': [{'id': 'a', 'type': 'arrow', 'from': 'api', 'to': 'nowhere'}]})

    def test_should_refuse_a_batch_that_places_only_some_boxes_by_cell(self) -> None:
        with self.assertRaisesMessage(ArtifactRefused, '`b`: give every shape and note of the batch a `row` and `col`'):
            _edits({'add': [{'id': 'a', 'type': 'shape', 'row': 0, 'col': 0}, {'id': 'b', 'type': 'shape'}]})

    def test_should_let_a_title_and_a_note_about_a_box_go_without_cells(self) -> None:
        checked = _edits(
            {
                'add': [
                    {'id': 't', 'type': 'text', 'text': 'Storage', 'size': 'title'},
                    {'id': 'a', 'type': 'shape', 'row': 0, 'col': 0},
                    {'id': 'n', 'type': 'note', 'text': 'Why?', 'about': 'a'},
                ]
            }
        )

        self.assertEqual([each['id'] for each in checked['add']], ['t', 'a', 'n'])

    def test_should_refuse_in_unless_it_names_a_container_added_now(self) -> None:
        with self.assertRaisesMessage(ArtifactRefused, '`a`: `in` is the id of a container added now.'):
            _edits({'add': [{'id': 'a', 'type': 'shape', 'in': 'api'}]})

    def test_should_change_and_remove_by_the_ids_the_board_has(self) -> None:
        checked = _edits({'change': [{'id': 'api', 'color': 'blue'}], 'remove': ['q']})

        self.assertEqual(checked, {'remove': ['q'], 'change': [{'id': 'api', 'color': 'blue'}]})

    def test_should_take_a_table_from_the_agent(self) -> None:
        rows = [['Plan', 'Price'], ['Team', '$20']]

        checked = _edits({'add': [{'id': 't', 'type': 'table', 'rows': rows, 'row': 0, 'col': 0}]})

        self.assertEqual(checked['add'][0]['rows'], rows)

    def test_should_refuse_table_rows_that_are_not_rows_of_words(self) -> None:
        with self.assertRaisesMessage(ArtifactRefused, '`rows` is a list of rows'):
            _edits({'add': [{'id': 't', 'type': 'table', 'rows': [['ok', 3]], 'row': 0, 'col': 0}]})

    def test_should_refuse_a_pen_line_without_its_points(self) -> None:
        with self.assertRaisesMessage(ArtifactRefused, '`s`: a stroke needs its `points`'):
            _edits({'add': [{'id': 's', 'type': 'stroke', 'x': 0, 'y': 0}]})

    def test_should_refuse_a_box_in_a_container_without_a_cell(self) -> None:
        with self.assertRaisesMessage(ArtifactRefused, '`a`: a container is drawn round the cells of what is in it'):
            _edits({'add': [{'id': 'g', 'type': 'container'}, {'id': 'a', 'type': 'shape', 'in': 'g'}]})

    def test_should_refuse_a_change_of_type(self) -> None:
        with self.assertRaisesMessage(ArtifactRefused, '`api`: an element keeps its type'):
            _edits({'change': [{'id': 'api', 'type': 'note'}]})


class CanvasBoardTests(SimpleTestCase):
    def test_should_read_its_words_in_order_for_search(self) -> None:
        self.assertEqual(CanvasBoard(BOARD).text(), '**API**\nPostgres\nSQL')

    def test_should_list_every_element_by_id_for_the_agent(self) -> None:
        reading = CanvasBoard(BOARD).for_agent()

        self.assertIn('- `db` shape (database): Postgres', reading)
        self.assertIn('- `q` arrow api → db: SQL', reading)

    def test_should_read_a_table_out_to_the_agent_by_its_header(self) -> None:
        table = {'id': 't', 'type': 'table', 'x': 0, 'y': 0, 'rows': [['Plan', 'Price'], ['Team', '$20']]}
        board = CanvasBoard({'elements': {'t': table}, 'order': ['t']})

        self.assertIn('- `t` table, 2 rows: Plan | Price', board.for_agent())
        self.assertIn('Team | $20', board.text())

    def test_should_keep_a_pen_line_people_drew(self) -> None:
        stroke = {'id': 's', 'type': 'stroke', 'x': 0, 'y': 0, 'points': [0, 0, 10, 5]}
        board = CanvasBoard({'elements': {**BOARD['elements'], 's': stroke}, 'order': [*BOARD['order'], 's']})

        self.assertIn('- `s` stroke drawn by hand', board.for_agent())

    def test_should_refuse_an_order_that_is_not_ids(self) -> None:
        with self.assertRaisesMessage(ArtifactRefused, "A board's `order` names each of its elements once."):
            CanvasBoard({**BOARD, 'order': ['api', 'db', 1]})

    def test_should_give_the_box_round_some_of_its_elements(self) -> None:
        board = CanvasBoard(BOARD)

        self.assertEqual(board.area_of({'api', 'db'}), {'x': 0.0, 'y': 0.0, 'w': 500.0, 'h': 100.0})
        self.assertIsNone(board.area_of({'gone'}))

    def test_should_refuse_an_order_that_misses_an_element(self) -> None:
        with self.assertRaisesMessage(ArtifactRefused, "A board's `order` names each of its elements once."):
            CanvasBoard({**BOARD, 'order': ['api']})


class CanvasWhiteboardTypeTests(SimpleTestCase):
    def setUp(self) -> None:
        self.board = CanvasWhiteboardType()
        self.current = ProjectDocument(content={'board': BOARD}, content_origin=ContentOrigin.NATIVE)
        activity = mock.patch.object(CanvasAgentActivity, 'working')
        activity.start()
        self.addCleanup(activity.stop)

    def test_should_keep_the_editors_board_with_its_words(self) -> None:
        kept = self.board.write(content={'board': BOARD}, body=None, current=None)

        self.assertEqual((kept.content, kept.body), ({'board': BOARD}, '**API**\nPostgres\nSQL'))

    def test_should_build_the_agents_checked_edits_through_the_renderer(self) -> None:
        batch = {'add': [{'id': 'c', 'type': 'shape', 'text': 'Cache', 'row': 0, 'col': 0}]}
        with (
            mock.patch.object(Renderer, 'is_set_up', new_callable=mock.PropertyMock, return_value=True),
            mock.patch.object(Renderer, 'run', return_value={'board': BOARD}) as run,
        ):
            kept = self.board.write(content={'edits': batch}, body=None, current=self.current)

        run.assert_called_once_with('canvas.build', {'board': BOARD, 'edits': [batch]}, seconds=30)
        self.assertEqual((kept.content, kept.origin), ({'board': BOARD}, ContentOrigin.AGENT))

    def test_should_tell_open_boards_where_the_agent_works_before_and_after_building(self) -> None:
        batch = {'change': [{'id': 'db', 'text': 'PG'}]}
        with (
            mock.patch.object(Renderer, 'is_set_up', new_callable=mock.PropertyMock, return_value=True),
            mock.patch.object(Renderer, 'run', return_value={'board': BOARD}),
            mock.patch.object(CanvasAgentActivity, 'working') as working,
        ):
            self.board.write(content={'edits': batch}, body=None, current=self.current)

        self.assertEqual(
            working.call_args_list,
            [mock.call(self.current), mock.call(self.current, {'x': 300.0, 'y': 0.0, 'w': 200.0, 'h': 100.0})],
        )

    def test_should_refuse_the_edits_while_the_renderer_is_away(self) -> None:
        with (
            mock.patch.object(Renderer, 'is_set_up', new_callable=mock.PropertyMock, return_value=True),
            mock.patch.object(Renderer, 'run', return_value=None),
            self.assertRaisesMessage(ArtifactRefused, 'could not be built just now'),
        ):
            self.board.write(content={'edits': {'remove': ['q']}}, body=None, current=self.current)

    def test_should_draw_the_board_for_the_agent(self) -> None:
        with mock.patch.object(Renderer, 'run', return_value={'png': 'data:image/png;base64,cG5n'}) as run:
            picture = self.board.picture(self.current)

        run.assert_called_once_with('canvas.render', {'board': BOARD, 'files': {}})
        self.assertEqual(picture, b'png')

    def test_should_keep_the_pictures_a_board_shows_with_it(self) -> None:
        picture = {'id': 'p', 'type': 'image', 'x': 0, 'y': 0, 'w': 100, 'h': 80, 'upload': 'u1'}
        board = {'elements': {'p': picture}, 'order': ['p']}

        with mock.patch.object(WhiteboardImages, 'kept', return_value={'u1': 'whiteboard_image/u1/cat.png'}) as kept:
            result = self.board.write(content={'board': board}, body=None, current=None)

        self.assertEqual(kept.call_args.args[0], {'u1'})
        self.assertEqual(result.content, {'board': board, 'images': {'u1': 'whiteboard_image/u1/cat.png'}})

    def test_should_say_the_board_cannot_be_drawn_where_no_renderer_is_set_up(self) -> None:
        with (
            mock.patch.object(Renderer, 'is_set_up', new_callable=mock.PropertyMock, return_value=False),
            self.assertRaisesMessage(ArtifactRefused, 'it has no renderer set up'),
        ):
            self.board.write(content={'edits': {'remove': ['q']}}, body=None, current=self.current)


class CanvasToolFieldsTests(SimpleTestCase):
    def test_should_let_the_tool_send_every_field_an_element_type_takes(self) -> None:
        sent = {field.alias or name for name, field in CanvasLook.model_fields.items()}
        taken = {field for name in CanvasElementTypes.agent_names() for field in CanvasElementTypes.of(name).fields}

        self.assertEqual(taken - sent, set())


class WhiteboardToolsTests(SimpleTestCase):
    def test_should_make_whiteboards_in_our_format_with_the_board_tools_in_chats_and_code_chats(self) -> None:
        self.assertIsInstance(ArtifactTypes.of(DocumentFormat.WHITEBOARD), CanvasWhiteboardType)
        self.assertEqual(ArtifactTypes.of(DocumentFormat.WHITEBOARD).editor_name(ProjectDocument(content={})), 'canvas')
        for surface in (Surface.CODE, Surface.CHAT):
            names = {tool.name for tool in ToolRegistry.tools(list(Capability), surface)}
            self.assertLessEqual({'write_board', 'view_whiteboard'}, names)
            self.assertNotIn('write_whiteboard', names)


class WriteBoardToolTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='ada@example.com', password='x', first_name='Ada')
        self.project = Project.objects.create(
            user=self.user,
            name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
            organization=make_workspace(OrganizationKind.TEAM, owner=self.user),
        )
        self.ctx = AgentContext(user=self.user, project=self.project, agent_slug=AgentSlug.NALEDI)

    def test_should_add_a_board_built_from_its_elements(self) -> None:
        add = [{'id': 'api', 'type': 'shape', 'text': 'API', 'w': 240, 'row': 0, 'col': 0}]
        with (
            mock.patch.object(Renderer, 'is_set_up', new_callable=mock.PropertyMock, return_value=True),
            mock.patch.object(Renderer, 'run', return_value={'board': BOARD}) as run,
        ):
            result = WriteBoard().handle(self.ctx, title='Storage', add=add)

        self.assertTrue(result['ok'], result)
        self.assertEqual(run.call_args.args[1]['edits'], [{'add': add}])
        board = ProjectDocument.objects.get(project=self.project, title='Storage')
        self.assertEqual((board.format, board.content), (DocumentFormat.WHITEBOARD, {'board': BOARD}))

    def test_should_take_any_colour_code_a_solid_fill_and_a_stroke_drawn_by_hand(self) -> None:
        add = [
            {'id': 'api', 'type': 'shape', 'text': 'API', 'color': '#3b82f6', 'tint': 100, 'x': 0, 'y': 0},
            {'id': 'ring', 'type': 'stroke', 'points': [0, 0, 40, 10, 80, 0], 'width': 3, 'x': 10, 'y': 120},
        ]
        with (
            mock.patch.object(Renderer, 'is_set_up', new_callable=mock.PropertyMock, return_value=True),
            mock.patch.object(Renderer, 'run', return_value={'board': BOARD}) as run,
        ):
            result = WriteBoard().handle(self.ctx, title='Storage', add=add)

        self.assertTrue(result['ok'], result)
        self.assertEqual(run.call_args.args[1]['edits'], [{'add': add}])

    def test_should_refuse_a_stroke_with_one_point(self) -> None:
        result = WriteBoard().handle(
            self.ctx, title='Storage', add=[{'id': 's', 'type': 'stroke', 'points': [0, 0], 'x': 0, 'y': 0}]
        )

        self.assertFalse(result['ok'])
        self.assertIn('`points` is', str(result))

    def test_should_say_what_to_fix_when_a_field_is_wrong(self) -> None:
        result = WriteBoard().handle(
            self.ctx, title='Storage', add=[{'id': 'a', 'type': 'arrow', 'from': 'x', 'to': 'y', 'row': 0, 'col': 0}]
        )

        self.assertFalse(result['ok'])
