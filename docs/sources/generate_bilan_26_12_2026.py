import base64
import os
import subprocess

ASSETS_DIR = "/Users/mac/Desktop/pfe/docs/sources/assets"
OUT_HTML = "/Users/mac/Desktop/pfe/docs/sources/bilan_26_12_2026.html"
OUT_PDF = "/Users/mac/Desktop/pfe/docs/bilans/[ESI-SBA-Ecole-Souhaib] bilan 26-12-2026.pdf"


def get_b64(path):
    if os.path.exists(path):
        with open(path, "rb") as f:
            return base64.b64encode(f.read()).decode("utf-8")
    return ""


def build_html():
    esi_b64 = get_b64(os.path.join(ASSETS_DIR, "logo_esi_sba.png"))
    um_b64 = get_b64(os.path.join(ASSETS_DIR, "logo_um.png"))

    return f"""<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>[ESI-SBA-Ecole-Souhaib] Bilan d'avancement du 26 décembre 2026</title>
  <style>
    @page {{
      size: A4 portrait;
      margin: 14mm 16mm 14mm 16mm;
    }}
    * {{
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}
    body {{
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 9.5pt;
      line-height: 1.48;
      color: #1f2937;
      margin: 0;
      padding: 0;
    }}
    .logos {{
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10px;
    }}
    .logos td {{
      border: none;
      padding: 0;
      vertical-align: middle;
    }}
    .header {{
      border-top: 2px solid #1f2937;
      border-bottom: 1px solid #d1d5db;
      padding: 10px 0;
      margin-bottom: 14px;
    }}
    .header h1 {{
      font-size: 15pt;
      margin: 0 0 3px 0;
      color: #111827;
    }}
    .meta {{
      font-size: 8.8pt;
      color: #4b5563;
    }}
    h2 {{
      font-size: 11pt;
      color: #111827;
      border-bottom: 1px solid #e5e7eb;
      padding-bottom: 3px;
      margin: 15px 0 7px 0;
    }}
    p {{
      margin: 0 0 7px 0;
    }}
    ul {{
      margin: 4px 0 8px 18px;
      padding: 0;
    }}
    li {{
      margin-bottom: 4px;
    }}
    table.arch {{
      width: 100%;
      border-collapse: collapse;
      margin: 8px 0 10px 0;
      font-size: 8.6pt;
    }}
    table.arch th, table.arch td {{
      border: 1px solid #d1d5db;
      padding: 6px 8px;
      text-align: left;
      vertical-align: top;
    }}
    table.arch th {{
      background-color: #f3f4f6;
      color: #111827;
      font-weight: 600;
    }}
    .box {{
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      padding: 9px 12px;
      margin: 8px 0;
      font-size: 9pt;
    }}
    code {{
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 8.3pt;
      background: #f3f4f6;
      padding: 1px 4px;
      border-radius: 3px;
    }}
    .footer {{
      margin-top: 18px;
      padding-top: 6px;
      border-top: 1px solid #e5e7eb;
      font-size: 8pt;
      color: #6b7280;
      display: flex;
      justify-content: space-between;
    }}
  </style>
</head>
<body>

  <table class="logos">
    <tr>
      <td style="text-align:left;">
        <img src="data:image/png;base64,{esi_b64}" alt="ESI-SBA" style="height:40px;" />
      </td>
      <td style="text-align:right;">
        <img src="data:image/png;base64,{um_b64}" alt="Université de Montpellier" style="height:36px;" />
      </td>
    </tr>
  </table>

  <div class="header">
    <h1>Bilan d'avancement — Plateforme École SoutienPlus</h1>
    <div class="meta">
      <strong>Date :</strong> 26 décembre 2026 &nbsp;|&nbsp;
      <strong>Phase :</strong> Phase 1 (Pôle classique sans IA) &nbsp;|&nbsp;
      <strong>Dépôt :</strong> github.com/souhaibmk22/Ecole_AI
    </div>
  </div>

  <p>
    Ce bilan résume l'état d'avancement actuel du socle classique de la plateforme <strong>École SoutienPlus</strong>,
    l'architecture microservices en place et ce qu'il reste à terminer avant le passage à la phase IA.
  </p>

  <h2>1. Grands points réalisés</h2>
  <ul>
    <li><strong>Frontend Web unifié (Next.js 16) :</strong> intégration complète de l'interface définitive (couleurs, design et navigation conservés) sous le nom et le logo <em>École SoutienPlus</em>, sans aucune dépendance Supabase.</li>
    <li><strong>Nettoyage technique :</strong> suppression complète de la couche d'adaptation (<code>mappers.ts</code>) ; le frontend consomme directement les DTOs natifs NestJS/Prisma (<code>camelCase</code> et rôles/statuts en majuscules). Correction complète de la gestion des rôles <code>DIRECTION</code> et <code>VIE_SCOLAIRE</code> dans toutes les interfaces.</li>
    <li><strong>Catalogue, Caisse &amp; Paiements en Dinars (DA) :</strong> suppression totale des tarifs en Euro. Gestion des offres côté administration (<code>/admin/catalogue</code>), caisse et validation des échéances (<code>/admin/caisse</code>), reçus PDF imprimables, espace paiements parents (<code>/parent/paiements</code>) et suivi des séances restantes.</li>
    <li><strong>Pédagogie &amp; sécurité F02.6 :</strong> blocage visuel des élèves non autorisés dans l'espace cours, cadenas et bouton <em>Débloquer (DA)</em> sur les ressources payantes, éditeur enseignant et lecteur élève pour les devoirs <strong>QCM / Vrai-Faux auto-corrigés (/20)</strong>.</li>
    <li><strong>Messagerie encadrée (Mineurs) :</strong> onglet <em>Supervision Mineurs</em> pour l'administration et ouverture de canaux encadrés (élève, enseignant, administration, parent).</li>
    <li><strong>Vie scolaire, Planning &amp; Comptes :</strong> emploi du temps adapté à la semaine algérienne (<strong>Dim → Sam</strong>) avec hauteur proportionnelle à la durée réelle, historique des présences paginé côté serveur avec pointage des enseignants (<code>/admin/presences</code>), page <code>/profil</code> (changement de mot de passe et identité élève protégée), page <code>/prof/disponibilites</code> et auto-inscription <code>/register</code> avec génération de pseudo unique.</li>
  </ul>

  <h2>2. Architecture actuelle &amp; Microservices existants</h2>
  <div class="box">
    <strong>Flux global :</strong> Frontend Web Next.js (<code>:3005</code>) &nbsp;&rarr;&nbsp; API Gateway NestJS (<code>:4000</code>, Swagger <code>/api/docs</code>) &nbsp;&rarr;&nbsp; 5 microservices NestJS (TCP) &nbsp;&rarr;&nbsp; PostgreSQL / Prisma (<code>:5433</code>), Redis Cache (<code>:6379</code>), MinIO S3 (<code>:9000</code> / <code>:9001</code>).
  </div>

  <table class="arch">
    <thead>
      <tr>
        <th style="width:24%;">Service / Composant</th>
        <th style="width:12%;">Port</th>
        <th>Responsabilités principales</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>api-gateway</strong></td>
        <td><code>4000</code></td>
        <td>Point d'entrée REST unique, documentation Swagger, upload/streaming MinIO S3, routage TCP vers les microservices.</td>
      </tr>
      <tr>
        <td><strong>ms-auth</strong></td>
        <td><code>4001</code></td>
        <td>Authentification JWT (pseudo ou email), RBAC (7 rôles), profils protégés, changement de mot de passe, liens parent–élève.</td>
      </tr>
      <tr>
        <td><strong>ms-catalogue</strong></td>
        <td><code>4002</code></td>
        <td>Niveaux scolaires algériens, matières, gestion CRUD des offres, unités et packs en Dinars (DA).</td>
      </tr>
      <tr>
        <td><strong>ms-inscription</strong></td>
        <td><code>4003</code></td>
        <td>Inscriptions, échéanciers, caisse (paiement/statut), matrice des 4 statuts F02.6, bilans financiers et reçus PDF.</td>
      </tr>
      <tr>
        <td><strong>ms-scolarite</strong></td>
        <td><code>4004</code></td>
        <td>Classes, salles, séances/EDT, présences paginées élèves &amp; professeurs, disponibilités enseignants, audit logs et notifications.</td>
      </tr>
      <tr>
        <td><strong>ms-pedagogie</strong></td>
        <td><code>4005</code></td>
        <td>Supports de cours MinIO S3, options payantes, devoirs (Fichier, QCM, Vrai/Faux auto-notés), notes et messagerie supervisée.</td>
      </tr>
      <tr>
        <td><strong>Infrastructure Docker</strong></td>
        <td><code>5433 / 6379 / 9000</code></td>
        <td>PostgreSQL (Prisma ORM), Redis (cache), MinIO S3 (stockage des supports, copies et pièces jointes).</td>
      </tr>
      <tr>
        <td><strong>frontend-web</strong></td>
        <td><code>3005</code></td>
        <td>Application Next.js 16 (App Router, Tailwind CSS) couvrant tous les rôles : Vitrine, Direction, Admin/Vie Scolaire, Prof, Élève, Parent.</td>
      </tr>
    </tbody>
  </table>

  <h2>3. Vérifications &amp; Tests réalisés</h2>
  <ul>
    <li><strong>TypeScript &amp; Build Next.js :</strong> <code>tsc --noEmit</code> sans erreur et <code>npm run build</code> validé (26/26 pages statiques + routes dynamiques).</li>
    <li><strong>Tests unitaires backend (Jest) :</strong> suite backend exécutée sur la logique métier critique (inscriptions, caisse, scolarité).</li>
    <li><strong>Tests E2E Selenium (Chrome headless) :</strong> nouvelle suite unifiée (<code>tests/unified_pfe_selenium.e2e.js</code>) passée à <strong>8/8</strong> (vitrine sans Euro, <code>/register</code>, sidebar Direction, <code>/admin/caisse</code>, <code>/admin/catalogue</code>, présences paginées &amp; profs, <em>Supervision Mineurs</em>, <code>/prof/disponibilites</code>, <code>/profil</code>, <code>/parent/paiements</code>).</li>
  </ul>

  <h2>4. Ce qu'il reste à faire</h2>
  <ul>
    <li><strong>Partie Mobile (Flutter) :</strong> reste à développer sur le socle mobile en consommant la même API Gateway NestJS (<code>:4000</code>) — écrans principaux Élève, Parent et Enseignant (connexion, catalogue/panier DA, emploi du temps, notifications, devoirs/QCM).</li>
    <li><strong>Préparation Phase 2 (IA — à partir de janvier) :</strong> une fois la partie mobile bouclée et le socle classique validé, démarrage de l'intégration IA (tuteur pédagogique, diagnostic des lacunes, recommandations) en parallèle du volet recherche.</li>
  </ul>

  <div class="footer">
    <span>École SoutienPlus — PFE 2026/2027</span>
    <span>Bilan synthétique du 26/12/2026</span>
  </div>

</body>
</html>
"""


def main():
    os.makedirs(os.path.dirname(OUT_HTML), exist_ok=True)
    os.makedirs(os.path.dirname(OUT_PDF), exist_ok=True)
    with open(OUT_HTML, "w", encoding="utf-8") as f:
        f.write(build_html())
    print("HTML écrit :", OUT_HTML)

    chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    if os.path.exists(chrome):
        subprocess.run(
            [
                chrome,
                "--headless=new",
                "--disable-gpu",
                f"--print-to-pdf={OUT_PDF}",
                "--no-pdf-header-footer",
                f"file://{OUT_HTML}",
            ],
            check=True,
        )
        print("PDF généré :", OUT_PDF)
    else:
        print("Chrome introuvable pour générer le PDF automatiquement.")


if __name__ == "__main__":
    main()
