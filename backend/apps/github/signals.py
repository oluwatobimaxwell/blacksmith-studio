"""What the GitHub app tells the rest of the product, without knowing who
listens.

`push_received` is sent for a push to any branch of a repository: kwargs
`repo_full_name`, `ref`, `default_branch`, `after` (the new head sha),
`message` and `author` (of the head commit).

`pull_request_closed` is sent when a pull request merges or closes: kwargs
`repo_full_name` and `head_branch`.

`app_covers_repos` is sent when GitHub tells us our App was installed
on, or given, repositories: kwargs `installation_id` and
`repo_full_names`. Whatever was waiting on the App reaching them can go
on now.

`pull_request_reviewed` is sent when a ticket's pull request has been
reviewed, before the ticket moves on: the sender is the task, kwarg
`verdict`.

`repository_created` is sent when someone has us make them a repository:
kwarg `user`.

`review_notes_unread` is sent when a pull request is reviewed again with
the last review's findings untouched: the sender is the task, kwargs
`unaddressed` and `prior` (how many, of how many).
"""

from __future__ import annotations

from django.dispatch import Signal

__all__ = [
    'app_covers_repos',
    'pull_request_closed',
    'pull_request_reviewed',
    'push_received',
    'repository_created',
    'review_notes_unread',
]

app_covers_repos = Signal()
pull_request_closed = Signal()
pull_request_reviewed = Signal()
push_received = Signal()
repository_created = Signal()
review_notes_unread = Signal()
