from django.contrib import admin
from django.urls import include, path, re_path

from .applications import servir

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("stock.urls")),
    # Interfaces de l'ERP (07/12/2026) : /stock/ GestiStock, /gded/ GDED, et l'accueil à la racine (en dernier).
    re_path(r"^(?P<prefixe>stock|gded)(?:/(?P<chemin>.*))?$", servir),
    re_path(r"^(?P<chemin>(?!api/|admin/|static/).*)$", servir, {"prefixe": ""}),
]
