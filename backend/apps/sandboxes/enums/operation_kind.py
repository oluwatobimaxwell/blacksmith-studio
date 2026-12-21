"""The kinds of work a sandbox is leased for.

On the lease rather than on the sandbox, because one container serves
an implementation run and the review that follows it. A container has
no kind; a lease does.
"""

from __future__ import annotations

from django.db import models

__all__ = ['KEEPS_CONTAINER', 'WRITES_TREE', 'OperationKind']


class OperationKind(models.TextChoices):
    IMPLEMENT = 'implement', 'Implementation'
    REVIEW = 'review', 'Code review'
    PUBLISH = 'publish', 'Publishing a review'
    #: Describing the pushed change for its pull request.
    PULL_REQUEST = 'pull_request', 'Describing a pull request'
    #: The QA engineer writing the ticket's test cases.
    QA = 'qa', 'Writing test cases'
    #: A security scan of the project's default branch.
    SCAN = 'scan', 'Security scan'
    #: Building the project's base: its default branch with toolchains and
    #: dependencies installed, for a ticket's first box to start from.
    BASE = 'base', 'Building the project base'
    #: A file of a Studio app a person saved by hand in a chat's Code tab, written and the app saved.
    APP_SAVE = 'app_save', 'Saving an app file'
    #: A Studio app's latest save built into a bundle, to publish.
    APP_BUILD = 'app_build', 'Building an app to publish'


#: Which operations hand the container on rather than ending it.
#:
#: The whole of "one sandbox, one session" is this tuple. An
#: implementation finishes, the review that follows runs seconds later
#: over the same code, and publishing that review runs seconds after
#: that — so ending the container between any of them would buy a
#: fresh clone and nothing else.
#:
#: Publishing is the last phase, not the read. That is not a detail:
#: `publish_review` is its own call, so a container released at the
#: end of the read is gone before the thread replies are written, and
#: those replies would have had to read the code from somewhere else.
#: A re-review days later matches nothing here and starts fresh, which
#: is the point.
KEEPS_CONTAINER = (
    OperationKind.IMPLEMENT, OperationKind.REVIEW, OperationKind.PULL_REQUEST, OperationKind.QA,
)

#: Which operations need to change the tree.
#:
#: Beside `KEEPS_CONTAINER` because both answer "what does this kind
#: of work do", and because a caller should not be able to ask for a
#: writable container while doing something that only reads. The mount
#: mode is fixed when a container is created, so on a shared session
#: this is read off whichever operation started it.
WRITES_TREE = (OperationKind.IMPLEMENT,)
