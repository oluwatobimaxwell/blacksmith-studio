from enum import StrEnum


class EventType(StrEnum):
    """What a message is about. What happened within it is the message's own `data`."""

    CONVERSATION = 'conversation'
    #: What an agent is writing in a conversation, before it has finished.
    #: Its own type so its many messages never crowd the thread's out of a history.
    CONVERSATION_TYPING = 'conversation_typing'
    COMMENT = 'comment'
    #: The project's reviews, whole, after any of them changed.
    CODE_REVIEW = 'code_review'
    #: One thing a review did. Its own type so a long read never crowds
    #: the latest set of reviews out of a history.
    CODE_REVIEW_STEP = 'code_review_step'
    TASK_WORK = 'task_work'
    #: What a run's agent is writing, before it has finished. Its own
    #: type so its many messages never crowd a run's steps out of a history.
    TASK_TYPING = 'task_typing'
    #: A command's output, as it runs and once it has finished.
    TASK_OUTPUT = 'task_output'
    #: A ticket as its work left it, and who is working on the project.
    #: Apart from `task_work` so a run's steps never crowd them out.
    TASK_LIVE = 'task_live'
    #: A ticket's sandboxes, whole, after one of them changed.
    SANDBOX = 'sandbox'
    #: A working sandbox's CPU and memory, every few seconds. Its own type so
    #: readings never crowd a ticket's sandboxes out of a history.
    SANDBOX_READING = 'sandbox_reading'
    SPRINT = 'sprint'
    PLANNING = 'planning'
    GROWTH = 'growth'
    JOB_LOG = 'job_log'
    CALL = 'call'
    MEETING = 'meeting'
    #: A deploy started, moved to another stage, or ended.
    DEPLOY = 'deploy'
    #: Lines of a deploy's build log, numbered from the start of it.
    DEPLOY_LOG = 'deploy_log'
    #: What a served deploy runs: its containers and whether its server is there, after each report.
    RUNTIME = 'runtime'
    #: Lines a served deploy's services printed, numbered as kept.
    RUNTIME_LOG = 'runtime_log'
    #: A server's reading for the minute, a point on its charts. Apart from `infrastructure` so a minute's point is
    #: never crowded out by its servers' reports.
    MACHINE_SAMPLE = 'machine_sample'
    #: A server's disk as it now stands: surveyed, being freed, or an ask failed. Apart from `infrastructure`, whose
    #: lists of servers have nothing to do with it.
    MACHINE_DISK = 'machine_disk'
    #: A service moving between an infrastructure's servers.
    PLACEMENT = 'placement'
    #: How what one of a project's environments serves runs changed: up, degraded or down. Its environments read again.
    ENVIRONMENT = 'environment'
    #: An infrastructure as it stands, with each of its servers as it last reported: after a report, an arrival or a
    #: drop, a change of role, or a handover of its main.
    INFRASTRUCTURE = 'infrastructure'
    #: The person's notifications changed: one arrived, or some were read or put back to unread.
    NOTICE = 'notice'
    #: Something a project's sidebar badges count changed: a sprint, a doc, a note, a meeting or a review. They read
    #: again.
    BADGES = 'badges'
    #: One of a project's docs saved or deleted, by a person or a teammate, with its id. Its lists and its page read
    #: again.
    DOCUMENT = 'document'
    #: A command a teammate asked to run on the server, after it was asked for, answered, or ended.
    SERVER_COMMAND = 'server_command'
    AGENT_PROPOSAL = 'agent_proposal'
    #: A ticket's or a session's run made a model call that was counted. Its chat's usage reads again.
    RUN_USAGE = 'run_usage'
    #: A job's work trial is being set up, failed to be, or is set. Its page reads it again.
    JOB = 'job'
    #: A teammate's plain chat handed work to a new Claude Code chat of the person's: the panel beside the page opens it.
    PROJECT_SESSION = 'project_session'
    #: A project's checkout or its import graph changed: cloned, failed, removed, or the graph walked again.
    CODEBASE = 'codebase'
    #: An interview's development plan was drafted.
    DEVELOPMENT_PLAN = 'development_plan'
    #: A person's interview moved on, or its report was written. The page they wait on reads it again.
    INTERVIEW = 'interview'
    #: A project's preview or one of its releases changed: a step, a line of the build, live, failed, asleep, awake.
    PREVIEW = 'preview'
    #: Lines a running preview's app services printed, as its host streams them, while someone watches.
    PREVIEW_LOG = 'preview_log'
    #: A running preview's container started, stopped or changed health. Its services read again.
    PREVIEW_SERVICES = 'preview_services'
    #: A project's security scan was asked for, started or finished. Its findings and scans read again.
    SECURITY = 'security'
    #: One of a workspace's connectors was turned on or off for a project. The project's connectors read again.
    CONNECTOR = 'connector'
    #: One of a workspace's connectors was added, changed, removed, or signed in or out of. Its projects' connectors
    #: read again.
    WORKSPACE_CONNECTOR = 'workspace_connector'
    #: One of a workspace's sandboxes came up, was taken or let go, or went away. Its lists of sandboxes read again.
    WORKSPACE_SANDBOXES = 'workspace_sandboxes'
    #: An outside app changed for a project: a dev install's CLI came or went, so its app lists read again, or its
    #: screen files changed, so its open tabs reload.
    APP = 'app'
    #: Publishing an app built in Studio moved on: it started building, was published, or was turned down. Its page
    #: and the Apps page read it again.
    APP_PUBLISH = 'app_publish'
