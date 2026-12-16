from django.contrib import admin

from apps.projects.models import Project, ProjectMembership


@admin.register(ProjectMembership)
class ProjectMembershipAdmin(admin.ModelAdmin):
    list_display = (
        'project',
        'user',
        'archetype',
        'specialization',
        'onboarding_completed_at',
        'removed_at',
        'created_at',
    )
    list_filter = ('archetype', 'specialization')
    search_fields = ('project__name', 'user__email')
    ordering = ('-created_at',)
    readonly_fields = ('id', 'created_at', 'updated_at')


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = (
        'name',
        'user',
        'status',
        'setup_step',
        'archetype',
        'specialization',
        'level',
        'created_at',
    )
    list_filter = ('status', 'archetype', 'specialization', 'level')
    search_fields = ('name', 'user__email', 'repo_full_name')
    ordering = ('-created_at',)
    readonly_fields = ('id', 'created_at', 'updated_at')
