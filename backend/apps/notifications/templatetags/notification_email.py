"""Template tags / filters used by the notification email partials.

Keeps the partials free of inline Python — `{% agent_avatar slug %}`
reads cleaner than the same call buried in a handler's context dict
and lets a template author add a sender mention without round-tripping
through Python.
"""

from __future__ import annotations

from datetime import datetime

from django import template

from apps.notifications.emails.email_product import EmailProduct
from apps.notifications.emails.palette import EmailPalette
from apps.notifications.utils import agent_avatar_url, agent_display_name, agent_initial

register = template.Library()


@register.simple_tag
def agent_avatar(slug: str) -> str:
    """Absolute URL for `<slug>.png` (or empty string)."""
    return agent_avatar_url(slug)


@register.simple_tag(takes_context=True)
def email_product(context) -> EmailProduct:
    """The product the email comes from: the app at `site_url`, else the one its button opens."""
    return EmailProduct.opening(context.get('site_url') or context.get('cta_url') or '')


@register.simple_tag
def agent_name(slug: str) -> str:
    """Display label for an agent slug — `<name> (<role tag>)`."""
    return agent_display_name(slug)


@register.simple_tag
def agent_name_by_role(role_key: str) -> str:
    """Bare display NAME for whoever currently fills a role, resolved
    from the persona so email copy never hardcodes it. e.g.
    `{% agent_name_by_role 'em' %}` → 'Adaeze'."""
    try:
        from apps.ai.utils.agent_identity import agent_display_name as name_for_role
        return name_for_role(role_key)
    except Exception:
        return (role_key or '').upper()


@register.simple_tag
def agent_names_by_roles(role_keys: str) -> str:
    """Several roles' names as a list for copy to finish:
    `{% agent_names_by_roles 'em,tl,pm' as team %}` → 'Adaeze, Tunde,
    Ifeoma', then "{{ team }} and the rest …"."""
    return ', '.join(agent_name_by_role(key.strip()) for key in role_keys.split(',') if key.strip())


@register.filter
def initial(value: str) -> str:
    """First letter, upper-cased — `{{ agent_label|initial }}`."""
    return agent_initial(value)


@register.simple_tag
def color(name: str, mode: str = 'light') -> str:
    """A brand colour: `{% color 'ink' %}`, `{% color 'ink' 'dark' %}`."""
    return EmailPalette.color(name, mode)


@register.simple_tag
def font(name: str) -> str:
    """A font stack: `{% font 'sans' %}` or `{% font 'mono' %}`."""
    return EmailPalette.font(name)


@register.simple_tag
def font_href() -> str:
    """The stylesheet that loads the emails' web fonts."""
    return EmailPalette.FONT_HREF


@register.simple_tag
def current_year() -> int:
    """Footer copyright year. Wrapped so templates don't drag datetime."""
    return datetime.utcnow().year
