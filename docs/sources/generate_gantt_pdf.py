import base64
import os
import subprocess
import sys

def main():
    base_dir = "/Users/mac/Desktop/pfe"
    esi_logo_path = os.path.join(base_dir, "assets/logo_esi_sba.png")
    um_logo_path = os.path.join(base_dir, "assets/logo_univ_montpellier.png")

    with open(esi_logo_path, "rb") as f:
        esi_b64 = base64.b64encode(f.read()).decode("utf-8")

    with open(um_logo_path, "rb") as f:
        um_b64 = base64.b64encode(f.read()).decode("utf-8")

    html_content = f"""<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>[ESI-SBA-Ecole-Souhaib] Planning prévisionnel & Diagramme de Gantt détaillé</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&display=swap');

    @page {{
      size: A4 portrait;
      margin: 8.5mm 13mm 8.5mm 13mm;
    }}

    * {{
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}

    body {{
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 7.6pt;
      line-height: 1.33;
      color: #1e293b;
      background-color: #ffffff;
      margin: 0;
      padding: 0;
    }}

    /* Logos Header Banner */
    .logos-table {{
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 3px;
    }}

    .logos-table td {{
      border: none;
      padding: 0;
      vertical-align: middle;
    }}

    .logo-img-esi {{
      height: 34px;
      width: auto;
      object-fit: contain;
    }}

    .logo-img-um {{
      height: 29px;
      width: auto;
      object-fit: contain;
    }}

    /* Header Titles */
    .doc-header {{
      margin-bottom: 5px;
      padding-bottom: 2.5px;
      border-bottom: 2px solid #0f172a;
    }}

    .doc-title {{
      font-size: 12.5pt;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 1.5px 0;
      letter-spacing: -0.02em;
      text-transform: uppercase;
    }}

    .doc-subtitle {{
      font-size: 8.5pt;
      font-weight: 700;
      color: #1e40af;
      margin: 0 0 1px 0;
    }}

    .doc-ref {{
      font-size: 7.2pt;
      color: #64748b;
      margin: 0;
    }}

    /* Metadata Table */
    .meta-table {{
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 5px;
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      font-size: 7.4pt;
    }}

    .meta-table td {{
      padding: 2px 5px;
      border: 1px solid #e2e8f0;
      vertical-align: middle;
    }}

    .meta-table td.label {{
      width: 21%;
      font-weight: 700;
      color: #334155;
      background-color: #f1f5f9;
    }}

    .meta-table td.value {{
      width: 79%;
      color: #0f172a;
    }}

    /* Page Top Header (Pages 2+) */
    .page-top-header {{
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1.5px solid #1d4ed8;
      padding-bottom: 2px;
      margin-bottom: 5px;
      font-size: 7.2pt;
    }}

    .page-top-header .left {{
      font-weight: 700;
      color: #1e40af;
    }}

    .page-top-header .right {{
      color: #64748b;
    }}

    /* Headings */
    h2.section-h2 {{
      font-size: 8.8pt;
      font-weight: 800;
      color: #0f172a;
      margin-top: 5px;
      margin-bottom: 2.5px;
      letter-spacing: -0.01em;
      border-left: 3px solid #1d4ed8;
      padding-left: 5px;
      page-break-after: avoid;
    }}

    h3.section-h3 {{
      font-size: 7.9pt;
      font-weight: 700;
      color: #1e40af;
      margin-top: 4px;
      margin-bottom: 1.5px;
      page-break-after: avoid;
    }}

    p {{
      margin: 0 0 3px 0;
      text-align: justify;
    }}

    ul, ol {{
      margin: 0 0 3px 0;
      padding-left: 14px;
    }}

    li {{
      margin-bottom: 1px;
      text-align: justify;
    }}

    li strong {{
      color: #0f172a;
    }}

    /* Custom Tables */
    .table-simple {{
      width: 100%;
      border-collapse: collapse;
      margin: 2.5px 0 4px 0;
      font-size: 7.1pt;
      page-break-inside: auto;
    }}

    .table-simple thead {{
      display: table-header-group;
    }}

    .table-simple tr {{
      page-break-inside: avoid;
    }}

    .table-simple th,
    .table-simple td {{
      border: 1px solid #cbd5e1;
      padding: 2.2px 4px;
      text-align: left;
      vertical-align: middle;
    }}

    .table-simple th {{
      background-color: #f1f5f9;
      font-weight: 700;
      color: #0f172a;
    }}

    .table-simple tr:nth-child(even) {{
      background-color: #f8fafc;
    }}

    /* Badges */
    .badge {{
      display: inline-block;
      padding: 0.5px 3.5px;
      border-radius: 2.5px;
      font-size: 6.4pt;
      font-weight: 700;
      line-height: 1.2;
      text-transform: uppercase;
      white-space: nowrap;
    }}

    .badge-p1 {{ background-color: #dbeafe; color: #1e40af; border: 1px solid #bfdbfe; }}
    .badge-p2 {{ background-color: #f3e8ff; color: #6b21a8; border: 1px solid #d8b4fe; }}
    .badge-p3 {{ background-color: #fef3c7; color: #92400e; border: 1px solid #fde68a; }}
    .badge-p4 {{ background-color: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }}
    .badge-crit {{ background-color: #dc2626; color: #ffffff; border: 1px solid #b91c1c; }}
    .badge-jalon {{ background-color: #15803d; color: #ffffff; border: 1px solid #166534; }}

    /* KPI Grid */
    .kpi-container {{
      display: table;
      width: 100%;
      margin: 3px 0 5px 0;
      border-spacing: 4px 0;
    }}

    .kpi-card {{
      display: table-cell;
      width: 25%;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-top: 2.5px solid #1d4ed8;
      border-radius: 3.5px;
      padding: 4px 5px;
      text-align: center;
      vertical-align: middle;
    }}

    .kpi-value {{
      font-size: 11.5pt;
      font-weight: 800;
      color: #1d4ed8;
      line-height: 1.1;
      margin-bottom: 1.5px;
    }}

    .kpi-label {{
      font-size: 6.8pt;
      font-weight: 600;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.02em;
    }}

    /* Callout Box */
    .box-highlight {{
      background-color: #eff6ff;
      border-left: 3px solid #2563eb;
      border-radius: 0 3px 3px 0;
      padding: 3px 6px;
      margin: 2.5px 0 4px 0;
      font-size: 7.2pt;
      color: #1e3a8a;
      page-break-inside: avoid;
    }}

    .box-concept {{
      background-color: #faf5ff;
      border-left: 3px solid #9333ea;
      border-radius: 0 3px 3px 0;
      padding: 3px 6px;
      margin: 2.5px 0 4px 0;
      font-size: 7.2pt;
      color: #581c87;
      page-break-inside: avoid;
    }}

    /* Visual Gantt Chart Table */
    .gantt-chart-table {{
      width: 100%;
      border-collapse: collapse;
      margin: 3px 0 5px 0;
      font-size: 6.6pt;
      table-layout: fixed;
    }}

    .gantt-chart-table th, .gantt-chart-table td {{
      border: 1px solid #e2e8f0;
      padding: 1.5px 2px;
      text-align: center;
      vertical-align: middle;
      overflow: hidden;
      white-space: nowrap;
    }}

    .gantt-chart-table th {{
      background-color: #f1f5f9;
      font-weight: 700;
      color: #334155;
    }}

    .gantt-chart-table td.task-name {{
      text-align: left;
      font-weight: 600;
      color: #0f172a;
      padding-left: 3px;
      background-color: #ffffff;
      width: 25%;
    }}

    .gantt-bar {{
      height: 9px;
      border-radius: 2px;
      display: block;
      margin: 0 auto;
    }}

    .bar-p1 {{ background: linear-gradient(90deg, #3b82f6, #1d4ed8); }}
    .bar-p2 {{ background: linear-gradient(90deg, #a855f7, #7e22ce); }}
    .bar-p3 {{ background: linear-gradient(90deg, #f59e0b, #d97706); }}
    .bar-p4 {{ background: linear-gradient(90deg, #ef4444, #b91c1c); }}
    .bar-crit {{ background: repeating-linear-gradient(45deg, #dc2626, #dc2626 4px, #991b1b 4px, #991b1b 8px); }}

    /* Milestone diamond */
    .milestone-marker {{
      display: inline-block;
      width: 8px;
      height: 8px;
      background-color: #15803d;
      transform: rotate(45deg);
      border: 1px solid #166534;
    }}

    /* Code styling */
    code {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.8pt;
      background-color: #f1f5f9;
      color: #0f172a;
      padding: 0.5px 2px;
      border-radius: 2px;
      border: 1px solid #e2e8f0;
    }}

    /* Signatures */
    .signatures-block {{
      margin-top: 5px;
      padding-top: 3.5px;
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
      padding: 0 8px;
    }}

    .sig-label {{
      font-size: 6.7pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
      margin-bottom: 2px;
    }}

    .sig-name {{
      font-size: 8pt;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 12px;
    }}

    .sig-line {{
      border-bottom: 1px dotted #94a3b8;
      width: 75%;
    }}

    /* Footers */
    .page-footer-container {{
      border-top: 1px solid #e2e8f0;
      padding-top: 2px;
      margin-top: 4px;
      font-size: 6.7pt;
      font-style: italic;
      color: #64748b;
      display: flex;
      justify-content: space-between;
      page-break-inside: avoid;
    }}

    .page-break {{
      page-break-before: always;
      break-before: page;
    }}
  </style>
</head>
<body>

  <!-- ==================== PAGE 1 ==================== -->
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

  <div class="doc-header">
    <div class="doc-title">PLANNING PRÉVISIONNEL &amp; DIAGRAMME DE GANTT DÉTAILLÉ</div>
    <div class="doc-subtitle">Projet Ecole_AI — Plateforme intelligente de gestion d'un centre de formation basée sur un LLM</div>
    <div class="doc-ref">PFE Master 2 Système d'Information et Web (SIW) • ESI-SBA &amp; Université de Montpellier • Réf : <strong>[ESI-SBA-Ecole-Souhaib]</strong></div>
  </div>

  <table class="meta-table">
    <tr>
      <td class="label">Cadre &amp; Référence</td>
      <td class="value">Projet de Fin d'Études (PFE) Master 2 SIW — ESI-SBA (2026/2027) &bull; <strong>Livrable L16 officiel</strong></td>
    </tr>
    <tr>
      <td class="label">Objet du document</td>
      <td class="value">Ordonnancement prévisionnel détaillé des travaux de développement, recherche scientifique et qualification (Novembre 2026 &ndash; Juin 2027)</td>
    </tr>
    <tr>
      <td class="label">Auteurs &amp; Validation</td>
      <td class="value">
        <strong>Étudiant :</strong> BELMAKSENE Souhaib &bull; 
        <strong>Encadrant :</strong> Pr. Abdelhak-Djamel SERIAI (Université de Montpellier) &bull; 
        <strong>Date :</strong> 22 novembre 2026
      </td>
    </tr>
    <tr>
      <td class="label">Séance de référence</td>
      <td class="value">Soumis en vue de la <strong>réunion de suivi n°6 du lundi 23 novembre 2026</strong> pour arbitrage et lancement de l'implémentation</td>
    </tr>
  </table>

  <!-- SECTION 1 -->
  <h2 class="section-h2">1. Synthèse Exécutive &amp; Principes Stratégiques d'Ordonnancement</h2>
  <p>
    Le présent document formalise la trajectoire opérationnelle d'ingénierie et de recherche du projet <strong>Ecole_AI</strong>. Établi à l'issue de la réunion n°5 du 20 novembre 2026 avec le <strong>Pr. Seriai</strong>, ce planning intègre quatre principes directeurs non négociables :
  </p>
  <ul>
    <li><strong>Livraison intégrale du Pôle Classique début janvier 2027 :</strong> Le système complet d'école de soutien (inscriptions à la carte en Dinars Algériens, caisse, autorisations, emplois du temps, émargement, Web &amp; Mobile en parallèle) sera <strong>100% achevé et validé dès la première semaine de janvier, sans composant IA</strong>.</li>
    <li><strong>Implémentation de l'architecture Microservices :</strong> Mise en place du socle microservices découplé (API Gateway, communication inter-services, bases isolées) garantissant la tolérance aux pannes et l'indépendance conceptuelle des outils.</li>
    <li><strong>Double Volet en Phase 2 (Dév. IA &amp; Recherche Scientifique en parallèle) :</strong> Dès janvier 2027, le développement des microservices IA (Tuteur socratique, Jumeau numérique, RAG) avancera de front avec la recherche Master (Fine-tuning, RAG multi-sources, Federated Learning, IA locale open-source et Agentic AI).</li>
    <li><strong>Requalification du Pair Programming IA :</strong> L'assistance par IA au codage ne constitue pas le sujet de recherche mais fera l'objet d'une section dédiée de <em>Retour d'Expérience (REX)</em> dans le manuscrit final analysant la télémétrie développeur.</li>
  </ul>

  <!-- KPI CARDS -->
  <div class="kpi-container">
    <div class="kpi-card">
      <div class="kpi-value">31 sem.</div>
      <div class="kpi-label">Durée globale (7 mois)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-value">05 Jan 2027</div>
      <div class="kpi-label">Jalon 1 (Pôle Classique)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-value">28 Mars 2027</div>
      <div class="kpi-label">Jalon 2 (IA &amp; Recherche)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-value">Fin Juin 2027</div>
      <div class="kpi-label">Jalon 4 (Soutenance PFE)</div>
    </div>
  </div>

  <!-- SECTION 2 -->
  <h2 class="section-h2">2. Macro-Planning &amp; Diagramme Visuel de Gantt (2026–2027)</h2>
  <p>
    Répartition temporelle par mois calendaire des 4 phases majeures et localisation des jalons critiques :
  </p>

  <table class="gantt-chart-table">
    <thead>
      <tr>
        <th style="width: 28%;">Phase / Grand Chantier</th>
        <th style="width: 10%;">Nov 26</th>
        <th style="width: 12%;">Déc 26</th>
        <th style="width: 12%;">Jan 27</th>
        <th style="width: 12%;">Fév 27</th>
        <th style="width: 12%;">Mar 27</th>
        <th style="width: 12%;">Avr 27</th>
        <th style="width: 12%;">Mai 27</th>
        <th style="width: 10%;">Juin 27</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="task-name"><span class="badge badge-p1">P1</span> Pôle Classique (Web/Mobile &amp; Microservices)</td>
        <td><span class="gantt-bar bar-p1" style="width: 70%; margin-left: 30%;"></span></td>
        <td><span class="gantt-bar bar-p1" style="width: 100%;"></span></td>
        <td><span class="gantt-bar bar-p1" style="width: 25%; float: left;"></span><span class="milestone-marker" title="Jalon 1 : 05/01/2027"></span></td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
      </tr>
      <tr>
        <td class="task-name"><span class="badge badge-p2">P2</span> Volet A — Dév. Services IA (RAG/Agents)</td>
        <td></td>
        <td></td>
        <td><span class="gantt-bar bar-p2" style="width: 75%; float: right;"></span></td>
        <td><span class="gantt-bar bar-p2" style="width: 100%;"></span></td>
        <td><span class="gantt-bar bar-p2" style="width: 90%;"></span><span class="milestone-marker" title="Jalon 2 : 28/03/2027"></span></td>
        <td></td>
        <td></td>
        <td></td>
      </tr>
      <tr>
        <td class="task-name"><span class="badge badge-p2">P2</span> Volet B — Recherche Master (6 axes)</td>
        <td></td>
        <td></td>
        <td><span class="gantt-bar bar-crit" style="width: 75%; float: right;"></span></td>
        <td><span class="gantt-bar bar-crit" style="width: 100%;"></span></td>
        <td><span class="gantt-bar bar-crit" style="width: 90%;"></span></td>
        <td></td>
        <td></td>
        <td></td>
      </tr>
      <tr>
        <td class="task-name"><span class="badge badge-p3">P3</span> Non-Fonctionnel, CIA, Observabilité &amp; BI</td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
        <td><span class="gantt-bar bar-p3" style="width: 100%;"></span></td>
        <td><span class="gantt-bar bar-p3" style="width: 35%; float: left;"></span><span class="milestone-marker" title="Jalon 3 : 09/05/2027"></span></td>
        <td></td>
      </tr>
      <tr>
        <td class="task-name"><span class="badge badge-p4">P4</span> Rédaction Mémoire, REX IA &amp; Soutenance</td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
        <td><span class="gantt-bar bar-p4" style="width: 65%; float: right;"></span></td>
        <td><span class="gantt-bar bar-p4" style="width: 90%;"></span><span class="milestone-marker" title="Jalon 4 : Fin Juin 2027"></span></td>
      </tr>
    </tbody>
  </table>

  <!-- SECTION 3 -->
  <h2 class="section-h2">3. Les Quatre Jalons Critiques du Projet (Milestones)</h2>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 12%;">Jalon</th>
        <th style="width: 16%;">Date Cible</th>
        <th style="width: 36%;">Critère d'Excellence &amp; Livrable Validé</th>
        <th style="width: 36%;">Impact Décisionnel sur la suite du PFE</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>🏁 JALON 1</strong></td>
        <td><strong>05 Janvier 2027</strong></td>
        <td><strong>Pôle classique 100% achevé et validé :</strong> Microservices socles déployés, catalogue à la carte en Dinars (DA), panier, caisse/paiements, matrice des 4 statuts, EDT et portails Web + Mobile synchronisés.</td>
        <td>Conditionne le démarrage de l'intégration IA. Aucune dette technique résiduelle sur la scolarité classique.</td>
      </tr>
      <tr>
        <td><strong>🏁 JALON 2</strong></td>
        <td><strong>28 Mars 2027</strong></td>
        <td><strong>Écosystème IA déployé &amp; Recherche clôturée :</strong> Tuteur socratique, RAG sur programmes algériens, Jumeau numérique et synthèse des 6 axes de recherche Master.</td>
        <td>Fournit l'ensemble des résultats scientifiques et expérimentaux indispensables au mémoire de Master.</td>
      </tr>
      <tr>
        <td><strong>🏁 JALON 3</strong></td>
        <td><strong>09 Mai 2027</strong></td>
        <td><strong>Plateforme industrielle durcie :</strong> Triade CIA validée, SonarQube Quality Gate conforme (&ge; 80%), Selenium E2E exécuté, dashboards BI et observabilité.</td>
        <td>Gel officiel du code source applicatif (<em>Feature Freeze</em>). Transition exclusive vers la rédaction et la démo.</td>
      </tr>
      <tr>
        <td><strong>🏁 JALON 4</strong></td>
        <td><strong>Fin Juin 2027</strong></td>
        <td><strong>Soutenance Officielle du PFE Master 2 SIW :</strong> Manuscrit de mémoire déposé, vidéo de démonstration complète et présentation devant le jury.</td>
        <td>Obtention du diplôme de Master 2 en Système d'Information et Web (ESI-SBA &amp; UM).</td>
      </tr>
    </tbody>
  </table>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Planning prévisionnel &amp; Diagramme de Gantt détaillé (22/11/2026)</span>
    <span>Page 1 / 3</span>
  </div>

  <!-- ==================== PAGE 2 ==================== -->
  <div class="page-break"></div>

  <div class="page-top-header">
    <span class="left">[ESI-SBA-Ecole-Souhaib] • Planning prévisionnel &amp; Gantt détaillé</span>
    <span class="right">22 novembre 2026 &bull; WBS Détaillé — Phases 1 et 2</span>
  </div>

  <!-- SECTION 4 -->
  <h2 class="section-h2">4. Tableau d'Ordonnancement Détaillé (Work Breakdown Structure &mdash; WBS)</h2>

  <h3 class="section-h3">PHASE 1 : Pôle Classique — Système d'École &amp; Socle Applicatif (Sans IA) &bull; 23/11/2026 au 05/01/2027</h3>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 7%; text-align: center;">ID</th>
        <th style="width: 32%;">Tâche / Chantier d'Ingénierie</th>
        <th style="width: 14%; text-align: center;">Période</th>
        <th style="width: 6%; text-align: center;">Durée</th>
        <th style="width: 9%; text-align: center;">Dépend.</th>
        <th style="width: 32%;">Livrable / Artefact Validé</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="text-align: center;"><code>T1.1</code></td>
        <td><strong>Implémentation architecture microservices globale :</strong> Définition des contrats d'API OpenAPI, mise en place API Gateway et bus inter-services.</td>
        <td style="text-align: center;">23/11 &ndash; 30/11/26</td>
        <td style="text-align: center;">8 j</td>
        <td style="text-align: center;">-</td>
        <td>Socle microservices opérationnel &amp; schémas canoniques.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T1.2</code></td>
        <td><strong>Outillage qualité continue &amp; tests :</strong> Configuration SonarQube Cloud avec Quality Gate bloquant et setup Selenium WebDriver.</td>
        <td style="text-align: center;">26/11 &ndash; 04/12/26</td>
        <td style="text-align: center;">9 j</td>
        <td style="text-align: center;">T1.1</td>
        <td>Pipeline CI/CD avec analyse statique &amp; framework de tests.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T1.3</code></td>
        <td><strong>Harmonisation monétaire &amp; maquettes IHM :</strong> Conversion intégrale de tous les tarifs et forfaits en Dinars Algériens (DA).</td>
        <td style="text-align: center;">23/11 &ndash; 27/11/26</td>
        <td style="text-align: center;">5 j</td>
        <td style="text-align: center;">-</td>
        <td>Maquettes et modèles de données 100% en Dinars (DA).</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T1.4</code></td>
        <td><strong>Gestion des profils &amp; authentification :</strong> Profils élève (pseudo nom.prenomX, champs verrouillés), parent, enseignant, admin.</td>
        <td style="text-align: center;">01/12 &ndash; 11/12/26</td>
        <td style="text-align: center;">11 j</td>
        <td style="text-align: center;">T1.1</td>
        <td>Service d'authentification JWT &amp; gestion des rôles.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T1.5</code></td>
        <td><strong>Catalogue à la carte &amp; Fiches d'UE :</strong> Unités (Cours/TD/TP/Atelier), packages par niveau, abonnements et cumuls en DA.</td>
        <td style="text-align: center;">07/12 &ndash; 18/12/26</td>
        <td style="text-align: center;">12 j</td>
        <td style="text-align: center;">T1.3, T1.4</td>
        <td>Service Catalogue &amp; fiches UE (Qui, Quand, Où, Prix).</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T1.6</code></td>
        <td><strong>Frontends Web &amp; Mobile (Catalogue &amp; Panier) :</strong> Dév. en parallèle des écrans catalogue et du panier bimodal (CB/Guichet).</td>
        <td style="text-align: center;">11/12 &ndash; 23/12/26</td>
        <td style="text-align: center;">13 j</td>
        <td style="text-align: center;">T1.5</td>
        <td>Applications Web et Mobile synchronisées sur le panier.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T1.7</code></td>
        <td><strong>Module Caisse, Facturation &amp; Échéanciers :</strong> Enregistrement guichet (espèces, chèques, CCP), reçus numériques et rappels.</td>
        <td style="text-align: center;">18/12 &ndash; 28/12/26</td>
        <td style="text-align: center;">11 j</td>
        <td style="text-align: center;">T1.6</td>
        <td>Service Caisse avec gestion des délais et facturation.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T1.8</code></td>
        <td><strong>Matrice des 4 statuts d'autorisation d'accès :</strong> Gestion souveraine par l'administration (Validé/Autorisé, Dérogations, etc.).</td>
        <td style="text-align: center;">22/12 &ndash; 31/12/26</td>
        <td style="text-align: center;">10 j</td>
        <td style="text-align: center;">T1.7</td>
        <td>Moteur d'autorisation et verrouillage avec cadenas.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T1.9</code></td>
        <td><strong>Emplois du temps, Salles, Émargement &amp; Recette v1 :</strong> Planning dynamique, présence vie scolaire et qualification SonarQube/Selenium.</td>
        <td style="text-align: center;">26/12/26 &ndash; 05/01/27</td>
        <td style="text-align: center;">11 j</td>
        <td style="text-align: center;">T1.8</td>
        <td><strong>Pôle classique complet &amp; validé (JALON 1).</strong></td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">PHASE 2 : Services IA Applicatifs &amp; Recherche Scientifique (En Parallèle) &bull; 06/01/2027 au 28/03/2027</h3>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 7%; text-align: center;">ID</th>
        <th style="width: 32%;">Tâche / Chantier d'Ingénierie &amp; Recherche</th>
        <th style="width: 14%; text-align: center;">Période</th>
        <th style="width: 6%; text-align: center;">Durée</th>
        <th style="width: 9%; text-align: center;">Dépend.</th>
        <th style="width: 32%;">Livrable / Artefact Validé</th>
      </tr>
    </thead>
    <tbody>
      <!-- VOLET A -->
      <tr>
        <td style="text-align: center;"><code>T2.A1</code></td>
        <td><strong>AI Gateway &amp; Connecteurs résilients :</strong> Mise en place de la passerelle IA multi-modèles avec rate-limiting et fallbacks.</td>
        <td style="text-align: center;">06/01 &ndash; 17/01/27</td>
        <td style="text-align: center;">12 j</td>
        <td style="text-align: center;">T1.9</td>
        <td>Service AI Gateway opérationnel et découplé.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T2.A2</code></td>
        <td><strong>Tuteur Socratique (IA-E01) &amp; Diagnostic lacunes :</strong> Dialogue pédagogique pas à pas et tests adaptatifs de prérequis.</td>
        <td style="text-align: center;">14/01 &ndash; 31/01/27</td>
        <td style="text-align: center;">18 j</td>
        <td style="text-align: center;">T2.A1</td>
        <td>Module Tuteur intégré sur l'onglet Mobile dédié « IA ».</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T2.A3</code></td>
        <td><strong>Jumeau Numérique de l'Élève (IA-X01) :</strong> Modélisation dynamique des compétences acquises et actualisation en continu.</td>
        <td style="text-align: center;">25/01 &ndash; 12/02/27</td>
        <td style="text-align: center;">19 j</td>
        <td style="text-align: center;">T2.A2</td>
        <td>Microservice Digital Learning Twin opérationnel.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T2.A4</code></td>
        <td><strong>Outils IA Enseignants &amp; Parents :</strong> Copilote de cours (IA-T01), générateur d'évaluations et bilans en langage clair (IA-P02).</td>
        <td style="text-align: center;">08/02 &ndash; 26/02/27</td>
        <td style="text-align: center;">19 j</td>
        <td style="text-align: center;">T2.A3</td>
        <td>Modules d'assistance pédagogique web pour enseignants.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T2.A5</code></td>
        <td><strong>Coordination Agentique (IA-X04) &amp; Recommandations :</strong> Boucle fermée diagnostic &rarr; recommandation d'offres &rarr; remédiation.</td>
        <td style="text-align: center;">22/02 &ndash; 15/03/27</td>
        <td style="text-align: center;">22 j</td>
        <td style="text-align: center;">T2.A4</td>
        <td>Système multi-agents de coordination déployé.</td>
      </tr>

      <!-- VOLET B : RECHERCHE -->
      <tr style="background-color: #faf5ff;">
        <td style="text-align: center;"><strong style="color: #6b21a8;">T2.B1</strong></td>
        <td><strong>Recherche RAG multi-sources sur programmes algériens :</strong> Indexation sémantique des manuels MEN et annales officielles BEM/Bac.</td>
        <td style="text-align: center;">06/01 &ndash; 05/02/27</td>
        <td style="text-align: center;">31 j</td>
        <td style="text-align: center;">T1.9</td>
        <td>Pipeline RAG contextualisé et rapport d'évaluation.</td>
      </tr>
      <tr style="background-color: #faf5ff;">
        <td style="text-align: center;"><strong style="color: #6b21a8;">T2.B2</strong></td>
        <td><strong>Recherche Fine-tuning vs Prompting &amp; IA locale :</strong> Benchmarking des modèles Open-Source (Llama 3 / Mistral) en environnement local.</td>
        <td style="text-align: center;">25/01 &ndash; 28/02/27</td>
        <td style="text-align: center;">35 j</td>
        <td style="text-align: center;">T2.B1</td>
        <td>Étude comparative performances / coûts / latence.</td>
      </tr>
      <tr style="background-color: #faf5ff;">
        <td style="text-align: center;"><strong style="color: #6b21a8;">T2.B3</strong></td>
        <td><strong>Recherche Federated Learning &amp; Agentic AI :</strong> Confidentialité des données de mineurs et patterns de collaboration multi-agents.</td>
        <td style="text-align: center;">15/02 &ndash; 28/03/27</td>
        <td style="text-align: center;">42 j</td>
        <td style="text-align: center;">T2.B2</td>
        <td>Synthèse scientifique complète des 6 axes (<strong>JALON 2</strong>).</td>
      </tr>
    </tbody>
  </table>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Planning prévisionnel &amp; Diagramme de Gantt détaillé (22/11/2026)</span>
    <span>Page 2 / 3</span>
  </div>

  <!-- ==================== PAGE 3 ==================== -->
  <div class="page-break"></div>

  <div class="page-top-header">
    <span class="left">[ESI-SBA-Ecole-Souhaib] • Planning prévisionnel &amp; Gantt détaillé</span>
    <span class="right">22 novembre 2026 &bull; WBS Phases 3 &amp; 4, Risques &amp; Signatures</span>
  </div>

  <h3 class="section-h3">PHASE 3 : Non-Fonctionnel, Sécurité CIA, Observabilité &amp; BI &bull; 29/03/2027 au 09/05/2027</h3>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 7%; text-align: center;">ID</th>
        <th style="width: 32%;">Tâche / Chantier d'Ingénierie</th>
        <th style="width: 14%; text-align: center;">Période</th>
        <th style="width: 6%; text-align: center;">Durée</th>
        <th style="width: 9%; text-align: center;">Dépend.</th>
        <th style="width: 32%;">Livrable / Artefact Validé</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="text-align: center;"><code>T3.1</code></td>
        <td><strong>Sécurité du système &mdash; Triade CIA :</strong> Chiffrement AES-256, tokens JWT, audit trail immuable (caisse/notes) et disjoncteurs.</td>
        <td style="text-align: center;">29/03 &ndash; 15/04/27</td>
        <td style="text-align: center;">18 j</td>
        <td style="text-align: center;">T2.A5</td>
        <td>Socle de sécurité durci et certifié zéro-trust.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T3.2</code></td>
        <td><strong>Automatisation intégrale Selenium E2E :</strong> Couverture complète des parcours critiques d'inscription, de caisse et d'interaction IA.</td>
        <td style="text-align: center;">08/04 &ndash; 23/04/27</td>
        <td style="text-align: center;">16 j</td>
        <td style="text-align: center;">T3.1</td>
        <td>Suite de tests de non-régression automatisée.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T3.3</code></td>
        <td><strong>Observabilité complète &amp; Monitoring :</strong> Logs structurés JSON, métriques Prometheus/Grafana et traces OpenTelemetry.</td>
        <td style="text-align: center;">18/04 &ndash; 02/05/27</td>
        <td style="text-align: center;">15 j</td>
        <td style="text-align: center;">T3.2</td>
        <td>Tableau de bord d'observabilité opérationnel.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T3.4</code></td>
        <td><strong>Tableaux de bord Business Intelligence Direction :</strong> Analytique financière, taux d'occupation des salles, corrélations réussite.</td>
        <td style="text-align: center;">25/04 &ndash; 09/05/27</td>
        <td style="text-align: center;">15 j</td>
        <td style="text-align: center;">T3.3</td>
        <td><strong>Plateforme stabilisée &amp; validée SonarQube (JALON 3).</strong></td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">PHASE 4 : Rédaction du Mémoire, Démo Vidéo &amp; Soutenance &bull; 10/05/2027 au 30/06/2027</h3>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 7%; text-align: center;">ID</th>
        <th style="width: 32%;">Tâche / Chantier Académique</th>
        <th style="width: 14%; text-align: center;">Période</th>
        <th style="width: 6%; text-align: center;">Durée</th>
        <th style="width: 9%; text-align: center;">Dépend.</th>
        <th style="width: 32%;">Livrable / Artefact Validé</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="text-align: center;"><code>T4.1</code></td>
        <td><strong>Rédaction des chapitres académiques :</strong> État de l'art, architecture microservices, formalisation métier et contributions IA.</td>
        <td style="text-align: center;">10/05 &ndash; 31/05/27</td>
        <td style="text-align: center;">22 j</td>
        <td style="text-align: center;">T3.4</td>
        <td>Première version complète du manuscrit de PFE.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T4.2</code></td>
        <td><strong>Rédaction de la section REX Pair Programming IA :</strong> Analyse du journal de bord développeur (gains, métriques, limites).</td>
        <td style="text-align: center;">18/05 &ndash; 28/05/27</td>
        <td style="text-align: center;">11 j</td>
        <td style="text-align: center;">T4.1</td>
        <td>Chapitre retour d'expérience IA intégré au rapport.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T4.3</code></td>
        <td><strong>Relecture finale, corrections &amp; Dépôt :</strong> Révisions conjointes avec le Pr. Seriai et validation administrative du mémoire.</td>
        <td style="text-align: center;">01/06 &ndash; 15/06/27</td>
        <td style="text-align: center;">15 j</td>
        <td style="text-align: center;">T4.2</td>
        <td>Manuscrit finalisé déposé auprès de l'ESI-SBA.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T4.4</code></td>
        <td><strong>Vidéo de démonstration &amp; Préparation soutenance :</strong> Scénarisation de la démo complète et répétitions orales du jury.</td>
        <td style="text-align: center;">10/06 &ndash; 25/06/27</td>
        <td style="text-align: center;">16 j</td>
        <td style="text-align: center;">T4.3</td>
        <td>Support de présentation et vidéo opérationnels.</td>
      </tr>
      <tr>
        <td style="text-align: center;"><code>T4.5</code></td>
        <td><strong>Soutenance officielle du PFE Master 2 SIW :</strong> Présentation devant le jury mixte ESI-SBA &amp; Université de Montpellier.</td>
        <td style="text-align: center;">Fin Juin 2027</td>
        <td style="text-align: center;">1 j</td>
        <td style="text-align: center;">T4.4</td>
        <td><strong>Diplôme de Master 2 SIW (JALON 4).</strong></td>
      </tr>
    </tbody>
  </table>

  <!-- SECTION 5 -->
  <h2 class="section-h2">5. Analyse du Chemin Critique &amp; Maîtrise des Risques</h2>
  <div class="box-highlight">
    <strong>Chemin Critique (Critical Path) identifié :</strong><br>
    <code>T1.1 (Microservices socle) &rarr; T1.4 (Profils) &rarr; T1.5 (Catalogue) &rarr; T1.7 (Caisse) &rarr; T1.8 (Autorisations) &rarr; T1.9 (Recette Pôle classique - Jalon 1) &rarr; T2.A1 (AI Gateway) &rarr; T2.A3 (Jumeau numérique) &rarr; T2.B3 (Synthèse recherche - Jalon 2) &rarr; T3.1 (Sécurité CIA) &rarr; T3.4 (Stabilisation - Jalon 3) &rarr; T4.1 (Mémoire) &rarr; T4.3 (Dépôt) &rarr; T4.5 (Soutenance)</code>.<br>
    Aucune marge libre sur cette chaîne : tout retard sur le pôle classique impacte le calendrier de l'IA. C'est pourquoi le pôle classique a été sanctuarisé sur une durée de 6 semaines intensives pour être clos le <strong>05 janvier 2027</strong>.
  </div>

  <!-- SIGNATURES -->
  <div class="signatures-block">
    <table class="signatures-table">
      <tr>
        <td>
          <div class="sig-label">L'ÉTUDIANT (ESI-SBA)</div>
          <div class="sig-name">BELMAKSENE Souhaib</div>
          <div class="sig-line"></div>
        </td>
        <td style="text-align: right;">
          <div class="sig-label" style="text-align: right;">L'ENCADRANT (UNIVERSITÉ DE MONTPELLIER)</div>
          <div class="sig-name" style="text-align: right;">Pr. Abdelhak-Djamel SERIAI</div>
          <div class="sig-line" style="margin-left: auto;"></div>
        </td>
      </tr>
    </table>
  </div>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Planning prévisionnel &amp; Diagramme de Gantt détaillé (22/11/2026)</span>
    <span>Page 3 / 3</span>
  </div>

</body>
</html>
"""

    html_out = os.path.join(base_dir, "planning_gantt_2026_2027.html")
    with open(html_out, "w", encoding="utf-8") as f:
        f.write(html_content)

    print(f"HTML successfully generated: {html_out}")

if __name__ == "__main__":
    main()
