from django.urls import path

from apps.deployments.views import (
    DeploySetupViewSet, DeployTargetViewSet, EnvironmentVariableViewSet, EnvironmentViewSet, FeatureEnvironmentViewSet, ServicePlacementViewSet,
)

setup = DeploySetupViewSet.as_view({'get': 'retrieve', 'patch': 'partial_update'})
compose_services = DeploySetupViewSet.as_view({'get': 'compose_services'})
environments = EnvironmentViewSet.as_view({'get': 'list'})
deploy = EnvironmentViewSet.as_view({'post': 'deploy'})
deployments = EnvironmentViewSet.as_view({'get': 'deployments'})
deployment = EnvironmentViewSet.as_view({'get': 'deployment'})
stop_deployment = EnvironmentViewSet.as_view({'post': 'stop_deployment'})
runtime = EnvironmentViewSet.as_view({'get': 'runtime'})
variables = EnvironmentVariableViewSet.as_view({'get': 'listing', 'post': 'create'})
variables_import = EnvironmentVariableViewSet.as_view({'post': 'import_env'})
placements = ServicePlacementViewSet.as_view({'get': 'listing'})
targets = DeployTargetViewSet.as_view({'get': 'listing', 'post': 'create'})
target = DeployTargetViewSet.as_view({'patch': 'change', 'delete': 'remove'})
target_overrides = DeployTargetViewSet.as_view({'patch': 'overrides'})
target_redeploy = DeployTargetViewSet.as_view({'post': 'redeploy'})
target_deployments = DeployTargetViewSet.as_view({'get': 'deployments'})
target_deploy = DeployTargetViewSet.as_view({'post': 'deploy'})
target_metrics = DeployTargetViewSet.as_view({'get': 'metrics'})
target_variables = DeployTargetViewSet.as_view({'get': 'variables', 'post': 'create_variable'})
target_variables_import = DeployTargetViewSet.as_view({'post': 'import_variables'})
target_variables_resolved = DeployTargetViewSet.as_view({'get': 'resolved_variables'})
placement = ServicePlacementViewSet.as_view({'put': 'place'})
branch_access = FeatureEnvironmentViewSet.as_view({'get': 'access'})
branch_deploy = FeatureEnvironmentViewSet.as_view({'post': 'deploy'})
branch_take_down = FeatureEnvironmentViewSet.as_view({'post': 'take_down'})

urlpatterns = [
    path('<uuid:project_id>/setup/', setup, name='deploy-setup'),
    path('<uuid:project_id>/setup/compose-services/', compose_services, name='deploy-setup-compose-services'),
    path('<uuid:project_id>/targets/', targets, name='deploy-targets'),
    path('<uuid:project_id>/targets/<uuid:target_id>/', target, name='deploy-target'),
    path('<uuid:project_id>/targets/<uuid:target_id>/overrides/', target_overrides, name='deploy-target-overrides'),
    path('<uuid:project_id>/targets/<uuid:target_id>/redeploy/', target_redeploy, name='deploy-target-redeploy'),
    path('<uuid:project_id>/targets/<uuid:target_id>/deployments/', target_deployments, name='deploy-target-deployments'),
    path('<uuid:project_id>/targets/<uuid:target_id>/deploy/', target_deploy, name='deploy-target-deploy'),
    path('<uuid:project_id>/targets/<uuid:target_id>/metrics/', target_metrics, name='deploy-target-metrics'),
    path('<uuid:project_id>/targets/<uuid:target_id>/variables/', target_variables, name='deploy-target-variables'),
    path('<uuid:project_id>/targets/<uuid:target_id>/variables/import/', target_variables_import, name='deploy-target-variables-import'),
    path('<uuid:project_id>/targets/<uuid:target_id>/variables/resolved/', target_variables_resolved, name='deploy-target-variables-resolved'),
    path('<uuid:project_id>/environments/', environments, name='deploy-environments'),
    path('<uuid:project_id>/branches/', branch_access, name='deploy-branch-access'),
    path('<uuid:project_id>/branches/deploy/', branch_deploy, name='deploy-branch'),
    path('<uuid:project_id>/branches/take-down/', branch_take_down, name='take-down-branch'),
    path('<uuid:project_id>/environments/<uuid:pk>/deploy/', deploy, name='deploy-environment-deploy'),
    path('<uuid:project_id>/environments/<uuid:pk>/deployments/', deployments, name='deploy-environment-deployments'),
    path('<uuid:project_id>/environments/<uuid:pk>/variables/', variables, name='deploy-environment-variables'),
    path('<uuid:project_id>/environments/<uuid:pk>/variables/import/', variables_import, name='deploy-environment-variables-import'),
    path('<uuid:project_id>/environments/<uuid:pk>/placements/', placements, name='deploy-environment-placements'),
    path('<uuid:project_id>/environments/<uuid:pk>/placements/<str:service>/', placement, name='deploy-environment-placement'),
    path('<uuid:project_id>/deployments/<uuid:deployment_id>/', deployment, name='deploy-deployment'),
    path('<uuid:project_id>/deployments/<uuid:deployment_id>/stop/', stop_deployment, name='deploy-deployment-stop'),
    path('<uuid:project_id>/deployments/<uuid:deployment_id>/runtime/', runtime, name='deploy-deployment-runtime'),
]
