"""Emeron Theme — sidebar data + bootinfo hook."""

import frappe
from frappe.desk.desktop import get_workspace_sidebar_items

ICON_MAP = [
    (["home", "dashboard"], "home"),
    (["buy", "purchase", "procurement"], "shopping-cart"),
    (["sell", "sale", "crm", "lead"], "briefcase"),
    (["stock", "inventory", "warehouse"], "package"),
    (["asset"], "server"),
    (["acc", "finance", "pay", "tax", "invoice"], "pie-chart"),
    (["manuf", "work", "build", "production"], "settings"),
    (["qual", "check"], "check-circle"),
    (["proj", "task"], "layers"),
    (["supp", "help", "ticket"], "help-circle"),
    (["user", "hr", "employee", "payroll", "people", "recruit"], "users"),
    (["web", "portal", "website"], "globe"),
    (["set", "setup", "tool", "config", "integ"], "sliders"),
    (["report", "analytic"], "bar-chart"),
    (["contain"], "package"),
]


def resolve_icon(title_or_name: str) -> str:
    val = (title_or_name or "").lower()
    for keywords, icon_name in ICON_MAP:
        for kw in keywords:
            if kw in val:
                return icon_name
    return "grid"


def _slugify(name: str) -> str:
    return (name or "").lower().replace(" ", "-")


@frappe.whitelist()
def get_desktop_pages():
    """Workspaces grouped as public/private with nested children."""
    try:
        data = get_workspace_sidebar_items()
    except Exception:
        return {"public_pages": [], "private_pages": []}

    pages = [p for p in (data.get("pages") or []) if not p.get("is_hidden")]
    parent_pages = [p for p in pages if not p.get("parent_page")]

    for parent in parent_pages:
        parent["icon_name"] = resolve_icon(parent.get("title") or parent.get("name"))
        parent["slug"] = _slugify(parent.get("name"))
        children = [c for c in pages if c.get("parent_page") == parent.get("name")]
        for child in children:
            child["icon_name"] = resolve_icon(child.get("title") or child.get("name"))
            child["slug"] = _slugify(child.get("name"))
        parent["child_workspace"] = children

    return {
        "public_pages": [p for p in parent_pages if p.get("public")],
        "private_pages": [p for p in parent_pages if not p.get("public")],
    }


def boot_session(bootinfo):
    """extend_bootinfo hook — expose branding to the client."""
    try:
        bootinfo.emeron = {
            "brand": "Emeron Infospace",
            "logo_initial": "E",
        }
    except Exception:
        pass
