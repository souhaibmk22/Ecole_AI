import base64
import os
import subprocess

def main():
    esi_logo_path = "/Users/mac/Desktop/pfe/assets/logo_esi_sba.png"
    um_logo_path = "/Users/mac/Desktop/pfe/assets/logo_univ_montpellier.png"

    with open(esi_logo_path, "rb") as f:
        esi_b64 = base64.b64encode(f.read()).decode("utf-8")

    with open(um_logo_path, "rb") as f:
        um_b64 = base64.b64encode(f.read()).decode("utf-8")

    html_content = f"""<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>[ESI-SBA-Ecole-Souhaib] Compte rendu du 22 septembre 2026</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');

    @page {{
      size: A4 portrait;
      margin: 14mm 18mm 14mm 18mm;
    }}

    * {{
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}

    body {{
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 8.8pt;
      line-height: 1.42;
      color: #1e293b;
      background-color: #ffffff;
      margin: 0;
      padding: 0;
    }}

    /* Logos Header Banner */
    .logos-table {{
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 8px;
    }}

    .logos-table td {{
      border: none;
      padding: 0;
      vertical-align: middle;
    }}

    .logo-img-esi {{
      height: 42px;
      width: auto;
      object-fit: contain;
    }}

    .logo-img-um {{
      height: 36px;
      width: auto;
      object-fit: contain;
    }}

    /* Header Titles */
    .doc-header {{
      margin-bottom: 12px;
      padding-bottom: 5px;
      border-bottom: 2px solid #0f172a;
    }}

    .doc-title {{
      font-size: 15pt;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 2px 0;
      letter-spacing: -0.02em;
    }}

    .doc-subtitle {{
      font-size: 9.5pt;
      font-weight: 600;
      color: #1e40af;
      margin: 0 0 2px 0;
    }}

    .doc-ref {{
      font-size: 8.2pt;
      color: #64748b;
      margin: 0;
    }}

    /* Metadata Table */
    .meta-table {{
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      font-size: 8.5pt;
    }}

    .meta-table td {{
      padding: 5.5px 9px;
      border: 1px solid #e2e8f0;
      vertical-align: top;
    }}

    .meta-table td.label {{
      width: 25%;
      font-weight: 700;
      color: #334155;
      background-color: #f1f5f9;
    }}

    .meta-table td.value {{
      width: 75%;
      color: #0f172a;
    }}

    /* Headings */
    h2.section-h2 {{
      font-size: 10.8pt;
      font-weight: 800;
      color: #0f172a;
      margin-top: 14px;
      margin-bottom: 5px;
      letter-spacing: -0.01em;
      page-break-after: avoid;
    }}

    h3.section-h3 {{
      font-size: 9.2pt;
      font-weight: 700;
      color: #1e40af;
      margin-top: 10px;
      margin-bottom: 3px;
      page-break-after: avoid;
    }}

    p {{
      margin: 0 0 6px 0;
      text-align: justify;
    }}

    ul {{
      margin: 0 0 7px 0;
      padding-left: 17px;
    }}

    li {{
      margin-bottom: 3px;
      text-align: justify;
    }}

    li strong {{
      color: #0f172a;
    }}

    /* Custom Tables */
    .table-simple {{
      width: 100%;
      border-collapse: collapse;
      margin: 6px 0 10px 0;
      font-size: 8.5pt;
      page-break-inside: avoid;
    }}

    .table-simple th,
    .table-simple td {{
      border: 1px solid #cbd5e1;
      padding: 5px 8px;
      text-align: left;
    }}

    .table-simple th {{
      background-color: #f1f5f9;
      font-weight: 700;
      color: #0f172a;
    }}

    .table-simple td.label-cell {{
      font-weight: 700;
      background-color: #f8fafc;
      width: 25%;
    }}

    /* Code tags */
    code {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 7.5pt;
      background-color: #f1f5f9;
      color: #0f172a;
      padding: 1px 3px;
      border-radius: 3px;
      border: 1px solid #e2e8f0;
    }}

    /* Signatures */
    .signatures-block {{
      margin-top: 16px;
      padding-top: 10px;
      border-top: 1px solid #e2e8f0;
      page-break-inside: avoid;
    }}

    .signatures-table {{
      width: 100%;
      border-collapse: collapse;
    }}

    .signatures-table td {{
      border: none;
      width: 50%;
      vertical-align: top;
      padding: 0;
    }}

    .sig-label {{
      font-size: 7.5pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
      margin-bottom: 2px;
    }}

    .sig-name {{
      font-size: 8.8pt;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 16px;
    }}

    .sig-line {{
      border-bottom: 1px dotted #94a3b8;
      width: 75%;
    }}

    /* Footer for each page */
    .page-footer-container {{
      border-top: 1px solid #e2e8f0;
      padding-top: 4px;
      margin-top: 10px;
      font-size: 7.5pt;
      font-style: italic;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }}

    .page-break {{
      page-break-before: always;
      break-before: page;
    }}
  </style>
</head>
<body>

  <!-- ==================== PAGE 1 ==================== -->
  <!-- BANNIÈRE DES LOGOS -->
  <table class="logos-table">
    <tr>
      <td style="text-align: left;">
        <img class="logo-img-esi" src="data:image/png;base64,{esi_b64}" alt="Logo ESI-SBA">
      </td>
      <td style="text-align: right;">
        <img class="logo-img-um" src="data:image/png;base64,{um_b64}" alt="Logo Université de Montpellier">
      </td>
    </tr>
  </table>

  <!-- EN-TÊTE DU DOCUMENT -->
  <div class="doc-header">
    <div class="doc-title">Compte rendu de réunion</div>
    <div class="doc-subtitle">Projet Ecole_AI — Plateforme intelligente de gestion d'un centre de formation basée sur un LLM</div>
    <div class="doc-ref">Projet de Fin d'Études (PFE) • ESI-SBA & Université de Montpellier • Référence : <strong>[ESI-SBA-Ecole-Souhaib]</strong></div>
  </div>

  <!-- TABLEAU DES MÉTADONNÉES -->
  <table class="meta-table">
    <tr>
      <td class="label">Projet</td>
      <td class="value"><strong>Ecole_AI</strong> — Plateforme intelligente de gestion d'un centre de formation</td>
    </tr>
    <tr>
      <td class="label">Cadre</td>
      <td class="value">Projet de Fin d'Études (PFE) — ESI-SBA — Année universitaire 2026/2027</td>
    </tr>
    <tr>
      <td class="label">Objet de la réunion</td>
      <td class="value">Cadrage initial du PFE, stack technique, gestion de projet, méthodologie et planification</td>
    </tr>
    <tr>
      <td class="label">Modalité</td>
      <td class="value">Visioconférence (Zoom)</td>
    </tr>
    <tr>
      <td class="label">Étudiant</td>
      <td class="value"><strong>BELMAKSENE Souhaib</strong><br>École Nationale Supérieure d'Informatique — Sidi Bel Abbès (ESI-SBA)<br>Master 2 — Système d'Information et Web (SIW)</td>
    </tr>
    <tr>
      <td class="label">Encadrant</td>
      <td class="value"><strong>Pr. Abdelhak-Djamel SERIAI</strong><br>Professeur des universités — Université de Montpellier</td>
    </tr>
    <tr>
      <td class="label">Date de la réunion</td>
      <td class="value"><strong>22 septembre 2026</strong></td>
    </tr>
    <tr>
      <td class="label">Type de réunion</td>
      <td class="value">Réunion de cadrage initial et de lancement du PFE (réunion n°1)</td>
    </tr>
  </table>

  <!-- SECTION 1 -->
  <h2 class="section-h2">1. Objectif de la réunion</h2>
  <p>
    Cette première réunion avait pour objectif de présenter le sujet du PFE <strong>« Ecole_AI »</strong>, d'échanger sur la vision et la motivation du projet, et de définir les grandes orientations techniques, méthodologiques, organisationnelles et de gestion de projet avant le démarrage effectif des travaux prévu en octobre 2026.
  </p>

  <!-- SECTION 2 -->
  <h2 class="section-h2">2. Points abordés</h2>

  <h3 class="section-h3">2.1. Motivation et présentation du projet</h3>
  <p>
    Le sujet du PFE a été présenté et discuté en détail avec l'encadrant. L'encadrant a manifesté une <strong>très forte motivation, des encouragements et un soutien marqué envers l'étudiant</strong> pour la réussite de ce projet. Il a souligné l'intérêt majeur de concevoir une plateforme intégrée alliant un système complet de gestion d'un centre de formation (de la maternelle au lycée) et des services intelligents basés sur l'Intelligence Artificielle générative (LLM, RAG, tuteur socratique). De son côté, l'étudiant a exprimé son vif enthousiasme et sa détermination pour relever ce défi.
  </p>

  <h3 class="section-h3">2.2. Architecture et stack technique</h3>
  <p>
    Le choix de la stack technique a été discuté en croisant deux sources : les orientations et compétences de l'étudiant (issues notamment de son expérience sur un projet freelance antérieur) et les préconisations technologiques mentionnées dans le sujet officiel du PFE. Les choix suivants ont été retenus :
  </p>
  <ul>
    <li><strong>Backend :</strong> <code>Node.js</code>, selon une architecture microservices, avec le framework <code>NestJS</code> comme socle de structuration des services (conformément aux préconisations du sujet).</li>
    <li><strong>Frontend Web :</strong> <code>React.js</code>, avec possibilité d'intégrer <code>Next.js</code> et <code>TypeScript</code> pour structurer l'application (rendu performant, typage, organisation des pages).</li>
    <li><strong>Application mobile :</strong> <code>Flutter</code> / <code>Dart</code>, afin de disposer d'une base de code commune pour Android et iOS, tout en assurant un alignement fonctionnel strict avec le Web.</li>
  </ul>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu du 22 septembre 2026</span>
    <span>Page 1</span>
  </div>

  <!-- ==================== PAGE 2 ==================== -->
  <div class="page-break"></div>

  <ul>
    <li><strong>Base de données :</strong> <code>PostgreSQL</code> comme base relationnelle principale, avec <code>Prisma</code> comme ORM pour la couche d'accès aux données.</li>
    <li><strong>Stockage des ressources pédagogiques :</strong> Système de stockage d'objets compatible API S3, de type <code>MinIO</code>.</li>
    <li><strong>Recherche vectorielle (Axe 2 — IA / RAG) :</strong> <code>pgvector</code> (extension PostgreSQL) ou une base spécialisée telle que Qdrant, Milvus ou Weaviate, ce choix étant à confirmer lors des réunions techniques ultérieures.</li>
    <li><strong>Déploiement et CI/CD :</strong> <code>Docker</code> et <code>Docker Compose</code> dans un premier temps, avec une évolution possible vers <code>Kubernetes (K8s)</code>.</li>
    <li><strong>Observabilité (perspective) :</strong> <code>OpenTelemetry</code>, <code>Prometheus</code> et <code>Grafana</code>, mentionnés dans le sujet comme pistes pour le suivi de la plateforme en production.</li>
  </ul>
  <p>
    Ce croisement des deux sources a également conforté la décision de repartir sur une nouvelle conception du projet depuis le début (cf. point 2.3), en s'appuyant sur une architecture microservices plus proche des standards proposés dans le sujet que de l'architecture du projet freelance antérieur.
  </p>

  <h3 class="section-h3">2.3. Retour d'expérience sur un projet antérieur</h3>
  <p>
    L'étudiant a partagé son retour d'expérience issu d'un projet freelance réalisé précédemment pour une école en ligne. Il a été décidé de reconcevoir le projet depuis le début, en tenant compte des enseignements tirés de cette expérience antérieure plutôt que de réutiliser directement l'existant.
  </p>

  <h3 class="section-h3">2.4. Priorisation des axes de développement</h3>
  <p>
    Il a été acté que le développement démarrera par l'<strong>Axe 1 (services standards de gestion du centre — « école classique »)</strong>, avant d'enchaîner sur l'<strong>Axe 2 (services intelligents basés sur l'IA)</strong>, une fois le socle fonctionnel stabilisé.
  </p>

  <h3 class="section-h3">2.5. Méthodologie et gestion de projet</h3>
  <p>
    La méthodologie de gestion de projet retenue repose sur :
  </p>
  <ul>
    <li><strong>Méthode Agile Scrum combinée à un cycle en V :</strong> Pour le pilotage global du projet et les livraisons itératives par sprints.</li>
    <li><strong>Planification prévisionnelle & ordonnancement (PERT / Gantt) :</strong> Calcul des <strong>dates au plus tôt</strong> (<em>Early dates</em>) et des <strong>dates au plus tard</strong> (<em>Late dates</em>), diagramme de <strong>PERT</strong> et identification du <strong>chemin critique</strong> (<em>Critical Path</em>) et des marges.</li>
    <li><strong>Développement conjoint Web & Mobile :</strong> Développement de l'application Flutter mené en parallèle de l'avancement du projet React, afin d'alléger la charge de développement mobile et d'éviter tout retard sur le socle Web.</li>
  </ul>

  <h3 class="section-h3">2.6. Stratégie de tests</h3>
  <p>
    La stratégie de test envisagée comprend :
  </p>
  <ul>
    <li><strong>Tests BDD (Behavior-Driven Development) :</strong> Avec un langage de spécification de type <code>Gherkin</code> (<em>Étant donné / Lorsque / Alors</em>).</li>
    <li><strong>Tests fonctionnels et automatisés :</strong> Tests automatisés avec <code>Selenium</code> et scripts de tests d'intégration/E2E.</li>
  </ul>

  <h3 class="section-h3">2.7. Intégration et déploiement continu (CI/CD)</h3>
  <p>
    Le déploiement de la plateforme s'appuiera sur une chaîne CI/CD basée sur <code>Docker</code> et <code>Kubernetes</code> (K8s).
  </p>

  <h3 class="section-h3">2.8. Outils de collaboration</h3>
  <p>
    La mise en place des outils de collaboration suivants a été décidée :
  </p>
  <ul>
    <li><strong>Google Drive partagé :</strong> Pour la documentation du projet (comptes rendus, bilans, spécifications, etc.).</li>
    <li><strong>Dépôt GitHub :</strong> Pour la gestion du code source et le versionnement.</li>
  </ul>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu du 22 septembre 2026</span>
    <span>Page 2</span>
  </div>

  <!-- ==================== PAGE 3 ==================== -->
  <div class="page-break"></div>

  <h3 class="section-h3">2.9. Organisation du suivi de projet</h3>
  <p>
    Le mode de suivi entre l'étudiant et l'encadrant a été précisé comme suit :
  </p>
  <ul>
    <li><strong>Avant chaque réunion :</strong> Envoi d'un bilan au format PDF, nommé selon la convention « <code>[ESI-SBA-Ecole-Souhaib] bilan + date</code> ».</li>
    <li><strong>Après chaque réunion :</strong> Envoi d'un compte rendu au format PDF, nommé selon la convention « <code>[ESI-SBA-Ecole-Souhaib] compte rendu + date</code> ».</li>
  </ul>

  <!-- SECTION 3 -->
  <h2 class="section-h2">3. Décisions actées</h2>
  <ul>
    <li><strong>Stack technique validée :</strong> Node.js/NestJS (microservices) côté backend, React (Next.js/TypeScript envisagés) côté Web, Flutter/Dart côté mobile, PostgreSQL/Prisma pour la base de données, MinIO pour le stockage des ressources.</li>
    <li><strong>Choix de la base vectorielle (pgvector, Qdrant, Milvus ou Weaviate) :</strong> À confirmer lors d'une prochaine réunion technique, en vue de l'Axe 2 (IA/RAG).</li>
    <li><strong>Reprise de la conception du projet depuis le début :</strong> En s'appuyant sur l'expérience du projet freelance antérieur.</li>
    <li><strong>Ordre de développement :</strong> Axe 1 (services standards) puis Axe 2 (services intelligents).</li>
    <li><strong>Méthodologie :</strong> Agile Scrum + cycle en V, avec développement Flutter en parallèle du projet React et planification prévisionnelle (PERT / chemin critique).</li>
    <li><strong>Stratégie de test :</strong> BDD/Gherkin, tests fonctionnels, tests automatisés Selenium.</li>
    <li><strong>CI/CD :</strong> Docker + Kubernetes.</li>
    <li><strong>Outils :</strong> Mise en place d'un Google Drive et d'un dépôt GitHub dédiés au projet.</li>
    <li><strong>Rythme de reporting :</strong> Bilan avant chaque réunion, compte rendu après chaque réunion (format PDF).</li>
  </ul>

  <!-- SECTION 4 -->
  <h2 class="section-h2">4. Prochaines étapes</h2>
  <ul>
    <li>Mise en place effective du Google Drive et du dépôt GitHub du projet.</li>
    <li>Préparation du bilan pour la prochaine réunion (format PDF, convention de nommage ci-dessus).</li>
    <li><strong>Début octobre 2026 :</strong> Réunion de discussion du backlog général du projet.</li>
  </ul>

  <!-- SECTION 5 -->
  <h2 class="section-h2">5. Prochaine réunion</h2>
  <table class="table-simple">
    <tr>
      <td class="label-cell">Date</td>
      <td><strong>Début octobre 2026</strong> (à confirmer)</td>
    </tr>
    <tr>
      <td class="label-cell">Objet</td>
      <td><strong>Discussion du backlog général du projet</strong></td>
    </tr>
  </table>

  <!-- BLOC SIGNATURES -->
  <div class="signatures-block">
    <table class="signatures-table">
      <tr>
        <td>
          <div class="sig-label">L'Étudiant (ESI-SBA)</div>
          <div class="sig-name">BELMAKSENE Souhaib</div>
          <div class="sig-line"></div>
        </td>
        <td style="text-align: right;">
          <div class="sig-label" style="text-align: right;">L'Encadrant (Université de Montpellier)</div>
          <div class="sig-name" style="text-align: right;">Pr. Abdelhak-Djamel SERIAI</div>
          <div class="sig-line" style="margin-left: auto;"></div>
        </td>
      </tr>
    </table>
  </div>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu du 22 septembre 2026</span>
    <span>Page 3</span>
  </div>

</body>
</html>
"""

    html_out = "/Users/mac/Desktop/pfe/compte_rendu_22_09_2026.html"
    with open(html_out, "w", encoding="utf-8") as f:
        f.write(html_content)

    print("HTML created successfully for 3 pages.")

if __name__ == "__main__":
    main()
