app_name = "emeron_theme"
app_title = "Emeron Theme"
app_publisher = "Emeron Infospace"
app_description = "Emeron Custom ERPNext Theme"
app_email = "ibalajib97@gmail.com"
app_license = "mit"

# Desk assets
app_include_css = ["/assets/emeron_theme/css/emeron_theme.css"]
app_include_js = ["/assets/emeron_theme/js/emeron_theme.js"]

# Bootinfo — expose branding to client
extend_bootinfo = "emeron_theme.api.sidebar.boot_session"
