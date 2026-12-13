import base64
import os
import re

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

    s1 = get_b64(os.path.join(shots_dir, "01_landing_hero.png"))
    s2 = get_b64(os.path.join(shots_dir, "02_catalogue_da.png"))
    s3 = get_b64(os.path.join(shots_dir, "05_panier_echeancier_da.png"))
    s4 = get_b64(os.path.join(shots_dir, "07_espace_eleve_bloque.png"))
    s5 = get_b64(os.path.join(shots_dir, "08_admin_caisse_4statuts.png"))
    s6 = get_b64(os.path.join(shots_dir, "09_swagger_microservices.png"))

    html = f"""<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>[ESI-SBA-Ecole-Souhaib] Bilan d'avancement du 9 décembre 2026</title>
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
      font-size: 8.6pt;
      line-height: 1.42;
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
      margin-bottom: 10px;
      font-size: 8.1pt;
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
      font-size: 9.5pt;
      font-weight: 700;
      color: #111111;
      margin-top: 10px;
      margin-bottom: 5px;
      border-bottom: 1px solid #e0e0e0;
      padding-bottom: 2px;
    }}

    p {{
      margin: 0 0 5px 0;
      text-align: justify;
    }}

    ul {{
      margin: 0 0 6px 0;
      padding-left: 16px;
    }}

    li {{
      margin-bottom: 3px;
    }}

    .table-simple {{
      width: 100%;
      border-collapse: collapse;
      margin: 5px 0 8px 0;
      font-size: 8pt;
    }}

    .table-simple th {{
      background-color: #f3f4f6;
      color: #111111;
      font-weight: 600;
      padding: 4.5px 6px;
      text-align: left;
      border: 1px solid #d1d5db;
    }}

    .table-simple td {{
      padding: 4.5px 6px;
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
      font-size: 7.4pt;
      color: #333333;
      margin-top: 3px;
      text-align: center;
      font-weight: 500;
    }}

    .signatures {{
      margin-top: 12px;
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
      margin: 2px 0 22px 0;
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
    <div class="doc-title">Bilan d'avancement — Sprint 1</div>
    <div class="doc-subtitle">Mise en place technique, socle microservices, interfaces Web/Mobile et tests</div>
    <div class="doc-ref">Projet : Ecole_AI • Référence : [ESI-SBA-Ecole-Souhaib] • Master 2 SIW</div>
  </div>

  <table class="meta-table">
    <tr>
      <td class="label">Date du bilan</td>
      <td>9 décembre 2026 (Période couverte : 28 novembre – 9 décembre 2026)</td>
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
    Suite à notre dernière réunion, j'ai réorganisé le projet dans un nouveau dépôt structuré (backend, frontend-web, mobile, tests, docs) et démarré le développement du Pôle Classique sans IA. L'objectif de ce premier sprint était de poser une architecture microservices propre et de livrer le flux d'inscription complet en Dinars Algériens (DA), accompagné de ses tests.
  </p>

  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 24%;">Composant</th>
        <th style="width: 56%;">Ce qui a été fait concrètement</th>
        <th style="width: 20%;">État</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Infrastructure Docker</strong></td>
        <td>Mise en route de PostgreSQL 16 (base de données), Redis 7 (cache et bus interne) et MinIO (stockage objet local pour les cours et dossiers).</td>
        <td>Opérationnel</td>
      </tr>
      <tr>
        <td><strong>Base de données (Prisma)</strong></td>
        <td>Création du schéma complet adapté au contexte algérien (niveaux 5AP, 4AM BEM, 1AS–3AS BAC, Adulte) avec de nouvelles données de test en DA.</td>
        <td>Synchronisé et peuplé</td>
      </tr>
      <tr>
        <td><strong>Backend NestJS</strong></td>
        <td>Mise en place de l'API Gateway (port 4000 avec Swagger) et de 3 microservices TCP : Authentification/Profils, Catalogue d'offres en DA, et Inscriptions/Paiements.</td>
        <td>Compilé et fonctionnel</td>
      </tr>
      <tr>
        <td><strong>Frontend Web (Next.js)</strong></td>
        <td>Adaptation de l'interface vitrine et du catalogue (niveaux algériens et prix en DA), fiche détaillée, panier en 3 étapes, Espace Élève et Caisse Admin.</td>
        <td>Connecté à l'API</td>
      </tr>
      <tr>
        <td><strong>Application Mobile (Flutter)</strong></td>
        <td>Création du socle Flutter avec 3 écrans connectés à la même API Gateway : Catalogue en DA, Panier et suivi du statut d'autorisation.</td>
        <td>Créé et testé</td>
      </tr>
    </tbody>
  </table>

  <h2>2. Règles métier vérifiées (Backlog v0.2)</h2>
  <ul>
    <li><strong>Tarification locale :</strong> Toutes les offres (à l'unité, packages BEM/BAC, abonnements et formation continue) sont exprimées uniquement en Dinars Algériens (DA) avec possibilité d'échéancier en 1 à 4 tranches.</li>
    <li><strong>Matrice des 4 statuts d'autorisation (règle F02.6) :</strong> L'accès aux cours est bloqué tant que l'administration n'a pas validé le dossier (ou accordé une dérogation). L'historique est tracé dans la table d'audit.</li>
    <li><strong>Pseudo et confidentialité :</strong> Génération automatique du pseudo élève (<code>nom.prenom1</code>) et gestion du droit de consultation financière contrôlé par le parent.</li>
  </ul>

  <h2>3. Batterie de tests exécutée</h2>
  <p>
    Conformément à votre remarque sur l'importance des tests à chaque sprint, j'ai mis en place et exécuté trois niveaux de vérification après le développement :
  </p>
  <ul>
    <li><strong>Tests unitaires Backend (Jest) :</strong> 2 suites, 9/9 tests réussis (calculs de panier en DA, répartition exacte des échéanciers, matrice des 4 statuts et journal d'audit).</li>
    <li><strong>Test End-to-End navigateur (Selenium WebDriver) :</strong> 5/5 étapes validées sur Chrome contre l'application et la base réelles (parcours Catalogue -> Panier -> Inscription -> Blocage élève -> Console Admin).</li>
    <li><strong>Test Mobile (Flutter Test) :</strong> Validation du rendu de l'application et des 3 onglets principaux.</li>
  </ul>

  <div class="footer">
    <span>[ESI-SBA-Ecole-Souhaib] — Bilan d'avancement du 9 décembre 2026</span>
    <span>Page 1 / 2</span>
  </div>

  <!-- ==================== PAGE 2 ==================== -->
  <div class="page-break"></div>

  <div class="page-top">
    <span>[ESI-SBA-Ecole-Souhaib] • Bilan d'avancement (09/12/2026)</span>
    <span>Captures d'écran &amp; Démonstration</span>
  </div>

  <h2>4. Captures d'écran de l'application (réelles)</h2>
  <p>
    Une vidéo de démonstration complète (<code>demo_sprint1_ecole_ai.mp4</code>) est jointe à cet envoi pour faciliter votre revue. Ci-dessous les principaux écrans réalisés :
  </p>

  <table class="screens-grid">
    <tr>
      <td>
        <img src="data:image/png;base64,{s1}" alt="Accueil">
        <div class="cap">1. Page d'accueil adaptée au contexte algérien (BEM / BAC)</div>
      </td>
      <td>
        <img src="data:image/png;base64,{s2}" alt="Catalogue DA">
        <div class="cap">2. Catalogue filtrable avec tarifs en Dinars Algériens (DA)</div>
      </td>
    </tr>
    <tr>
      <td>
        <img src="data:image/png;base64,{s3}" alt="Panier échéancier">
        <div class="cap">3. Tunnel d'inscription en 3 étapes et choix d'échéancier</div>
      </td>
      <td>
        <img src="data:image/png;base64,{s4}" alt="Espace élève bloqué">
        <div class="cap">4. Espace Élève : blocage effectif si statut non autorisé (F02.6)</div>
      </td>
    </tr>
    <tr>
      <td>
        <img src="data:image/png;base64,{s5}" alt="Caisse et Admin">
        <div class="cap">5. Console Admin &amp; Caisse : gestion des 4 statuts et encaissements</div>
      </td>
      <td>
        <img src="data:image/png;base64,{s6}" alt="Swagger API">
        <div class="cap">6. Documentation Swagger de l'API Gateway (Microservices NestJS)</div>
      </td>
    </tr>
  </table>

  <h2>5. Prochaine étape (Sprint 2)</h2>
  <ul>
    <li>Gestion des salles et des emplois du temps (Epic E07) sur le Backend, le Web et le Mobile.</li>
    <li>Suivi des présences / absences (Epic E08) et dépôt des supports de cours sur MinIO (Epic E09).</li>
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
    <span>[ESI-SBA-Ecole-Souhaib] — Bilan d'avancement du 9 décembre 2026</span>
    <span>Page 2 / 2</span>
  </div>

</body>
</html>
"""
    return html

def main():
    out_html = "/Users/mac/Desktop/pfe/docs/sources/bilan_09_12_2026.html"
    with open(out_html, "w", encoding="utf-8") as f:
        f.write(build_html())
    print("HTML saved:", out_html)

if __name__ == "__main__":
    main()
