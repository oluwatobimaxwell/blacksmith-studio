from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from apps.users.models import AccountExitFeedback, CustomUser


@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    model = CustomUser
    list_display = ('email', 'first_name', 'last_name', 'is_staff', 'date_joined')
    list_filter = ('is_staff', 'is_superuser', 'is_active')
    search_fields = ('email', 'first_name', 'last_name')
    ordering = ('-date_joined',)

    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Personal info', {'fields': ('first_name', 'last_name')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Important dates', {'fields': ('last_login', 'date_joined')}),
    )

    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'first_name', 'password1', 'password2'),
        }),
    )


@admin.register(AccountExitFeedback)
class AccountExitFeedbackAdmin(admin.ModelAdmin):
    """Why people deleted their accounts, read-only: the answers name nobody and are not ours to change."""

    list_display = ('created_at', 'reason', 'details')
    list_filter = ('reason',)
    search_fields = ('details',)
    ordering = ('-created_at',)
    readonly_fields = ('reason', 'details', 'created_at')

    def has_add_permission(self, request) -> bool:
        return False

    def has_change_permission(self, request, obj=None) -> bool:
        return False
