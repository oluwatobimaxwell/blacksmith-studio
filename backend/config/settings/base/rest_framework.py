"""
DRF + drf-spectacular configuration.

The `ENUM_NAME_OVERRIDES` map pins generated enum names so the TS
client doesn't flake whenever two models reuse the same field name
(`kind` on Conversation and on Call, for instance — without this,
drf-spectacular falls back to hash-suffixed names that change every
regen).
"""

REST_FRAMEWORK = {
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'apps.users.authentication.LastSeenJWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_PAGINATION_CLASS': 'utils.pagination.StandardPageNumberPagination',
    'PAGE_SIZE': 20,
    'DEFAULT_FILTER_BACKENDS': [
        'django_filters.rest_framework.DjangoFilterBackend',
    ],
    # Custom handler maps billing's QuotaExceeded and standing refusals
    # to HTTP 402 with the structured payload the FE callout reads;
    # falls back to DRF's default for everything else.
    'EXCEPTION_HANDLER': 'utils.exceptions.custom_exception_handler',
}

SPECTACULAR_SETTINGS = {
    'TITLE': 'Blacksmith Studio API',
    'DESCRIPTION': 'API documentation for Blacksmith Studio.',
    'VERSION': '1.0.0',
    'OAS_VERSION': '3.1.0',
    'SERVE_INCLUDE_SCHEMA': False,
    'PREPROCESSING_HOOKS': ['utils.schema_endpoints.first_of_each'],
    'COMPONENT_SPLIT_REQUEST': True,
    'SWAGGER_UI_DIST': 'SIDECAR',
    'SWAGGER_UI_FAVICON_HREF': 'SIDECAR',
    'REDOC_DIST': 'SIDECAR',
    'ENUM_NAME_OVERRIDES': {
        'DocumentFormatEnum': 'apps.projects.models.enums.document_format.DocumentFormat',
        'DeliveryModeEnum': 'apps.projects.models.enums.delivery_mode.DeliveryMode',
        'FlowMomentEnum': 'apps.sprints.models.enums.flow_moment.FlowMoment',
        'FlowDraftPartEnum': 'apps.sprints.models.enums.flow_draft_part.FlowDraftPart',
        'FlowActionKindEnum': 'apps.sprints.models.enums.flow_action_kind.FlowActionKind',
        'FlowActionRunStatusEnum': 'apps.sprints.models.enums.flow_action_run_status.FlowActionRunStatus',
        'BuiltInAppEnum': 'apps.studio_apps.models.enums.built_in_app.BuiltInApp',
        'DataAreaEnum': 'apps.studio_apps.models.enums.data_area.DataArea',
        'DataAccessEnum': 'apps.studio_apps.models.enums.data_access.DataAccess',
        'ContentOriginEnum': 'apps.projects.models.enums.content_origin.ContentOrigin',
        'TriggerEnum': 'apps.previews.enums.release_trigger.ReleaseTrigger',
        'TargetEnum': [('backend', 'Backend'), ('frontend', 'Frontend')],
        'PreviewVariableTargetEnum': 'apps.previews.enums.variable_target.VariableTarget',
        'MachineStateEnum': 'apps.machines.enums.MachineState',
        'NodeRoleEnum': 'apps.machines.enums.NodeRole',
        'DeployModeEnum': 'apps.machines.enums.DeployMode',
        'DeploymentStateEnum': 'apps.deployments.enums.deployment_state.DeploymentState',
        'DeployTriggerEnum': 'apps.deployments.enums.deploy_trigger.DeployTrigger',
        'EnvironmentKindEnum': 'apps.deployments.enums.environment_kind.EnvironmentKind',
        'RuntimeStateEnum': 'apps.deployments.enums.runtime_state.RuntimeState',
        'DesignNoteStateEnum': 'apps.sprints.models.design_note_state.DesignNoteState',
        'DesignNoteWidthEnum': 'apps.sprints.models.design_note_width.DesignNoteWidth',
        'CheckRequestStatusEnum': 'apps.ai.models.check_request_status.CheckRequestStatus',
        'CheckRequestOutcomeEnum': 'apps.ai.models.check_request_outcome.CheckRequestOutcome',
        'QaCaseResultEnum': 'apps.sprints.models.qa_case.QaCaseResult',
        'QaCaseKindEnum': 'apps.sprints.models.qa_case.QaCaseKind',
        'ConversationKindEnum': 'apps.ai.models.conversation.ConversationKind',
        'CallKindEnum': 'apps.ai.models.call.CallKind',
        'CallStatusEnum': 'apps.ai.models.call.CallStatus',
        'CallTurnRoleEnum': 'apps.ai.models.call.CallTurnRole',
        'SprintStatusEnum': 'apps.sprints.models.sprint.SprintStatus',
        'SprintMemberRoleEnum': 'apps.sprints.models.sprint_member.SprintMemberRole',
        'TaskStatusEnum': 'apps.sprints.models.task.TaskStatus',
        'AppTicketStatusEnum': 'apps.studio_apps.utils.app_ticket_status.APP_STATUS_CHOICES',
        'TaskPriorityEnum': 'apps.sprints.models.task.TaskPriority',
        # Pinned so reusing the Project enums across the workspace-project
        # admin serializer can't collision-rename them (e.g. status →
        # Status244Enum), which would break the FE's stable imports.
        'ProjectStatusEnum': 'apps.projects.models.project.ProjectStatus',
        'SetupStatusEnum': 'apps.projects.models.project.SetupStatus',
        'SetupStepEnum': 'apps.projects.models.project.SetupStep',
        'ManagerRoleEnum': 'apps.organizations.enums.ManagerRole',
        # ManagerStatus and EnrollmentStatus share the same value-set
        # (active/invited/removed), so drf-spectacular collapses them into
        # one component. A single override names it; a second entry for
        # ManagerStatus would be "two names for one choice set" (a schema
        # generation error), so it's intentionally omitted.
        'EnrollmentStatusEnum': 'apps.organizations.enums.EnrollmentStatus',
        'OrganizationKindEnum': 'apps.organizations.enums.OrganizationKind',
        # Shared by billing usage history and the project dashboard.
        'GranularityEnum': 'utils.time_buckets.Granularity',
        'SubscriptionStatusEnum': 'apps.billing.enums.SubscriptionStatus',
        'PaymentProviderEnum': 'apps.billing.enums.PaymentProvider',
        'UsageMetricEnum': 'apps.billing.enums.UsageMetric',
        'PeriodKindEnum': 'apps.billing.enums.PeriodKind',
        'PaymentProviderEventStatusEnum': 'apps.billing.enums.PaymentProviderEventStatus',
        'CreditPurchaseStatusEnum': 'apps.billing.enums.CreditPurchaseStatus',
        'InvoiceStatusEnum': 'apps.billing.enums.InvoiceStatus',
        'PriceIntervalEnum': 'apps.billing.enums.PriceInterval',
        'AgentSlugEnum': 'apps.ai.agent_slugs.AgentSlug',
    },
}
