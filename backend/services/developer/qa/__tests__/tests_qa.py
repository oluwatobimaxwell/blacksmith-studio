from django.test import SimpleTestCase

from services.developer.qa.draft import MAX_CASES, TestCaseDraft


def _case(**over):
    return {
        'kind': 'ticket', 'title': 'Saves the draft', 'where': '/intake', 'steps': '1. Type.',
        'expected': 'Saved.', 'why': '', 'grounds': ['frontend/src/pages/intake/intake.tsx'], **over,
    }


class TestCaseDraftTests(SimpleTestCase):
    def test_should_read_a_grounded_case(self) -> None:
        draft, = TestCaseDraft.from_answer({'cases': [_case()]})

        self.assertEqual((draft.kind, draft.where), ('ticket', '/intake'))
        self.assertEqual(draft.grounds, ('frontend/src/pages/intake/intake.tsx',))

    def test_should_read_a_regression_case_and_why_it_is_there(self) -> None:
        draft, = TestCaseDraft.from_answer({'cases': [_case(
            kind='regression', title='Resume still opens the draft',
            why='useIntakeForm changed; the dashboard Resume card uses it.',
        )]})

        self.assertEqual(draft.kind, 'regression')
        self.assertIn('dashboard Resume card', draft.why)

    def test_should_treat_an_unknown_kind_as_the_tickets(self) -> None:
        draft, = TestCaseDraft.from_answer({'cases': [_case(kind='smoke')]})

        self.assertEqual(draft.kind, 'ticket')

    def test_should_drop_a_case_with_no_title(self) -> None:
        self.assertEqual(TestCaseDraft.from_answer({'cases': [_case(title='  ')]}), [])

    def test_should_take_an_empty_list_as_an_answer(self) -> None:
        self.assertEqual(TestCaseDraft.from_answer({'cases': []}), [])

    def test_should_take_nothing_usable_as_no_answer(self) -> None:
        self.assertIsNone(TestCaseDraft.from_answer('not json'))

    def test_should_keep_to_a_manageable_checklist(self) -> None:
        many = {'cases': [_case(title=f'Case {n}') for n in range(40)]}

        self.assertEqual(len(TestCaseDraft.from_answer(many)), MAX_CASES)
