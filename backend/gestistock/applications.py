"""Interfaces de l'ERP servies par Django, chacune sous son chemin (07/12/2026).

Un seul serveur, une seule adresse, en local comme en ligne :
    /          accueil de l'ERP   (Interface de l'ERP/dist)
    /stock/    GestiStock         (frontend/dist)
    /gded/     GDED               (GDED/Frontend/dist)
    /api/      le serveur commun ; /admin/ l'administration Django.
Chaque interface est construite une fois (npm run build : demarrer-erp.bat le fait). Une interface pas encore
construite affiche un message clair au lieu d'une erreur.
Pour ajouter une application : une ligne dans APPLICATIONS (son chemin et son dossier dist).
"""
import mimetypes
from pathlib import Path

from django.http import FileResponse, Http404, HttpResponse, HttpResponseRedirect
from django.views.decorators.http import require_GET

RACINE = Path(__file__).resolve().parent.parent.parent  # dossier « ERP de HBC »

# chemin dans l'adresse -> (nom affiché, dossier construit)
APPLICATIONS = {
    "stock": ("GestiStock", RACINE / "frontend" / "dist"),
    "gded": ("GDED", RACINE / "GDED" / "Frontend" / "dist"),
    "": ("Accueil de l'ERP", RACINE / "Interface de l'ERP" / "dist"),
}

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("font/woff", ".woff")


def _fichier(dossier: Path, chemin: str):
    """Fichier demandé s'il existe dans le dossier construit (jamais en dehors), sinon None."""
    if not chemin:
        return None
    cible = (dossier / chemin).resolve()
    try:
        cible.relative_to(dossier.resolve())
    except ValueError:
        return None
    return cible if cible.is_file() else None


@require_GET
def servir(request, prefixe, chemin=""):
    if prefixe not in APPLICATIONS:
        raise Http404()
    # /stock -> /stock/ (les adresses relatives de l'interface en ont besoin)
    if prefixe and not request.path.endswith("/") and not chemin:
        return HttpResponseRedirect(request.path + "/")
    nom, dossier = APPLICATIONS[prefixe]
    if not (dossier / "index.html").is_file():
        return HttpResponse(
            f"<!doctype html><meta charset='utf-8'><title>{nom}</title>"
            f"<body style='font-family:sans-serif;padding:40px;color:#383838'>"
            f"<h1 style='font-size:20px'>{nom} n'est pas encore construit</h1>"
            f"<p>Relancez <b>demarrer-erp.bat</b> (il construit les interfaces au démarrage).</p>"
            f"<p style='color:#626262'>Dossier attendu : {dossier}</p></body>",
            status=503,
        )
    fichier = _fichier(dossier, chemin)
    if fichier is None:
        # Fichier de ressource introuvable (assets/…) : vraie erreur 404. Sinon : la page de l'application.
        if "." in chemin.rsplit("/", 1)[-1]:
            raise Http404()
        fichier = dossier / "index.html"
    reponse = FileResponse(open(fichier, "rb"), content_type=mimetypes.guess_type(str(fichier))[0])
    # index.html toujours relu ; les fichiers de assets/ ont un nom qui change à chaque construction.
    if fichier.name == "index.html":
        reponse["Cache-Control"] = "no-cache"
    elif "/assets/" in fichier.as_posix():
        reponse["Cache-Control"] = "public, max-age=31536000, immutable"
    return reponse
