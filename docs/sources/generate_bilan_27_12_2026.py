import base64
import os
import subprocess

ASSETS_DIR = "/Users/mac/Desktop/pfe/docs/sources/assets"
SHOTS_DIR = "/Users/mac/Desktop/pfe/docs/sources/screenshots/bilan_27_12"
OUT_HTML = "/Users/mac/Desktop/pfe/docs/sources/bilan_27_12_2026.html"
OUT_PDF = "/Users/mac/Desktop/pfe/docs/bilans/[ESI-SBA-Ecole-Souhaib] bilan 27-12-2026.pdf"


def get_b64(path):
    if os.path.exists(path):
        with open(path, "rb") as f:
            return base64.b64encode(f.read()).decode("utf-8")
    return ""


def build_html():
    esi_b64 = get_b64(os.path.join(ASSETS_DIR, "logo_esi_sba.png"))
    um_b64 = get_b64(os.path.join(ASSETS_DIR, "logo_um.png"))
    shot_dossier = get_b64(os.path.join(SHOTS_DIR, "dossier_f024.jpg"))
    shot_suivi = get_b64(os.path.join(SHOTS_DIR, "suivi_f098.jpg"))
    shot_cours = get_b64(os.path.join(SHOTS_DIR, "cours_eleve.jpg"))
    shot_chat = get_b64(os.path.join(SHOTS_DIR, "chat_socketio.jpg"))

    return f"""<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>[ESI-SBA-Ecole-Souhaib] Bilan d'avancement — 27/12/2026</title>
  <style>
    @page {{
      size: A4 portrait;
      margin: 12mm 14mm 14mm 14mm;
    }}
    * {{
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}
    body {{
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 8.8pt;
      line-height: 1.42;
      color: #111111;
      background: #ffffff;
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
      border-bottom: 1.5px solid #111111;
      padding-bottom: 6px;
      margin-bottom: 9px;
    }}
    .title-block h1 {{
      font-size: 14pt;
      margin: 0 0 2px 0;
      color: #000000;
      letter-spacing: -0.01em;
    }}
    .title-block .subtitle {{
      font-size: 9.2pt;
      color: #333333;
      margin: 0;
    }}
    table.meta, table.grid {{
      width: 100%;
      border-collapse: collapse;
      margin: 6px 0 10px 0;
      font-size: 8.3pt;
      page-break-inside: avoid;
    }}
    table.meta td, table.grid th, table.grid td {{
      border: 1px solid #9ca3af;
      padding: 4.5px 7px;
      text-align: left;
      vertical-align: top;
    }}
    table.meta td.label, table.grid th {{
      background-color: #f3f4f6;
      font-weight: 700;
      color: #000000;
    }}
    table.meta td.label {{
      width: 24%;
    }}
    h2 {{
      font-size: 10.2pt;
      color: #000000;
      border-bottom: 1px solid #d1d5db;
      padding-bottom: 2px;
      margin: 11px 0 5px 0;
    }}
    p {{
      margin: 0 0 5px 0;
    }}
    ul {{
      margin: 3px 0 7px 17px;
      padding: 0;
    }}
    li {{
      margin-bottom: 3px;
    }}
    code {{
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 7.7pt;
      background: #f3f4f6;
      padding: 0.5px 3px;
      border: 1px solid #e5e7eb;
      border-radius: 2px;
    }}
    .page-break {{
      page-break-before: always;
    }}
    .shots-grid {{
      width: 100%;
      border-collapse: separate;
      border-spacing: 8px;
      margin: 4px -8px 6px -8px;
    }}
    .shots-grid td {{
      width: 50%;
      vertical-align: top;
      border: 1px solid #9ca3af;
      padding: 5px;
      background: #ffffff;
    }}
    .shots-grid img {{
      width: 100%;
      height: auto;
      display: block;
      border: 1px solid #e5e7eb;
    }}
    .caption {{
      font-size: 7.7pt;
      color: #222222;
      margin-top: 4px;
      line-height: 1.3;
    }}
    .caption strong {{
      color: #000000;
    }}
    .signatures {{
      width: 100%;
      border-collapse: collapse;
      margin-top: 18px;
      font-size: 8.3pt;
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
      border-top: 1px solid #d1d5db;
      padding-top: 3px;
      font-size: 7.4pt;
      color: #555555;
      display: flex;
      justify-content: space-between;
    }}
  </style>
</head>
<body>

  <table class="logos">
    <tr>
      <td style="text-align:left;">
        <img src="data:image/png;base64,{esi_b64}" alt="ESI-SBA" style="height:34px; filter:grayscale(100%);" />
      </td>
      <td style="text-align:right;">
        <img src="data:image/png;base64,{um_b64}" alt="Université de Montpellier" style="height:30px; filter:grayscale(100%);" />
      </td>
    </tr>
  </table>

  <div class="title-block">
    <h1>BILAN D'AVANCEMENT — 27 DÉCEMBRE 2026</h1>
    <div class="subtitle">Dossier administratif F02.4, Suivi pré-séance F09.8, Notifications automatiques &amp; Socket.IO temps réel</div>
  </div>

  <table class="meta">
    <tr>
      <td class="label">Projet / Référence</td>
      <td>Ecole_AI (École SoutienPlus) &bull; [ESI-SBA-Ecole-Souhaib]</td>
    </tr>
    <tr>
      <td class="label">Étudiant / Encadrant</td>
      <td>BELMAKSENE Souhaib (ESI-SBA) &bull; Pr. Abdelhak-Djamel SERIAI (UM)</td>
    </tr>
    <tr>
      <td class="label">Dépôt GitHub</td>
      <td>https://github.com/souhaibmk22/Ecole_AI.git (branche <code>main</code>)</td>
    </tr>
    <tr>
      <td class="label">3 derniers commits</td>
      <td><code>b15cf41</code> &bull; <code>21d5d02</code> &bull; <code>4f252ef</code> (27 décembre 2026)</td>
    </tr>
  </table>

  <h2>1. Ce qui a été ajouté aujourd'hui (3 derniers pushes)</h2>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:12%;">Commit</th>
        <th style="width:26%;">Fonctionnalité</th>
        <th>Détail simple de ce qui a été fait</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>b15cf41</code></td>
        <td><strong>Dossier administratif numérique (F02.4)</strong></td>
        <td>Dépôt réel de pièces justificatives (PDF / image) dans le bucket MinIO <code>ecole-documents</code> avec barre de progression en direct (0 % à 100 %). Validation ou refus par l'administration avec motif obligatoire.</td>
      </tr>
      <tr>
        <td><code>b15cf41</code></td>
        <td><strong>Suivi pré-séance / classe inversée (F09.8)</strong></td>
        <td>Côté professeur (<code>/prof/cours</code>) : tableau de suivi des élèves ayant consulté ou non une ressource avant le cours, et bouton pour relancer uniquement les non-lecteurs et leurs parents.</td>
      </tr>
      <tr>
        <td><code>b15cf41</code></td>
        <td><strong>Lecture seule Élève &amp; Parent (<code>/parent/cours</code>)</strong></td>
        <td>Les élèves et parents consultent les supports de cours sans bouton de téléchargement (<code>#toolbar=0</code>, clic droit bloqué). Nouvelle page <code>/parent/cours</code> filtrée par abonnement payé (F02.6), permettant au parent de débloquer une option payante (DA) pour son enfant.</td>
      </tr>
      <tr>
        <td><code>21d5d02</code></td>
        <td><strong>Notifications automatiques (F02.7, F07.9, F13.13)</strong></td>
        <td>Notifications créées automatiquement lors de la validation/refus d'une pièce, du changement de statut d'inscription, de la publication d'une ressource pré-séance et de la vérification des paiements en retard (bouton dédié dans <code>/admin/caisse</code>).</td>
      </tr>
      <tr>
        <td><code>21d5d02</code></td>
        <td><strong>Séparation dossier permanent / reçus de paiement</strong></td>
        <td>Les pièces d'identité (certificat de scolarité, extrait de naissance, photo) sont regroupées <strong>une seule fois</strong> dans <code>Mon Profil</code> (élève/parent) et dans l'onglet <em>Documents (F02.4)</em> du dossier élève admin (lecture/validation seule). Les reçus de paiement restent rattachés à chaque inscription. Ajout d'une protection anti-doublon (<code>409 Conflict</code>) sur les inscriptions en attente.</td>
      </tr>
      <tr>
        <td><code>4f252ef</code></td>
        <td><strong>Temps réel Socket.IO</strong></td>
        <td>Ajout d'un serveur WebSocket JWT dans <code>api-gateway</code> et d'un client <code>socket.io-client</code> côté Web : réception instantanée des messages sans rechargement, passage en direct de <em>Envoyé</em> à <em>Vu</em>, déduplication des bulles et rafraîchissement temps réel de la cloche de notifications.</td>
      </tr>
    </tbody>
  </table>

  <h2>2. Technologies utilisées</h2>
  <ul>
    <li><strong>Backend microservices :</strong> NestJS 10 (TCP microservices : <code>api-gateway :4000</code>, <code>ms-auth :4001</code>, <code>ms-catalogue :4002</code>, <code>ms-inscription :4003</code>, <code>ms-scolarite :4004</code>, <code>ms-pedagogie :4005</code>).</li>
    <li><strong>Temps réel :</strong> Socket.IO (<code>@nestjs/websockets</code>, <code>@nestjs/platform-socket.io</code>, <code>socket.io-client</code>) sécurisé par JWT.</li>
    <li><strong>Données &amp; stockage :</strong> PostgreSQL + Prisma ORM (<code>:5433</code>), Redis Cache (<code>:6379</code>), MinIO S3 (<code>:9000/:9001</code>, 4 buckets : <code>ecole-courses</code>, <code>ecole-assignments</code>, <code>ecole-documents</code>, <code>ecole-avatars</code>).</li>
    <li><strong>Frontend Web :</strong> Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS.</li>
    <li><strong>Infrastructure &amp; tests :</strong> Docker Compose, Jest (tests unitaires), Swagger (<code>/api/docs</code>).</li>
  </ul>

  <h2>3. Ce qui a été testé et vérifié</h2>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:28%;">Type de test</th>
        <th>Vérification effectuée</th>
        <th style="width:16%;">Résultat</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Compilation Backend</strong></td>
        <td><code>nest build</code> sur <code>api-gateway</code>, <code>ms-inscription</code> et <code>ms-pedagogie</code>.</td>
        <td>OK (0 erreur)</td>
      </tr>
      <tr>
        <td><strong>Tests unitaires Jest</strong></td>
        <td>5 suites métier (<code>business-rules</code>, <code>auth</code>, <code>inscription</code>, <code>scolarite</code>, <code>pedagogie</code>).</td>
        <td>5/5 — 33/33 passés</td>
      </tr>
      <tr>
        <td><strong>Type-check Frontend</strong></td>
        <td><code>npx tsc --noEmit</code> sur l'ensemble de <code>frontend-web</code>.</td>
        <td>OK (0 erreur)</td>
      </tr>
      <tr>
        <td><strong>Upload MinIO S3 (F02.4)</strong></td>
        <td>Dépôt réel d'une pièce justificative, barre de progression et vérification directe dans le bucket <code>ecole-documents</code> + validation côté admin.</td>
        <td>Vérifié en direct</td>
      </tr>
      <tr>
        <td><strong>Suivi pré-séance (F09.8)</strong></td>
        <td>Ouverture d'un cours en compte élève, enregistrement dans <code>MaterialProgress</code>, mise à jour côté prof et envoi de notification aux non-lecteurs uniquement.</td>
        <td>Vérifié en direct</td>
      </tr>
      <tr>
        <td><strong>Messagerie Socket.IO</strong></td>
        <td>Test entre 2 sessions (Direction &amp; Administration) : handshake WebSocket, réception instantanée, 1 seule bulle affichée et accusé de lecture <em>Vu</em> en direct.</td>
        <td>Vérifié en direct</td>
      </tr>
    </tbody>
  </table>

  <h2 class="page-break">4. Captures d'écran des fonctionnalités ajoutées</h2>
  <p>Les captures ci-dessous ont été prises directement sur l'application locale (<code>localhost:3005</code>) pendant les tests manuels :</p>

  <table class="shots-grid">
    <tr>
      <td>
        <img src="data:image/jpeg;base64,{shot_dossier}" alt="Dossier administratif F02.4" />
        <div class="caption"><strong>Figure 1 — Dossier administratif permanent (F02.4)</strong><br/>Onglet dédié dans la fiche élève admin (<code>/admin/utilisateurs/[id]</code>). Les pièces d'identité sont déposées une seule fois par l'élève ou le parent puis validées/refusées par l'administration.</div>
      </td>
      <td>
        <img src="data:image/jpeg;base64,{shot_suivi}" alt="Suivi pré-séance F09.8" />
        <div class="caption"><strong>Figure 2 — Suivi de consultation pré-séance (F09.8)</strong><br/>Vue professeur (<code>/prof/cours</code>) : compteurs en temps réel (<em>Ont consulté</em>, <em>En attente</em>, <em>Taux lecture</em>) et bouton pour relancer uniquement les non-lecteurs et leurs parents.</div>
      </td>
    </tr>
    <tr>
      <td>
        <img src="data:image/jpeg;base64,{shot_cours}" alt="Cours élève lecture seule" />
        <div class="caption"><strong>Figure 3 — Supports de cours élève (lecture seule &amp; F02.6)</strong><br/>Consultation sans téléchargement côté élève (<code>/etudiant/cours</code>) et parent (<code>/parent/cours</code>), avec cadenas et déblocage d'option payante en DA.</div>
      </td>
      <td>
        <img src="data:image/jpeg;base64,{shot_chat}" alt="Messagerie Socket.IO" />
        <div class="caption"><strong>Figure 4 — Messagerie temps réel Socket.IO</strong><br/>Échange en direct entre Direction et Administration sur <code>api-gateway :4000</code> (WebSocket authentifié JWT, sans doublon et avec accusé de lecture <em>Vu</em>).</div>
      </td>
    </tr>
  </table>

  <h2>5. Prochaines étapes</h2>
  <ul>
    <li>Nettoyage des derniers repli-mocks côté frontend (afficher un état vide propre lorsque l'API est joignable).</li>
    <li>Support bilingue FR / AR (<code>F24.2</code>) sur les libellés principaux.</li>
    <li>Branchement de l'application mobile <strong>Flutter</strong> (<code>mobile/</code>) sur la même API Gateway (<code>:4000</code>), puis démarrage du module IA (<code>ms-ai</code>).</li>
  </ul>

  <table class="signatures">
    <tr>
      <td style="text-align:left;">
        <div style="font-size:7.6pt; color:#555555; text-transform:uppercase;">L'ÉTUDIANT (ESI-SBA)</div>
        <div style="font-weight:700; margin-top:2px;">BELMAKSENE Souhaib</div>
      </td>
      <td style="text-align:right;">
        <div style="font-size:7.6pt; color:#555555; text-transform:uppercase;">L'ENCADRANT (UNIVERSITÉ DE MONTPELLIER)</div>
        <div style="font-weight:700; margin-top:2px;">Pr. Abdelhak-Djamel SERIAI</div>
      </td>
    </tr>
  </table>

  <div class="footer">
    <span>[ESI-SBA-Ecole-Souhaib] — Bilan d'avancement du 27 décembre 2026</span>
    <span>Commits : b15cf41 &bull; 21d5d02 &bull; 4f252ef</span>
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
