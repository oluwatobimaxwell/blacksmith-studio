from django.contrib import admin

from apps.organizations.models import (
    Enrollment,
    Organization,
    OrganizationManager,
)


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'billing_email', 'created_by', 'created_at')
    search_fields = ('name', 'slug', 'billing_email', 'created_by__email')
    ordering = ('-created_at',)
    readonly_fields = ('id', 'created_at', 'updated_at')


@admin.register(OrganizationManager)
class OrganizationManagerAdmin(admin.ModelAdmin):
    list_display = (
        'organization', 'user', 'invited_email',
        'role', 'status', 'created_at',
    )
    list_filter = ('role', 'status')
    search_fields = (
        'organization__name', 'organization__slug',
        'user__email', 'invited_email',
    )
    ordering = ('-created_at',)
    readonly_fields = (
        'id', 'invited_at', 'accepted_at', 'invite_token',
        'invite_expires_at', 'created_at', 'updated_at',
    )


@admin.register(Enrollment)
class EnrollmentAdmin(admin.ModelAdmin):
    list_display = (
        'organization', 'user', 'invited_email',
        'status', 'created_at',
    )
    list_filter = ('status',)
    search_fields = (
        'organization__name', 'organization__slug',
        'user__email', 'invited_email',
    )
    ordering = ('-created_at',)
    readonly_fields = (
        'id', 'invited_at', 'accepted_at', 'invite_token',
        'invite_expires_at', 'created_at', 'updated_at',
    )
