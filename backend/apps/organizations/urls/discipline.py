"""A workspace's disciplines, managed in its settings."""

from django.urls import path

from apps.organizations.views.discipline_detail import DisciplineDetailView
from apps.organizations.views.discipline_list import DisciplineListView

urlpatterns = [
    path('<uuid:org_id>/disciplines/', DisciplineListView.as_view(), name='organization-disciplines'),
    path('<uuid:org_id>/disciplines/<str:key>/', DisciplineDetailView.as_view(), name='organization-discipline'),
]
