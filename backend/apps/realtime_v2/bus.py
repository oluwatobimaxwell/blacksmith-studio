from __future__ import annotations

from apps.realtime_v2.topic import Topic
from apps.realtime_v2.utils import ChannelKind, EventType


class RealtimeBus:
    """Send a message to the frontend: `RealtimeBus.comment.publish(project.id, 'created', **data)`.

    `to` is the id of whatever the topic is addressed to: the project for
    most, the conversation or call for those.
    """

    conversation = Topic(EventType.CONVERSATION, ChannelKind.CONVERSATION)
    conversation_typing = Topic(EventType.CONVERSATION_TYPING, ChannelKind.CONVERSATION)
    comment = Topic(EventType.COMMENT, ChannelKind.PROJECT)
    code_review = Topic(EventType.CODE_REVIEW, ChannelKind.PROJECT)
    code_review_step = Topic(EventType.CODE_REVIEW_STEP, ChannelKind.PROJECT)
    task_work = Topic(EventType.TASK_WORK, ChannelKind.PROJECT)
    task_typing = Topic(EventType.TASK_TYPING, ChannelKind.PROJECT)
    task_output = Topic(EventType.TASK_OUTPUT, ChannelKind.PROJECT)
    task_live = Topic(EventType.TASK_LIVE, ChannelKind.PROJECT)
    sandbox = Topic(EventType.SANDBOX, ChannelKind.PROJECT)
    sandbox_reading = Topic(EventType.SANDBOX_READING, ChannelKind.PROJECT)
    sprint = Topic(EventType.SPRINT, ChannelKind.PROJECT)
    planning = Topic(EventType.PLANNING, ChannelKind.PROJECT)
    growth = Topic(EventType.GROWTH, ChannelKind.PROJECT)
    job_log = Topic(EventType.JOB_LOG, ChannelKind.PROJECT)
    call = Topic(EventType.CALL, ChannelKind.CALL)
    meeting = Topic(EventType.MEETING, ChannelKind.CALL)
    deploy = Topic(EventType.DEPLOY, ChannelKind.PROJECT)
    deploy_log = Topic(EventType.DEPLOY_LOG, ChannelKind.DEPLOY)
    runtime = Topic(EventType.RUNTIME, ChannelKind.RUNTIME)
    runtime_log = Topic(EventType.RUNTIME_LOG, ChannelKind.RUNTIME)
    machine_sample = Topic(EventType.MACHINE_SAMPLE, ChannelKind.WORKSPACE)
    machine_disk = Topic(EventType.MACHINE_DISK, ChannelKind.WORKSPACE)
    placement = Topic(EventType.PLACEMENT, ChannelKind.PROJECT)
    environment = Topic(EventType.ENVIRONMENT, ChannelKind.PROJECT)
    infrastructure = Topic(EventType.INFRASTRUCTURE, ChannelKind.WORKSPACE)
    app_publish = Topic(EventType.APP_PUBLISH, ChannelKind.WORKSPACE)
    notice = Topic(EventType.NOTICE, ChannelKind.USER)
    badges = Topic(EventType.BADGES, ChannelKind.PROJECT)
    document = Topic(EventType.DOCUMENT, ChannelKind.PROJECT)
    server_command = Topic(EventType.SERVER_COMMAND, ChannelKind.PROJECT)
    agent_proposal = Topic(EventType.AGENT_PROPOSAL, ChannelKind.PROJECT)
    run_usage = Topic(EventType.RUN_USAGE, ChannelKind.PROJECT)
    job = Topic(EventType.JOB, ChannelKind.USER)
    project_session = Topic(EventType.PROJECT_SESSION, ChannelKind.USER)
    codebase = Topic(EventType.CODEBASE, ChannelKind.PROJECT)
    development_plan = Topic(EventType.DEVELOPMENT_PLAN, ChannelKind.USER)
    interview = Topic(EventType.INTERVIEW, ChannelKind.USER)
    preview = Topic(EventType.PREVIEW, ChannelKind.PROJECT)
    preview_log = Topic(EventType.PREVIEW_LOG, ChannelKind.PREVIEW_RUNTIME)
    preview_services = Topic(EventType.PREVIEW_SERVICES, ChannelKind.PREVIEW_RUNTIME)
    security = Topic(EventType.SECURITY, ChannelKind.PROJECT)
    connector = Topic(EventType.CONNECTOR, ChannelKind.PROJECT)
    workspace_connector = Topic(EventType.WORKSPACE_CONNECTOR, ChannelKind.WORKSPACE)
    workspace_sandboxes = Topic(EventType.WORKSPACE_SANDBOXES, ChannelKind.WORKSPACE)
    app = Topic(EventType.APP, ChannelKind.PROJECT)
