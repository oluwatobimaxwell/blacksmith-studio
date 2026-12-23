from django.urls import path

from apps.sprints.flow.views import FlowBlockView, FlowBoardView, FlowSettingsView, FlowUrgentView

urlpatterns = [
    path('<uuid:project_id>/', FlowBoardView.as_view(), name='flow-board'),
    path('<uuid:project_id>/settings/', FlowSettingsView.as_view(), name='flow-settings'),
    path('tickets/<uuid:task_id>/block/', FlowBlockView.as_view(), name='flow-ticket-block'),
    path('tickets/<uuid:task_id>/urgent/', FlowUrgentView.as_view(), name='flow-ticket-urgent'),
]
