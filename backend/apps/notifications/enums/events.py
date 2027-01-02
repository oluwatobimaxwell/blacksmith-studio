"""Enumeration of every notification event the system can emit.

One canonical name per event so call sites, logs, and email
templates all agree. New events get a new member here; the
dispatcher resolves the matching handler from the registry.
"""

from __future__ import annotations

from enum import Enum


class NotificationEvent(str, Enum):
    """Event kinds — string values are stable and used in log lines,
    the receipt `event_kind` column, and the handler registry key."""

    # Project planning surface
    PROJECT_PLAN_READY = 'project_plan_ready'
    SPRINT_TASKS_DRAFTED = 'sprint_tasks_drafted'
    SPRINT_STARTED = 'sprint_started'
    NEXT_SPRINT_READY = 'next_sprint_ready'

    # Sprint lifecycle
    SPRINT_COMPLETED = 'sprint_completed'
    SPRINT_ENDING_SOON = 'sprint_ending_soon'
    SPRINT_MISSED_RETRO = 'sprint_missed_retro'
    # A project moved between sprints and Flow.
    PROJECT_DELIVERY_SWITCHED = 'project_delivery_switched'
    # A Flow ticket reached a point someone hears about: its owner, its intent or spec drafted to approve, ready to
    # merge in Deploy, raised into Maintain to triage, or handed back by an agent; everyone on the project, shipped.
    # Whoever asked for a move, when its wait in a stage's queue ended with the move refused.
    FLOW_INTENT_READY = 'flow_intent_ready'
    FLOW_SPEC_READY = 'flow_spec_ready'
    FLOW_READY_TO_MERGE = 'flow_ready_to_merge'
    FLOW_TICKET_SHIPPED = 'flow_ticket_shipped'
    FLOW_TICKET_IN_MAINTAIN = 'flow_ticket_in_maintain'
    FLOW_NEEDS_YOU = 'flow_needs_you'
    FLOW_WAIT_ENDED = 'flow_wait_ended'

    # Meetings
    MEETING_SCHEDULED = 'meeting_scheduled'
    MEETING_REMINDER_15M = 'meeting_reminder_15m'
    MEETING_MISSED = 'meeting_missed'
    MEETING_COMPLETED_SUMMARY = 'meeting_completed_summary'

    # Channels & DMs
    CHANNEL_MENTIONED = 'channel_mentioned'
    DM_UNREAD_DIGEST = 'dm_unread_digest'

    # Task thread (someone else commented on the apprentice's task —
    # typically Lars summarising a PR review, an agent answering a
    # question, an admin nudging on the ticket).
    TASK_COMMENT_POSTED = 'task_comment_posted'

    # Task assignment — an owner / admin / EM handed a task to a
    # human member. Fires on the new-assignee side only (agent-only
    # assignments and unassigns are silent).
    TASK_ASSIGNED = 'task_assigned'
    PR_REVIEW_COMPLETED = 'pr_review_completed'

    # The review that did not happen: they asked for another pass on a
    # branch that had not moved. Its own event rather than a verdict on
    # the one above, because nothing was read and the only thing to say
    # is what to do instead.
    PR_REVIEW_NO_CHANGES = 'pr_review_no_changes'

    # Studio chats
    STUDIO_CHAT_NEEDS_ANSWER = 'studio_chat_needs_answer'
    STUDIO_CHAT_REPLY_DONE = 'studio_chat_reply_done'
    STUDIO_CHAT_STOPPED = 'studio_chat_stopped'
    STUDIO_CHAT_REVIEWED = 'studio_chat_reviewed'

    # Documents
    DOC_PUBLISHED = 'doc_published'
    DOC_DIGEST = 'doc_digest'

    # Standups — the overnight team roll-up, sent to every teammate on
    # the project rather than to admins only.
    TEAM_ACTIVITY_DIGEST = 'team_activity_digest'

    # The single morning email. Carries the team roll-up plus unread
    # DMs, unread docs, overdue sprints and unclaimed work, so the
    # 07:00–08:15 block is one send instead of four.
    MORNING_DIGEST = 'morning_digest'

    # Growth (performance + competency)
    PENDING_SIGNALS_REVIEW = 'pending_signals_review'
    SPRINT_SCORE_READY = 'sprint_score_ready'
    COMPETENCY_LEVEL_UP = 'competency_level_up'
    GROWTH_REVIEW_SCHEDULED = 'growth_review_scheduled'
    GROWTH_REVIEW_READY = 'growth_review_ready'
    CALIBRATION_REPORT_READY = 'calibration_report_ready'

    # Setup + activation
    PROJECT_SETUP_INCOMPLETE_NUDGE = 'project_setup_incomplete_nudge'
    CODEBASE_STUDY_DONE = 'codebase_study_done'
    ACCOUNT_WELCOME = 'account_welcome'
    SPRINT_KICKOFF_SCHEDULED = 'sprint_kickoff_scheduled'
    # A guided build's road map, put down in one pass. One message
    # for the whole thing: the sprints and their ceremonies all
    # land in the same second, and a mail per ceremony would be a
    # dozen emails for one thing the apprentice did once.
    ROADMAP_READY = 'roadmap_ready'
    MEETING_STARTING_NOW = 'meeting_starting_now'

    # Account + calls + auth-grade
    NEW_DEVICE_SIGN_IN = 'new_device_sign_in'
    CALL_ENDED_SUMMARY = 'call_ended_summary'
    EMAIL_VERIFY = 'email_verify'
    PASSWORD_RESET = 'password_reset'

    # Billing (audit fold — existing senders still ship the email)
    PAYMENT_SUCCEEDED = 'payment_succeeded'
    PAYMENT_FAILED = 'payment_failed'
    PAYMENT_FAILED_REMINDER = 'payment_failed_reminder'
    TRIAL_ENDING = 'trial_ending'
    SUBSCRIPTION_CANCELLED = 'subscription_cancelled'
    PLAN_CHANGED = 'plan_changed'
    LOW_BALANCE_WARNING = 'low_balance_warning'

    # Academy (audit fold — existing senders still ship the email)
    ACADEMY_MANAGER_INVITED = 'academy_manager_invited'
    ACADEMY_MANAGER_INVITE_ACCEPTED = 'academy_manager_invite_accepted'
    ACADEMY_MANAGER_REVOKED = 'academy_manager_revoked'
    ACADEMY_ENROLLMENT_INVITED = 'academy_enrollment_invited'
    ACADEMY_ENROLLMENT_ACCEPTED = 'academy_enrollment_accepted'
    ACADEMY_ENROLLMENT_REVOKED = 'academy_enrollment_revoked'
    PROJECT_MEMBER_ASSIGNED = 'project_member_assigned'

    # ── challenges ────────────────────────────────────────────────
    CHALLENGE_ENTRY_CONFIRMED = 'challenge_entry_confirmed'
    CHALLENGE_RESULTS_PUBLISHED = 'challenge_results_published'
    CHALLENGE_PRIZE_PAID = 'challenge_prize_paid'
    CHALLENGE_BREADTH_GATE = 'challenge_breadth_gate'

    # ── jobs ──────────────────────────────────────────────────────
    JOB_APPLICATION_SENT = 'job_application_sent'
    JOB_APPLICATION_RECEIVED = 'job_application_received'
    JOB_APPLICATION_WITHDRAWN = 'job_application_withdrawn'
    JOB_APPLICATION_REJECTED = 'job_application_rejected'
    JOB_TRIAL_EXTENDED = 'job_trial_extended'
    JOB_SCORECARD_REQUESTED = 'job_scorecard_requested'
    JOB_HIRING_DIGEST = 'job_hiring_digest'
    JOB_MESSAGE_TO_APPLICANT = 'job_message_to_applicant'
    JOB_MESSAGE_FROM_APPLICANT = 'job_message_from_applicant'
    JOB_STAGE_CHANGED = 'job_stage_changed'
    JOB_INTERVIEW_INVITED = 'job_interview_invited'
    JOB_INTERVIEW_EXPIRED = 'job_interview_expired'
    JOB_INTERVIEW_COMPLETED = 'job_interview_completed'

    def __str__(self) -> str:
        return self.value
