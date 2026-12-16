from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.previews.views import PreviewUsageView, PreviewVariableViewSet, PreviewViewSet

router = DefaultRouter()
router.register('', PreviewViewSet, basename='preview')

variables = PreviewVariableViewSet.as_view({'get': 'listing', 'post': 'create'})
variable = PreviewVariableViewSet.as_view({'patch': 'partial_update', 'delete': 'destroy'})
variables_import = PreviewVariableViewSet.as_view({'post': 'import_env'})

urlpatterns = [
    path('workspaces/<uuid:org_id>/usage/', PreviewUsageView.as_view(), name='preview-workspace-usage'),
    path('<uuid:project_id>/variables/', variables, name='preview-variables'),
    path('<uuid:project_id>/variables/import/', variables_import, name='preview-variables-import'),
    path('<uuid:project_id>/variables/<uuid:pk>/', variable, name='preview-variable'),
    *router.urls,
]
