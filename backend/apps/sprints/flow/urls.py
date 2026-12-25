from django.urls import path

from apps.sprints.flow.views import (
    DeliverySwitchView,
    FlowBlockView,
    FlowBoardView,
    FlowDraftApproveView,
    FlowDraftsView,
    FlowDraftView,
    FlowLifecycleView,
    FlowSettingsView,
    FlowUrgentView,
)

urlpatterns = [
    path('<uuid:project_id>/', FlowBoardView.as_view(), name='flow-board'),
    path('<uuid:project_id>/switch/', DeliverySwitchView.as_view(), name='flow-switch'),
    path('<uuid:project_id>/settings/', FlowSettingsView.as_view(), name='flow-settings'),
    path('tickets/<uuid:task_id>/drafts/', FlowDraftsView.as_view(), name='flow-ticket-drafts'),
    path('tickets/<uuid:task_id>/drafts/<str:part>/', FlowDraftView.as_view(), name='flow-ticket-draft'),
    path(
        'tickets/<uuid:task_id>/drafts/<str:part>/approve/',
        FlowDraftApproveView.as_view(),
        name='flow-ticket-draft-approve',
    ),
    path('tickets/<uuid:task_id>/lifecycle/', FlowLifecycleView.as_view(), name='flow-ticket-lifecycle'),
    path('tickets/<uuid:task_id>/block/', FlowBlockView.as_view(), name='flow-ticket-block'),
    path('tickets/<uuid:task_id>/urgent/', FlowUrgentView.as_view(), name='flow-ticket-urgent'),
]
