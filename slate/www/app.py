"""Slate — overrides Frappe's /app template to inject the shell."""

import json
import re

import frappe
import frappe.sessions
from frappe import _
from frappe.utils.jinja_globals import is_rtl

from slate.api.sidebar import get_desktop_pages

SCRIPT_TAG_PATTERN = re.compile(r"\<script[^<]*\</script\>")
CLOSING_SCRIPT_TAG_PATTERN = re.compile(r"</script\>")


def get_context(context):
    if frappe.session.user == "Guest":
        frappe.throw(_("Log in to access this page."), frappe.PermissionError)
    elif (
        frappe.db.get_value("User", frappe.session.user, "user_type", order_by=None)
        == "Website User"
    ):
        frappe.throw(_("You are not permitted to access this page."), frappe.PermissionError)

    hooks = frappe.get_hooks()
    try:
        boot = frappe.sessions.get()
    except Exception as e:
        raise frappe.SessionBootFailed from e

    csrf_token = frappe.sessions.get_csrf_token()
    frappe.db.commit()

    boot_json = frappe.as_json(boot, indent=None, separators=(",", ":"))
    boot_json = SCRIPT_TAG_PATTERN.sub("", boot_json)
    boot_json = CLOSING_SCRIPT_TAG_PATTERN.sub("", boot_json)

    include_js = hooks.get("app_include_js", []) + frappe.conf.get("app_include_js", [])
    include_css = hooks.get("app_include_css", []) + frappe.conf.get("app_include_css", [])
    include_icons = hooks.get("app_include_icons", [])
    if hasattr(frappe.local, "preload_assets"):
        frappe.local.preload_assets["icons"].extend(include_icons)

    try:
        menu_data = get_desktop_pages()
    except Exception:
        menu_data = {"public_pages": [], "private_pages": []}

    context.update({
        "no_cache": 1,
        "build_version": frappe.utils.get_build_version(),
        "include_js": include_js,
        "include_css": include_css,
        "include_icons": include_icons,
        "layout_direction": "rtl" if is_rtl() else "ltr",
        "lang": frappe.local.lang,
        "sounds": hooks.get("sounds", []),
        "boot": boot if context.get("for_mobile") else json.loads(boot_json),
        "desk_theme": boot.get("desk_theme") or "Light",
        "csrf_token": csrf_token,
        "google_analytics_id": frappe.conf.get("google_analytics_id"),
        "google_analytics_anonymize_ip": frappe.conf.get("google_analytics_anonymize_ip"),
        "app_name": (
            frappe.get_website_settings("app_name")
            or frappe.get_system_settings("app_name")
            or "Slate"
        ),
        "menu_data": menu_data,
        "app_logo": boot.get("app_logo_url"),
        # Brand: by default the sidebar shows only the square logo
        # tile; deployments that want text next to it set `slate_brand`
        # in site_config.json. The `slate_logo_initial` controls the
        # single letter rendered inside the logo tile.
        "slate_brand": frappe.conf.get("slate_brand") or "",
        "slate_logo_initial": frappe.conf.get("slate_logo_initial") or "S",
        "favicon": (
            frappe.get_website_settings("favicon")
            or "/assets/frappe/images/frappe-favicon.svg"
        ),
    })

    return context
