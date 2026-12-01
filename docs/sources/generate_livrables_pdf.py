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
  <title>[ESI-SBA-Ecole-Souhaib] Livrables L5 à L9 — Contexte algérien, Typologie des formations, Flux d'inscription & Product Backlog v0.2</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&display=swap');

    @page {{
      size: A4 portrait;
      margin: 12mm 15mm 12mm 15mm;
    }}

    * {{
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}

    body {{
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 8.5pt;
      line-height: 1.44;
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
      padding-bottom: 6px;
      border-bottom: 2.5px solid #1d4ed8;
    }}

    .doc-title {{
      font-size: 13.5pt;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 4px 0;
      letter-spacing: -0.02em;
      text-transform: uppercase;
      line-height: 1.25;
    }}

    .doc-subtitle {{
      font-size: 9.6pt;
      font-weight: 700;
      color: #1d4ed8;
      margin: 0 0 3px 0;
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
      font-size: 8.3pt;
      page-break-inside: avoid;
      break-inside: avoid;
    }}

    .meta-table td {{
      padding: 5px 9px;
      border: 1px solid #e2e8f0;
      vertical-align: middle;
    }}

    .meta-table td.label {{
      width: 22%;
      font-weight: 700;
      color: #334155;
      background-color: #f1f5f9;
    }}

    .meta-table td.value {{
      width: 78%;
      color: #0f172a;
    }}

    /* Table des matières compacte */
    .toc-container {{
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-left: 4px solid #1d4ed8;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 14px;
      page-break-inside: avoid;
      break-inside: avoid;
    }}

    .toc-title {{
      font-size: 9.2pt;
      font-weight: 800;
      color: #0f172a;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      gap: 6px;
    }}

    .toc-grid {{
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 5px 16px;
      font-size: 8.1pt;
    }}

    .toc-item {{
      display: flex;
      align-items: baseline;
      color: #334155;
    }}

    .toc-badge {{
      font-weight: 700;
      color: #1d4ed8;
      margin-right: 6px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 8pt;
    }}

    /* Section Banners */
    .section-banner {{
      background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%);
      color: #ffffff;
      padding: 7px 12px;
      border-radius: 5px;
      font-size: 11pt;
      font-weight: 800;
      margin-top: 18px;
      margin-bottom: 10px;
      letter-spacing: -0.01em;
      page-break-after: avoid;
      break-after: avoid;
      box-shadow: 0 1px 3px rgba(0,0,0,0.08);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }}

    .section-banner .banner-code {{
      background: rgba(255, 255, 255, 0.2);
      padding: 2px 8px;
      border-radius: 3px;
      font-size: 8.5pt;
      font-weight: 700;
      font-family: 'JetBrains Mono', monospace;
    }}

    /* Subheadings */
    h2.section-h2 {{
      font-size: 10.5pt;
      font-weight: 800;
      color: #0f172a;
      margin-top: 14px;
      margin-bottom: 6px;
      letter-spacing: -0.01em;
      border-left: 3.5px solid #1d4ed8;
      padding-left: 8px;
      page-break-after: avoid;
      break-after: avoid;
    }}

    h3.section-h3 {{
      font-size: 9.3pt;
      font-weight: 700;
      color: #1e40af;
      margin-top: 10px;
      margin-bottom: 4px;
      page-break-after: avoid;
      break-after: avoid;
    }}

    h4.section-h4 {{
      font-size: 8.7pt;
      font-weight: 700;
      color: #0f172a;
      margin-top: 8px;
      margin-bottom: 3px;
      page-break-after: avoid;
      break-after: avoid;
    }}

    p {{
      margin: 0 0 6px 0;
      text-align: justify;
    }}

    ul, ol {{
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
    .table-data {{
      width: 100%;
      border-collapse: collapse;
      margin: 6px 0 10px 0;
      font-size: 8pt;
      page-break-inside: auto;
    }}

    .table-data thead {{
      display: table-header-group;
    }}

    .table-data tr {{
      page-break-inside: avoid;
      break-inside: avoid;
    }}

    .table-data th,
    .table-data td {{
      border: 1px solid #cbd5e1;
      padding: 4.5px 7px;
      text-align: left;
      vertical-align: top;
    }}

    .table-data th {{
      background-color: #f1f5f9;
      font-weight: 700;
      color: #0f172a;
      font-size: 8pt;
    }}

    .table-data tr:nth-child(even) {{
      background-color: #f8fafc;
    }}

    /* Badges */
    .badge {{
      display: inline-block;
      padding: 1px 4.5px;
      border-radius: 3px;
      font-size: 7pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.02em;
      border: 1px solid transparent;
      text-align: center;
      white-space: nowrap;
    }}

    .badge-m {{ background-color: #dcfce7; color: #166534; border-color: #86efac; }}
    .badge-s {{ background-color: #fef3c7; color: #92400e; border-color: #fde68a; }}
    .badge-c {{ background-color: #f3e8ff; color: #6b21a8; border-color: #d8b4fe; }}
    .badge-w {{ background-color: #fee2e2; color: #991b1b; border-color: #fca5a5; }}

    .badge-orig-s {{ background-color: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; font-family: 'JetBrains Mono', monospace; font-size: 7.2pt; }}
    .badge-orig-b {{ background-color: #f0fdf4; color: #15803d; border-color: #bbf7d0; font-family: 'JetBrains Mono', monospace; font-size: 7.2pt; }}
    .badge-orig-r {{ background-color: #faf5ff; color: #7e22ce; border-color: #e9d5ff; font-family: 'JetBrains Mono', monospace; font-size: 7.2pt; }}

    /* Callout Boxes */
    .box-highlight {{
      background-color: #eff6ff;
      border-left: 3.5px solid #2563eb;
      border-radius: 4px;
      padding: 7px 10px;
      margin: 6px 0 9px 0;
      font-size: 8.2pt;
      page-break-inside: avoid;
      break-inside: avoid;
    }}

    .box-alert {{
      background-color: #fffbeb;
      border-left: 3.5px solid #d97706;
      border-radius: 4px;
      padding: 7px 10px;
      margin: 6px 0 9px 0;
      font-size: 8.2pt;
      page-break-inside: avoid;
      break-inside: avoid;
    }}

    .box-critical {{
      background-color: #fef2f2;
      border-left: 3.5px solid #dc2626;
      border-radius: 4px;
      padding: 8px 12px;
      margin: 7px 0 10px 0;
      font-size: 8.2pt;
      color: #991b1b;
      page-break-inside: avoid;
      break-inside: avoid;
    }}

    /* Code & Mono blocks */
    code {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 7.5pt;
      background-color: #f1f5f9;
      color: #0f172a;
      padding: 1px 3.5px;
      border-radius: 3px;
      border: 1px solid #e2e8f0;
    }}

    pre.code-block {{
      background-color: #0f172a;
      color: #e2e8f0;
      font-family: 'JetBrains Mono', monospace;
      font-size: 7.4pt;
      line-height: 1.38;
      padding: 8px 11px;
      border-radius: 5px;
      margin: 6px 0 9px 0;
      overflow-x: auto;
      page-break-inside: avoid;
      break-inside: avoid;
      border: 1px solid #1e293b;
    }}

    /* Visual Architecture & Workflow Cards */
    .catalog-tree {{
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin: 8px 0 10px 0;
      page-break-inside: avoid;
      break-inside: avoid;
    }}

    .catalog-card {{
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 8px;
      background: #f8fafc;
      font-size: 7.8pt;
    }}

    .catalog-card.unit {{ border-top: 3px solid #0284c7; }}
    .catalog-card.package {{ border-top: 3px solid #16a34a; }}
    .catalog-card.sub {{ border-top: 3px solid #9333ea; }}

    .catalog-card-header {{
      font-weight: 700;
      font-size: 8.4pt;
      margin-bottom: 5px;
      color: #0f172a;
      display: flex;
      align-items: center;
      gap: 4px;
    }}

    .catalog-card ul {{
      padding-left: 14px;
      margin: 0;
    }}

    .catalog-card li {{
      margin-bottom: 3px;
    }}

    /* Workflow Cards */
    .flow-steps-grid {{
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
      margin: 6px 0 9px 0;
      page-break-inside: avoid;
      break-inside: avoid;
    }}

    .flow-step-card {{
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      padding: 6px 7px;
      text-align: center;
      position: relative;
    }}

    .flow-step-num {{
      display: inline-block;
      width: 17px;
      height: 17px;
      line-height: 17px;
      border-radius: 50%;
      background: #1d4ed8;
      color: white;
      font-size: 6.8pt;
      font-weight: 800;
      margin-bottom: 2px;
    }}

    .flow-step-title {{
      font-weight: 700;
      font-size: 7.6pt;
      color: #0f172a;
      margin-bottom: 2px;
    }}

    .flow-step-desc {{
      font-size: 7pt;
      color: #64748b;
      line-height: 1.25;
    }}

    /* State Timeline */
    .state-timeline {{
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin: 8px 0 10px 0;
      page-break-inside: avoid;
      break-inside: avoid;
    }}

    .state-node {{
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 8px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      font-size: 7.9pt;
    }}

    .state-node .state-badge {{
      font-family: 'JetBrains Mono', monospace;
      font-weight: 700;
      font-size: 7.2pt;
      padding: 1.5px 6px;
      border-radius: 3px;
      background: #e2e8f0;
      color: #334155;
      min-width: 175px;
    }}

    .state-node.valid .state-badge {{
      background: #dcfce7;
      color: #166534;
      border: 1px solid #86efac;
    }}

    .state-node.refused .state-badge {{
      background: #fee2e2;
      color: #991b1b;
      border: 1px solid #fca5a5;
    }}

    .page-break {{
      page-break-before: always;
      break-before: page;
    }}

    /* Signatures Block */
    .signatures-block {{
      margin-top: 14px;
      border-top: 1.5px solid #cbd5e1;
      padding-top: 8px;
      page-break-inside: avoid;
      break-inside: avoid;
    }}

    .signatures-table {{
      width: 100%;
      border-collapse: collapse;
    }}

    .signatures-table td {{
      width: 50%;
      border: none;
      vertical-align: top;
      padding: 4px 6px;
    }}

    .sig-label {{
      font-size: 7.5pt;
      font-weight: 800;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin-bottom: 2px;
    }}

    .sig-name {{
      font-size: 8.8pt;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 24px;
    }}

    .sig-line {{
      border-bottom: 1px dotted #94a3b8;
      width: 75%;
    }}

    /* Page Footer bar */
    .page-footer-container {{
      border-top: 1px solid #e2e8f0;
      padding-top: 3px;
      margin-top: 10px;
      font-size: 7.1pt;
      font-style: italic;
      color: #64748b;
      display: flex;
      justify-content: space-between;
      page-break-inside: avoid;
      break-inside: avoid;
    }}
  </style>
</head>
<body>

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
    <div class="doc-title">Livrables L5 à L9 — Contexte algérien, Typologie des formations, Flux d'inscription & Product Backlog v0.2</div>
    <div class="doc-subtitle">Projet Ecole_AI — Plateforme intelligente de gestion d'un centre de formation basée sur un LLM</div>
    <div class="doc-ref">Projet de Fin d'Études (PFE) • ESI-SBA &amp; Université de Montpellier • Référence : <strong>[ESI-SBA-Ecole-Souhaib]</strong></div>
  </div>

  <!-- TABLEAU DES MÉTADONNÉES -->
  <table class="meta-table">
    <tr>
      <td class="label">Projet &amp; Cadre</td>
      <td class="value"><strong>Ecole_AI</strong> — PFE Master 2 Système d'Information et Web (SIW) — ESI-SBA (Année universitaire 2026/2027)</td>
    </tr>
    <tr>
      <td class="label">Auteur &amp; Encadrement</td>
      <td class="value"><strong>BELMAKSENE Souhaib</strong> (Étudiant, ESI-SBA) &bull; Encadré par : <strong>Pr. Abdelhak-Djamel SERIAI</strong> (Professeur, Université de Montpellier)</td>
    </tr>
    <tr>
      <td class="label">Date &amp; Statut</td>
      <td class="value"><strong>27 octobre 2026</strong> &bull; Version v0.2 consolidée post-réunion n°3 du 23/10/2026</td>
    </tr>
    <tr>
      <td class="label">Périmètre &amp; Livrables</td>
      <td class="value">
        <strong>L5 :</strong> Fonctionnement des centres de soutien en Algérie &bull;
        <strong>L6 :</strong> Plateforme ESI-SBA &amp; Écoles privées &bull;
        <strong>L7 :</strong> Typologie &amp; Soutien à la carte &bull;
        <strong>L8 :</strong> Flux d'inscription complet &bull;
        <strong>L9 :</strong> Product Backlog v0.2
      </td>
    </tr>
    <tr>
      <td class="label">Légendes &amp; Conventions</td>
      <td class="value">
        <strong>Origine :</strong> <span class="badge badge-orig-s">S</span> Sujet officiel &bull; <span class="badge badge-orig-b">B</span> Inspiré benchmark &bull; <span class="badge badge-orig-r">R</span> Recherche IA / Spécifique Algérie<br>
        <strong>Priorité MoSCoW :</strong> <span class="badge badge-m">M</span> Must have &bull; <span class="badge badge-s">S</span> Should have &bull; <span class="badge badge-c">C</span> Could have &bull; <span class="badge badge-w">W</span> Won't have (v1)
      </td>
    </tr>
  </table>

  <!-- TABLE DES MATIÈRES COMPACTE -->
  <div class="toc-container">
    <div class="toc-title">📑 Table des Matières du Document</div>
    <div class="toc-grid">
      <div class="toc-item"><span class="toc-badge">L5</span> 1. Étude du fonctionnement des centres de formation en Algérie</div>
      <div class="toc-item"><span class="toc-badge">L8</span> 4. Spécification du flux d'inscription complet (2 étapes)</div>
      <div class="toc-item"><span class="toc-badge">L6</span> 2. Plateforme e-learning ESI-SBA &amp; Écoles privées en Algérie</div>
      <div class="toc-item"><span class="toc-badge">L9</span> 5. Product Backlog Général v0.2 (mise à jour &amp; métriques)</div>
      <div class="toc-item"><span class="toc-badge">L7</span> 3. Typologie des formations &amp; Modèle de soutien à la carte</div>
      <div class="toc-item"><span class="toc-badge">BIB</span> 6. Sources documentaires &amp; Références bibliographiques</div>
    </div>
  </div>

  <!-- ========================================================================= -->
  <!-- SECTION L5 -->
  <!-- ========================================================================= -->
  <div class="section-banner">
    <span>SECTION L5 — ÉTUDE DU FONCTIONNEMENT DES CENTRES DE FORMATION EN ALGÉRIE</span>
    <span class="banner-code">LIVRABLE L5</span>
  </div>

  <h2 class="section-h2">1.1. Panorama général : un phénomène massif et structurant</h2>
  <p>
    Le soutien scolaire en Algérie est un phénomène de société profondément enraciné. Ce qui a débuté il y a plus de 20 ans dans des appartements et des garages s'est progressivement transformé en un véritable système parallèle d'éducation, qualifié d'<strong>« écoles parallèles »</strong> par la presse et les observateurs nationaux. Le phénomène touche l'ensemble des 58 wilayas, avec une intensité maximale dans les grands pôles urbains (Alger, Oran, Constantine, Sétif, Annaba, Sidi Bel Abbès).
  </p>

  <h3 class="section-h3">1.1.1. Ampleur et facteurs sociologiques</h3>
  <ul>
    <li><strong>Demande massive et généralisée :</strong> La quasi-totalité des élèves inscrits aux classes d'examen (BEM et Baccalauréat) suivent des cours de soutien hebdomadaires, les ménages considérant cette dépense comme un investissement indispensable.</li>
    <li><strong>Prolifération des espaces d'enseignement :</strong> Des locaux commerciaux, garages aménagés et villas sont reconvertis en salles de cours. Le secteur couvre un spectre continu allant d'établissements agréés et hautement structurés jusqu'à des initiatives totalement informelles.</li>
    <li><strong>Pression des examens à fort enjeu :</strong> Les seuils d'accès aux écoles d'excellence (écoles supérieures d'informatique, médecine, classes préparatoires) imposent l'obtention de moyennes très élevées au Bac (souvent &ge; 16/20), alimentant une concurrence accrue entre élèves.</li>
    <li><strong>Poids financier sur les ménages :</strong> Pour un foyer ayant deux enfants scolarisés (l'un au collège préparant le BEM, l'autre au lycée préparant le BAC), le budget mensuel consacré au soutien oscille couramment entre <strong>30 000 DA et 60 000 DA/mois</strong>, représentant une charge substantielle par rapport au salaire moyen.</li>
  </ul>

  <h3 class="section-h3">1.1.2. Évolution historique en quatre grandes phases</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 20%;">Période</th>
        <th style="width: 80%;">Caractéristiques du secteur et mutations observées</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Années 2000</strong></td>
        <td>Pratiques artisanales et clandestines dans des appartements privés ou garages, menées principalement par des enseignants du secteur public en dehors de leurs heures officielles.</td>
      </tr>
      <tr>
        <td><strong>Années 2010</strong></td>
        <td>Émergence des premiers centres de soutien formalisés disposant de baux commerciaux, de secrétariats dédiés et d'un début d'organisation administrative.</td>
      </tr>
      <tr>
        <td><strong>2018–2022</strong></td>
        <td>Explosion quantitative des inscriptions, débats sociétaux récurrents sur la régulation étatique, apparition des premières initiatives de cours en ligne et de groupes d'échange numériques.</td>
      </tr>
      <tr>
        <td><strong>2024–2026</strong></td>
        <td>Professionnalisation accélérée, essor des formules hybrides (présentiel + visioconférence/replay), plateformes nationales (ex: Madrasti), et durcissement des exigences réglementaires du MEN.</td>
      </tr>
    </tbody>
  </table>

  <h2 class="section-h2">1.2. Organisation opérationnelle et modèles de dispense</h2>

  <h3 class="section-h3">1.2.1. Les quatre modèles organisationnels observés</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 25%;">Modèle d'organisation</th>
        <th style="width: 47%;">Description &amp; Rythme pédagogique</th>
        <th style="width: 28%;">Public cible principal</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Séances hebdomadaires régulières</strong></td>
        <td>Accompagnement continu sur l'année scolaire (1 à 2 séances de 2h par semaine et par matière fondamentale : Maths, Physique, Sciences, Langues).</td>
        <td>Tous niveaux scolaires (Primaire 1AP–5AP, Moyen 1AM–4AM, Lycée 1AS–3AS).</td>
      </tr>
      <tr>
        <td><strong>Stages intensifs (<em>Dawarat</em>)</strong></td>
        <td>Sessions bloquées accélérées durant les congés scolaires (automne, hiver, printemps) ou les week-ends pré-examens. Traitement de sujets d'annales types.</td>
        <td>Candidats aux examens officiels (BEM et Baccalauréat toutes filières).</td>
      </tr>
      <tr>
        <td><strong>Formules hybrides / en ligne</strong></td>
        <td>Combinaison de séances présentielles et de webinaires interactifs avec mise à disposition de replays vidéo et de supports PDF téléchargeables.</td>
        <td>Élèves des zones périurbaines ou wilayas limitrophes ne disposant pas de centre à proximité.</td>
      </tr>
      <tr>
        <td><strong>Cours particuliers à domicile</strong></td>
        <td>Enseignement individualisé ou en binôme / très petit groupe (3–5 élèves maximum) au domicile de l'enseignant ou de l'apprenant.</td>
        <td>Élèves présentant des lacunes ciblées ou visant l'excellence absolue (mention Très Bien).</td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">1.2.2. Ressources humaines, supports et logistique pédagogique</h3>
  <ul>
    <li><strong>Corps enseignant :</strong> Double vivier composé (1) d'enseignants expérimentés de l'Éducation Nationale, prisés pour leur maîtrise intime du barème des examens d'État, et (2) de jeunes diplômés universitaires / ingénieurs dynamiques pour les modules scientifiques et linguistiques.</li>
    <li><strong>Tailles de groupes :</strong> Forte disparité entre cours particuliers (5 à 10 élèves) et centres de grande capacité où les effectifs atteignent fréquemment 30 à 45 élèves par créneau.</li>
    <li><strong>Supports pédagogiques :</strong> Fascicules polycopiés imprimés par le centre, résumés de cours mémo-techniques, séries d'exercices hiérarchisées et sessions d'examens blancs calquées sur les conditions officielles.</li>
    <li><strong>Relation avec les familles :</strong> Essentiellement informelle (carnets papier ou canaux WhatsApp non sécurisés), engendrant des pertes d'information et un manque de traçabilité des progrès de l'élève.</li>
  </ul>

  <h3 class="section-h3">1.2.3. Grille tarifaire et packages constatés sur le terrain (2024–2026)</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 40%;">Prestation / Type de cours</th>
        <th style="width: 30%;">Tarif unitaire indicatif</th>
        <th style="width: 30%;">Base mensuelle moyenne</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Cours collectif standard (Centre privé agréé)</strong></td>
        <td>1 500 à 3 000 DA / séance</td>
        <td>2 500 à 4 500 DA / matière / mois</td>
      </tr>
      <tr>
        <td><strong>Cours collectif classes d'examen (BEM / 3AS Bac)</strong></td>
        <td>2 000 à 4 000 DA / séance</td>
        <td>6 000 à 10 000 DA / matière / mois</td>
      </tr>
      <tr>
        <td><strong>Cours particulier individuel / VIP</strong></td>
        <td>1 500 à 3 500 DA / heure</td>
        <td>Variable (selon volume horaire)</td>
      </tr>
      <tr>
        <td><strong>Aide aux devoirs (cycle primaire)</strong></td>
        <td>800 à 2 500 DA / séance</td>
        <td>4 000 à 8 000 DA / mois</td>
      </tr>
      <tr>
        <td><strong>Abonnement plateforme en ligne nationale</strong></td>
        <td>—</td>
        <td>2 000 à 3 500 DA / mois (multi-matières)</td>
      </tr>
    </tbody>
  </table>

  <div class="box-highlight">
    <strong>Formules forfaitaires courantes (Packages) :</strong>
    <ul style="margin: 3px 0 0 0; padding-left: 16px;">
      <li><strong>Pack « Pôle Scientifique » (Lycée) :</strong> Mathématiques + Physique-Chimie + Sciences Naturelles &rarr; 7 000 à 12 000 DA/mois.</li>
      <li><strong>Pack « Révision Intensive Bac » (Stage bloqué vacances) :</strong> 5 000 à 15 000 DA par matière pour 15 à 25 heures de synthèse.</li>
      <li><strong>Pass Annuel Numérique :</strong> 18 000 à 25 000 DA/an pour l'accès complet aux cours enregistrés et banques de sujets corrigés.</li>
    </ul>
  </div>

  <h2 class="section-h2">1.3. Cadre juridique, légal et position institutionnelle</h2>
  <p>
    Contrairement à une idée reçue, l'activité de soutien scolaire n'est pas prohibée par principe en Algérie. Le cadre légal opère une distinction nette entre :
  </p>
  <ul>
    <li><strong>Les établissements privés de formation agréés :</strong> Titulaires d'une autorisation préfectorale (Direction de la Formation Professionnelle ou de l'Éducation de la wilaya), soumis à un cahier des charges sanitaire, sécuritaire et fiscal.</li>
    <li><strong>Les cours informels à domicile :</strong> Dépourvus d'existence juridique, souvent pointés du doigt pour des questions de surcharge et d'évasion fiscale.</li>
    <li><strong>Position du Ministère de l'Éducation Nationale (MEN) :</strong> Le ministère reconnaît le soutien comme un complément d'apprentissage, tout en travaillant sur des textes visant à encadrer la tarification, prohiber le démarchage des élèves par leurs propres enseignants du public, et promouvoir des plateformes officielles.</li>
  </ul>

  <h2 class="section-h2">1.4. Matrice d'analyse : constats, lacunes et opportunités pour Ecole_AI</h2>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 25%;">Pratique constatée sur le terrain</th>
        <th style="width: 35%;">Dysfonctionnement / Lacune majeure</th>
        <th style="width: 40%;">Réponse fonctionnelle apportée par Ecole_AI</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Inscriptions sur registres physiques</strong></td>
        <td>Files d'attente à la rentrée, erreurs de ressaisie, pertes de fiches élèves, manque de traçabilité.</td>
        <td><strong>Portail d'inscription unifié en 2 étapes :</strong> saisie pédagogique autonome par le parent/élève puis validation administrative.</td>
      </tr>
      <tr>
        <td><strong>Communication parentale via WhatsApp</strong></td>
        <td>Confusion entre vie privée et professionnelle des tuteurs, messages perdus, absence d'historique pédagogique.</td>
        <td><strong>Espace Parent intégré &amp; Tableaux de bord en temps réel :</strong> assiduité, notes, devoirs et alertes automatiques d'absence.</td>
      </tr>
      <tr>
        <td><strong>Tarification opaque ou orale</strong></td>
        <td>Contestations régulières, absence de devis clairs, gestion complexe des fratries et des remises.</td>
        <td><strong>Catalogue d'offres paramétrable :</strong> offres à l'unité, packs multi-matières et abonnements avec génération d'échéanciers.</td>
      </tr>
      <tr>
        <td><strong>Paiements quasi exclusivement en espèces</strong></td>
        <td>Risque élevé d'impayés, tenue comptable approximative, pas de reçus officiels infalsifiables.</td>
        <td><strong>Module de caisse et reçus numériques :</strong> suivi des acomptes, reçus horodatés et verrouillage d'accès en cas de défaut de paiement.</td>
      </tr>
      <tr>
        <td><strong>Absence totale d'outils d'IA locale</strong></td>
        <td>Les élèves utilisent ChatGPT sans aucun lien avec les programmes officiels algériens (risques d'incohérences).</td>
        <td><strong>Tuteur intelligent RAG spécialisé :</strong> ancrage strict dans le programme officiel du MEN algérien (maths, physique, sciences, arabe).</td>
      </tr>
    </tbody>
  </table>

  <!-- ========================================================================= -->
  <!-- SECTION L6 -->
  <!-- ========================================================================= -->
  <div class="page-break"></div>
  <div class="section-banner">
    <span>SECTION L6 — PLATEFORME E-LEARNING ESI-SBA &amp; ÉCOLES PRIVÉES EN ALGÉRIE</span>
    <span class="banner-code">LIVRABLE L6</span>
  </div>

  <h2 class="section-h2">2.1. Analyse de l'écosystème e-learning de l'ESI-SBA</h2>
  <p>
    L'<strong>École nationale Supérieure d'Informatique de Sidi Bel Abbès (ESI-SBA)</strong> dispose d'une infrastructure numérique de premier plan déployée pour la formation d'ingénieurs et chercheurs en informatique. L'audit de cette plateforme apporte des enseignements précieux pour la conception d'Ecole_AI.
  </p>

  <h3 class="section-h3">2.1.1. Plateforme Moodle Institutionnelle (E-Learn ESI-SBA)</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 25%;">Caractéristique</th>
        <th style="width: 75%;">Spécifications techniques et fonctionnelles</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>URL officielle</strong></td>
        <td><code>https://elearn.esi-sba.dz/</code></td>
      </tr>
      <tr>
        <td><strong>Socle technologique</strong></td>
        <td>LMS Moodle (plateforme libre et modulaire de référence mondiale).</td>
      </tr>
      <tr>
        <td><strong>Fonctionnalités clés</strong></td>
        <td>Organisation par espaces de cours semestriels, dépôt de supports de cours (slides, polycopiés PDF), modules de soumission de TP/projets avec horodatage strict, quiz d'auto-évaluation et forums par matière.</td>
      </tr>
      <tr>
        <td><strong>Arborescence académique</strong></td>
        <td>Division rigoureuse : Cycle Préparatoire (1CP, 2CP), Second Cycle Ingénieur (filières ISI, IASD, Cybersécurité, SIW), Master et formations doctorales.</td>
      </tr>
      <tr>
        <td><strong>Gestion des accès</strong></td>
        <td>Authentification institutionnelle centralisée (comptes nominatifs <code>@esi-sba.dz</code> attribués par la cellule informatique).</td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">2.1.2. Plateforme Open edX pour les cours massifs (EDX ESI-SBA)</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 25%;">Caractéristique</th>
        <th style="width: 75%;">Spécifications &amp; Usage</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>URL officielle</strong></td>
        <td><code>https://edx.esi-sba.dz/</code></td>
      </tr>
      <tr>
        <td><strong>Socle technologique</strong></td>
        <td>Open edX (moteur de cours en ligne ouverts et massifs - MOOC).</td>
      </tr>
      <tr>
        <td><strong>Finalité &amp; Usage</strong></td>
        <td>Diffusion de modules thématiques spécialisés (Intelligence Artificielle, Cloud, Algorithmique avancée), intégration de vidéos chapitrées et évaluation par blocs de compétences progressifs.</td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">2.1.3. Analyse comparative : forces du modèle ESI-SBA vs besoins d'un centre privé</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 50%;">Forces pédagogiques constatées (ESI-SBA)</th>
        <th style="width: 50%;">Besoins opérationnels indispensables pour Ecole_AI</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>&check; Excellente structuration par filières, modules et semestres.</td>
        <td>&cross; Absence de gestion des admissions libres et du parcours d'inscription en ligne.</td>
      </tr>
      <tr>
        <td>&check; Richesse des types de ressources (PDF, code source, liens, vidéos).</td>
        <td>&cross; Aucun module financier (facturation, caisse, acomptes, packages).</td>
      </tr>
      <tr>
        <td>&check; Robustesse des devoirs à rendre avec pénalités de retard.</td>
        <td>&cross; Absence de catalogue d'offres commercial et de tarification modulable.</td>
      </tr>
      <tr>
        <td>&check; Outils de tests et quiz automatisés très performants.</td>
        <td>&cross; Pas de suivi multi-niveaux adapté aux mineurs (maternelle &rarr; lycée).</td>
      </tr>
      <tr>
        <td>&check; Forums de discussion collaboratifs enseignants &ndash; étudiants.</td>
        <td>&cross; Aucun tuteur d'assistance intelligent basé sur un LLM ancré (RAG).</td>
      </tr>
      <tr>
        <td>&check; Traçabilité des connexions et des téléchargements.</td>
        <td>&cross; Pas de portail parents dédié, ni de gestion des salles physiques et présences.</td>
      </tr>
    </tbody>
  </table>

  <div class="box-highlight">
    <strong>Enseignement structurant pour le projet Ecole_AI :</strong>
    La plateforme de l'ESI-SBA prouve la solidité des modèles LMS pour la transmission des savoirs et l'évaluation académique. Toutefois, un centre de formation privé nécessite un <strong>système hybride unifié</strong> fusionnant la rigueur du LMS avec un <strong>ERP métier</strong> (gestion des inscriptions, gestion financière, planification des salles, sécurité des départs et portail parents).
  </div>

  <h2 class="section-h2">2.2. Réglementation des écoles privées en Algérie (Décret 26-310)</h2>
  <p>
    Le cadre juridique algérien a été profondément remanié par la promulgation du <strong>Décret exécutif n° 26-310</strong>, qui redéfinit le statut et les devoirs des établissements d'enseignement et de formation privés.
  </p>

  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 28%;">Pilier réglementaire</th>
        <th style="width: 72%;">Obligations formelles imposées par la tutelle (MEN)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Mission de service public</strong></td>
        <td>L'établissement privé est légalement reconnu comme un délégataire d'une mission de service public éducatif, et non comme une simple entité lucrative.</td>
      </tr>
      <tr>
        <td><strong>Programmes nationaux obligatoires</strong></td>
        <td>Application stricte et intégrale des curricula et manuels homologués par le MEN. Interdiction formelle d'adopter des programmes étrangers sans autorisation bilatérale d'État.</td>
      </tr>
      <tr>
        <td><strong>Primauté de la langue arabe</strong></td>
        <td>Usage exclusif de la langue arabe pour l'enseignement de toutes les matières fondamentales (l'enseignement des langues étrangères restant régi par les programmes officiels).</td>
      </tr>
      <tr>
        <td><strong>Agrément &amp; Carte scolaire</strong></td>
        <td>Octroi de l'agrément soumis à l'avis conforme de la commission de la carte scolaire de wilaya et dépôt d'une caution bancaire de garantie.</td>
      </tr>
      <tr>
        <td><strong>Transparence tarifaire absolue</strong></td>
        <td>Obligation légale de publier la grille intégrale des frais de scolarité au moins trois mois avant l'ouverture de l'année scolaire ; signature d'un contrat type avec chaque famille.</td>
      </tr>
      <tr>
        <td><strong>Standardisation des locaux</strong></td>
        <td>Respect strict des ratios d'espace par élève, présence obligatoire d'une infirmerie, d'une bibliothèque, d'équipements anti-incendie et d'accès sécurisés.</td>
      </tr>
      <tr>
        <td><strong>Gouvernance pédagogique</strong></td>
        <td>Interdiction du cumul de la fonction de gérant d'affaires et de directeur des études (ce dernier devant être titulaire de titres universitaires requis).</td>
      </tr>
      <tr>
        <td><strong>Numérisation et tutelle</strong></td>
        <td>Connexion impérative aux systèmes d'information dématérialisés du ministère (plateforme « Zéro Papier ») et hébergement local des données scolaires.</td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">2.2.1. Synthèse comparative des acteurs numériques éducatifs en Algérie</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 25%;">Acteur / Plateforme</th>
        <th style="width: 15%;">Segment</th>
        <th style="width: 30%;">Points forts remarquables</th>
        <th style="width: 30%;">Faiblesses ou limites constatées</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>ESI-SBA (Moodle / EDX)</strong></td>
        <td>Enseignement Supérieur</td>
        <td>Richesse pédagogique, code propre, gestion des soumissions et quiz techniques.</td>
        <td>Inadapté au modèle économique privé et aux cycles primaire/secondaire.</td>
      </tr>
      <tr>
        <td><strong>Madrasti.education</strong></td>
        <td>Soutien EdTech privé</td>
        <td>Large audience nationale, cours live interactifs, tarifs très accessibles (~2 000 DA/m).</td>
        <td>Purement virtuel : ne gère aucune infrastructure physique ni caisse d'école.</td>
      </tr>
      <tr>
        <td><strong>Centres privés locaux</strong></td>
        <td>Centres physiques</td>
        <td>Proximité humaine, réputation des tuteurs, contact direct avec les élèves.</td>
        <td>Gestion informelle, dépendance à WhatsApp, absence totale d'IA et de traçabilité.</td>
      </tr>
      <tr>
        <td><strong>Portails ministériels MEN</strong></td>
        <td>Gouvernemental</td>
        <td>Légitimité régalienne, exhaustivité des données civiles, orientation centralisée.</td>
        <td>Rigidité administrative, absence de services personnalisés d'aide aux devoirs.</td>
      </tr>
    </tbody>
  </table>

  <!-- ========================================================================= -->
  <!-- SECTION L7 -->
  <!-- ========================================================================= -->
  <div class="page-break"></div>
  <div class="section-banner">
    <span>SECTION L7 — TYPOLOGIE DES FORMATIONS &amp; MODÈLE DE SOUTIEN À LA CARTE</span>
    <span class="banner-code">LIVRABLE L7</span>
  </div>

  <h2 class="section-h2">3.1. Les trois catégories de formation prises en charge par Ecole_AI</h2>
  <p>
    Conformément aux arbitrages méthodologiques arrêtés lors de la réunion n°3, Ecole_AI doit modéliser et gérer de manière native trois types distincts de cursus pédagogiques au sein du même centre :
  </p>

  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 20%;">Type de formation</th>
        <th style="width: 40%;">Description &amp; Logique pédagogique</th>
        <th style="width: 25%;">Exemple concret d'application</th>
        <th style="width: 15%;">Horizon temporel</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Formation initiale</strong></td>
        <td>Parcours académique continu et diplômant couvrant une année scolaire complète ou un cycle d'enseignement. Progression séquentielle calquée sur le calendrier officiel.</td>
        <td>Scolarité complète 3e Année Secondaire (Terminale Sciences Expérimentales) avec contrôle continu et bulletins trimestriels.</td>
        <td>Année scolaire (10 mois, Septembre à Juin)</td>
      </tr>
      <tr>
        <td><strong>Formation continue</strong></td>
        <td>Modules courts ou moyens de montée en compétences, de reconversion ou de certification professionnelle pour apprenants adultes ou étudiants.</td>
        <td>Session certifiante de 60 heures : « Développement Web avec Python/Django » ou cours du soir en « Anglais des Affaires B2 ».</td>
        <td>1 à 6 mois (cursus modulaire)</td>
      </tr>
      <tr>
        <td><strong>Soutien scolaire</strong></td>
        <td>Renforcement à la carte, révisions ciblées, consolidation méthodologique et préparation intensive aux examens nationaux (BEM, Bac).</td>
        <td>Cours hebdomadaires de Mathématiques 4AM, ou stage bloqué de 15 jours de préparation au Baccalauréat.</td>
        <td>À la séance, au mois ou au forfait stage</td>
      </tr>
    </tbody>
  </table>

  <h2 class="section-h2">3.2. Architecture du catalogue d'offres : unité vs packages</h2>

  <h3 class="section-h3">3.2.1. Cartographie visuelle du catalogue paramétrable</h3>
  <div class="catalog-tree">
    <div class="catalog-card unit">
      <div class="catalog-card-header">
        <span>📦</span> <strong>Offres à l'Unité</strong>
      </div>
      <p style="color: #64748b; font-size: 7.2pt; margin-bottom: 4px;">Souscription ciblée sans engagement global :</p>
      <ul>
        <li><strong>Par matière :</strong> ex. <em>Mathématiques 3AS</em> &ndash; 4 séances/mois &ndash; 3 500 DA/m.</li>
        <li><strong>Par chapitre :</strong> ex. <em>Suites Numériques &amp; Limites</em> &ndash; 6 séances &ndash; 4 000 DA.</li>
        <li><strong>Carnet de séances :</strong> ex. <em>Carnet 10 tickets</em> multi-matières &ndash; 12 000 DA.</li>
      </ul>
    </div>

    <div class="catalog-card package">
      <div class="catalog-card-header">
        <span>🎁</span> <strong>Packages Regroupés</strong>
      </div>
      <p style="color: #64748b; font-size: 7.2pt; margin-bottom: 4px;">Combinaison de matières à tarif remisé :</p>
      <ul>
        <li><strong>Pack Niveau :</strong> ex. <em>Terminale Sciences</em> (Maths + Physique + Sciences) &ndash; 9 500 DA/m.</li>
        <li><strong>Pack Examen :</strong> ex. <em>Intensif BEM</em> (5 matières clés sur 15 jours) &ndash; 14 000 DA.</li>
        <li><strong>Pack Personnalisé :</strong> composé sur mesure par le parent lors de l'inscription en ligne.</li>
      </ul>
    </div>

    <div class="catalog-card sub">
      <div class="catalog-card-header">
        <span>💎</span> <strong>Abonnements Récurrents</strong>
      </div>
      <p style="color: #64748b; font-size: 7.2pt; margin-bottom: 4px;">Formules temporelles avec avantages fidélité :</p>
      <ul>
        <li><strong>Mensuel récurrent :</strong> tacite reconduction et résiliation en un clic.</li>
        <li><strong>Trimestriel :</strong> remise immédiate de 10% sur l'ensemble des modules.</li>
        <li><strong>Annuel (10 mois) :</strong> remise préférentielle de 20% avec facilités d'échéancier.</li>
      </ul>
    </div>
  </div>

  <h3 class="section-h3">3.2.2. Matrice de configuration des offres du catalogue</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 22%;">Attribut système</th>
        <th style="width: 38%;">Description &amp; Contraintes techniques</th>
        <th style="width: 40%;">Exemple de paramétrage en base</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Nom de l'offre</strong></td>
        <td>Libellé affiché sur le portail public et les factures.</td>
        <td><code>Pack Révision Bac Sciences — Maths &amp; Physique</code></td>
      </tr>
      <tr>
        <td><strong>Type d'offre</strong></td>
        <td>Énumération : <code>UNITE_MATIERE</code>, <code>UNITE_CHAPITRE</code>, <code>PACKAGE</code>, <code>ABONNEMENT</code>.</td>
        <td><code>PACKAGE</code></td>
      </tr>
      <tr>
        <td><strong>Matières incluses</strong></td>
        <td>Liaison Many-to-Many avec le référentiel pédagogique (E05).</td>
        <td><code>[ID_MAT_MATH_3AS, ID_MAT_PHYS_3AS]</code></td>
      </tr>
      <tr>
        <td><strong>Niveau scolaire cible</strong></td>
        <td>Niveau d'éligibilité pour filtrer le catalogue apprenant.</td>
        <td><code>LYCEE_3AS (Terminale)</code></td>
      </tr>
      <tr>
        <td><strong>Volume horaire / Séances</strong></td>
        <td>Nombre de créneaux hebdomadaires ou quota d'heures au total.</td>
        <td><code>8 séances / mois (2 séances / semaine de 2h)</code></td>
      </tr>
      <tr>
        <td><strong>Durée de validité</strong></td>
        <td>Période de consommation autorisée.</td>
        <td><code>Mois calendaire ou dates de stage fixes</code></td>
      </tr>
      <tr>
        <td><strong>Tarif TTC (DA)</strong></td>
        <td>Prix public en Dinars Algériens (modifiable par le gestionnaire).</td>
        <td><code>7 500 DA / mois (soit 1 500 DA d'économie)</code></td>
      </tr>
      <tr>
        <td><strong>Facilités de paiement</strong></td>
        <td>Autorisation d'échéancier (comptant, 2x, 3x, 4x).</td>
        <td><code>Comptant ou 2 versements mensuels</code></td>
      </tr>
      <tr>
        <td><strong>Statut de l'offre</strong></td>
        <td>Cycle de vie : <code>BROUILLON</code>, <code>ACTIF</code>, <code>ARCHIVE</code>.</td>
        <td><code>ACTIF</code> (visible dans le panier d'inscription)</td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">3.2.3. Règles de gestion applicatives du catalogue d'offres</h3>
  <div class="box-highlight">
    <ol style="margin: 0; padding-left: 16px;">
      <li><strong>Contrôle des droits :</strong> Seuls les profils <em>Gestionnaire d'établissement</em> et <em>Direction</em> peuvent créer, modifier la tarification ou archiver des offres.</li>
      <li><strong>Intégrité référentielle :</strong> Toute offre doit impérativement pointer vers un ou plusieurs éléments actifs du référentiel pédagogique (matière, niveau, filière).</li>
      <li><strong>Panier multi-offres :</strong> Lors de la phase d'inscription pédagogique, un élève peut combiner plusieurs offres unitaires et packages ; le moteur de calcul applique automatiquement les éventuelles remises cumulées (ex: réduction fratrie de 10%).</li>
      <li><strong>Génération d'échéancier dynamique :</strong> En cas de souscription à un pack semestriel ou annuel, le système planifie automatiquement les dates limites des versements successifs.</li>
      <li><strong>Immuabilité historique :</strong> L'archivage d'une offre ne supprime aucune souscription passée ; les contrats en cours restent valides jusqu'à leur terme contractuel.</li>
    </ol>
  </div>

  <!-- ========================================================================= -->
  <!-- SECTION L8 -->
  <!-- ========================================================================= -->
  <div class="page-break"></div>
  <div class="section-banner">
    <span>SECTION L8 — SPÉCIFICATION DU FLUX D'INSCRIPTION COMPLET (EN 2 ÉTAPES)</span>
    <span class="banner-code">LIVRABLE L8</span>
  </div>

  <h2 class="section-h2">4.1. Vue d'ensemble du parcours d'inscription en deux étapes étanches</h2>
  <p>
    Le flux d'inscription d'Ecole_AI a été conçu pour résoudre le principal goulot d'étranglement des centres de formation : l'amalgame entre le choix pédagogique et la régularisation administrative/financière. Le workflow sépare strictement ces deux moments :
  </p>

  <!-- Flow Visual Step Grid -->
  <div class="flow-steps-grid">
    <div class="flow-step-card" style="border-top: 3px solid #2563eb;">
      <div class="flow-step-num">1</div>
      <div class="flow-step-title">Création Compte</div>
      <div class="flow-step-desc">Identité parent/élève, téléphone, email &amp; mot de passe.</div>
    </div>
    <div class="flow-step-card" style="border-top: 3px solid #2563eb;">
      <div class="flow-step-num">2</div>
      <div class="flow-step-title">Choix Pédagogique</div>
      <div class="flow-step-desc">Niveau (ex: 3AS), filière, sélection offres &amp; panier.</div>
    </div>
    <div class="flow-step-card" style="border-top: 3px solid #d97706;">
      <div class="flow-step-num">3</div>
      <div class="flow-step-title">Dossier &amp; Paiement</div>
      <div class="flow-step-desc">Justificatifs dématérialisés &amp; règlement (guichet/virement).</div>
    </div>
    <div class="flow-step-card" style="border-top: 3px solid #16a34a;">
      <div class="flow-step-num">4</div>
      <div class="flow-step-title">Validation &amp; Accès</div>
      <div class="flow-step-desc">Approbation gestionnaire &rarr; déverrouillage de la classe.</div>
    </div>
  </div>

  <h2 class="section-h2">4.2. Spécification détaillée de l'Étape 1 &mdash; Inscription pédagogique</h2>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 5%;">#</th>
        <th style="width: 22%;">Action utilisateur</th>
        <th style="width: 15%;">Acteur</th>
        <th style="width: 30%;">Données manipulées &amp; Écrans</th>
        <th style="width: 28%;">État système / Résultat</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>1.1</strong></td>
        <td>Création du compte d'accès</td>
        <td>Parent / Élève</td>
        <td>Nom, prénom, numéro de téléphone algérien (05/06/07), adresse email valide, mot de passe sécurisé.</td>
        <td>Compte utilisateur initialisé &bull; Statut : <code>COMPTE_ACTIF</code>.</td>
      </tr>
      <tr>
        <td><strong>1.2</strong></td>
        <td>Renseignement du profil élève</td>
        <td>Parent / Élève</td>
        <td>Date de naissance, genre, établissement d'origine, classe actuelle, photo d'identité.</td>
        <td>Dossier apprenant créé &bull; Prêt pour inscription.</td>
      </tr>
      <tr>
        <td><strong>1.3</strong></td>
        <td>Sélection de la filière et des matières</td>
        <td>Parent / Élève</td>
        <td>Type de formation (soutien/initiale/continue), niveau (ex: 4AM, 1AS, 3AS), filière (Sciences, Maths, Gestion...).</td>
        <td>Arborescence pédagogique filtrée selon le niveau.</td>
      </tr>
      <tr>
        <td><strong>1.4</strong></td>
        <td>Sélection des formules du catalogue</td>
        <td>Parent / Élève</td>
        <td>Choix parmi les cours à l'unité (Maths), packages (Maths+Physique) ou stages intensifs.</td>
        <td>Panier de formation constitué avec détail des montants.</td>
      </tr>
      <tr>
        <td><strong>1.5</strong></td>
        <td>Validation du panier pédagogique</td>
        <td>Parent / Élève</td>
        <td>Récapitulatif des cours choisis, acceptation des conditions d'enseignement.</td>
        <td><strong>Inscription pédagogique validée</strong> &bull; Passage obligatoire à l'Étape 2.</td>
      </tr>
    </tbody>
  </table>

  <h2 class="section-h2">4.3. Spécification détaillée de l'Étape 2 &mdash; Inscription administrative &amp; financière</h2>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 5%;">#</th>
        <th style="width: 22%;">Action opérationnelle</th>
        <th style="width: 15%;">Acteur</th>
        <th style="width: 30%;">Documents &amp; Modalités</th>
        <th style="width: 28%;">État système / Résultat</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>2.1</strong></td>
        <td>Constitution du dossier administratif</td>
        <td>Parent / Élève</td>
        <td>Téléversement des pièces : certificat de scolarité, extrait d'acte de naissance, fiche médicale (allergies/urgences).</td>
        <td>Dossier numérique complet &bull; Statut : <code>DOSSIER_DEPOSE</code>.</td>
      </tr>
      <tr>
        <td><strong>2.2</strong></td>
        <td>Choix de la formule de règlement</td>
        <td>Parent / Élève</td>
        <td>Paiement comptant (totalité) ou échelonné (échéancier mensuel / trimestriel).</td>
        <td>Échéancier de facturation généré automatiquement.</td>
      </tr>
      <tr>
        <td><strong>2.3</strong></td>
        <td>Paiement des droits d'inscription</td>
        <td>Parent / Élève &amp; Caisse</td>
        <td>Paiement en espèces au guichet du centre, virement postal (CCP / BaridiMob) ou chèque. Saisie du versement par l'agent.</td>
        <td>Reçu numérique émis &bull; Statut : <code>PAIEMENT_ENREGISTRE</code>.</td>
      </tr>
      <tr>
        <td><strong>2.4</strong></td>
        <td>Contrôle de conformité</td>
        <td>Gestionnaire</td>
        <td>Vérification visuelle des pièces justificatives et concordance du montant encaissé.</td>
        <td>Dossier validé ou retour au parent avec motif de rejet.</td>
      </tr>
      <tr>
        <td><strong>2.5</strong></td>
        <td>Affectation de groupe &amp; Validation finale</td>
        <td>Gestionnaire / Resp. péda.</td>
        <td>Assignation de l'élève à un groupe physique (ex: <em>Groupe 3AS-Maths-B</em>), créneaux EDT et tuteur assigné.</td>
        <td><strong>Inscription définitive validée</strong> &bull; Badge vert &bull; Notification SMS/Email.</td>
      </tr>
    </tbody>
  </table>

  <h2 class="section-h2">4.4. Règle de gestion transverse &mdash; Contrôle d'accès strict</h2>
  <div class="box-critical">
    <div style="font-weight: 800; font-size: 8.8pt; margin-bottom: 3px; display: flex; align-items: center; gap: 5px;">
      <span>⛔</span> RÈGLE TRANSVERSE CRITIQUE (SÉCURITÉ &amp; ÉTANCHÉITÉ DES ACCÈS) :
    </div>
    <p style="margin: 0; line-height: 1.4;">
      Un apprenant dont le dossier administratif n'a <strong>pas reçu la validation définitive du gestionnaire</strong> (pièces manquantes, défaut de paiement du premier versement, ou validation en attente) est <strong>strictement bloqué</strong> par le système :
    </p>
    <ul style="margin: 4px 0 4px 0; padding-left: 18px;">
      <li>Interdiction d'accès à l'espace de cours et aux supports pédagogiques numériques.</li>
      <li>Impossibilité pour l'enseignant de l'émarger comme présent sur la feuille de présence de la séance.</li>
      <li>Blocage technique des requêtes vers le <strong>Tuteur Intelligent LLM</strong> (aucune ressource IA allouée).</li>
      <li>Affichage d'un écran d'alerte explicite sur le portail apprenant/parent listant les pièces ou le paiement en attente.</li>
    </ul>
  </div>

  <h2 class="section-h2">4.5. Diagramme d'états-transitions de l'inscription</h2>
  <div class="state-timeline">
    <div class="state-node">
      <span class="state-badge">[1] COMPTE_CREE</span>
      <span>L'utilisateur a validé son email et son numéro de téléphone.</span>
    </div>
    <div class="state-node">
      <span class="state-badge">[2] CHOIX_PEDAGOGIQUE_EN_COURS</span>
      <span>Sélection du niveau, de la filière et ajout d'offres au panier.</span>
    </div>
    <div class="state-node">
      <span class="state-badge">[3] INSCRIPTION_PEDAGOGIQUE_VALIDEE</span>
      <span>Panier validé &bull; Le dossier bascule dans l'entonnoir administratif.</span>
    </div>
    <div class="state-node">
      <span class="state-badge">[4] EN_ATTENTE_PIECES_JUSTIFICATIVES</span>
      <span>Dépôt des pièces numériques exigées (certificat scolaire, acte de naissance).</span>
    </div>
    <div class="state-node">
      <span class="state-badge">[5] EN_ATTENTE_DE_PAIEMENT</span>
      <span>Échéancier calculé &bull; En attente du règlement de l'acompte / 1er versement.</span>
    </div>
    <div class="state-node">
      <span class="state-badge">[6] PAIEMENT_CONSTATE</span>
      <span>Versement enregistré par le caissier &bull; En attente d'approbation administrative.</span>
    </div>
    <div class="state-node valid">
      <span class="state-badge">[7] INSCRIPTION_VALIDEE ✅</span>
      <span><strong>Accès déverrouillé :</strong> affectation au groupe physique, EDT actif, accès au tuteur LLM et aux cours.</span>
    </div>
    <div class="state-node refused">
      <span class="state-badge">[REJET] DOSSIER_REFUSE ❌</span>
      <span>Notification transmise au parent avec motif documenté et invitation à régulariser sous 48h.</span>
    </div>
  </div>

  <!-- ========================================================================= -->
  <!-- SECTION L9 -->
  <!-- ========================================================================= -->
  <div class="page-break"></div>
  <div class="section-banner">
    <span>SECTION L9 — PRODUCT BACKLOG GÉNÉRAL v0.2 (MISE À JOUR)</span>
    <span class="banner-code">LIVRABLE L9</span>
  </div>

  <h2 class="section-h2">5.1. Synthèse des évolutions structurantes : Version v0.1 &rarr; Version v0.2</h2>
  <p>
    La réunion n°3 du 23 octobre 2026 a apporté des éclaircissements fondamentaux conduisant à la mise à jour officielle du backlog général du projet :
  </p>

  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 25%;">Epic impactée</th>
        <th style="width: 60%;">Nature de l'évolution fonctionnelle v0.2</th>
        <th style="width: 15%; text-align: center;">Priorité</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>E02 — Admission &amp; Inscription</strong></td>
        <td>Refonte intégrale selon le workflow en 2 étapes étanches : inscription pédagogique puis administrative.</td>
        <td style="text-align: center;"><span class="badge badge-m">Must</span></td>
      </tr>
      <tr>
        <td><strong>E05 — Référentiel pédagogique</strong></td>
        <td>Intégration native des 3 modalités (initiale, continue, soutien) et conformité aux paliers MEN algériens.</td>
        <td style="text-align: center;"><span class="badge badge-m">Must</span></td>
      </tr>
      <tr>
        <td><strong>E07 — Salles, planning &amp; séances</strong></td>
        <td>Modélisation de la pédagogie active en <em>classe inversée</em> (consultation préalable &rarr; TD actif en séance).</td>
        <td style="text-align: center;"><span class="badge badge-m">Must</span></td>
      </tr>
      <tr>
        <td><strong>E09 — Ressources pédagogiques</strong></td>
        <td>Balises « pré-séance » obligatoires et suivi d'achèvement des lectures préparatoires des apprenants.</td>
        <td style="text-align: center;"><span class="badge badge-m">Must</span></td>
      </tr>
      <tr>
        <td><strong>E13 — Gestion financière</strong></td>
        <td>Catalogue d'offres modulable (unité / packs / abonnements) et moteur de génération d'échéanciers de paiement.</td>
        <td style="text-align: center;"><span class="badge badge-m">Must</span></td>
      </tr>
      <tr>
        <td><strong>E24 — Contexte algérien (NOUVELLE)</strong></td>
        <td>Epic dédiée aux spécificités locales : nomenclature 1AP&ndash;3AS, bilinguisme arabe/français et conformité décret 26-310.</td>
        <td style="text-align: center;"><span class="badge badge-s">Should</span></td>
      </tr>
      <tr>
        <td><strong>Transverse &mdash; Contrôle d'accès</strong></td>
        <td>Condition sine qua non : dossier administratif non validé &rarr; verrouillage strict des accès et du tuteur LLM.</td>
        <td style="text-align: center;"><span class="badge badge-m">Must</span></td>
      </tr>
    </tbody>
  </table>

  <h2 class="section-h2">5.2. Spécification détaillée des 21 nouvelles fonctionnalités (Features)</h2>

  <h3 class="section-h3">Epic E02 &mdash; Admission et Inscription (Actualisée v0.2)</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 9%;">ID</th>
        <th style="width: 48%;">Intitulé &amp; Description de la fonctionnalité</th>
        <th style="width: 25%;">Acteurs concernés</th>
        <th style="width: 9%; text-align: center;">MoSCoW</th>
        <th style="width: 9%; text-align: center;">Orig.</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>F02.1</code></td>
        <td>Création autonome de compte apprenant / parent en ligne avec vérification SMS/email.</td>
        <td>Parent, Apprenant</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-s">S</span></td>
      </tr>
      <tr>
        <td><code>F02.2</code></td>
        <td>Inscription pédagogique : choix du type de cursus, du niveau scolaire, filière et matières.</td>
        <td>Parent, Apprenant</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F02.3</code></td>
        <td>Sélection d'offres du catalogue (unités, packages combinés ou abonnements récurrents).</td>
        <td>Parent, Apprenant</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F02.4</code></td>
        <td>Dépôt dématérialisé des pièces justificatives administratives (certificat, acte civil, santé).</td>
        <td>Parent, Apprenant</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F02.5</code></td>
        <td>Workflow de validation administrative à deux volets (contrôle pièces + vérification encaissement).</td>
        <td>Gestionnaire</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F02.6</code></td>
        <td>Garde-fou technique : verrouillage automatique des cours et du tuteur LLM sans validation.</td>
        <td>Système (transverse)</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F02.7</code></td>
        <td>Notification automatisée aux parents des pièces manquantes ou retards de règlement.</td>
        <td>Système &rarr; Parent</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F02.8</code></td>
        <td>Tableau de bord de pilotage des inscriptions (ventilé par niveau, statut et encaissement).</td>
        <td>Gestionnaire, Direction</td>
        <td style="text-align: center;"><span class="badge badge-s">S</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">Epic E05 &mdash; Référentiel Pédagogique (Actualisée v0.2)</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 9%;">ID</th>
        <th style="width: 48%;">Intitulé &amp; Description de la fonctionnalité</th>
        <th style="width: 25%;">Acteurs concernés</th>
        <th style="width: 9%; text-align: center;">MoSCoW</th>
        <th style="width: 9%; text-align: center;">Orig.</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>F05.9</code></td>
        <td>Typologie paramétrable des formations : initiale, continue certifiante, et soutien scolaire.</td>
        <td>Responsable pédagogique</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F05.10</code></td>
        <td>Liaison hiérarchique intégrale : Type formation &rarr; Paliers &rarr; Niveaux &rarr; Matières &rarr; Compétences.</td>
        <td>Responsable pédagogique</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F05.11</code></td>
        <td>Modélisation des curricula officiels algériens (MEN) avec chapitrage conforme aux annales.</td>
        <td>Responsable pédagogique</td>
        <td style="text-align: center;"><span class="badge badge-s">S</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-r">R</span></td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">Epic E07 &mdash; Salles, Planning et Séances (Actualisée v0.2)</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 9%;">ID</th>
        <th style="width: 48%;">Intitulé &amp; Description de la fonctionnalité</th>
        <th style="width: 25%;">Acteurs concernés</th>
        <th style="width: 9%; text-align: center;">MoSCoW</th>
        <th style="width: 9%; text-align: center;">Orig.</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>F07.8</code></td>
        <td>Configuration du mode « classe inversée » sur les créneaux (ressources en amont + TD actif).</td>
        <td>Enseignant, Resp. péda.</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F07.9</code></td>
        <td>Rappels programmés aux élèves avant la séance pour la préparation des supports obligatoires.</td>
        <td>Système &rarr; Élève, Parent</td>
        <td style="text-align: center;"><span class="badge badge-s">S</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">Epic E09 &mdash; Ressources Pédagogiques (Actualisée v0.2)</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 9%;">ID</th>
        <th style="width: 48%;">Intitulé &amp; Description de la fonctionnalité</th>
        <th style="width: 25%;">Acteurs concernés</th>
        <th style="width: 9%; text-align: center;">MoSCoW</th>
        <th style="width: 9%; text-align: center;">Orig.</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>F09.7</code></td>
        <td>Marquage « pré-séance » sur les supports numériques exigés pour la classe inversée.</td>
        <td>Enseignant</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F09.8</code></td>
        <td>Traçabilité de consultation pré-séance (indicateur vert/rouge visible par le tuteur).</td>
        <td>Enseignant, Système</td>
        <td style="text-align: center;"><span class="badge badge-s">S</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">Epic E13 &mdash; Gestion Financière et Caisse (Actualisée v0.2)</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 9%;">ID</th>
        <th style="width: 48%;">Intitulé &amp; Description de la fonctionnalité</th>
        <th style="width: 25%;">Acteurs concernés</th>
        <th style="width: 9%; text-align: center;">MoSCoW</th>
        <th style="width: 9%; text-align: center;">Orig.</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>F13.7</code></td>
        <td>Module de gestion du catalogue d'offres : création, tarification, remises et archivage.</td>
        <td>Gestionnaire, Direction</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F13.8</code></td>
        <td>Support complet des souscriptions à l'unité (par matière, par thème ou carnet à points).</td>
        <td>Gestionnaire</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F13.9</code></td>
        <td>Gestion des packages promotionnels (packs examens, regroupements multi-matières).</td>
        <td>Gestionnaire</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F13.10</code></td>
        <td>Gestion des abonnements temporels (mensuel, trimestriel, annuel) avec renouvellement.</td>
        <td>Gestionnaire</td>
        <td style="text-align: center;"><span class="badge badge-s">S</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F13.11</code></td>
        <td>Génération automatique d'échéanciers de versements (acomptes, 2x, 3x, 4x sans frais).</td>
        <td>Système</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
      <tr>
        <td><code>F13.12</code></td>
        <td>Saisie d'encaissement de caisse (espèces, chèques, virements CCP/BaridiMob) &amp; reçu PDF.</td>
        <td>Gestionnaire (Caisse)</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-s">S</span></td>
      </tr>
      <tr>
        <td><code>F13.13</code></td>
        <td>Relances automatiques et gestion des alertes d'impayés avec seuil de grâce configurable.</td>
        <td>Système</td>
        <td style="text-align: center;"><span class="badge badge-s">S</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-b">B</span></td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">NOUVELLE Epic E24 &mdash; Contexte algérien et Conformité locale</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 9%;">ID</th>
        <th style="width: 48%;">Intitulé &amp; Description de la fonctionnalité</th>
        <th style="width: 25%;">Acteurs concernés</th>
        <th style="width: 9%; text-align: center;">MoSCoW</th>
        <th style="width: 9%; text-align: center;">Orig.</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>F24.1</code></td>
        <td>Paramétrage des programmes officiels du MEN algérien et coefficients des filières nationales.</td>
        <td>Admin, Resp. péda.</td>
        <td style="text-align: center;"><span class="badge badge-s">S</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-r">R</span></td>
      </tr>
      <tr>
        <td><code>F24.2</code></td>
        <td>Support natif de l'interface et des bulletins bilingues (Arabe / Français) avec gestion RTL.</td>
        <td>Tous profils</td>
        <td style="text-align: center;"><span class="badge badge-s">S</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-r">R</span></td>
      </tr>
      <tr>
        <td><code>F24.3</code></td>
        <td>Conformité aux obligations du Décret 26-310 (registres scolaires, transparence tarifaire 3 mois).</td>
        <td>Gestionnaire, Direction</td>
        <td style="text-align: center;"><span class="badge badge-s">S</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-r">R</span></td>
      </tr>
      <tr>
        <td><code>F24.4</code></td>
        <td>Modèle de données calqué sur la nomenclature algérienne : Primaire (1AP&ndash;5AP), Moyen (1AM&ndash;4AM), Secondaire (1AS&ndash;3AS).</td>
        <td>Admin technique</td>
        <td style="text-align: center;"><span class="badge badge-m">M</span></td>
        <td style="text-align: center;"><span class="badge badge-orig-r">R</span></td>
      </tr>
    </tbody>
  </table>

  <h2 class="section-h2">5.3. Métriques comparatives globales du Product Backlog</h2>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 40%;">Métrique d'ingénierie logicielle</th>
        <th style="width: 20%; text-align: center;">Version v0.1</th>
        <th style="width: 20%; text-align: center;">Version v0.2</th>
        <th style="width: 20%; text-align: center;">Évolution (Delta)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Nombre total d'Epics</strong></td>
        <td style="text-align: center;">23 Epics</td>
        <td style="text-align: center;"><strong>24 Epics</strong></td>
        <td style="text-align: center; color: #16a34a; font-weight: bold;">+1 (+4.3%)</td>
      </tr>
      <tr>
        <td><strong>Nombre total de Fonctionnalités (Features)</strong></td>
        <td style="text-align: center;">137 Features</td>
        <td style="text-align: center;"><strong>158 Features</strong></td>
        <td style="text-align: center; color: #16a34a; font-weight: bold;">+21 (+15.3%)</td>
      </tr>
      <tr>
        <td><strong>Fonctionnalités Must Have (Obligatoires v1)</strong></td>
        <td style="text-align: center;">72 (52.6%)</td>
        <td style="text-align: center;"><strong>86 (54.4%)</strong></td>
        <td style="text-align: center; color: #16a34a; font-weight: bold;">+14 (+19.4%)</td>
      </tr>
      <tr>
        <td><strong>Fonctionnalités Should Have (Fortement recommandées)</strong></td>
        <td style="text-align: center;">45 (32.8%)</td>
        <td style="text-align: center;"><strong>50 (31.6%)</strong></td>
        <td style="text-align: center; color: #2563eb; font-weight: bold;">+5 (+11.1%)</td>
      </tr>
      <tr>
        <td><strong>Fonctionnalités Could &amp; Won't Have (Options v2+)</strong></td>
        <td style="text-align: center;">20 (14.6%)</td>
        <td style="text-align: center;"><strong>22 (13.9%)</strong></td>
        <td style="text-align: center; color: #64748b; font-weight: bold;">+2 (+10.0%)</td>
      </tr>
    </tbody>
  </table>

  <!-- ========================================================================= -->
  <!-- SECTION BIBLIOGRAPHIE -->
  <!-- ========================================================================= -->
  <div class="page-break"></div>
  <div class="section-banner">
    <span>SECTION 6 — SOURCES DOCUMENTAIRES &amp; RÉFÉRENCES BIBLIOGRAPHIQUES</span>
    <span class="banner-code">RÉFÉRENCES</span>
  </div>

  <h3 class="section-h3">6.1. Contexte algérien &mdash; Soutien scolaire et centres de formation</h3>
  <ol style="font-size: 8pt;">
    <li><strong>Algerie360 :</strong> <em>20 ans après l'apparition des cours de soutien : des appartements et des garages aux écoles parallèles</em> &bull; Consulté en ligne : <code>https://www.algerie360.com/20-ans-apres-lapparition-des-cours-de-soutien-des-appartements-et-des-garages-aux-ecoles-paralleles/</code></li>
    <li><strong>Algerie360 :</strong> <em>Cours particuliers de soutien scolaire à Sétif : L'anarchie règne en maître</em> &bull; Consulté en ligne : <code>https://www.algerie360.com/cours-particuliers-de-soutien-scolaire-a-setif-lanarchie-regne-en-maitre/</code></li>
    <li><strong>Algerie360 :</strong> <em>Le phénomène prend de l'ampleur &mdash; Cours de soutien : propension inquiétante</em> &bull; Consulté en ligne : <code>https://www.algerie360.com/le-phenomene-prend-de-lampleur-a-travers-le-territoire-national-cours-de-soutien-propension-inquietante-2</code></li>
    <li><strong>TSA Algérie :</strong> <em>Algérie : les cours particuliers sont-ils interdits ? Décryptage juridique</em> &bull; Consulté en ligne : <code>https://www.tsa-algerie.com/algerie-les-cours-particuliers-sont-ils-interdits/</code></li>
    <li><strong>Revue UMC (Université de Constantine) :</strong> <em>Étude socio-économique sur les cours de soutien en milieu urbain</em> &bull; <code>https://revue.umc.edu.dz/h/article/download/3043/3193/6144</code></li>
    <li><strong>INSANIYAT (CRASC) :</strong> <em>Le soutien scolaire à l'heure de la réforme : logiques d'action des parents-enseignants</em> &bull; Revue algérienne d'anthropologie et de sciences sociales &bull; <code>https://www.insaniyat.crasc.dz/en/article/le-soutien-scolaire-a-lheure-de-la-reforme-logiques-daction-des-parents-enseignants</code></li>
  </ol>

  <h3 class="section-h3">6.2. Écosystème académique de l'ESI-SBA</h3>
  <ol start="7" style="font-size: 8pt;">
    <li><strong>Plateforme E-Learn ESI-SBA (Moodle) :</strong> Espace d'enseignement et d'évaluation numérique institutionnel &bull; <code>https://elearn.esi-sba.dz/</code></li>
    <li><strong>Plateforme EDX ESI-SBA (Open edX) :</strong> Infrastructure de diffusion de MOOCs et cours avancés &bull; <code>https://edx.esi-sba.dz/</code></li>
    <li><strong>Portail officiel ESI-SBA :</strong> Référentiel des cursus, filières d'ingénieurs et cycles de Master SIW &bull; <code>https://www.esi-sba.dz/</code></li>
  </ol>

  <h3 class="section-h3">6.3. Réglementation des établissements d'enseignement privés en Algérie</h3>
  <ol start="10" style="font-size: 8pt;">
    <li><strong>Horizons DZ :</strong> <em>Nouveau cadre réglementaire régissant les établissements privés d'éducation</em> &bull; Analyse juridique.</li>
    <li><strong>Agence Ecofin :</strong> <em>Stratégie nationale de numérisation de l'éducation en Algérie (« Zéro Papier »)</em> &bull; Rapport sectoriel.</li>
    <li><strong>Cap DZ :</strong> <em>Décret exécutif n° 26-310 : nouvelles obligations des écoles privées et cahier des charges</em> &bull; Journal officiel.</li>
    <li><strong>L'Algérie Aujourd'hui :</strong> <em>La mission de service public reconnue aux établissements d'enseignement privés</em> &bull; Synthèse de politique publique.</li>
  </ol>

  <h3 class="section-h3">6.4. Benchmark international du soutien scolaire et EdTech</h3>
  <ol start="14" style="font-size: 8pt;">
    <li><strong>Les Sherpas :</strong> <em>Comment le soutien scolaire en centre pédagogique structure la réussite des élèves</em> &bull; <code>https://sherpas.com/p/centre-pedagogique.html</code></li>
    <li><strong>L'Étudiant :</strong> <em>Soutien scolaire et cours particuliers : typologie des formules adaptées</em> &bull; <code>https://www.letudiant.fr/lycee/soutien-scolaire-quel-est-le-cours-qui-vous-convient.html</code></li>
    <li><strong>AllAfrica :</strong> <em>Maghreb : l'essor des cours de soutien face aux exigences des examens nationaux</em> &bull; <code>https://fr.allafrica.com/stories/202410010319.html</code></li>
  </ol>

  <!-- BLOC SIGNATURES -->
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
    <span>[ESI-SBA-Ecole-Souhaib] &mdash; Livrables L5 à L9 &mdash; 27 octobre 2026</span>
    <span>Document officiel PFE Master 2 SIW &bull; ESI-SBA &amp; Université de Montpellier</span>
  </div>

</body>
</html>
"""

    html_out = os.path.join(base_dir, "livrables_L5_L9_contexte_algerien.html")
    with open(html_out, "w", encoding="utf-8") as f:
        f.write(html_content)

    print(f"HTML successfully generated: {html_out}")

if __name__ == "__main__":
    main()
