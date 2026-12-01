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
  <title>[ESI-SBA-Ecole-Souhaib] Bilan d'avancement — Préparation Réunion n°3</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');

    @page {{
      size: A4 portrait;
      margin: 10mm 15mm 10mm 15mm;
    }}

    * {{
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}

    body {{
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 8.4pt;
      line-height: 1.38;
      color: #1e293b;
      background-color: #ffffff;
      margin: 0;
      padding: 0;
    }}

    /* Logos Header Banner */
    .logos-table {{
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 5px;
    }}

    .logos-table td {{
      border: none;
      padding: 0;
      vertical-align: middle;
    }}

    .logo-img-esi {{
      height: 38px;
      width: auto;
      object-fit: contain;
    }}

    .logo-img-um {{
      height: 33px;
      width: auto;
      object-fit: contain;
    }}

    /* Header Titles */
    .doc-header {{
      margin-bottom: 8px;
      padding-bottom: 4px;
      border-bottom: 2px solid #1d4ed8;
    }}

    .doc-title {{
      font-size: 13.5pt;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 2px 0;
      letter-spacing: -0.02em;
      text-transform: uppercase;
    }}

    .doc-subtitle {{
      font-size: 9pt;
      font-weight: 700;
      color: #1d4ed8;
      margin: 0 0 2px 0;
    }}

    .doc-ref {{
      font-size: 7.8pt;
      color: #64748b;
      margin: 0;
    }}

    /* Metadata Table */
    .meta-table {{
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 8px;
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      font-size: 8pt;
    }}

    .meta-table td {{
      padding: 3.5px 7px;
      border: 1px solid #e2e8f0;
      vertical-align: top;
    }}

    .meta-table td.label {{
      width: 23%;
      font-weight: 700;
      color: #334155;
      background-color: #f1f5f9;
    }}

    /* Headings */
    h2.section-h2 {{
      font-size: 9.6pt;
      font-weight: 800;
      color: #0f172a;
      margin-top: 7px;
      margin-bottom: 4px;
      letter-spacing: -0.01em;
      border-left: 3.5px solid #1d4ed8;
      padding-left: 6px;
      page-break-after: avoid;
    }}

    h3.section-h3 {{
      font-size: 8.6pt;
      font-weight: 700;
      color: #1e40af;
      margin-top: 6px;
      margin-bottom: 2px;
      page-break-after: avoid;
    }}

    p {{
      margin: 0 0 4px 0;
      text-align: justify;
    }}

    ul {{
      margin: 0 0 4px 0;
      padding-left: 15px;
    }}

    li {{
      margin-bottom: 2px;
      text-align: justify;
    }}

    li strong {{
      color: #0f172a;
    }}

    /* Tables */
    .table-data {{
      width: 100%;
      border-collapse: collapse;
      margin: 4px 0 6px 0;
      font-size: 7.9pt;
    }}

    .table-data th, .table-data td {{
      border: 1px solid #cbd5e1;
      padding: 3.5px 6px;
      text-align: left;
    }}

    .table-data th {{
      background-color: #f1f5f9;
      font-weight: 700;
      color: #0f172a;
    }}

    /* KPI Grid */
    .kpi-container {{
      display: table;
      width: 100%;
      margin: 5px 0 7px 0;
      border-spacing: 6px 0;
    }}

    .kpi-card {{
      display: table-cell;
      width: 25%;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-top: 3px solid #1d4ed8;
      border-radius: 4px;
      padding: 6px 8px;
      text-align: center;
      vertical-align: middle;
    }}

    .kpi-value {{
      font-size: 14pt;
      font-weight: 800;
      color: #1d4ed8;
      line-height: 1.1;
      margin-bottom: 2px;
    }}

    .kpi-label {{
      font-size: 7.3pt;
      font-weight: 600;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.02em;
    }}

    /* Badges */
    .badge {{
      display: inline-block;
      padding: 1px 4.5px;
      border-radius: 3px;
      font-size: 7.2pt;
      font-weight: 700;
      line-height: 1.2;
    }}

    .badge-m {{ background-color: #15803d; color: #ffffff; }}
    .badge-s {{ background-color: #b45309; color: #ffffff; }}
    .badge-c {{ background-color: #6d28d9; color: #ffffff; }}
    .badge-w {{ background-color: #475569; color: #ffffff; }}

    .badge-s-axe {{ background-color: #e0e7ff; color: #3730a3; border: 1px solid #c7d2fe; }}
    .badge-ia-axe {{ background-color: #fce7f3; color: #9d174d; border: 1px solid #fbcfe8; }}

    /* Highlight Alert Box */
    .highlight-box {{
      background-color: #eff6ff;
      border-left: 3.5px solid #1d4ed8;
      padding: 5px 8px;
      margin: 5px 0 6px 0;
      border-radius: 0 4px 4px 0;
      font-size: 8pt;
    }}

    /* Signatures */
    .signatures-block {{
      margin-top: 8px;
      padding-top: 6px;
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
      padding: 0 10px;
    }}

    .sig-label {{
      font-size: 7.5pt;
      color: #64748b;
      font-weight: 700;
      text-transform: uppercase;
      margin-bottom: 2px;
    }}

    .sig-name {{
      font-size: 8.8pt;
      font-weight: 800;
      color: #0f172a;
    }}

    .sig-line {{
      margin-top: 25px;
      border-bottom: 1px dashed #94a3b8;
      width: 70%;
    }}

    /* Footer */
    .page-footer-container {{
      margin-top: 8px;
      padding-top: 4px;
      border-top: 1px solid #e2e8f0;
      font-size: 7.4pt;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }}

    .page-break {{
      page-break-before: always;
      margin-top: 0;
      padding-top: 0;
    }}
  </style>
</head>
<body>

  <!-- ==================== PAGE 1 ==================== -->

  <!-- Header Logos -->
  <table class="logos-table">
    <tr>
      <td style="text-align: left;">
        <img src="data:image/png;base64,{esi_b64}" class="logo-img-esi" alt="Logo ESI-SBA">
      </td>
      <td style="text-align: right;">
        <img src="data:image/png;base64,{um_b64}" class="logo-img-um" alt="Logo Université de Montpellier">
      </td>
    </tr>
  </table>

  <!-- Document Header -->
  <div class="doc-header">
    <div class="doc-title">BILAN D'AVANCEMENT & NOTE PRÉPARATOIRE</div>
    <div class="doc-subtitle">Projet Ecole_AI — Plateforme intelligente de gestion d'un centre de formation basée sur un LLM</div>
    <div class="doc-ref">PFE Master 2 Système d'Information et Web (SIW) • Référence : <strong>[ESI-SBA-Ecole-Souhaib]</strong></div>
  </div>

  <!-- Metadata Table -->
  <table class="meta-table">
    <tr>
      <td class="label">Date & Statut</td>
      <td><strong>19 octobre 2026</strong> • Bilan d'avancement pré-réunion (soumis pour revue à l'encadrant)</td>
    </tr>
    <tr>
      <td class="label">Cadre & Auteurs</td>
      <td>
        <strong>Étudiant :</strong> BELMAKSENE Souhaib (ESI-SBA) &bull; 
        <strong>Encadrant :</strong> Pr. Abdelhak-Djamel SERIAI (Université de Montpellier)
      </td>
    </tr>
    <tr>
      <td class="label">Prochaine séance</td>
      <td><strong>Réunion n°3 — Mardi 20 octobre 2026 à 14h00</strong> (heure d'Algérie / Zoom)</td>
    </tr>
    <tr>
      <td class="label">Ordre du jour n°3</td>
      <td>
        <strong>1.</strong> Attribution & cadrage du sujet de recherche Master (<strong>AI4SE & SE4AI</strong>) &bull;
        <strong>2.</strong> Revue conjointe et consolidation du <strong>Product Backlog Général complet</strong>.
      </td>
    </tr>
  </table>

  <!-- SECTION 1 -->
  <h2 class="section-h2">1. Synthèse exécutive & Objectifs de l'étape</h2>
  <p>
    Faisant suite à la réunion de cadrage n°2 du 14 octobre 2026, la phase préparatoire (14–19 octobre) s'est concentrée sur la formalisation exhaustive des besoins fonctionnels et l'analyse de l'état de l'art mondial. L'objectif est d'aborder la <strong>réunion n°3 du 20 octobre 2026</strong> avec une base d'arbitrage solide : une proposition structurée de Product Backlog v0.1, une cartographie précise des processus multi-acteurs, et un cadre d'expérimentation clair pour le sujet de recherche Master sur l'ingénierie dirigée par et pour l'IA.
  </p>

  <!-- SECTION 2 -->
  <h2 class="section-h2">2. Bilan des réalisations clés de la phase préparatoire (14/10 – 19/10/2026)</h2>

  <h3 class="section-h3">2.1. État de l'art métier & Benchmark mondial des solutions</h3>
  <p>
    Une veille comparative approfondie a été menée sur le contexte <strong>international/mondial</strong> (solutions K-12, ERP scolaires, logiciels de tutorat et LMS), aboutissant à l'identification de <strong>5 familles d'outils</strong> :
  </p>
  <ul>
    <li><strong>Centres de soutien / Tutorat (TutorCruncher, Teachworks, TutorBird) :</strong> Excellente gestion CRM, facturation et planning, mais quasi-absence de suivi pédagogique par compétences et aucune IA contextualisée.</li>
    <li><strong>ERP Scolaires & SIS (Serosoft Academia, OpenEduCat, SchoolCues) :</strong> Richesse administrative (bulletins, absences, dossier unique), mais rigidité de structure (conçus pour l'école classique) et IA purement gadget.</li>
    <li><strong>LMS (Moodle, Canvas LMS) :</strong> Puissance pédagogique (rubriques, parcours), mais inadaptés à l'exploitation opérationnelle d'un centre physique privé (gestion des salles, trésorerie, présences réelles).</li>
    <li><strong>Petite Enfance / Préscolaire :</strong> Suivi par jalons qualitatifs et communication bienveillante, mais totalement cloisonné du reste de la scolarité.</li>
    <li><strong>Tuteurs Intelligents LLM (Khanmigo) :</strong> Dialogue socratique avancé, mais totalement déconnecté du système de gestion global de l'établissement.</li>
  </ul>
  <div class="highlight-box">
    <strong>Positionnement stratégique validé d'Ecole_AI :</strong> Combler la rupture actuelle du marché en fusionnant au sein d'une même plateforme : <em>(1) la gestion opérationnelle et financière d'un centre</em>, <em>(2) un référentiel pédagogique hiérarchique unifié</em>, et <em>(3) des services d'IA générative contextualisés par RAG</em>.
  </div>

  <h3 class="section-h3">2.2. Modélisation métier : 7 profils d'acteurs & 9 macro-processus</h3>
  <p>
    La modélisation UML des cas d'utilisation (Use Cases) a permis de cartographier avec rigueur l'ensemble des interactions entre les 7 profils de la plateforme : <strong>Administrateur technique</strong>, <strong>Gestionnaire d'établissement</strong>, <strong>Responsable pédagogique</strong>, <strong>Enseignant</strong>, <strong>Parent</strong>, <strong>Élève / Apprenant</strong>, et l'<strong>Agent Tuteur IA</strong>.
  </p>

  <h3 class="section-h3">2.3. Product Backlog v0.1 : Indicateurs & Métriques clés</h3>
  <p>
    Le backlog détaillé formalisé comprend <strong>23 Epics</strong> et <strong>137 Features</strong> réparties sur deux axes stratégiques :
  </p>

  <!-- KPI CARDS -->
  <div class="kpi-container">
    <div class="kpi-card">
      <div class="kpi-value">23</div>
      <div class="kpi-label">Epics Structurées</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-value">137</div>
      <div class="kpi-label">Fonctionnalités (Features)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-value">72</div>
      <div class="kpi-label">Must Have (Socle v1)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-value">5</div>
      <div class="kpi-label">Releases Cibles (R1-R5)</div>
    </div>
  </div>

  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 25%;">Axe architectural</th>
        <th style="width: 20%;">Périmètre Epics</th>
        <th style="width: 15%; text-align: center;">Must</th>
        <th style="width: 15%; text-align: center;">Should</th>
        <th style="width: 15%; text-align: center;">Could / Won't</th>
        <th style="width: 10%; text-align: center;">Total</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Axe 1 — Socle de Gestion</strong></td>
        <td><code>E01</code> à <code>E15</code></td>
        <td style="text-align: center;"><span class="badge badge-m">50</span></td>
        <td style="text-align: center;"><span class="badge badge-s">29</span></td>
        <td style="text-align: center;"><span class="badge badge-c">12</span></td>
        <td style="text-align: center;"><strong>91</strong></td>
      </tr>
      <tr>
        <td><strong>Axe 2 — Services IA & RAG</strong></td>
        <td><code>E16</code> à <code>E23</code></td>
        <td style="text-align: center;"><span class="badge badge-m">22</span></td>
        <td style="text-align: center;"><span class="badge badge-s">16</span></td>
        <td style="text-align: center;"><span class="badge badge-c">8</span></td>
        <td style="text-align: center;"><strong>46</strong></td>
      </tr>
      <tr style="background-color: #f8fafc; font-weight: 700;">
        <td><strong>Total Général Backlog</strong></td>
        <td><strong>23 Epics</strong></td>
        <td style="text-align: center;"><span class="badge badge-m">72 (52.6%)</span></td>
        <td style="text-align: center;"><span class="badge badge-s">45 (32.8%)</span></td>
        <td style="text-align: center;"><span class="badge badge-c">20 (14.6%)</span></td>
        <td style="text-align: center;"><strong>137</strong></td>
      </tr>
    </tbody>
  </table>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Bilan d'avancement pré-réunion n°3 (19 octobre 2026)</span>
    <span>Page 1 / 2</span>
  </div>

  <!-- ==================== PAGE 2 ==================== -->
  <div class="page-break"></div>

  <!-- Header Page 2 -->
  <table class="logos-table" style="margin-bottom: 4px;">
    <tr>
      <td style="text-align: left;">
        <span style="font-size: 8pt; font-weight: 700; color: #1e40af;">[ESI-SBA-Ecole-Souhaib] • Bilan d'avancement & Note de synthèse</span>
      </td>
      <td style="text-align: right;">
        <span style="font-size: 8pt; color: #64748b;">Préparation Réunion n°3 (20/10/2026)</span>
      </td>
    </tr>
  </table>
  <div style="border-bottom: 1.5px solid #1d4ed8; margin-bottom: 7px;"></div>

  <!-- SECTION 3 -->
  <h2 class="section-h2">3. Préparation du volet Recherche Master (AI4SE & SE4AI)</h2>
  <p>
    Conformément aux orientations du Pr. Seriai, la réunion n°3 doit définir le sujet de recherche couplé au projet. L'étudiant a préparé une grille de réflexion pour ancrer cette recherche directement dans l'architecture d'Ecole_AI :
  </p>
  <table class="table-data" style="margin-bottom: 6px;">
    <thead>
      <tr>
        <th style="width: 25%;">Thématique de recherche</th>
        <th style="width: 37%;">Problématique scientifique visée</th>
        <th style="width: 38%;">Terrain d'expérimentation dans Ecole_AI</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Software Engineering for AI (SE4AI)</strong><br><span style="font-size: 7.2pt; color: #64748b;">(Ingénierie robuste des systèmes IA)</span></td>
        <td>Comment garantir la fiabilité, la modularité et l'auditabilité d'architectures RAG soumises à des contraintes éthiques et légales strictes ?</td>
        <td>Conception de l'<strong>AI Gateway</strong> (<code>E16</code>), isolation multi-tenant des embeddings, détection d'hallucinations pédagogiques, conformité de protection des mineurs (<code>E15</code>, <code>E23</code>).</td>
      </tr>
      <tr>
        <td><strong>AI for Software Engineering (AI4SE)</strong><br><span style="font-size: 7.2pt; color: #64748b;">(L'IA au service du génie logiciel)</span></td>
        <td>Comment exploiter les LLM pour automatiser l'assurance qualité et la génération de tests logiciels orientés comportement (BDD) ?</td>
        <td>Génération assistée par LLM de critères d'acceptation Gherkin et de tests de non-régression à partir des spécifications du référentiel pédagogique.</td>
      </tr>
    </tbody>
  </table>

  <!-- SECTION 4 -->
  <h2 class="section-h2">4. Matrice des 7 décisions d'arbitrage à trancher lors de la réunion n°3</h2>
  <p>
    Afin de combiner efficacement la proposition de backlog de l'étudiant avec celle de l'encadrant, 7 points d'arbitrage ont été isolés :
  </p>
  <table class="table-data" style="margin-bottom: 6px;">
    <thead>
      <tr>
        <th style="width: 6%; text-align: center;">#</th>
        <th style="width: 27%;">Thématique d'arbitrage</th>
        <th style="width: 44%;">Proposition de l'étudiant / Enjeu</th>
        <th style="width: 23%;">Impact technique v1</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="text-align: center;"><strong>Q1</strong></td>
        <td><strong>Périmètre issu du benchmark</strong></td>
        <td>Conserver la pré-inscription (<code>E02</code>) et la fiche santé (<code>E03</code>) dès la v1 car différenciantes.</td>
        <td>Périmètre contractuel et RGPD.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>Q2</strong></td>
        <td><strong>Modélisation de la maternelle</strong></td>
        <td>Gestion par jalons d'éveil qualitatifs (sans notes chiffrées) pour le cycle préscolaire.</td>
        <td>Structure de la base et bulletins (<code>E05</code>, <code>E11</code>).</td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>Q3</strong></td>
        <td><strong>Plurilinguisme (FR / AR / EN)</strong></td>
        <td>Priorité v1 : Français + Arabe (avec gestion RTL). Anglais en extension v2.</td>
        <td>Modèle d'embedding RAG bilingue et I18n.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>Q4</strong></td>
        <td><strong>Régulation & Âge du tuteur IA</strong></td>
        <td>Tuteur interactif dès le Collège (11 ans+). En primaire : mode supervisé par le parent.</td>
        <td>Garde-fous stricts dans le prompt système (<code>E17</code>).</td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>Q5</strong></td>
        <td><strong>Infrastructure vectorielle (RAG)</strong></td>
        <td>Recommander <code>PostgreSQL + pgvector</code> pour limiter l'empreinte DevOps v1.</td>
        <td>Évite de déployer une base vectorielle dédiée.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>Q6</strong></td>
        <td><strong>Paiement & Facturation</strong></td>
        <td>Enregistrement manuel des encaissements en v1 (espèces/chèque/virement).</td>
        <td>Report de la passerelle CB en v2 (<code>E13</code>).</td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>Q7</strong></td>
        <td><strong>Trajectoire v1 (Releases)</strong></td>
        <td>Cibler les <strong>Releases R1 à R4</strong> comme cœur livrable et évalué du PFE.</td>
        <td>Base de calcul pour le planning de Gantt/PERT.</td>
      </tr>
    </tbody>
  </table>

  <!-- SECTION 5 -->
  <h2 class="section-h2">5. Trajectoire prévisionnelle par Releases & Plan d'action post-réunion</h2>
  <table class="table-data" style="margin-bottom: 6px;">
    <thead>
      <tr>
        <th style="width: 14%;">Release</th>
        <th style="width: 28%;">Objectif majeur</th>
        <th style="width: 40%;">Epics couvertes</th>
        <th style="width: 18%; text-align: center;">Statut cible</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Release R1</strong></td>
        <td>Socle administratif & RBAC</td>
        <td><code>E01</code> (Auth/RBAC), <code>E02</code> (Admission), <code>E03</code> (SIS), <code>E04</code> (Profs), <code>E06</code> (Groupes)</td>
        <td style="text-align: center;"><span class="badge badge-s-axe">Sprint 1 - 2</span></td>
      </tr>
      <tr>
        <td><strong>Release R2</strong></td>
        <td>Pédagogie & Logistique</td>
        <td><code>E05</code> (Référentiel compétences), <code>E07</code> (Planning), <code>E08</code> (Présences), <code>E09</code> (Ressources)</td>
        <td style="text-align: center;"><span class="badge badge-s-axe">Sprint 3 - 4</span></td>
      </tr>
      <tr>
        <td><strong>Release R3</strong></td>
        <td>Cœur IA : AI Gateway & RAG</td>
        <td><code>E15</code> (Sécurité mineurs), <code>E16</code> (Pipeline RAG), <code>E17</code> (Tuteur socratique élève)</td>
        <td style="text-align: center;"><span class="badge badge-ia-axe">Sprint 5 - 6</span></td>
      </tr>
      <tr>
        <td><strong>Release R4</strong></td>
        <td>Évaluations & Financement</td>
        <td><code>E10</code> (Devoirs), <code>E11</code> (Progression), <code>E12</code> (Comms), <code>E13</code> (Finances), <code>E22</code> (IA Prof)</td>
        <td style="text-align: center;"><span class="badge badge-ia-axe">Sprint 7 - 8</span></td>
      </tr>
      <tr>
        <td><strong>Release R5</strong></td>
        <td>IA Adaptative & Analytics</td>
        <td><code>E14</code> (Tableaux de bord), <code>E19</code> (Analyse erreurs), <code>E20</code>-<code>E21</code> (Remédiation), <code>E23</code> (Audit)</td>
        <td style="text-align: center;"><span class="badge badge-w">Optionnel / v2</span></td>
      </tr>
    </tbody>
  </table>

  <p style="font-size: 8pt; margin-bottom: 6px;">
    <strong>Plan d'action immédiat post-réunion :</strong> (1) Consolider la fusion des deux propositions dans le <em>Product Backlog Général définitif</em>, (2) Arrêter la fiche de sujet de recherche Master, et (3) Produire le diagramme de PERT / Gantt prévisionnel pour démarrer le premier cycle de développement.
  </p>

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
    <span>[ESI-SBA-Ecole-Souhaib] — Bilan d'avancement pré-réunion n°3 (19 octobre 2026)</span>
    <span>Page 2 / 2</span>
  </div>

</body>
</html>
"""

    html_out = "/Users/mac/Desktop/pfe/bilan_19_10_2026.html"
    with open(html_out, "w", encoding="utf-8") as f:
        f.write(html_content)

    print("HTML Bilan generated successfully.")

if __name__ == "__main__":
    main()
