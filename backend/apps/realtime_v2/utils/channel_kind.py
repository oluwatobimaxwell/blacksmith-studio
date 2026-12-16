from enum import StrEnum


class ChannelKind(StrEnum):
    """Every kind of channel, the part before the colon in `<kind>:<key>`."""

    USER = 'user'
    PROJECT = 'project'
    CONVERSATION = 'conv'
    CALL = 'call'
    #: A workspace's servers and infrastructures, shared between its projects.
    WORKSPACE = 'workspace'
    #: One deploy's build log.
    DEPLOY = 'deploy'
    #: The logs of what a served deploy runs. Joining it is watching them: its server follows while anyone is joined.
    RUNTIME = 'runtime'
    #: A running preview's logs and services, by project. Joining it is watching them: its host follows while anyone is
    #: joined.
    PREVIEW_RUNTIME = 'preview_runtime'
