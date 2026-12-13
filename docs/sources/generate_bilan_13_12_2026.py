import base64
import os

def get_b64(path):
    if os.path.exists(path):
        with open(path, "rb") as f:
            return base64.b64encode(f.read()).decode("utf-8")
    return ""

def build_html():
    assets_dir = "/Users/mac/Desktop/pfe/docs/sources/assets"
    shots_dir = "/Users/mac/Desktop/pfe/docs/sources/screenshots"

    esi_b64 = get_b64(os.path.join(assets_dir, "logo_esi_sba.png"))
    um_b64 = get_b64(os.path.join(assets_dir, "logo_univ_montpellier.png"))

    s1 = get_b64(os.path.join(shots_dir, "10_login_1clic.png"))
    s2 = get_b64(os.path.join(shots_dir, "11_direction_planning.png"))
    s3 = get_b64(os.path.join(shots_dir, "12_admin_utilisateurs.png"))
    s4 = get_b64(os.path.join(shots_dir, "13_vie_scolaire_presences.png"))
    s5 = get_b64(os.path.join(shots_dir, "14_catalogue_in_dashboard.png"))
    s6 = get_b64(os.path.join(shots_dir, "15_parent_presences.png"))

    html = f"""<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>[ESI-SBA-Ecole-Souhaib] Bilan d'avancement du 13 décembre 2026</title>
  <style>
    @page {{
      size: A4 portrait;
      margin: 11mm 15mm 11mm 15mm;
    }}

    * {{
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}

    body {{
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 8.5pt;
      line-height: 1.4;
      color: #222222;
      background-color: #ffffff;
      margin: 0;
      padding: 0;
    }}

    .logos-table {{
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 6px;
    }}

    .logos-table td {{
      border: none;
      padding: 0;
      vertical-align: middle;
    }}

    .logo-img-esi {{ height: 36px; width: auto; }}
    .logo-img-um {{ height: 31px; width: auto; }}

    .doc-header {{
      margin-bottom: 8px;
      padding-bottom: 5px;
      border-bottom: 1.5px solid #222222;
    }}

    .doc-title {{
      font-size: 13pt;
      font-weight: 700;
      color: #111111;
      margin: 0 0 2px 0;
      text-transform: uppercase;
    }}

    .doc-subtitle {{
      font-size: 9pt;
      font-weight: 600;
      color: #444444;
      margin: 0 0 2px 0;
    }}

    .doc-ref {{
      font-size: 7.8pt;
      color: #666666;
      margin: 0;
    }}

    .meta-table {{
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 9px;
      font-size: 8pt;
      border: 1px solid #d1d5db;
    }}

    .meta-table td {{
      padding: 3.5px 7px;
      border: 1px solid #d1d5db;
    }}

    .meta-table td.label {{
      width: 22%;
      font-weight: 600;
      background-color: #f7f7f7;
      color: #333333;
    }}

    h2 {{
      font-size: 9.4pt;
      font-weight: 700;
      color: #111111;
      margin-top: 9px;
      margin-bottom: 4px;
      border-bottom: 1px solid #e0e0e0;
      padding-bottom: 2px;
    }}

    p {{
      margin: 0 0 5px 0;
      text-align: justify;
    }}

    ul {{
      margin: 0 0 5px 0;
      padding-left: 16px;
    }}

    li {{
      margin-bottom: 2.5px;
    }}

    .table-simple {{
      width: 100%;
      border-collapse: collapse;
      margin: 5px 0 7px 0;
      font-size: 7.9pt;
    }}

    .table-simple th {{
      background-color: #f3f4f6;
      color: #111111;
      font-weight: 600;
      padding: 4px 6px;
      text-align: left;
      border: 1px solid #d1d5db;
    }}

    .table-simple td {{
      padding: 4px 6px;
      border: 1px solid #d1d5db;
      vertical-align: top;
    }}

    .page-break {{
      page-break-before: always;
    }}

    .page-top {{
      display: flex;
      justify-content: space-between;
      border-bottom: 1px solid #d1d5db;
      padding-bottom: 3px;
      margin-bottom: 8px;
      font-size: 7.6pt;
      color: #555555;
    }}

    .screens-grid {{
      width: 100%;
      border-collapse: separate;
      border-spacing: 8px 8px;
      margin: 4px -8px 6px -8px;
    }}

    .screens-grid td {{
      width: 50%;
      vertical-align: top;
      border: 1px solid #d1d5db;
      padding: 4px;
      background-color: #fafafa;
    }}

    .screens-grid img {{
      width: 100%;
      height: auto;
      display: block;
      border: 1px solid #e5e7eb;
    }}

    .cap {{
      font-size: 7.3pt;
      color: #333333;
      margin-top: 3px;
      text-align: center;
      font-weight: 500;
    }}

    .signatures {{
      margin-top: 10px;
      padding-top: 6px;
      border-top: 1px solid #d1d5db;
    }}

    .signatures table {{
      width: 100%;
      border-collapse: collapse;
    }}

    .signatures td {{
      width: 50%;
      border: none;
      padding: 0;
      vertical-align: top;
    }}

    .sig-role {{
      font-size: 7.4pt;
      color: #666666;
      text-transform: uppercase;
    }}

    .sig-name {{
      font-size: 8.8pt;
      font-weight: 700;
      margin: 2px 0 20px 0;
    }}

    .sig-line {{
      width: 72%;
      border-top: 1px dashed #9ca3af;
    }}

    .footer {{
      border-top: 1px solid #d1d5db;
      padding-top: 3px;
      margin-top: 8px;
      font-size: 7.4pt;
      color: #666666;
      display: flex;
      justify-content: space-between;
    }}
  </style>
</head>
<body>

  <!-- ==================== PAGE 1 ==================== -->
  <table class="logos-table">
    <tr>
      <td style="text-align: left;"><img class="logo-img-esi" src="data:image/png;base64,{esi_b64}" alt="Logo ESI-SBA"></td>
      <td style="text-align: right;"><img class="logo-img-um" src="data:image/png;base64,{um_b64}" alt="Logo Université de Montpellier"></td>
    </tr>
  </table>

  <div class="doc-header">
    <div class="doc-title">Bilan d'avancement — Sprint 2</div>
    <div class="doc-subtitle">Authentification JWT, Portails Multi-Acteurs, Emplois du Temps, Vie Scolaire &amp; Assiduité</div>
    <div class="doc-ref">Projet : Ecole_AI • Référence : [ESI-SBA-Ecole-Souhaib] • Master 2 SIW</div>
  </div>

  <table class="meta-table">
    <tr>
      <td class="label">Date du bilan</td>
      <td>13 décembre 2026 (Période couverte : 10 décembre – 13 décembre 2026)</td>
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

  <h2>1. Résumé du travail réalisé</h2>
  <p>
    Lors de ce Sprint 2, j'ai développé le nouveau microservice <strong>MS-Scolarite</strong> (port TCP 4004) et connecté l'ensemble des portails Web par rôle sous Next.js avec une authentification JWT réelle. Chaque acteur dispose désormais de son propre espace métier (Direction, Administration, Vie Scolaire, Professeur, Élève et Parent), tout en conservant la règle de blocage d'accès <strong>F02.6</strong> et les tarifs en Dinars Algériens (DA).
  </p>

  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 24%;">Module / Périmètre</th>
        <th style="width: 58%;">Ce qui a été réalisé concrètement</th>
        <th style="width: 18%;">État</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Auth, Inscription &amp; Profils</strong><br>(MS-Auth)</td>
        <td>Connexion JWT par pseudo ou email (<code>/login</code>), auto-inscription élève/parent en attente d'activation (<code>/register</code>), création manuelle avec génération automatique de mot de passe et activation par l'administration (<code>/admin/utilisateurs</code>), gestion du profil et changement de MDP (<code>/profil</code>).</td>
        <td>Opérationnel</td>
      </tr>
      <tr>
        <td><strong>Direction &amp; Administration</strong></td>
        <td>Tableau de bord Direction (<code>/super-admin</code>), journal d'audit (<code>/super-admin/audit</code>), création/édition/archivage des offres du catalogue en DA (<code>/admin/catalogue</code>), gestion des classes, membres manuels et affectations profs (<code>/admin/classes</code>).</td>
        <td>Opérationnel</td>
      </tr>
      <tr>
        <td><strong>Emploi du Temps (EDT)</strong><br>(MS-Scolarite)</td>
        <td>Planification, modification (horaire, professeur, salle, statut) et suppression des séances (<code>/admin/planning</code>) avec détection automatique des conflits salle et enseignant, génération Jitsi et initialisation des émargements F02.6.</td>
        <td>Opérationnel</td>
      </tr>
      <tr>
        <td><strong>Vie Scolaire &amp; Familles</strong></td>
        <td>Espace dédié (<code>/vie-scolaire</code>), feuille d'appel filtrée par classe avec pointage de la présence professeur (présent/retard/absent + motif) et alerte Direction (<code>/admin/presences</code>), plus rattachement manuel Parent ↔ Élève (<code>/admin/familles</code>).</td>
        <td>Opérationnel</td>
      </tr>
      <tr>
        <td><strong>Portails Prof, Élève &amp; Parent</strong></td>
        <td>Espaces dédiés avec EDT filtré, catalogue intégré au tableau de bord (<code>/catalogue</code>) indiquant les offres déjà souscrites (sans panier pour les professeurs), et rubriques d'historique des présences avec filtres et pagination.</td>
        <td>Opérationnel</td>
      </tr>
    </tbody>
  </table>

  <h2>2. Points clés de conception validés</h2>
  <ul>
    <li><strong>Séparation claire des rôles :</strong> la Vie Scolaire gère l'appel, les absences professeurs et les liens familiaux sans interférer avec la caisse DA ; le Professeur consulte le catalogue sans pouvoir passer commande.</li>
    <li><strong>Historiques volumineux paginés :</strong> composant partagé de recherche et filtrage multi-critères (matière, classe, statut, plage de dates, pagination) sur les vues Élève, Parent, Professeur et Vie Scolaire.</li>
    <li><strong>Navigation optimisée :</strong> barre latérale compacte pour Direction et Administration avec carte utilisateur reliée au profil.</li>
  </ul>

  <h2>3. Batterie de tests exécutée après les dernières modifications</h2>
  <ul>
    <li><strong>Tests unitaires Backend (Jest) :</strong> 4 suites / 23 tests réussis (règles métier DA, statuts F02.6, liens Parent ↔ Élève, auto-inscription/activation, détection de conflits EDT et alertes présence professeur).</li>
    <li><strong>Build Frontend Web (Next.js) :</strong> compilation TypeScript et génération statique validées sur les 30 routes.</li>
    <li><strong>Tests End-to-End navigateur (Selenium Chrome) :</strong> 2 scénarios complets validés contre les serveurs réels et PostgreSQL — Sprint 1 (5/5 étapes) et Sprint 2 (11/11 étapes couvrant inscription, activation, catalogue, classes, EDT, Vie Scolaire, profil et Parent).</li>
  </ul>

  <div class="footer">
    <span>[ESI-SBA-Ecole-Souhaib] — Bilan d'avancement du 13 décembre 2026</span>
    <span>Page 1 / 2</span>
  </div>

  <!-- ==================== PAGE 2 ==================== -->
  <div class="page-break"></div>

  <div class="page-top">
    <span>[ESI-SBA-Ecole-Souhaib] • Bilan d'avancement (13/12/2026)</span>
    <span>Captures d'écran réelles (Sprint 2)</span>
  </div>

  <h2>4. Captures d'écran de l'application</h2>
  <p>
    Les captures ci-dessous ont été prises directement sur l'application Web en cours d'exécution :
  </p>

  <table class="screens-grid">
    <tr>
      <td>
        <img src="data:image/png;base64,{s1}" alt="Connexion multi-rôles">
        <div class="cap">1. Page de connexion JWT avec comptes de test par acteur</div>
      </td>
      <td>
        <img src="data:image/png;base64,{s2}" alt="Planning Direction">
        <div class="cap">2. Direction : barre latérale compacte &amp; éditeur EDT</div>
      </td>
    </tr>
    <tr>
      <td>
        <img src="data:image/png;base64,{s3}" alt="Utilisateurs et activation">
        <div class="cap">3. Gestion des comptes, création manuelle (MDP auto) et activation</div>
      </td>
      <td>
        <img src="data:image/png;base64,{s4}" alt="Vie Scolaire présences">
        <div class="cap">4. Vie Scolaire : filtre par classe, présence professeur &amp; appel élèves</div>
      </td>
    </tr>
    <tr>
      <td>
        <img src="data:image/png;base64,{s5}" alt="Catalogue tableau de bord">
        <div class="cap">5. Catalogue intégré élève (heures/séances et badge « Déjà inscrit »)</div>
      </td>
      <td>
        <img src="data:image/png;base64,{s6}" alt="Assiduité Parent">
        <div class="cap">6. Espace Parent : taux d'assiduité et historique filtrable</div>
      </td>
    </tr>
  </table>

  <h2>5. Prochaine étape (Sprint 3)</h2>
  <ul>
    <li>Gestion des ressources pédagogiques (PDF, vidéos, exercices payants ou de base) avec stockage sur <strong>MinIO S3</strong> (Epic E09).</li>
    <li>Module devoirs, remises de fichiers élèves, corrections et notes enseignants, ainsi que la synchronisation Mobile Flutter.</li>
  </ul>

  <div class="signatures">
    <table>
      <tr>
        <td>
          <div class="sig-role">L'Étudiant (ESI-SBA)</div>
          <div class="sig-name">BELMAKSENE Souhaib</div>
          <div class="sig-line"></div>
        </td>
        <td style="text-align: right;">
          <div class="sig-role" style="text-align: right;">L'Encadrant (Université de Montpellier)</div>
          <div class="sig-name" style="text-align: right;">Pr. Abdelhak-Djamel SERIAI</div>
          <div class="sig-line" style="margin-left: auto;"></div>
        </td>
      </tr>
    </table>
  </div>

  <div class="footer">
    <span>[ESI-SBA-Ecole-Souhaib] — Bilan d'avancement du 13 décembre 2026</span>
    <span>Page 2 / 2</span>
  </div>

</body>
</html>
"""
    return html

def main():
    out_html = "/Users/mac/Desktop/pfe/docs/sources/bilan_13_12_2026.html"
    with open(out_html, "w", encoding="utf-8") as f:
        f.write(build_html())
    print("HTML saved:", out_html)

if __name__ == "__main__":
    main()
