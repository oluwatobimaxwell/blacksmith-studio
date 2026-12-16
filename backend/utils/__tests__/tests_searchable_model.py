"""`SearchableModel` mixin unit tests — text assembly + helper.

No DB writes: SEARCH_TEXT_FIELDS concatenation is pure-Python and
testable without applying pgvector migrations.
"""

from __future__ import annotations

from django.test import SimpleTestCase

from utils.models import is_searchable


class _Inst:
    """Tiny stand-in that mimics the attribute lookup contract — lets
    us test the mixin's pure-Python text assembly without spinning up
    a real model class."""

    SEARCH_TEXT_FIELDS = ['title', 'summary', 'body']

    def __init__(self, **fields):
        for name, value in fields.items():
            setattr(self, name, value)

    # Borrow the method from the mixin so this test stays honest about
    # which implementation it's exercising.
    from utils.models import SearchableModel
    get_search_text = SearchableModel.get_search_text


class GetSearchTextTests(SimpleTestCase):
    def test_joins_all_present_fields(self) -> None:
        inst = _Inst(title='Lendkit', summary='loan ops', body='paragraph')
        self.assertEqual(
            inst.get_search_text(),
            'Lendkit\n\nloan ops\n\nparagraph',
        )

    def test_skips_empty_and_missing_fields(self) -> None:
        inst = _Inst(title='Lendkit', summary='', body='paragraph')
        self.assertEqual(inst.get_search_text(), 'Lendkit\n\nparagraph')

    def test_returns_empty_string_when_nothing_set(self) -> None:
        inst = _Inst(title='', summary='', body='')
        self.assertEqual(inst.get_search_text(), '')

    def test_strips_per_field_whitespace(self) -> None:
        inst = _Inst(title='  Lendkit  ', summary='loan ops', body='')
        self.assertEqual(inst.get_search_text(), 'Lendkit\n\nloan ops')


class IsSearchableTests(SimpleTestCase):
    def test_concrete_subclasses_are_searchable(self) -> None:
        from apps.ai.models import Message
        from apps.projects.models import ProjectDocument
        from apps.sprints.models import Sprint, Task

        for model in (Message, ProjectDocument, Sprint, Task):
            with self.subTest(model=model.__name__):
                self.assertTrue(is_searchable(model))

    def test_non_searchable_models_return_false(self) -> None:
        from apps.ai.models import AgentRun, Conversation

        for model in (AgentRun, Conversation):
            with self.subTest(model=model.__name__):
                self.assertFalse(is_searchable(model))

    def test_non_model_inputs_return_false(self) -> None:
        self.assertFalse(is_searchable('not a class'))
        self.assertFalse(is_searchable(None))


class MessageGetSearchTextTests(SimpleTestCase):
    def test_extracts_text_from_anthropic_blocks(self) -> None:
        from apps.ai.models.message import Message

        msg = Message(content_blocks=[
            {'type': 'text', 'text': 'hello there'},
            {'type': 'tool_use', 'id': 'tu_1', 'name': 'x', 'input': {}},
            {'type': 'text', 'text': 'second chunk'},
        ])
        self.assertEqual(msg.get_search_text(), 'hello there second chunk')

    def test_returns_empty_for_non_text_blocks(self) -> None:
        from apps.ai.models.message import Message

        msg = Message(content_blocks=[
            {'type': 'tool_use', 'id': 'tu_1', 'name': 'x', 'input': {}},
        ])
        self.assertEqual(msg.get_search_text(), '')

    def test_handles_non_list_gracefully(self) -> None:
        from apps.ai.models.message import Message

        msg = Message(content_blocks=None)
        self.assertEqual(msg.get_search_text(), '')
