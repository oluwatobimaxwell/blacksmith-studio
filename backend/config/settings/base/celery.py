"""
Celery — background task queue + periodic scheduler.

Broker URLs are env-derived (`env.py`); this module owns serialization
defaults, worker tuning, and the beat schedule. Add new entries to
`CELERY_BEAT_SCHEDULE` as features need them.
"""

from celery.schedules import crontab

from config.settings.base.__utils__ import running_tests

CELERY_ACCEPT_CONTENT = ['json']
CELERY_TASK_SERIALIZER = 'json'
CELERY_RESULT_SERIALIZER = 'json'
CELERY_TIMEZONE = 'UTC'
# Tasks must opt in to retries explicitly. Stops noisy, automatic retry
# storms when a task hits an unrecoverable error.
CELERY_TASK_ACKS_LATE = True
CELERY_WORKER_PREFETCH_MULTIPLIER = 1

# Test runs (`python manage.py test`) get a memory broker so `.delay()`
# succeeds without a real Redis — CI doesn't ship one. Tasks are NOT
# auto-executed eagerly: tests that want a task's side effects call
# the task function directly (e.g. `deliver_notification(receipt.id)`),
# and the dispatch-then-deliver pattern several test suites use only
# works if the deferred enqueue stays deferred.
if running_tests():
    CELERY_BROKER_URL = 'memory://'
    CELERY_RESULT_BACKEND = 'cache+memory://'
    # Test baseline: `plan` billing. The bulk of the billing suite
    # asserts plan-mode gating (limits, past-due), so pin it here rather
    # than annotating every class — the deployment default is `credit`.
    # Credit-mode tests opt in with `@override_settings(BILLING_MODE=...)`.
    BILLING_MODE = 'plan'

