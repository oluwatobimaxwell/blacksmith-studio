from django.test import SimpleTestCase

from clients.github.dtos import GithubPullRequestFile
from services.developer.review.review_budget import ReviewBudget


def _file(path: str, patch: str | None = '@@ -1 +1 @@') -> GithubPullRequestFile:
    return GithubPullRequestFile(path=path, status='modified', additions=1, deletions=1, patch=patch)


class ReviewBudgetTests(SimpleTestCase):
    def test_should_read_a_small_pull_request_on_the_default_budget(self) -> None:
        self.assertEqual(ReviewBudget.turns([_file(f'src/{n}.ts') for n in range(5)]), ReviewBudget.BASE)

    def test_should_give_more_steps_for_each_file_past_the_first_few(self) -> None:
        files = [_file(f'src/{n}.ts') for n in range(12)]

        self.assertEqual(ReviewBudget.turns(files), ReviewBudget.BASE + 4 * ReviewBudget.PER_FILE)

    def test_should_not_count_lockfiles_or_files_without_a_diff(self) -> None:
        files = [_file('frontend/package-lock.json'), _file('logo.png', patch=None), *[_file(f'a/{n}.py') for n in range(9)]]

        self.assertEqual(ReviewBudget.turns(files), ReviewBudget.BASE + ReviewBudget.PER_FILE)
