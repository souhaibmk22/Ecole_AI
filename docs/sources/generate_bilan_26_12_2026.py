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
  <title>[ESI-SBA-Ecole-Souhaib] Bilan d'avancement — Sprint 3 (26/12/2026)</title>
  <style>
    @page {{
      size: A4 portrait;
      margin: 12mm 15mm 14mm 15mm;
    }}
    * {{
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}
    body {{
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 9pt;
      line-height: 1.44;
      color: #222222;
      margin: 0;
      padding: 0;
    }}
    .logos {{
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 6px;
    }}
    .logos td {{
      border: none;
      padding: 0;
      vertical-align: middle;
    }}
    .title-block {{
      margin-bottom: 10px;
    }}
    .title-block h1 {{
      font-size: 14.5pt;
      margin: 0 0 2px 0;
      color: #111827;
      letter-spacing: -0.01em;
    }}
    .title-block .subtitle {{
      font-size: 9.8pt;
      font-weight: 600;
      color: #374151;
      margin: 0 0 2px 0;
    }}
    .title-block .ref {{
      font-size: 8pt;
      color: #6b7280;
    }}
    table.meta, table.grid {{
      width: 100%;
      border-collapse: collapse;
      margin: 7px 0 11px 0;
      font-size: 8.5pt;
      page-break-inside: avoid;
    }}
    .page-break {{
      page-break-before: always;
    }}
    table.meta td, table.grid th, table.grid td {{
      border: 1px solid #d1d5db;
      padding: 5px 8px;
      text-align: left;
      vertical-align: top;
    }}
    table.meta td.label {{
      width: 22%;
      background-color: #f3f4f6;
      font-weight: 600;
      color: #111827;
    }}
    table.grid th {{
      background-color: #f3f4f6;
      font-weight: 600;
      color: #111827;
    }}
    h2 {{
      font-size: 10.5pt;
      color: #111827;
      margin: 12px 0 5px 0;
    }}
    p {{
      margin: 0 0 6px 0;
    }}
    ul {{
      margin: 4px 0 8px 18px;
      padding: 0;
    }}
    li {{
      margin-bottom: 3.5px;
    }}
    .box {{
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 5px;
      padding: 7px 10px;
      margin: 6px 0 8px 0;
      font-size: 8.5pt;
    }}
    code {{
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 8pt;
      background: #f3f4f6;
      padding: 1px 4px;
      border-radius: 3px;
    }}
    .status-ok {{
      font-weight: 600;
      color: #111827;
    }}
    .signatures {{
      width: 100%;
      border-collapse: collapse;
      margin-top: 28px;
      font-size: 8.5pt;
    }}
    .signatures td {{
      border: none;
      padding: 0;
      vertical-align: top;
    }}
    .footer {{
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      border-top: 1px solid #e5e7eb;
      padding-top: 4px;
      font-size: 7.8pt;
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
        <img src="data:image/png;base64,{esi_b64}" alt="ESI-SBA" style="height:38px;" />
      </td>
      <td style="text-align:right;">
        <img src="data:image/png;base64,{um_b64}" alt="Université de Montpellier" style="height:34px;" />
      </td>
    </tr>
  </table>

  <div class="title-block">
    <h1>BILAN D'AVANCEMENT — SPRINT 3</h1>
    <div class="subtitle">Pédagogie MinIO S3, QCM Auto-Corrigés, Messagerie Encadrée &amp; Caisse DA</div>
    <div class="ref">Projet : Ecole_AI &bull; Référence : [ESI-SBA-Ecole-Souhaib] &bull; Master 2 SIW</div>
  </div>

  <table class="meta">
    <tr>
      <td class="label">Date du bilan</td>
      <td>26 décembre 2026 (Période couverte : 14 décembre – 26 décembre 2026)</td>
    </tr>
    <tr>
      <td class="label">Étudiant</td>
      <td>BELMAKSENE Souhaib (ESI-SBA)</td>
    </tr>
    <tr>
      <td class="label">Encadrant</td>
      <td>Pr. Abdelhak-Djamel SERIAI (Université de Montpellier)</td>
    </tr>
    <tr>
      <td class="label">Dépôt GitHub</td>
      <td>https://github.com/souhaibmk22/Ecole_AI.git (branche main)</td>
    </tr>
  </table>

  <h2>1. Résumé du travail réalisé (suite du Sprint 2)</h2>
  <p>
    Dans la continuité du Sprint 2, ce Sprint 3 finalise le <strong>socle classique complet</strong> de la plateforme Web
    <em>École SoutienPlus</em> avec l'ajout du nouveau microservice <strong>MS-Pedagogie</strong> (port TCP 4005),
    le stockage objet <strong>MinIO S3</strong>, les devoirs auto-corrigés, la messagerie supervisée pour les mineurs,
    ainsi que la gestion complète de la caisse, des factures PDF et des paiements en Dinars Algériens (DA).
  </p>

  <table class="grid">
    <thead>
      <tr>
        <th style="width:24%;">Module / Périmètre</th>
        <th>Ce qui a été réalisé concrètement</th>
        <th style="width:14%;">État</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Supports &amp; Ressources (MS-Pedagogie + MinIO)</strong></td>
        <td>Dépôt et téléchargement des cours (PDF, vidéos, liens) sur MinIO S3. Blocage visuel <strong>F02.6</strong> pour les élèves non autorisés, cadenas et bouton <em>Débloquer (DA)</em> sur les ressources supplémentaires payantes.</td>
        <td class="status-ok">Opérationnel</td>
      </tr>
      <tr>
        <td><strong>Devoirs &amp; QCM Auto-Corrigés</strong></td>
        <td>Création de devoirs classiques (fichier), <strong>QCM</strong> et <strong>Vrai/Faux</strong> côté enseignant (<code>/prof/devoirs</code>). Lecteur élève interactif avec correction automatique instantanée sur <code>/20</code> et explications (<code>/etudiant/devoirs</code>), visible par les parents.</td>
        <td class="status-ok">Opérationnel</td>
      </tr>
      <tr>
        <td><strong>Messagerie Encadrée (Mineurs)</strong></td>
        <td>Messagerie interne par salons et messages directs avec onglet <em>Supervision Mineurs</em> côté Direction/Admin (<code>/admin/messages</code>) et création de canaux encadrés (Élève + Enseignant + Administration + Parent).</td>
        <td class="status-ok">Opérationnel</td>
      </tr>
      <tr>
        <td><strong>Caisse, Offres &amp; Factures PDF (DA)</strong></td>
        <td>Interface dédiée d'administration du catalogue (<code>/admin/catalogue</code>), caisse et validation des paiements (<code>/admin/caisse</code>), reçus/factures PDF imprimables, espace paiements parents (<code>/parent/paiements</code>) et décompte des séances restantes.</td>
        <td class="status-ok">Opérationnel</td>
      </tr>
      <tr>
        <td><strong>EDT Algérien, Disponibilités &amp; Présences</strong></td>
        <td>Emploi du temps sur la semaine algérienne (<strong>Dim &rarr; Sam</strong>) avec blocs proportionnels à la durée réelle. Saisie des disponibilités enseignants (<code>/prof/disponibilites</code>), historique paginé côté serveur et pointage présence profs (<code>/admin/presences</code>).</td>
        <td class="status-ok">Opérationnel</td>
      </tr>
      <tr>
        <td><strong>Interface unifiée &amp; Comptes</strong></td>
        <td>Version finale unifiée du portail Web sous l'identité <em>École SoutienPlus</em> (vitrine, portails multi-acteurs, <code>/register</code>, <code>/login</code>, <code>/profil</code>), entièrement en Dinars (DA).</td>
        <td class="status-ok">Opérationnel</td>
      </tr>
    </tbody>
  </table>

  <h2 class="page-break">2. Architecture actuelle &amp; Microservices existants</h2>
  <div class="box">
    <strong>Architecture globale :</strong> Frontend Web Next.js 16 (<code>:3005</code>) &nbsp;&rarr;&nbsp; API Gateway NestJS (<code>:4000</code>, Swagger <code>/api/docs</code>) &nbsp;&rarr;&nbsp; <strong>5 microservices TCP NestJS</strong> &nbsp;&rarr;&nbsp; PostgreSQL / Prisma (<code>:5433</code>), Redis Cache (<code>:6379</code>), MinIO S3 (<code>:9000</code> / <code>:9001</code>).
  </div>

  <table class="grid">
    <thead>
      <tr>
        <th style="width:23%;">Service</th>
        <th style="width:11%;">Port</th>
        <th>Rôle principal</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>api-gateway</strong></td>
        <td><code>4000</code></td>
        <td>Point d'entrée REST unique, documentation Swagger, upload/streaming MinIO S3 et routage vers les microservices.</td>
      </tr>
      <tr>
        <td><strong>ms-auth</strong></td>
        <td><code>4001</code></td>
        <td>Authentification JWT (pseudo/email), gestion des rôles (RBAC), profils, mot de passe et liens parent–élève.</td>
      </tr>
      <tr>
        <td><strong>ms-catalogue</strong></td>
        <td><code>4002</code></td>
        <td>Niveaux scolaires algériens, matières, gestion CRUD des offres et packs en Dinars (DA).</td>
      </tr>
      <tr>
        <td><strong>ms-inscription</strong></td>
        <td><code>4003</code></td>
        <td>Inscriptions, échéanciers, caisse (paiement/statut), matrice F02.6, bilans financiers et reçus PDF.</td>
      </tr>
      <tr>
        <td><strong>ms-scolarite</strong></td>
        <td><code>4004</code></td>
        <td>Classes, séances/EDT, présences paginées élèves &amp; profs, disponibilités enseignants, audit et notifications.</td>
      </tr>
      <tr>
        <td><strong>ms-pedagogie</strong></td>
        <td><code>4005</code></td>
        <td>Supports MinIO S3, options payantes, devoirs (Fichier, QCM, Vrai/Faux), notes et messagerie supervisée.</td>
      </tr>
      <tr>
        <td><strong>frontend-web</strong></td>
        <td><code>3005</code></td>
        <td>Portail Web Next.js 16 (vitrine et espaces Direction, Admin, Vie Scolaire, Prof, Élève et Parent).</td>
      </tr>
      <tr>
        <td><strong>Infrastructure Docker</strong></td>
        <td><code>5433 / 6379 / 9000</code></td>
        <td>PostgreSQL (Prisma ORM), Redis (cache), MinIO S3 (stockage des supports, copies et pièces jointes).</td>
      </tr>
    </tbody>
  </table>

  <h2>3. Batterie de tests validée</h2>
  <ul>
    <li><strong>Tests unitaires Backend (Jest) :</strong> logique métier critique couverte (tarifs DA, statuts F02.6, paiements, scolarité, pédagogie).</li>
    <li><strong>Build Frontend Web (Next.js 16) :</strong> compilation TypeScript sans erreur et génération des <strong>26 pages statiques</strong> + routes dynamiques.</li>
    <li><strong>Tests E2E navigateur (Selenium Chrome headless) :</strong> suite unifiée <code>tests/unified_pfe_selenium.e2e.js</code> passée à <strong>8/8</strong> (vitrine sans Euro, <code>/register</code>, espace Direction, <code>/admin/caisse</code>, <code>/admin/catalogue</code>, présences paginées &amp; profs, <em>Supervision Mineurs</em>, <code>/prof/disponibilites</code>, <code>/profil</code>, <code>/parent/paiements</code>).</li>
  </ul>

  <h2>4. Reste à faire (Prochaine étape)</h2>
  <ul>
    <li><strong>Application Mobile (Flutter) :</strong> reste à développer sur la même API Gateway NestJS (<code>:4000</code>) pour les espaces Élève, Parent et Enseignant (connexion, catalogue/panier DA, emploi du temps, notifications, devoirs &amp; QCM).</li>
    <li><strong>Phase 2 — Intelligence Artificielle (démarrage prévu en janvier) :</strong> intégration du tuteur pédagogique intelligent, diagnostic des lacunes et recommandations personnalisées, en parallèle du volet recherche.</li>
  </ul>

  <table class="signatures">
    <tr>
      <td style="text-align:left;">
        <div style="font-size:7.8pt; color:#6b7280; text-transform:uppercase;">L'ÉTUDIANT (ESI-SBA)</div>
        <div style="font-weight:700; margin-top:2px;">BELMAKSENE Souhaib</div>
      </td>
      <td style="text-align:right;">
        <div style="font-size:7.8pt; color:#6b7280; text-transform:uppercase;">L'ENCADRANT (UNIVERSITÉ DE MONTPELLIER)</div>
        <div style="font-weight:700; margin-top:2px;">Pr. Abdelhak-Djamel SERIAI</div>
      </td>
    </tr>
  </table>

  <div class="footer">
    <span>[ESI-SBA-Ecole-Souhaib] — Bilan d'avancement du 26 décembre 2026</span>
    <span>Sprint 3</span>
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


if __name__ == "__main__":
    main()