CELERY_BEAT_SCHEDULE: dict = {
    # Flow projects' stages filled as room opens: a pull is asked for on each change, and this makes up one lost on
    # the way.
    'sprints-flow-auto-pull': {
        'task': 'sprints.flow_auto_pull_all',
        'schedule': 300.0,
    },
    # Flow stage actions a lost job left queued, sent to a worker again.
    'sprints-flow-recover-actions': {
        'task': 'sprints.flow_recover_actions',
        'schedule': 300.0,
    },
    # The scheduler's sign of life, read by the instance's Scheduler check.
    'instance-beat-heartbeat': {
        'task': 'instance.beat_heartbeat',
        'schedule': 60.0,
    },
    # The OSV vulnerability databases, copied into our bucket for scans to read offline, before the night's scans.
    'security-refresh-osv-mirror': {
        'task': 'security.refresh_osv_mirror',
        'schedule': crontab(minute=10, hour=1),
    },
    # Every project's packages and secrets, scanned once a night.
    'security-nightly-scans': {
        'task': 'security.nightly_scans',
        'schedule': crontab(minute=30, hour=2),
    },
    # Erases accounts whose 14 days to change their mind are over.
    # Hourly, so an account goes within the hour it is due.
    'users-erase-due-accounts': {
        'task': 'users.erase_due_accounts',
        'schedule': crontab(minute=7),
    },
    # A linked machine's connection can die without saying so: one silent
    # past 90s is shown offline.
    'machines-sweep': {
        'task': 'machines.sweep',
        'schedule': crontab(minute='*'),
    },
    # Machines' readings for their graphs are kept a week.
    'machines-prune-samples': {
        'task': 'machines.prune_samples',
        'schedule': crontab(minute=23),
    },
    # A deploy whose server stopped saying how it went is failed, not left running.
    'deployments-sweep': {
        'task': 'deployments.sweep',
        'schedule': crontab(minute='*/5'),
    },
    # A command nobody answered in time expires on its card without anyone reading the list.
    'deployments-settle-server-commands': {
        'task': 'deployments.settle_server_commands',
        'schedule': crontab(minute='*'),
    },
    # Removes agent sandboxes nobody released: a worker killed
    # mid-run, a session whose review never arrived, a node that
    # rebooted and left rows claiming containers that are gone.
    # Every 5 minutes, which puts a stray at most that long past the
    # 15-minute idle window. Returns immediately when sandboxes are
    # off, so it costs nothing where the feature is dark.
    'sandboxes-reconcile': {
        'task': 'sandboxes.reconcile',
        'schedule': crontab(minute='*/5'),
    },
    # Apps' hosted backends run while their app is installed: this starts one that crashed or that a restart took
    # down, and stops one whose app was suspended or removed.
    'studio-apps-reconcile-backends': {
        'task': 'studio_apps.reconcile_backends',
        'schedule': crontab(minute='*/5'),
    },
    # What apps' backends kept, once their app was removed 30 days ago, files they were granted and never put, and
    # their audit entries older than 180 days.
    'studio-apps-purge-data': {
        'task': 'studio_apps.purge_app_data',
        'schedule': crontab(hour=3, minute=41),
    },
    # Ends runs whose worker died (a restart, a deploy, a crash), which
    # otherwise say "working" forever, and carries each on once. A run is
    # only taken for dead after ten silent minutes, so this every 2.
    'sprints-sweep-dead-runs': {
        'task': 'sprints.sweep_dead_runs',
        'schedule': crontab(minute='*/2'),
    },
    # Files uploaded straight to the bucket and never attached, a day on.
    'uploads-sweep-abandoned': {
        'task': 'uploads.sweep_abandoned',
        'schedule': crontab(minute=17),
    },
    # Emails every trialing subscription whose trial ends in the next
    # 3 days. Daily at 07:30 UTC — fires after the sprint kickoff
    # tasks so the worker isn't contending with them.
    'billing-trial-ending-sweep': {
        'task': 'apps.billing.tasks.trial_ending_email_sweep',
        'schedule': crontab(hour=7, minute=30),
    },
    # Alerts owners/billing managers when a workspace's purchased
    # credit balance drops below its threshold. Every 30 min; the
    # per-wallet one-shot guard keeps it from re-firing per crossing.
    'billing-low-balance-alert-sweep': {
        'task': 'billing.low_balance_alert_sweep',
        'schedule': crontab(minute='*/30'),
    },
    # Trials past their end without a plan become expired. Hourly, so a
    # trial ends within the hour it should.
    'billing-trial-expiry-sweep': {
        'task': 'billing.trial_expiry_sweep',
        'schedule': crontab(minute=5),
    },
    # Moves subscriptions on a retired plan price to the new one a week
    # before they renew, and emails them. Daily, after the trial sweep.
    'billing-price-change-rollout': {
        'task': 'billing.price_change_rollout',
        'schedule': crontab(hour=7, minute=45),
    },
    # Paystack sends nothing when a cancelled subscription runs out, so
    # those past their period end are read again. Hourly.
    'billing-subscription-end-sweep': {
        'task': 'billing.subscription_end_sweep',
        'schedule': crontab(minute=20),
    },
    # Brings preview rows and the preview node into line, and puts
    # environments nobody has deployed or visited for their size's idle
    # minutes to sleep. Every five minutes, since the smallest size
    # sleeps after thirty. Returns at once where previews are off.
    'previews-sync': {
        'task': 'previews.sync',
        'schedule': crontab(minute='*/5'),
    },
    # Each preview database against its size's limit. Nightly: the host
    # measures every volume to answer.
    'previews-database-sizes': {
        'task': 'previews.database_sizes',
        'schedule': crontab(hour=3, minute=30),
    },
    # Promotes planned sprints whose start_date has arrived to
    # `active`, attributed to Adaeze. Once a day at 07:00 UTC — the
    # apprentice model is agent-driven, so the EM does the kickoff
    # on a clock instead of waiting for a 1:1.
    'sprints-auto-start-due': {
        'task': 'sprints.auto_start_due_sprints',
        'schedule': crontab(hour=7, minute=0),
    },
    # Mirror of the kickoff: drops an EM nudge on active sprints
    # that slipped past their end_date. Idempotent — the note is
    # fully derived from sprint state.
    'sprints-flag-overdue': {
        'task': 'sprints.flag_overdue_sprints',
        'schedule': crontab(hour=7, minute=5),
    },
    # The one morning email — team roll-up + unread DMs + unread docs
    # + overdue sprints + unclaimed work, per teammate. Hourly, but
    # each run only processes the org cohort whose LOCAL time is the
    # delivery hour (~07:00), so everyone gets it in their own morning.
    # Not gated on STANDUPS_ENABLED: the folded sections no longer ship
    # their own emails, so gating here would silently drop them.
    'notifications-morning-digest-tick': {
        'task': 'notifications.morning_digest_tick',
        'schedule': crontab(minute=0),
    },
    # Daily one-day-before-end notification for active sprints. Moved
    # out of the morning block (was 07:15) — it is a nudge with no
    # morning-specific value, and the 07:00–08:15 pile-up was the
    # whole problem. Idempotent on dispatcher dedupe.
    'notifications-sprint-ending-soon-sweep': {
        'task': 'notifications.sprint_ending_soon_sweep',
        'schedule': crontab(hour=13, minute=0),
    },
    # In-app receipts only — the email folded into the morning digest
    # (`email_eligible = False` on the handler). Still swept globally
    # so users outside a digest-eligible org keep the inbox entry.
    'notifications-dm-unread-digest-sweep': {
        'task': 'notifications.dm_unread_digest_sweep',
        'schedule': crontab(hour=8, minute=0),
    },
    # Same: in-app receipt only, email folded into the morning digest.
    'notifications-doc-digest-sweep': {
        'task': 'notifications.doc_digest_sweep',
        'schedule': crontab(hour=8, minute=5),
    },
    # Daily nudge for projects sitting in setup_status=INCOMPLETE
    # more than 24h after creation. Per-project, date-bucket dedupe.
    'notifications-project-setup-incomplete-sweep': {
        'task': 'notifications.project_setup_incomplete_sweep',
        'schedule': crontab(hour=13, minute=20),
    },
    # Re-reads pull requests behind done tickets that no webhook has
    # confirmed lately. Every 15 minutes: the warning it corrects is a
    # standing one, so the cost of being wrong is measured in how long
    # it stays wrong, and a healthy fleet makes no API calls at all.
    'github-refresh-stale-pull-requests': {
        'task': 'github.refresh_stale_pull_requests',
        'schedule': crontab(minute='*/15'),
    },
    # Whether each project's repository is public, for the links on
    # public profiles. Hourly; each project is only asked once a day.
    'github-refresh-repo-visibility': {
        'task': 'github.refresh_repo_visibility',
        'schedule': crontab(minute=20),
    },
    # Overnight developer activity summaries. Hourly on purpose: each
    # run only processes the org cohort whose LOCAL time is the
    # generation hour (~02:00), spreading a global fleet across 24
    # waves. No-op when STANDUPS_ENABLED is off.
    'standups-generation-tick': {
        'task': 'standups.generation_tick',
        'schedule': crontab(minute=0),
    },
    # The EM's async standup in #standups. Hourly for the same reason:
    # each run only asks where the local clock reads the morning hour.
    'standups-prompt-tick': {
        'task': 'standups.prompt_tick',
        'schedule': crontab(minute=5),
    },
}
