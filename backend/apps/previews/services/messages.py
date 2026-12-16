"""Every sentence a preview puts in front of a person, in one place.

The host's own words go to the log; these are what the card shows."""

from __future__ import annotations

__all__ = ['PreviewMessages']


class PreviewMessages:
    HOST_DOWN = 'The preview service is not answering. Try again in a few minutes.'
    SOURCE_UNAVAILABLE = (
        'We could not read this repository from GitHub. Check that it is still connected, then deploy again.'
    )
    NO_RECIPE = 'This project can no longer be built as a preview.'
    BUILD_FAILED = 'The build failed. The build log shows where it stopped.'
    STALLED = 'The deploy stopped before it finished. Deploy again.'
    STOPPED = 'Stopped by hand. Deploy again when you are ready.'
    WAITING_FOR_BUILDER = 'Waiting for a free builder'
    WAITING_FOR_ROOM = 'The preview server is full right now. Your deploy starts as soon as a slot frees up.'
    START_FAILED = 'The app was built but did not start. Its output is at the end of the build log.'
    NOT_ASLEEP = 'This preview is not asleep.'
    NOT_LIVE = 'Only a live preview can be put to sleep.'
    DEPLOY_RUNNING = 'A deploy is running. Put the preview to sleep once it finishes.'
    NO_PREVIEW = 'This project has no preview.'
    NO_VARIABLE = 'That variable is not here any more.'
    VARIABLE_NAME = 'Use capital letters, digits and underscores, starting with a letter or underscore.'
    VARIABLE_TOO_LONG = 'Keep the value under 32 KB.'
    VARIABLE_MANAGED = 'The preview sets this one itself, so it cannot be changed here.'
    FRONTEND_PREFIX = 'Frontend variables must start with VITE_ to reach the browser.'
    FRONTEND_SECRET = 'Frontend variables end up in the browser, so they cannot be sensitive.'
    VARIABLE_EXISTS = 'A variable with this name already exists for this target. Edit it instead.'
    NOTHING_TO_IMPORT = 'No KEY=value lines were found to import.'
    RETYPE_TO_REVEAL = 'Enter the value again to make it plain: a sensitive value is never shown.'
    NOTHING_RUNNING = 'Nothing is running yet.'
    NO_SUCH_SERVICE = 'This preview has no such service.'

    NOT_AVAILABLE = 'Previews are not available yet.'
    #: For someone who can't manage the workspace's billing: no detail of
    #: its plan or usage.
    ASK_ADMINISTRATOR = (
        "Live previews can't run in this workspace right now. Ask your workspace administrator about it."
    )
    ARCHIVED = 'Archived projects have no preview.'
    NO_REPOSITORY = 'Connect a repository first.'
    NOT_BUILDABLE = 'Previews are available for blueprint projects once their starter code is written.'
    DATABASE_FULL = (
        'The preview database has reached its size limit. Clear some data or pick a plan with a bigger '
        'preview, then deploy again.'
    )

    @staticmethod
    def build_timed_out(minutes: int) -> str:
        return f'The build took longer than {minutes} minutes and was stopped.'

    @classmethod
    def waiting(cls, reason: str) -> str:
        """Why a deploy is waiting, from the reason the host gave."""
        return cls.WAITING_FOR_ROOM if reason == 'no_room' else cls.WAITING_FOR_BUILDER
