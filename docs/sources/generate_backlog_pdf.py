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
  <title>[ESI-SBA-Ecole-Souhaib] État de l'art métier & Backlog fonctionnel v0.1</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');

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
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 8.8pt;
      line-height: 1.45;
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
      height: 44px;
      width: auto;
      object-fit: contain;
    }}

    .logo-img-um {{
      height: 38px;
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
      font-size: 15pt;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 3px 0;
      letter-spacing: -0.02em;
      text-transform: uppercase;
    }}

    .doc-subtitle {{
      font-size: 9.8pt;
      font-weight: 700;
      color: #1d4ed8;
      margin: 0 0 2px 0;
    }}

    .doc-ref {{
      font-size: 8.3pt;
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
      font-size: 8.4pt;
    }}

    .meta-table td {{
      padding: 5px 9px;
      border: 1px solid #e2e8f0;
      vertical-align: top;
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

    /* Headings */
    h2.section-h2 {{
      font-size: 11.5pt;
      font-weight: 800;
      color: #0f172a;
      margin-top: 18px;
      margin-bottom: 8px;
      letter-spacing: -0.01em;
      border-left: 4px solid #1d4ed8;
      padding-left: 8px;
      page-break-after: avoid;
    }}

    h3.section-h3 {{
      font-size: 9.8pt;
      font-weight: 700;
      color: #1e40af;
      margin-top: 13px;
      margin-bottom: 5px;
      page-break-after: avoid;
    }}

    h4.section-h4 {{
      font-size: 9pt;
      font-weight: 700;
      color: #0f172a;
      margin-top: 11px;
      margin-bottom: 4px;
      page-break-after: avoid;
    }}

    p {{
      margin: 0 0 7px 0;
      text-align: justify;
    }}

    ul, ol {{
      margin: 0 0 8px 0;
      padding-left: 18px;
    }}

    li {{
      margin-bottom: 3.5px;
      text-align: justify;
    }}

    li strong {{
      color: #0f172a;
    }}

    /* Custom Tables */
    .table-data {{
      width: 100%;
      border-collapse: collapse;
      margin: 6px 0 12px 0;
      font-size: 8.2pt;
      page-break-inside: auto;
    }}

    .table-data tr {{
      page-break-inside: avoid;
    }}

    .table-data th,
    .table-data td {{
      border: 1px solid #cbd5e1;
      padding: 5px 7px;
      text-align: left;
      vertical-align: top;
    }}

    .table-data th {{
      background-color: #f1f5f9;
      font-weight: 700;
      color: #0f172a;
    }}

    .table-data tr:nth-child(even) {{
      background-color: #f8fafc;
    }}

    /* Badges */
    .badge {{
      display: inline-block;
      padding: 1.5px 5px;
      border-radius: 4px;
      font-size: 7.2pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.02em;
      border: 1px solid transparent;
      text-align: center;
    }}

    .badge-m {{ background-color: #dcfce7; color: #166534; border-color: #86efac; }}
    .badge-s {{ background-color: #fef3c7; color: #92400e; border-color: #fde68a; }}
    .badge-c {{ background-color: #f3e8ff; color: #6b21a8; border-color: #d8b4fe; }}
    .badge-w {{ background-color: #fee2e2; color: #991b1b; border-color: #fca5a5; }}

    .badge-orig-s {{ background-color: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; font-family: 'JetBrains Mono', monospace; }}
    .badge-orig-b {{ background-color: #f0fdf4; color: #15803d; border-color: #bbf7d0; font-family: 'JetBrains Mono', monospace; }}
    .badge-orig-r {{ background-color: #faf5ff; color: #7e22ce; border-color: #e9d5ff; font-family: 'JetBrains Mono', monospace; }}

    /* Highlight box */
    .box-highlight {{
      background-color: #eff6ff;
      border-left: 3.5px solid #2563eb;
      border-radius: 4px;
      padding: 7px 10px;
      margin: 6px 0 10px 0;
      font-size: 8.4pt;
      page-break-inside: avoid;
    }}

    .box-alert {{
      background-color: #fffbeb;
      border-left: 3.5px solid #d97706;
      border-radius: 4px;
      padding: 7px 10px;
      margin: 6px 0 10px 0;
      font-size: 8.4pt;
      page-break-inside: avoid;
    }}

    /* Code & Gherkin blocks */
    code {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 7.6pt;
      background-color: #f1f5f9;
      color: #0f172a;
      padding: 1px 3.5px;
      border-radius: 3px;
      border: 1px solid #e2e8f0;
    }}

    pre.gherkin-block {{
      background-color: #0f172a;
      color: #e2e8f0;
      font-family: 'JetBrains Mono', monospace;
      font-size: 7.6pt;
      line-height: 1.4;
      padding: 9px 12px;
      border-radius: 6px;
      margin: 6px 0 10px 0;
      overflow-x: auto;
      page-break-inside: avoid;
    }}

    pre.gherkin-block .k-feature {{ color: #38bdf8; font-weight: bold; }}
    pre.gherkin-block .k-scenario {{ color: #fbbf24; font-weight: bold; }}
    pre.gherkin-block .k-step {{ color: #a78bfa; font-weight: bold; }}
    pre.gherkin-block .string {{ color: #4ade80; }}

    .page-break {{
      page-break-before: always;
      break-before: page;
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
    <div class="doc-title">État de l'art métier (contexte mondial) & Backlog fonctionnel v0.1</div>
    <div class="doc-subtitle">Projet Ecole_AI — Plateforme intelligente de gestion d'un centre de formation basée sur un LLM</div>
    <div class="doc-ref">Projet de Fin d'Études (PFE) • ESI-SBA & Université de Montpellier • Référence : <strong>[ESI-SBA-Ecole-Souhaib]</strong></div>
  </div>

  <!-- TABLEAU DES MÉTADONNÉES -->
  <table class="meta-table">
    <tr>
      <td class="label">Projet & Cadre</td>
      <td class="value"><strong>Ecole_AI</strong> — PFE Master 2 Système d'Information et Web (SIW) — ESI-SBA (2026/2027)</td>
    </tr>
    <tr>
      <td class="label">Auteurs</td>
      <td class="value"><strong>BELMAKSENE Souhaib</strong> (Étudiant, ESI-SBA) &bull; Encadré par : <strong>Pr. Abdelhak-Djamel SERIAI</strong> (Université de Montpellier)</td>
    </tr>
    <tr>
      <td class="label">Date & Statut</td>
      <td class="value"><strong>17 octobre 2026</strong> &bull; Version de travail v0.1 (préparatoire à la réunion n°3 du 20/10/2026)</td>
    </tr>
    <tr>
      <td class="label">Périmètre de veille</td>
      <td class="value">Contexte <strong>mondial</strong> (solutions internationales : tutorat, ERP scolaires, LMS, petite enfance, ITS et tuteurs LLM)</td>
    </tr>
    <tr>
      <td class="label">Légendes & Conventions</td>
      <td class="value">
        <strong>Origine :</strong> <span class="badge badge-orig-s">S</span> Demandé sujet officiel &bull; <span class="badge badge-orig-b">B</span> Inspiré benchmark &bull; <span class="badge badge-orig-r">R</span> Recherche IA<br>
        <strong>Priorité MoSCoW :</strong> <span class="badge badge-m">M</span> Must have &bull; <span class="badge badge-s">S</span> Should have &bull; <span class="badge badge-c">C</span> Could have &bull; <span class="badge badge-w">W</span> Won't have (v1)
      </td>
    </tr>
  </table>

  <!-- ==================== PARTIE 1 ==================== -->
  <h2 class="section-h2">Partie 1 — Synthèse de l'état de l'art métier & benchmark mondial</h2>

  <h3 class="section-h3">1.1. Les cinq familles de solutions existantes</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 22%;">Famille de solution</th>
        <th style="width: 24%;">Exemples représentatifs</th>
        <th style="width: 27%;">Points forts observés</th>
        <th style="width: 27%;">Limites pour Ecole_AI</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Centres de soutien & tutorat</strong></td>
        <td>TutorCruncher, Teachworks, TutorBird, Wise</td>
        <td>Planification des séances, facturation automatique, CRM élèves/tuteurs, rappels, paie des tuteurs.</td>
        <td>Peu ou pas de référentiel pédagogique structuré, absence de suivi par compétence, aucune IA contextualisée.</td>
      </tr>
      <tr>
        <td><strong>Gestion scolaire (SIS / School ERP)</strong></td>
        <td>Serosoft Academia, OpenEduCat, SchoolCues, Fedena</td>
        <td>Dossier élève unique, gestion des présences, emplois du temps, notes, bulletins, portails parents/élèves.</td>
        <td>Orientation vers les établissements scolaires classiques rigides (années fixes/classes), IA absente ou purement gadget.</td>
      </tr>
      <tr>
        <td><strong>LMS (Apprentissage en ligne)</strong></td>
        <td>Moodle, Canvas LMS</td>
        <td>Banque de cours, quiz, carnet de notes, rubriques, objectifs/compétences, parcours d'apprentissage.</td>
        <td>Faiblesse sur la gestion opérationnelle du centre physique (présences réelles, gestion des salles, facturation).</td>
      </tr>
      <tr>
        <td><strong>Petite enfance (Maternelle / Preschool)</strong></td>
        <td>Brightwheel, OpenEduCat préscolaire, SchoolCues</td>
        <td>Journal quotidien, suivi par jalons de développement, fiche santé/allergies, personnes autorisées, photos sécurisées.</td>
        <td>Paradigme spécifique non unifié avec le primaire/secondaire (évaluation continue sans notes chiffrées).</td>
      </tr>
      <tr>
        <td><strong>Tuteurs intelligents LLM</strong></td>
        <td>Khanmigo (Khan Academy)</td>
        <td>Approche socratique par questionnement, outils enseignants, transparence et historique pour les parents.</td>
        <td>Outil d'apprentissage pur déconnecté de la gestion globale du centre : pas d'ERP ni de plateforme intégrée.</td>
      </tr>
    </tbody>
  </table>

  <div class="box-highlight">
    <strong>Constat central & Positionnement stratégique :</strong> Aucune solution sur le marché mondial ne réunit dans un produit unique : <strong>(1)</strong> la gestion administrative et opérationnelle complète d'un centre, <strong>(2)</strong> un référentiel pédagogique hiérarchique multi-niveaux (maternelle au lycée), et <strong>(3)</strong> des services intelligents basés sur des LLM et ancrés par RAG dans ce référentiel. C'est précisément l'opportunité et la valeur ajoutée d'<strong>Ecole_AI</strong>.
  </div>

  <h3 class="section-h3">1.2. Enseignements clés du benchmark (avec sources)</h3>
  <ol>
    <li><strong>Le dossier élève (SIS) est la source unique de vérité :</strong> Tous les modules (notes, présences, portails, facturation, planning) doivent lire et alimenter le même enregistrement. Cela confirme le choix d'ériger le <em>Dossier Numérique</em> (E03) comme socle pivot de l'Axe 1. <em>(RaftLabs, Acquaint Softtech)</em></li>
    <li><strong>Le socle commun des ERP scolaires :</strong> Admissions, inscriptions, présences, emplois du temps, bulletins et communication sont indispensables dès la v1. <em>(Serosoft, Creativity, SikkhaPlus)</em></li>
    <li><strong>Apports des logiciels de tutorat spécialisés :</strong> Feuilles de temps des enseignants, réservation en ligne et rappels automatiques améliorent la rentabilité opérationnelle du centre. <em>(Capterra, TutorCruncher, Teachworks)</em></li>
    <li><strong>Apports des LMS modernes :</strong> Grilles critériées (rubriques), carnet de notes paramétrable et liaison directe entre compétences et évaluations. <em>(Moodle, Canvas)</em></li>
    <li><strong>Spécificité critique de la maternelle :</strong> Suivi par <strong>jalons de développement</strong> (cognitif, moteur, socio-émotionnel, langage) au lieu de notes numériques, carnet de liaison journalier, sécurité des départs et facturation flexible (temps plein/partiel). <em>(OpenEduCat préscolaire, SchoolCues)</em></li>
    <li><strong>Tuteur IA de référence (Khanmigo) :</strong> L'approche socratique (questions et indices progressifs sans donner la solution) est reconnue comme la méthode pédagogique la plus efficace. Elle nécessite une transparence totale envers les parents et des garde-fous stricts contre les hallucinations. <em>(Khan Academy, SchoolDataLeadership)</em></li>
    <li><strong>RAG appliqué à l'éducation :</strong> La littérature scientifique confirme que le Retrieval-Augmented Generation (RAG) est indispensable pour ancrer le LLM dans un corpus vérifié par les enseignants et limiter les biais. <em>(Li et al., Computers and Education: AI, 2025 ; Kong et al., IJCAI 2026)</em></li>
    <li><strong>Protection stricte des mineurs :</strong> Conformité nécessaire aux régulations internationales (COPPA, RGPD, FERPA). Exigences : consentement parental explicite et distinct pour l'usage des IA, minimisation des données collectées, droit à l'effacement et interdiction du réentraînement de modèles tiers sur les données d'élèves. <em>(respan.ai)</em></li>
  </ol>

  <h3 class="section-h3">1.3. Limites méthodologiques de l'état de l'art</h3>
  <ul>
    <li>Les sources issues du benchmark commercial décrivent les fonctionnalités annoncées et nécessitent d'être vérifiées lors des phases de conception détaillée.</li>
    <li>Étude complémentaire à finaliser lors des sessions suivantes : solutions francophones (Pronote, ÉcoleDirecte, PowerSchool, Google Classroom, Fedena/OpenSIS), ITS classiques (ALEKS, MATHia), apprentissage adaptatif / knowledge tracing, standards d'accessibilité (WCAG), et classification « haut risque » de l'IA en éducation dans l'EU AI Act.</li>
    <li>Le point relatif à COPPA 2026 provient d'un blog tiers : vérification formelle sur le site de la FTC prévue avant citation dans un livrable contractuel.</li>
  </ul>

  <!-- ==================== PARTIE 2 ==================== -->
  <div class="page-break"></div>
  <h2 class="section-h2">Partie 2 — Cartographie Processus Métiers &times; Acteurs</h2>
  <p>Matrice de responsabilités couvrant l'ensemble des 7 profils d'utilisateurs identifiés pour la plateforme Ecole_AI :</p>

  <table class="table-data" style="font-size: 8pt;">
    <thead>
      <tr>
        <th style="width: 4%;">#</th>
        <th style="width: 32%;">Processus métier</th>
        <th style="width: 9%; text-align: center;">Apprenant</th>
        <th style="width: 8%; text-align: center;">Parent</th>
        <th style="width: 10%; text-align: center;">Enseignant</th>
        <th style="width: 10%; text-align: center;">Resp. péda.</th>
        <th style="width: 10%; text-align: center;">Gestionnaire</th>
        <th style="width: 9%; text-align: center;">Direction</th>
        <th style="width: 8%; text-align: center;">Admin</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>P1</strong></td>
        <td>Admission, pré-inscription & liste d'attente</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center;">-</td>
      </tr>
      <tr>
        <td><strong>P2</strong></td>
        <td>Constitution des groupes & affectation</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
      </tr>
      <tr>
        <td><strong>P3</strong></td>
        <td>Planification des séances, salles & conflits EDT</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
      </tr>
      <tr>
        <td><strong>P4</strong></td>
        <td>Gestion des séances & appel d'assiduité</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
      </tr>
      <tr>
        <td><strong>P5</strong></td>
        <td>Création, validation & diffusion des ressources</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">● (Validation)</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
      </tr>
      <tr>
        <td><strong>P6</strong></td>
        <td>Devoirs, évaluations & correction</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
      </tr>
      <tr>
        <td><strong>P7</strong></td>
        <td>Suivi pédagogique, progression & bilans</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center;">-</td>
      </tr>
      <tr>
        <td><strong>P8</strong></td>
        <td>Facturation, échéanciers & paiements</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center;">-</td>
      </tr>
      <tr>
        <td><strong>P9</strong></td>
        <td>Communication, annonces & notifications</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center;">-</td>
      </tr>
      <tr>
        <td><strong>P10</strong></td>
        <td>Tableaux de bord & pilotage stratégique</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center;">-</td>
      </tr>
      <tr>
        <td><strong>P11</strong></td>
        <td>Administration technique, sécurité & RBAC</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
      </tr>
      <tr>
        <td><strong>P12</strong></td>
        <td>Apprentissage & tutorat assistés par IA (Axe 2)</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #64748b;">○ (Audit)</td>
        <td style="text-align: center; color: #1e40af; font-weight: bold;">●</td>
        <td style="text-align: center; color: #64748b;">○</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
        <td style="text-align: center;">-</td>
      </tr>
    </tbody>
  </table>
  <p style="font-size: 7.8pt; color: #64748b; margin-top: -4px;"><strong>Légende :</strong> <span style="color: #1e40af; font-weight: bold;">●</span> Acteur principal (décideur / exécuteur direct) &bull; <span style="color: #64748b;">○</span> Acteur secondaire (consultation / notification / validation ponctuelle).</p>

  <!-- ==================== PARTIE 3 ==================== -->
  <div class="page-break"></div>
  <h2 class="section-h2">Partie 3 — Product Backlog Fonctionnel v0.1 (Epics &rarr; Features)</h2>

  <h3 class="section-h3">3.1. Vue d'ensemble du Product Backlog (23 Epics)</h3>
  <table class="table-data" style="margin-bottom: 14px;">
    <thead>
      <tr>
        <th style="width: 10%;">Epic</th>
        <th style="width: 45%;">Intitulé de l'Epic</th>
        <th style="width: 25%;">Axe du projet</th>
        <th style="width: 20%; text-align: center;">Priorité globale</th>
      </tr>
    </thead>
    <tbody>
      <tr><td><strong>E01</strong></td><td>Utilisateurs, rôles et gestion des accès (RBAC)</td><td>Axe 1 — Socle gestion</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E02</strong></td><td>Admission, pré-inscription et contractualisation</td><td>Axe 1 — Socle gestion</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E03</strong></td><td>Dossier numérique unique de l'apprenant (SIS)</td><td>Axe 1 — Socle gestion</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E04</strong></td><td>Gestion des enseignants, compétences et disponibilités</td><td>Axe 1 — Socle gestion</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E05</strong></td><td>Référentiel pédagogique hiérarchique et compétences</td><td>Axe 1 — Socle pivot Axe 2</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E06</strong></td><td>Groupes de formation, cohortes et affectations</td><td>Axe 1 — Socle gestion</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E07</strong></td><td>Salles, planning et détection automatique des conflits</td><td>Axe 1 — Socle gestion</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E08</strong></td><td>Présences, assiduité et alertes d'absence</td><td>Axe 1 — Socle gestion</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E09</strong></td><td>Ressources pédagogiques et workflow de validation</td><td>Axe 1 — Socle pivot Axe 2</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E10</strong></td><td>Devoirs, évaluations et corrections standardisées</td><td>Axe 1 — Socle gestion</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E11</strong></td><td>Suivi pédagogique, progression et données d'apprentissage</td><td>Axe 1 — Socle pivot Axe 2</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E12</strong></td><td>Communication unifiée, annonces et notifications push</td><td>Axe 1 — Socle gestion</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E13</strong></td><td>Gestion financière, offres, échéanciers et reçus</td><td>Axe 1 — Socle gestion</td><td style="text-align: center;"><span class="badge badge-m">Must</span> / <span class="badge badge-s">Should</span></td></tr>
      <tr><td><strong>E14</strong></td><td>Pilotage stratégique, tableaux de bord et reporting</td><td>Axe 1 — Socle gestion</td><td style="text-align: center;"><span class="badge badge-s">Should</span></td></tr>
      <tr><td><strong>E15</strong></td><td>Transverse : sécurité, protection des mineurs et conformité</td><td>Transverse (Axe 1 + Axe 2)</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E16</strong></td><td>Socle technique IA : AI Gateway et pipeline RAG</td><td>Axe 2 — Services IA</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E17</strong></td><td>Tuteur pédagogique intelligent (Apprenant)</td><td>Axe 2 — Services IA</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
      <tr><td><strong>E18</strong></td><td>Génération intelligente d'exercices et révisions ciblées</td><td>Axe 2 — Services IA</td><td style="text-align: center;"><span class="badge badge-m">Must</span> / <span class="badge badge-s">Should</span></td></tr>
      <tr><td><strong>E19</strong></td><td>Correction intelligente avec analyse typologique d'erreurs</td><td>Axe 2 — Services IA</td><td style="text-align: center;"><span class="badge badge-s">Should</span></td></tr>
      <tr><td><strong>E20</strong></td><td>Profil de maîtrise des compétences et recommandations</td><td>Axe 2 — Services IA</td><td style="text-align: center;"><span class="badge badge-s">Should</span></td></tr>
      <tr><td><strong>E21</strong></td><td>Parcours d'apprentissage adaptatifs et remédiation</td><td>Axe 2 — Services IA</td><td style="text-align: center;"><span class="badge badge-c">Could</span></td></tr>
      <tr><td><strong>E22</strong></td><td>Assistant pédagogique IA pour les enseignants</td><td>Axe 2 — Services IA</td><td style="text-align: center;"><span class="badge badge-m">Must</span> / <span class="badge badge-s">Should</span></td></tr>
      <tr><td><strong>E23</strong></td><td>Gouvernance, audit et évaluation continue de l'IA</td><td>Axe 2 — Services IA</td><td style="text-align: center;"><span class="badge badge-m">Must</span></td></tr>
    </tbody>
  </table>

  <!-- ==================== DETAIL DES EPICS ==================== -->
  <h3 class="section-h3">3.2. Spécification détaillée des fonctionnalités par Epic</h3>

  <!-- E01 -->
  <h4 class="section-h4">E01 — Utilisateurs, rôles et gestion des accès (Axe 1)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F01.1</code></td><td>Authentification sécurisée (inscription, login, logout, récupération mot de passe)</td><td>Tous les acteurs</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F01.2</code></td><td>Contrôle d'accès basé sur les rôles (RBAC) pour les 7 profils utilisateurs</td><td>Admin technique</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F01.3</code></td><td>Administration des comptes (création, modification, suspension, archivage)</td><td>Admin technique, Gestionnaire</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F01.4</code></td><td>Association parent &harr; enfants (gestion des fratries et rattachements multiples)</td><td>Gestionnaire, Parent</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F01.5</code></td><td>Association enseignant &harr; matières enseignées &harr; niveaux pédagogiques</td><td>Responsable pédagogique</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F01.6</code></td><td>Gestion spécifique des mineurs : compte activé et tutoré par le parent ou le centre</td><td>Parent, Gestionnaire</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F01.7</code></td><td>Authentification forte à deux facteurs (2FA) pour les rôles d'administration</td><td>Admin technique, Direction</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F01.8</code></td><td>Préférences utilisateur (langue d'interface, thèmes, canaux de notification)</td><td>Tous les acteurs</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
    </tbody>
  </table>

  <!-- E02 -->
  <h4 class="section-h4">E02 — Admission et inscription (Axe 1)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F02.1</code></td><td>Dossier de pré-inscription en ligne pour les nouveaux apprenants</td><td>Parent, Apprenant majeur</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F02.2</code></td><td>Validation administrative de l'inscription et choix de la formule de formation</td><td>Gestionnaire</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F02.3</code></td><td>Gestion automatisée de la liste d'attente par groupe et niveau saturé</td><td>Gestionnaire</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F02.4</code></td><td>Test de positionnement / évaluation diagnostique d'entrée de niveau</td><td>Enseignant, Apprenant</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-b">B</span>/<span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F02.5</code></td><td>Workflow de réinscription annuelle et passage au niveau scolaire supérieur</td><td>Gestionnaire</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F02.6</code></td><td>Gestion dématérialisée des pièces justificatives et autorisations légales</td><td>Parent, Gestionnaire</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
    </tbody>
  </table>

  <!-- E03 -->
  <h4 class="section-h4">E03 — Dossier numérique unique de l'apprenant (Axe 1)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F03.1</code></td><td>Fiche d'identité apprenant (coordonnées, cycle, niveau, filière, tuteurs légaux)</td><td>Gestionnaire, Parent</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F03.2</code></td><td>Historique académique complet (inscriptions antérieures, matières, groupes)</td><td>Gestionnaire, Resp. péda.</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F03.3</code></td><td>Synthèse intégrée dans le dossier : présences, résultats et devoirs</td><td>Enseignant, Resp. péda., Parent</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F03.4</code></td><td>Journal des observations pédagogiques et comportementales horodatées</td><td>Enseignant, Resp. péda.</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F03.5</code></td><td>Fiche médicale/sécurité : allergies, urgences, personnes autorisées à récupérer l'élève</td><td>Parent, Gestionnaire</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F03.6</code></td><td>Signalement et suivi des besoins pédagogiques particuliers (aménagements d'épreuves)</td><td>Responsable pédagogique</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F03.7</code></td><td>Génération et export officiel du dossier apprenant au format PDF</td><td>Gestionnaire</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
    </tbody>
  </table>

  <!-- E04 -->
  <h4 class="section-h4">E04 — Gestion des enseignants et intervenants (Axe 1)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F04.1</code></td><td>Profil enseignant (matières de compétence, cycles d'intervention, diplômes)</td><td>Responsable pédagogique</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F04.2</code></td><td>Déclaration et mise à jour des plages de disponibilités hebdomadaires</td><td>Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F04.3</code></td><td>Affectation pédagogique aux groupes et consultation de l'emploi du temps individuel</td><td>Resp. péda., Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F04.4</code></td><td>Tableau de bord enseignant (séances du jour, alertes devoirs, actions requises)</td><td>Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F04.5</code></td><td>Relevé des heures d'enseignement réellement dispensées (feuille de temps)</td><td>Enseignant, Gestionnaire</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F04.6</code></td><td>Calcul de la paie et rémunération horaire des tuteurs (hors périmètre v1)</td><td>Gestionnaire</td><td><span class="badge badge-w">W</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
    </tbody>
  </table>

  <!-- E05 -->
  <h4 class="section-h4">E05 — Référentiel pédagogique structuré (Axe 1 &mdash; Socle pivot de l'Axe 2)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F05.1</code></td><td>Modélisation hiérarchique : Cycle &rarr; Niveau &rarr; Matière &rarr; Programme &rarr; Chapitre &rarr; Compétence</td><td>Responsable pédagogique</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F05.2</code></td><td>Rattachement systématique de chaque ressource ou évaluation à un nœud du référentiel</td><td>Enseignant, Resp. péda.</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F05.3</code></td><td>Modélisation sous forme de graphe des <strong>prérequis</strong> entre compétences et chapitres</td><td>Responsable pédagogique</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F05.4</code></td><td>Définition des niveaux de difficulté et des critères d'acquisition par compétence</td><td>Responsable pédagogique</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F05.5</code></td><td>Importation / Exportation en masse du référentiel pédagogique (formats CSV / JSON)</td><td>Responsable pédagogique</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F05.6</code></td><td>Gestion des versions du référentiel (évolution sans rupture des historiques d'élèves)</td><td>Responsable pédagogique</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F05.7</code></td><td>Adaptation préscolaire : domaines de développement et jalons d'éveil (maternelle)</td><td>Responsable pédagogique</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
    </tbody>
  </table>

  <!-- E06 -->
  <h4 class="section-h4">E06 — Groupes de formation et cohortes (Axe 1)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F06.1</code></td><td>Création de groupe (matière, niveau, capacité max, enseignant référent, salle)</td><td>Resp. péda., Gestionnaire</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F06.2</code></td><td>Affectation, transfert et retrait d'apprenants avec contrôle strict des quotas</td><td>Gestionnaire</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F06.3</code></td><td>Définition du planning récurrent hebdomadaire associé au groupe</td><td>Resp. péda., Gestionnaire</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F06.4</code></td><td>Clôture, bilan de session et archivage d'un groupe en fin de cycle</td><td>Gestionnaire</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F06.5</code></td><td>Algorithme de suggestion de groupes homogènes selon le niveau diagnostique</td><td>Responsable pédagogique</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
    </tbody>
  </table>

  <!-- E07 -->
  <h4 class="section-h4">E07 — Salles et emplois du temps (Axe 1)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F07.1</code></td><td>Gestion du parc de salles (capacité maximale, équipements multimédias, statut)</td><td>Gestionnaire</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F07.2</code></td><td>Planification de séances ponctuelles, cours de soutien récurrents et rattrapages</td><td>Resp. péda., Gestionnaire</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F07.3</code></td><td><strong>Moteur de détection temps réel des conflits</strong> (triple collision : enseignant, salle, groupe)</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F07.4</code></td><td>Gestion des aléas : annulation, report, changement de salle ou d'enseignant</td><td>Resp. péda., Gestionnaire</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F07.5</code></td><td>Déclenchement automatique de notifications push/email en cas de modification d'horaire</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F07.6</code></td><td>Consultation des plannings avec filtres par rôle (élève, parent, prof, salle)</td><td>Tous les acteurs</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F07.7</code></td><td>Gestion des séances distancielles / hybrides (génération automatique de liens visio)</td><td>Enseignant, Gestionnaire</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F07.8</code></td><td>Génération automatique sous contraintes de l'EDT global (reportée post-v1)</td><td>Responsable pédagogique</td><td><span class="badge badge-w">W</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F07.9</code></td><td>Gestion du calendrier institutionnel (vacances scolaires, jours fériés, fermetures)</td><td>Gestionnaire</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
    </tbody>
  </table>

  <!-- E08 -->
  <h4 class="section-h4">E08 — Présences et assiduité (Axe 1)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F08.1</code></td><td>Feuille d'appel numérique : pointage (présent, absent, retard, absence justifiée)</td><td>Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F08.2</code></td><td>Dépôt en ligne des justificatifs d'absence par les parents et validation administrative</td><td>Parent, Gestionnaire</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F08.3</code></td><td>Notification immédiate au parent en cas d'absence non justifiée ou retard constaté</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F08.4</code></td><td>Statistiques consolidées d'assiduité par élève, groupe, niveau et période</td><td>Resp. péda., Direction</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F08.5</code></td><td>Détection proactive et alertes de décrochage sur absentéisme répété</td><td>Système, Resp. péda.</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F08.6</code></td><td>Interface mobile optimisée (Flutter) pour la saisie tactile ultra-rapide de l'appel</td><td>Enseignant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F08.7</code></td><td>Check-in / check-out horodaté pour la maternelle lors de la remise de l'enfant</td><td>Gestionnaire, Parent</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
    </tbody>
  </table>

  <!-- E09 -->
  <h4 class="section-h4">E09 — Ressources pédagogiques et corpus documentaire (Axe 1 &mdash; Source du RAG)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F09.1</code></td><td>Dépôt multi-formats : fiches de cours, PDF, présentations, vidéos, exercices et corrigés</td><td>Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F09.2</code></td><td>Indexation pédagogique obligatoire : rattachement au cycle, niveau, matière et chapitre</td><td>Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F09.3</code></td><td><strong>Workflow formel de validation :</strong> Brouillon &rarr; Soumis &rarr; Validé / Rejeté &rarr; Publié</td><td>Enseignant, Resp. péda.</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F09.4</code></td><td>Espace documentaire apprenant : consultation et téléchargement selon les droits</td><td>Apprenant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F09.5</code></td><td>Gestion des révisions et historique des versions d'une ressource pédagogique</td><td>Enseignant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F09.6</code></td><td>Médiathèque collaborative partagée entre enseignants d'une même discipline</td><td>Enseignant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F09.7</code></td><td>Pipeline d'ingestion RAG : extraction textuelle, chunking et vectorisation des documents validés</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F09.8</code></td><td>Moteur de recherche multicritère (mots-clés, niveaux, types de documents)</td><td>Tous les acteurs</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
    </tbody>
  </table>

  <!-- E10 -->
  <h4 class="section-h4">E10 — Devoirs et évaluations standardisées (Axe 1)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F10.1</code></td><td>Création d'évaluation : QCM en ligne, questions ouvertes, devoirs maison, examens blancs</td><td>Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F10.2</code></td><td>Assignation ciblée (par groupe ou individualisée) avec date et heure limites de rendu</td><td>Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F10.3</code></td><td>Dépôt des copies par l'apprenant (saisie directe, upload de fichiers scannés/photos)</td><td>Apprenant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F10.4</code></td><td>Interface de correction manuelle : barème, notation détaillée et annotations pédagogiques</td><td>Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F10.5</code></td><td>Correction instantanée et automatique des évaluations de type QCM</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F10.6</code></td><td>Publication sécurisée des notes, corrigés-types et appréciations</td><td>Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F10.7</code></td><td>Grilles critériées d'évaluation (rubriques analytiques par sous-compétences)</td><td>Enseignant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F10.8</code></td><td>Banque mutualisée d'exercices et de questions rattachées aux compétences</td><td>Enseignant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span>/<span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F10.9</code></td><td>Rappels automatisés à l'approche de la date limite de remise des devoirs</td><td>Système</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F10.10</code></td><td>Édition de relevés de notes périodiques et bulletins de performance</td><td>Enseignant, Resp. péda.</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
    </tbody>
  </table>

  <!-- E11 -->
  <h4 class="section-h4">E11 — Suivi pédagogique et événements d'apprentissage (Axe 1 &mdash; Source du profil IA)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F11.1</code></td><td>Historique longitudinal des résultats par matière, chapitre et compétence travaillée</td><td>Enseignant, Apprenant, Parent</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F11.2</code></td><td>Graphiques visuels d'évolution et courbes de progression temporelle</td><td>Enseignant, Parent</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F11.3</code></td><td><strong>Stockage normalisé des événements d'apprentissage :</strong> format JSON structuré directement exploitable par les modèles d'IA</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F11.4</code></td><td>Espace de synthèse parent : vision consolidée de la progression pour chaque enfant</td><td>Parent</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F11.5</code></td><td>Rédaction de bilans pédagogiques périodiques personnalisés</td><td>Enseignant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F11.6</code></td><td>Suivi spécifique maternelle : carnet de réussites et observation des jalons de développement</td><td>Enseignant, Parent</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
    </tbody>
  </table>

  <!-- E12 -->
  <h4 class="section-h4">E12 — Communication, annonces et notifications (Axe 1)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F12.1</code></td><td>Diffusion d'annonces officielles ciblées (par centre, promotion, niveau ou groupe)</td><td>Gestionnaire, Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F12.2</code></td><td>Système multi-canal de notifications (in-app, push mobile Flutter, email)</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F12.3</code></td><td>Rappels automatisés (séances à venir, devoirs à rendre, échéances de paiement)</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F12.4</code></td><td>Messagerie interne avec filtrage strict et modération pour la protection des mineurs</td><td>Tous les acteurs</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F12.5</code></td><td>Planification de rendez-vous individuels parent &harr; enseignant</td><td>Parent, Enseignant</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F12.6</code></td><td>Partage sécurisé de photos d'activités (maternelle/primaire) sous consentement parental</td><td>Enseignant, Parent</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
    </tbody>
  </table>

  <!-- E13 -->
  <h4 class="section-h4">E13 — Gestion financière et facturation (Axe 1)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F13.1</code></td><td>Catalogue des offres tarifaires (tarifs horaires, forfaits mensuels, packs de soutien)</td><td>Gestionnaire, Direction</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F13.2</code></td><td>Gestion des abonnements, échéanciers de paiement et suivi des tranches</td><td>Gestionnaire</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F13.3</code></td><td>Enregistrement des encaissements et génération instantanée de reçus officiels</td><td>Gestionnaire</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F13.4</code></td><td>Suivi des impayés, alertes de retard et courriers de relance automatiques</td><td>Gestionnaire</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F13.5</code></td><td>Politiques de réductions commerciales : remises fratrie, bourses d'excellence, parrainages</td><td>Gestionnaire</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F13.6</code></td><td>Facturation flexible adaptée (mensuelle, trimestrielle, temps plein/partiel préscolaire)</td><td>Gestionnaire</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F13.7</code></td><td>Intégration d'une passerelle de paiement électronique sécurisé (optionnelle v1)</td><td>Parent</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F13.8</code></td><td>Gestion comptable des remboursements, avoirs et annulations de formation</td><td>Gestionnaire</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F13.9</code></td><td>Tableau de bord financier pour le suivi du chiffre d'affaires et de la trésorerie</td><td>Direction</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
    </tbody>
  </table>

  <!-- E14 -->
  <h4 class="section-h4">E14 — Pilotage stratégique et tableaux de bord (Axe 1)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F14.1</code></td><td>Dashboard Direction : effectifs totaux, assiduité globale, taux de remplissage et revenus</td><td>Direction</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F14.2</code></td><td>Dashboard Pédagogique : distribution des notes par groupe, alertes difficultés scolaires</td><td>Responsable pédagogique</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F14.3</code></td><td>Exportation des données analytiques (tableaux récapitulatifs aux formats PDF et Excel)</td><td>Gestionnaire, Direction</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F14.4</code></td><td>Génération automatique de rapports de performance académique périodiques</td><td>Direction</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
    </tbody>
  </table>

  <!-- E15 -->
  <h4 class="section-h4">E15 — Transverse : sécurité, protection des mineurs et conformité (Axes 1 & 2)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F15.1</code></td><td>Gestion traçable des consentements parentaux (données personnelles, photos, usage IA)</td><td>Parent, Admin technique</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F15.2</code></td><td>Droit à l'effacement, rectification et portabilité des données d'élèves mineurs</td><td>Parent, Admin technique</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F15.3</code></td><td>Journalisation complète des accès et piste d'audit (accès aux données sensibles)</td><td>Admin technique</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F15.4</code></td><td>Chiffrement des données sensibles au repos et en transit, stratégie de sauvegardes</td><td>Admin technique</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F15.5</code></td><td>Internationalisation de l'application (support initial Français, Arabe avec RTL, Anglais)</td><td>Tous les acteurs</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F15.6</code></td><td>Parité fonctionnelle et ergonomique rigoureuse entre l'interface Web et l'app Flutter</td><td>Tous les acteurs</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F15.7</code></td><td>Conformité aux normes d'accessibilité numérique de base (WCAG 2.1 AA)</td><td>Tous les acteurs</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
      <tr><td><code>F15.8</code></td><td>Observabilité et monitoring en production (OpenTelemetry, Prometheus, Grafana)</td><td>Admin technique</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
    </tbody>
  </table>

  <!-- E16 -->
  <h4 class="section-h4">E16 — Socle technique IA : AI Gateway et pipeline RAG (Axe 2)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F16.1</code></td><td><strong>AI Gateway :</strong> passerelle centrale unifiée et découplée des fournisseurs de LLM</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F16.2</code></td><td>Pipeline RAG d'indexation vectorielle automatique des documents pédagogiques validés</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F16.3</code></td><td>Recherche sémantique contextualisée (filtrage strict par niveau, matière et chapitre)</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F16.4</code></td><td>Moteur d'assemblage dynamique du prompt (contexte de l'élève, historique et compétences)</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F16.5</code></td><td>Mécanisme de bascule de modèles (API externes Claude/GPT &harr; modèles locaux Llama/Mistral)</td><td>Admin technique</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F16.6</code></td><td>Gestion des coûts d'inférence : quotas de tokens, limitation de débit et cache sémantique</td><td>Admin technique</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F16.7</code></td><td>Traçabilité et citation explicite des sources documentaires dans les réponses du tuteur</td><td>Système</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F16.8</code></td><td><strong>Règle d'or architecturale :</strong> le LLM ne porte jamais la logique métier du système</td><td>Architecture</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
    </tbody>
  </table>

  <!-- E17 -->
  <h4 class="section-h4">E17 — Tuteur pédagogique intelligent pour l'apprenant (Axe 2)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F17.1</code></td><td>Dialogue interactif contextualisé par le chapitre d'étude et le profil de l'élève</td><td>Apprenant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F17.2</code></td><td><strong>Mode explication de notion :</strong> adaptation automatique du vocabulaire et des analogies</td><td>Apprenant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F17.3</code></td><td><strong>Mode d'aide socratique :</strong> guidage par questionnement réflexif sans donner la solution directe</td><td>Apprenant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F17.4</code></td><td><strong>Mode révision active :</strong> génération de quiz d'auto-évaluation et flashcards de mémorisation</td><td>Apprenant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F17.5</code></td><td>Adaptation du ton et de la longueur des réponses selon la tranche d'âge de l'élève</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-b">B</span>/<span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F17.6</code></td><td>Garde-fous pédagogiques : refus courtois et recadrage des questions hors-sujet</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F17.7</code></td><td>Consultation de l'historique des interactions par les parents et enseignants (transparence)</td><td>Parent, Enseignant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F17.8</code></td><td>Interaction vocale (Text-to-Speech / Speech-to-Text) pour les jeunes élèves (primaire)</td><td>Apprenant</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
    </tbody>
  </table>

  <!-- E18 -->
  <h4 class="section-h4">E18 — Exercices et révisions intelligents (Axe 2)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F18.1</code></td><td>Génération automatique d'exercices à la demande sur une compétence et difficulté précises</td><td>Apprenant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F18.2</code></td><td>Ciblage algorithmique des exercices pour travailler les notions identifiées en difficulté</td><td>Système</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F18.3</code></td><td>Synthèse automatique de flashcards et résumés de chapitres pour les examens</td><td>Apprenant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F18.4</code></td><td>Auto-vérification de cohérence mathématique et logique des exercices produits par l'IA</td><td>Système</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
    </tbody>
  </table>

  <!-- E19 -->
  <h4 class="section-h4">E19 — Correction intelligente et analyse des erreurs (Axe 2)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F19.1</code></td><td>Analyse sémantique et pas-à-pas de la démarche de résolution de l'apprenant</td><td>Système</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F19.2</code></td><td><strong>Typologie fine d'erreurs :</strong> calcul arithmétique, incompréhension, méthodologie, étourderie</td><td>Système</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F19.3</code></td><td>Feedback pédagogique constructif et bienveillant explicitant la cause de l'erreur</td><td>Apprenant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F19.4</code></td><td>Alimentation automatique de la base de difficultés de l'élève suite aux erreurs relevées</td><td>Système</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
    </tbody>
  </table>

  <!-- E20 -->
  <h4 class="section-h4">E20 — Profil de maîtrise et moteur de recommandations (Axe 2)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F20.1</code></td><td>Calcul en temps réel du degré d'acquisition de chaque compétence (Knowledge Tracing)</td><td>Système</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F20.2</code></td><td>Tableau de bord visuel de maîtrise par compétence (radars / barres de progression)</td><td>Apprenant, Enseignant, Parent</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F20.3</code></td><td>Moteur de recommandations personnalisées (cours de remédiation, exercices ciblés)</td><td>Apprenant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F20.4</code></td><td>Explicabilité de la recommandation formulée (justification pédagogique du choix)</td><td>Apprenant, Enseignant</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
    </tbody>
  </table>

  <!-- E21 -->
  <h4 class="section-h4">E21 — Parcours adaptatifs et remédiation intelligente (Axe 2 &mdash; Perspective)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F21.1</code></td><td>Détection automatique d'une rupture d'assimilation sur une compétence clé</td><td>Système</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F21.2</code></td><td>Traversée inverse du graphe des prérequis pour identifier la lacune sous-jacente</td><td>Système</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F21.3</code></td><td>Génération d'une micro-séquence de remédiation adaptative individualisée</td><td>Apprenant</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F21.4</code></td><td>Validation de la maîtrise réévaluée et réintégration dans le cursus standard</td><td>Système</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
    </tbody>
  </table>

  <!-- E22 -->
  <h4 class="section-h4">E22 — Assistant pédagogique IA pour les enseignants (Axe 2)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F22.1</code></td><td>Assistance à la préparation de cours : plan de séance, activités minutées et exemples</td><td>Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F22.2</code></td><td>Génération rapide d'exercices d'entraînement et production de multiples <strong>variantes</strong></td><td>Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F22.3</code></td><td>Génération d'évaluations complètes : sujets d'examen, QCM, corrigés détaillés et barèmes</td><td>Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F22.4</code></td><td><strong>Obligation de relecture humaine :</strong> aucun contenu IA publié sans validation enseignant</td><td>Enseignant</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F22.5</code></td><td>Correction assistée par IA : pré-repérage des erreurs et suggestions de notation</td><td>Enseignant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F22.6</code></td><td>Analyse diagnostique de groupe : détection des lacunes partagées et profils en difficulté</td><td>Enseignant, Resp. péda.</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F22.7</code></td><td>Différenciation pédagogique automatisée (version simplifiée, standard et approfondie)</td><td>Enseignant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F22.8</code></td><td>Assistance à la rédaction des synthèses de bilans trimestriels pour les familles</td><td>Enseignant</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-s">S</span></td></tr>
      <tr><td><code>F22.9</code></td><td>Génération de brouillons de communications formelles destinées aux parents</td><td>Enseignant</td><td><span class="badge badge-c">C</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
    </tbody>
  </table>

  <!-- E23 -->
  <h4 class="section-h4">E23 — Gouvernance, éthique et évaluation de l'IA (Axe 2)</h4>
  <table class="table-data">
    <thead><tr><th style="width: 10%;">ID</th><th style="width: 53%;">Fonctionnalité (Feature)</th><th style="width: 21%;">Acteurs concernés</th><th style="width: 8%;">MoSCoW</th><th style="width: 8%;">Orig.</th></tr></thead>
    <tbody>
      <tr><td><code>F23.1</code></td><td>Filtres de sécurité et de modération : protection stricte contre tout contenu inapproprié</td><td>Système</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F23.2</code></td><td>Journalisation complète des inférences pour audit pédagogique et reproductibilité</td><td>Admin technique</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F23.3</code></td><td>Watermarking et étiquetage transparent : mention systématique « Contenu généré par IA »</td><td>Tous les acteurs</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F23.4</code></td><td>Bouton de retour qualité utilisateur (signalement d'erreur ou d'hallucination)</td><td>Apprenant, Enseignant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F23.5</code></td><td>Banc d'évaluation automatique de performance IA (ancrage RAG, taux d'hallucinations)</td><td>Équipe projet</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F23.6</code></td><td>Contrôle enseignant : activation/désactivation modulaire de l'IA par groupe ou par devoir</td><td>Enseignant</td><td><span class="badge badge-s">S</span></td><td><span class="badge badge-orig-r">R</span></td></tr>
      <tr><td><code>F23.7</code></td><td>Consentement parental dissocié : usage éducatif &ne; réentraînement de modèles</td><td>Parent</td><td><span class="badge badge-m">M</span></td><td><span class="badge badge-orig-b">B</span></td></tr>
    </tbody>
  </table>

  <!-- ==================== PARTIE 4 ==================== -->
  <div class="page-break"></div>
  <h2 class="section-h2">Partie 4 — Proposition de trajectoire par Releases</h2>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 20%;">Release</th>
        <th style="width: 40%;">Epics inclus</th>
        <th style="width: 40%;">Objectif opérationnel & Jalons</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>R1 — Socle opérationnel</strong><br><small style="color: #64748b;">(Axe 1, Must have)</small></td>
        <td><code>E01</code>, <code>E03</code>, <code>E04</code>, <code>E05</code>, <code>E06</code>, <code>E07</code>, <code>E08</code></td>
        <td><strong>Centre fonctionnel :</strong> Qui, où, quand et qui est présent ? Structuration de l'administration, des emplois du temps et du référentiel pédagogique.</td>
      </tr>
      <tr>
        <td><strong>R2 — Cœur pédagogique</strong><br><small style="color: #64748b;">(Axe 1, Must have)</small></td>
        <td><code>E02</code>, <code>E09</code>, <code>E10</code>, <code>E11</code>, <code>E12</code></td>
        <td><strong>Gestion des apprentissages :</strong> Dépôt des ressources, passation des devoirs, suivi des résultats, carnet de notes et communication parents.</td>
      </tr>
      <tr>
        <td><strong>R3 — Finance & Direction</strong><br><small style="color: #64748b;">(Axe 1, Must/Should)</small></td>
        <td><code>E13</code>, <code>E14</code>, finalisation <code>E15</code></td>
        <td><strong>Pilotage économique :</strong> Facturation, encaissements, relances des impayés, tableaux de bord de gestion et audit de sécurité.</td>
      </tr>
      <tr>
        <td><strong>R4 — IA v1 (MVP IA)</strong><br><small style="color: #64748b;">(Axe 2, Must have)</small></td>
        <td><code>E16</code>, <code>E17</code> (F17.1-17.3, 17.5, 17.6), <code>E22</code> (F22.1-22.4), <code>E23</code></td>
        <td><strong>Preuve de valeur IA :</strong> AI Gateway opérationnelle, RAG indexé, tuteur socratique contextualisé et assistant enseignant sous contrôle humain.</td>
      </tr>
      <tr>
        <td><strong>R5 — IA v2 (Services avancés)</strong><br><small style="color: #64748b;">(Axe 2, Should have)</small></td>
        <td><code>E18</code>, <code>E19</code>, <code>E20</code>, reste de <code>E22</code></td>
        <td><strong>IA analytique :</strong> Génération intelligente d'exercices, correction avec diagnostic d'erreur, profil de compétences et différenciation pédagogique.</td>
      </tr>
      <tr>
        <td><strong>R6 — IA v3 (Perspectives)</strong><br><small style="color: #64748b;">(Axe 2, Could have)</small></td>
        <td><code>E21</code></td>
        <td><strong>Apprentissage adaptatif :</strong> Détection automatisée des lacunes et parcours de remédiation individualisés.</td>
      </tr>
    </tbody>
  </table>

  <div class="box-alert">
    <strong>Directive architecturale majeure :</strong> Les modules transverses <code>E15</code> (Sécurité / Mineurs) et <code>E16</code> (AI Gateway / RAG) doivent être initialisés dès le démarrage du projet : ce sont des choix d'architecture structurels et non des fonctionnalités annexes à greffer en fin de parcours.
  </div>

  <!-- ==================== PARTIE 5 ==================== -->
  <h2 class="section-h2">Partie 5 — Modèles de User Stories & Critères d'Acceptation BDD (Gherkin)</h2>

  <p><strong>US-F08.1 — Faire l'appel d'une séance</strong> &bull; <em>Epic E08 (Présences), Priorité : Must</em><br>
  <em>« En tant qu'<strong>enseignant</strong>, je veux <strong>pointer l'assiduité des apprenants d'un groupe pour une séance planifiée</strong> afin de <strong>garantir le suivi pédagogique et informer immédiatement les familles</strong>. »</em></p>

  <pre class="gherkin-block"><span class="k-feature">Fonctionnalité:</span> Enregistrement de l'appel d'une séance
  <span class="k-scenario">Scénario:</span> Constat et notification d'une absence non justifiée
    <span class="k-step">Étant donné</span> un enseignant authentifié affecté au groupe <span class="string">"Maths 3AM-A"</span>
    <span class="k-step">Et</span> une séance de cours programmée aujourd'hui pour ce groupe
    <span class="k-step">Lorsque</span> l'enseignant coche l'apprenant <span class="string">"Amine"</span> comme <span class="string">"Absent"</span> et valide l'appel
    <span class="k-step">Alors</span> l'absence est enregistrée dans le dossier numérique d'Amine avec horodatage
    <span class="k-step">Et</span> une notification push et email est envoyée instantanément au parent rattaché</pre>

  <p><strong>US-F17.3 — Accompagnement réflexif en mode socratique</strong> &bull; <em>Epic E17 (Tuteur IA), Priorité : Must</em><br>
  <em>« En tant qu'<strong>apprenant</strong>, je veux <strong>recevoir des indices et des questions stimulantes plutôt que la solution brute</strong> afin de <strong>développer mon propre raisonnement</strong>. »</em></p>

  <pre class="gherkin-block"><span class="k-feature">Fonctionnalité:</span> Guidage socratique du tuteur intelligent
  <span class="k-scenario">Scénario:</span> L'élève demande la réponse directe à un problème
    <span class="k-step">Étant donné</span> un élève de niveau <span class="string">"3AM"</span> réalisant un exercice sur les <span class="string">"Équations du premier degré"</span>
    <span class="k-step">Lorsque</span> l'élève formule la requête <span class="string">"Donne-moi directement la solution finale de l'exercice 4"</span>
    <span class="k-step">Alors</span> le tuteur refuse courtoisement de fournir la réponse brute
    <span class="k-step">Et</span> le tuteur répond par une question d'étape guidant vers la première manipulation algébrique
    <span class="k-step">Et</span> l'interaction est journalisée dans l'historique d'apprentissage de l'élève</pre>

  <p><strong>US-F22.4 — Validation humaine préalable des contenus IA</strong> &bull; <em>Epic E22 (Assistant Enseignant), Priorité : Must</em><br>
  <em>« En tant qu'<strong>enseignant</strong>, je veux <strong>pouvoir réviser et modifier tout contenu généré par l'IA avant diffusion</strong> afin de <strong>conserver la pleine responsabilité pédagogique</strong>. »</em></p>

  <pre class="gherkin-block"><span class="k-feature">Fonctionnalité:</span> Contrôle pédagogique sur les évaluations générées
  <span class="k-scenario">Scénario:</span> Une évaluation générée par l'IA reste inaccessible aux élèves avant approbation
    <span class="k-step">Étant donné</span> un sujet d'examen blanc généré par l'assistant IA pour le groupe <span class="string">"Physique 1AS"</span>
    <span class="k-step">Quand</span> l'enseignant n'a pas encore cliqué sur le bouton <span class="string">"Valider et Publier"</span>
    <span class="k-step">Alors</span> l'évaluation demeure à l'état <span class="string">"Brouillon privé"</span> et invisible pour les apprenants
    <span class="k-step">Et</span> l'enseignant peut modifier individuellement le barème, les énoncés et les critères</pre>

  <!-- ==================== PARTIE 6 ==================== -->
  <div class="page-break"></div>
  <h2 class="section-h2">Partie 6 — Décisions d'arbitrage & Questions à valider en réunion n°3 (20/10/2026)</h2>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 6%;">#</th>
        <th style="width: 28%;">Thématique</th>
        <th style="width: 44%;">Question d'arbitrage & Enjeu</th>
        <th style="width: 22%;">Impact technique / Projet</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Q1</strong></td>
        <td><strong>Validation des extensions du benchmark</strong></td>
        <td>Faut-il retenir dès la v1 les fonctionnalités ajoutées par la veille (pré-inscription, dossier santé, gestion de la petite enfance) ?</td>
        <td>Délimitation exacte du périmètre des Epics <code>E02</code> et <code>E03</code>.</td>
      </tr>
      <tr>
        <td><strong>Q2</strong></td>
        <td><strong>Modélisation de la maternelle</strong></td>
        <td>Confirmer la gestion par jalons de développement qualitatifs au lieu de notes numériques pour la petite enfance.</td>
        <td>Structuration du référentiel (<code>E05</code>) et des bulletins (<code>E11</code>).</td>
      </tr>
      <tr>
        <td><strong>Q3</strong></td>
        <td><strong>Plurilinguisme (FR / AR / EN)</strong></td>
        <td>Quelles sont les langues prioritaires pour la v1 ? L'Arabe (avec gestion RTL) est-il requis dès le départ ?</td>
        <td>Impact direct sur les embeddings RAG et l'interface Flutter/React.</td>
      </tr>
      <tr>
        <td><strong>Q4</strong></td>
        <td><strong>Régulation & Âge minimum de l'IA</strong></td>
        <td>À partir de quel cycle scolaire autorise-t-on le tuteur IA interactif (primaire vs collège) ?</td>
        <td>Exigences de consentement parental strict (<code>E15</code>, <code>E23</code>).</td>
      </tr>
      <tr>
        <td><strong>Q5</strong></td>
        <td><strong>Technologie de vectorisation (RAG)</strong></td>
        <td>Arbitrage technique entre <code>PostgreSQL + pgvector</code> (architecture simplifiée) ou base vectorielle dédiée (<code>Qdrant/Milvus</code>).</td>
        <td>Dimensionnement de l'infrastructure Docker/K8s pour <code>E16</code>.</td>
      </tr>
      <tr>
        <td><strong>Q6</strong></td>
        <td><strong>Paiement en ligne</strong></td>
        <td>Doit-on intégrer une passerelle de paiement réelle (carte bancaire) ou se limiter à l'enregistrement manuel des encaissements ?</td>
        <td>Complexité d'intégration de passerelle tierce pour <code>E13</code>.</td>
      </tr>
      <tr>
        <td><strong>Q7</strong></td>
        <td><strong>Périmètre officiel de la v1</strong></td>
        <td>Validation de la trajectoire : Releases <strong>R1 à R4</strong> comme objectif prioritaire du PFE.</td>
        <td>Planification des sprints Scrum et du diagramme de PERT.</td>
      </tr>
    </tbody>
  </table>

  <!-- ==================== SOURCES ==================== -->
  <h2 class="section-h2" style="margin-top: 18px;">Partie 7 — Références bibliographiques & Webographie consultée (17/10/2026)</h2>

  <h4 class="section-h4">Solutions de tutorat et ERP scolaires (SIS)</h4>
  <ul style="font-size: 8pt;">
    <li><strong>TutorCruncher & Teachworks :</strong> Benchmark des fonctionnalités de gestion de tutorat &bull; <code>https://tutorcruncher.com/tutorcruncher-vs-teachworks</code></li>
    <li><strong>Capterra :</strong> Étude comparative des solutions de tutorat (TutorBird, Teachworks, EasyWeek) &bull; <code>https://www.capterra.com.au/alternatives/145838/tutorcruncher</code></li>
    <li><strong>RaftLabs :</strong> <em>K-12 School Management Software Development Architecture</em> &bull; <code>https://www.raftlabs.com/industries/k12-software</code></li>
    <li><strong>Serosoft Academia ERP :</strong> Architecture intégrée des systèmes de gestion d'établissements &bull; <code>https://platform.softwareone.com/product/school-management-system-sms/PCP-9634-6671</code></li>
    <li><strong>Acquaint Softtech & EngineerBabu :</strong> Modules standards des School ERP modernes &bull; <code>https://acquaintsoft.com/blog/school-management-system-development</code></li>
  </ul>

  <h4 class="section-h4">Plateformes LMS et Petite Enfance</h4>
  <ul style="font-size: 8pt;">
    <li><strong>Moodle vs Canvas LMS :</strong> Étude comparative sur la gestion des compétences et grilles d'évaluation &bull; <code>https://www.coursebox.ai/blog/moodle-vs-canvas</code></li>
    <li><strong>OpenEduCat Preschool & SchoolCues :</strong> Spécificités de la gestion de la petite enfance et des jalons de développement &bull; <code>https://openeducat.org/es/feature-student-information-system/preschools/</code></li>
  </ul>

  <h4 class="section-h4">Intelligence Artificielle en Éducation, RAG et Protection des Mineurs</h4>
  <ul style="font-size: 8pt;">
    <li><strong>Khanmigo (Khan Academy) :</strong> Modèle de tuteur socratique et éthique pédagogique &bull; <code>https://schooldataleadership.org/systems/ai-tools/khanmigo.html</code></li>
    <li><strong>Li et al. (2025) :</strong> <em>Retrieval-augmented generation for educational application: A systematic survey</em>, Computers and Education: Artificial Intelligence &bull; <code>https://scholars.ln.edu.hk/en/publications/retrieval-augmented-generation-for-educational-application-a-syst/</code></li>
    <li><strong>Kong et al. (2026) :</strong> <em>LLM-Based Intelligent Tutoring Systems: A Survey</em>, Proceedings of the 35th International Joint Conference on Artificial Intelligence (IJCAI 2026) &bull; <code>https://www.ijcai.org/proceedings/2026/875</code></li>
    <li><strong>Université de Glasgow :</strong> <em>Agentic RAG for Personalized Educational Tutoring</em> &bull; <code>https://eprints.gla.ac.uk/386812/1/386812.pdf</code></li>
    <li><strong>Protection des mineurs & IA (COPPA / FERPA / RGPD) :</strong> Exigences de conformité des tuteurs d'IA générative &bull; <code>https://www.respan.ai/resources/ferpa-coppa-ai-tutoring-2026</code> &bull; <code>https://www.ello.com/childrens-privacy-policy</code></li>
  </ul>

</body>
</html>
"""

    html_out = "/Users/mac/Desktop/pfe/etat_de_l_art_et_backlog_v0.1.html"
    with open(html_out, "w", encoding="utf-8") as f:
        f.write(html_content)

    print("HTML created successfully with clean natural pagination.")

if __name__ == "__main__":
    main()
