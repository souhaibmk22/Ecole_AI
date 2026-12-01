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
  <title>[ESI-SBA-Ecole-Souhaib] Bilan d'avancement — 1er novembre 2026</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');

    @page {{
      size: A4 portrait;
      margin: 9mm 14mm 9mm 14mm;
    }}

    * {{
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}

    body {{
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 8.2pt;
      line-height: 1.34;
      color: #1e293b;
      background-color: #ffffff;
      margin: 0;
      padding: 0;
    }}

    /* Logos Header Banner */
    .logos-table {{
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 4px;
    }}

    .logos-table td {{
      border: none;
      padding: 0;
      vertical-align: middle;
    }}

    .logo-img-esi {{
      height: 36px;
      width: auto;
      object-fit: contain;
    }}

    .logo-img-um {{
      height: 31px;
      width: auto;
      object-fit: contain;
    }}

    /* Header Titles */
    .doc-header {{
      margin-bottom: 6px;
      padding-bottom: 3px;
      border-bottom: 2px solid #1d4ed8;
    }}

    .doc-title {{
      font-size: 13pt;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 2px 0;
      letter-spacing: -0.02em;
      text-transform: uppercase;
    }}

    .doc-subtitle {{
      font-size: 8.8pt;
      font-weight: 700;
      color: #1d4ed8;
      margin: 0 0 2px 0;
    }}

    .doc-ref {{
      font-size: 7.7pt;
      color: #64748b;
      margin: 0;
    }}

    /* Metadata Table */
    .meta-table {{
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 6px;
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      font-size: 7.8pt;
    }}

    .meta-table td {{
      padding: 3px 6px;
      border: 1px solid #e2e8f0;
      vertical-align: top;
    }}

    .meta-table td.label {{
      width: 22%;
      font-weight: 700;
      color: #334155;
      background-color: #f1f5f9;
    }}

    /* Headings */
    h2.section-h2 {{
      font-size: 9.3pt;
      font-weight: 800;
      color: #0f172a;
      margin-top: 6px;
      margin-bottom: 3px;
      letter-spacing: -0.01em;
      border-left: 3.5px solid #1d4ed8;
      padding-left: 6px;
      page-break-after: avoid;
    }}

    h3.section-h3 {{
      font-size: 8.4pt;
      font-weight: 700;
      color: #1e40af;
      margin-top: 5px;
      margin-bottom: 2px;
      page-break-after: avoid;
    }}

    p {{
      margin: 0 0 4px 0;
      text-align: justify;
    }}

    ul, ol {{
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
      margin: 3px 0 5px 0;
      font-size: 7.6pt;
    }}

    .table-data thead {{
      display: table-header-group;
    }}

    .table-data th, .table-data td {{
      border: 1px solid #cbd5e1;
      padding: 3px 5px;
      text-align: left;
    }}

    .table-data th {{
      background-color: #f1f5f9;
      font-weight: 700;
      color: #0f172a;
    }}

    .table-data tr:nth-child(even) {{
      background-color: #f8fafc;
    }}

    /* KPI Grid */
    .kpi-container {{
      display: table;
      width: 100%;
      margin: 4px 0 6px 0;
      border-spacing: 5px 0;
    }}

    .kpi-card {{
      display: table-cell;
      width: 25%;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-top: 3px solid #1d4ed8;
      border-radius: 4px;
      padding: 5px 6px;
      text-align: center;
      vertical-align: middle;
    }}

    .kpi-value {{
      font-size: 13pt;
      font-weight: 800;
      color: #1d4ed8;
      line-height: 1.1;
      margin-bottom: 2px;
    }}

    .kpi-label {{
      font-size: 7.1pt;
      font-weight: 600;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.02em;
    }}

    /* Badges */
    .badge {{
      display: inline-block;
      padding: 1px 4px;
      border-radius: 3px;
      font-size: 7pt;
      font-weight: 700;
      line-height: 1.2;
    }}

    .badge-m {{ background-color: #15803d; color: #ffffff; }}
    .badge-s {{ background-color: #b45309; color: #ffffff; }}
    .badge-c {{ background-color: #6d28d9; color: #ffffff; }}
    .badge-w {{ background-color: #475569; color: #ffffff; }}

    /* Highlight Alert Box */
    .highlight-box {{
      background-color: #eff6ff;
      border-left: 3.5px solid #1d4ed8;
      padding: 4px 7px;
      margin: 4px 0 5px 0;
      border-radius: 0 4px 4px 0;
      font-size: 7.8pt;
    }}

    .critical-box {{
      background-color: #fef2f2;
      border-left: 3.5px solid #dc2626;
      padding: 4px 7px;
      margin: 4px 0 5px 0;
      border-radius: 0 4px 4px 0;
      font-size: 7.8pt;
      color: #991b1b;
    }}

    /* Signatures */
    .signatures-block {{
      margin-top: 6px;
      padding-top: 4px;
      border-top: 1px solid #e2e8f0;
      page-break-inside: avoid;
    }}

    .signatures-table {{
      width: 100%;
      border-collapse: collapse;
    }}

    .signatures-table td {{
      width: 50%;
      border: none;
      vertical-align: top;
      padding: 3px 5px;
    }}

    .sig-label {{
      font-size: 7.1pt;
      font-weight: 800;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      margin-bottom: 2px;
    }}

    .sig-name {{
      font-size: 8.3pt;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 22px;
    }}

    .sig-line {{
      border-bottom: 1px dotted #94a3b8;
      width: 75%;
    }}

    /* Footers */
    .page-footer-container {{
      border-top: 1px solid #e2e8f0;
      padding-top: 3px;
      margin-top: 5px;
      font-size: 7pt;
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
    <div class="doc-title">BILAN D'AVANCEMENT &amp; NOTE STRATÉGIQUE — POST-RÉUNION N°3</div>
    <div class="doc-subtitle">Projet Ecole_AI — Plateforme intelligente de gestion d'un centre de formation basée sur un LLM</div>
    <div class="doc-ref">PFE Master 2 Système d'Information et Web (SIW) • Référence : <strong>[ESI-SBA-Ecole-Souhaib]</strong></div>
  </div>

  <!-- Metadata Table -->
  <table class="meta-table">
    <tr>
      <td class="label">Date &amp; Statut</td>
      <td><strong>1er novembre 2026</strong> • Bilan d'étape L5–L9 post-réunion n°3 (validé pour soumission à l'encadrant)</td>
    </tr>
    <tr>
      <td class="label">Cadre &amp; Auteurs</td>
      <td>
        <strong>Étudiant :</strong> BELMAKSENE Souhaib (ESI-SBA) &bull; 
        <strong>Encadrant :</strong> Pr. Abdelhak-Djamel SERIAI (Université de Montpellier)
      </td>
    </tr>
    <tr>
      <td class="label">Périmètre couvert</td>
      <td>
        <strong>L5 :</strong> Soutien scolaire en Algérie &bull; 
        <strong>L6 :</strong> E-learning ESI-SBA &amp; Décret 26-310 &bull; 
        <strong>L7 :</strong> Typologie &amp; Offres &bull; 
        <strong>L8 :</strong> Inscription en 2 étapes &bull; 
        <strong>L9 :</strong> Backlog v0.2
      </td>
    </tr>
    <tr>
      <td class="label">Prochaine séance</td>
      <td>
        <strong>Réunion de suivi n°3 (partie 2) / n°4</strong> &bull; Ordre du jour proposé : Validation formelle L5–L9, ordonnancement Gantt/PERT &amp; protocole de recherche
      </td>
    </tr>
  </table>

  <!-- SECTION 1 -->
  <h2 class="section-h2">1. Synthèse exécutive &amp; Contexte d'avancement (23/10 – 01/11/2026)</h2>
  <p>
    À la suite de la réunion n°3 (partie 1) du 23 octobre 2026, les travaux ont porté sur la concrétisation des directives du <strong>Pr. Seriai</strong> : transposer le modèle théorique mondial dans la <strong>réalité du terrain algérien</strong> et intégrer les contraintes de gouvernance pédagogique et financière. La totalité des livrables <strong>L5 à L9</strong> a été rédigée, structurée et formalisée dans un document de référence de 471 lignes compilé en PDF haute fidélité. Le Product Backlog général franchit un cap décisif en intégrant le bilinguisme, les programmes officiels du MEN et le parcours d'inscription dématérialisé.
  </p>

  <!-- KPI CARDS -->
  <div class="kpi-container">
    <div class="kpi-card">
      <div class="kpi-value">24</div>
      <div class="kpi-label">Epics (+1 E24 Algérie)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-value">158</div>
      <div class="kpi-label">Features (+21 v0.2)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-value">86</div>
      <div class="kpi-label">Must Have (Socle v1)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-value">100%</div>
      <div class="kpi-label">Livrables L5–L9 Clôturés</div>
    </div>
  </div>

  <!-- SECTION 2 -->
  <h2 class="section-h2">2. Synthèse opérationnelle des livrables de recherche &amp; modélisation (L5 à L8)</h2>

  <h3 class="section-h3">2.1. Étude des centres de soutien en Algérie &amp; E-learning académique (L5 &amp; L6)</h3>
  <ul>
    <li><strong>Ampleur du soutien en Algérie (L5) :</strong> Phénomène massif dit des « écoles parallèles » avec un budget de <strong>30 000 à 60 000 DA/mois</strong> par foyer pour les classes d'examen (BEM/Bac). Grille tarifaire identifiée : cours de groupe (2 500 à 4 500 DA/mois), classes d'examen (6 000 à 10 000 DA/mois) et cours VIP (1 500 à 3 500 DA/h). Opportunité majeure : remplacer la gestion informelle (carnets papier, WhatsApp) par des flux automatisés.</li>
    <li><strong>Benchmark interne ESI-SBA (L6) :</strong> Analyse des plateformes <strong>Moodle</strong> (<code>elearn.esi-sba.dz</code>) et <strong>Open edX</strong> (<code>edx.esi-sba.dz</code>). Forces constatées : rigueur des soumissions et structuration semestrielle. Limites pour un centre privé : absence de gestion des inscriptions, facturation/caisse inexistante, et absence de portail parents.</li>
    <li><strong>Conformité au Décret exécutif n° 26-310 (L6) :</strong> Intégration des 8 exigences d'État : mission de service public, curricula nationaux exclusifs, primauté absolue de la langue arabe, transparence tarifaire (contrat 3 mois avant rentrée) et hébergement local des données.</li>
  </ul>

  <h3 class="section-h3">2.2. Typologie des formations &amp; Catalogue à la carte (L7)</h3>
  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 25%;">Type de formation</th>
        <th style="width: 45%;">Description métier</th>
        <th style="width: 30%;">Modélisation dans le catalogue</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Formation initiale</strong></td>
        <td>Cursus complet à l'année (10 mois, sept.&ndash;juin) calqué sur le calendrier officiel MEN.</td>
        <td>Forfaits annuels avec échéancier de paiement en 2, 3 ou 4 fois.</td>
      </tr>
      <tr>
        <td><strong>Formation continue</strong></td>
        <td>Parcours certifiants courts (1 à 6 mois) : bureautique, Python, langues (DELF/IELTS).</td>
        <td>Offres par modules ou packs thématiques avec suivi d'heures.</td>
      </tr>
      <tr>
        <td><strong>Soutien scolaire</strong></td>
        <td>Accompagnement flexible, renforcement continu et stages bloqués d'examen (<em>Dawarat</em>).</td>
        <td>Offres à l'unité (matière/chapitre), carnets de séances ou packs examens.</td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">2.3. Flux d'inscription en 2 étapes étanches &amp; Contrôle d'accès strict (L8)</h3>
  <p>
    Pour éradiquer les impayés et la désorganisation des rentrées, le flux d'inscription sépare hermétiquement la pédagogie de la gestion administrative :
  </p>
  <ul>
    <li><strong>Étape 1 &mdash; Inscription pédagogique (en ligne) :</strong> Création de compte &rarr; Renseignement du profil &rarr; Sélection du niveau/filière &rarr; Choix des offres du catalogue (unités ou packs) &rarr; Confirmation du panier de cours.</li>
    <li><strong>Étape 2 &mdash; Inscription administrative &amp; financière :</strong> Dépôt des pièces numériques &rarr; Choix de la formule de paiement (comptant ou échéancier) &rarr; Règlement (guichet espèces, chèque, CCP/BaridiMob) &rarr; Vérification &amp; validation par le gestionnaire.</li>
  </ul>
  <div class="critical-box">
    <strong>⛔ Règle transverse critique de contrôle d'accès :</strong> Tout apprenant dont le dossier administratif n'a pas été validé par le gestionnaire (pièce manquante ou défaut de versement) est <strong>strictement bloqué</strong> : accès refusé aux supports, impossibilité d'émargement et neutralisation des accès au <strong>Tuteur LLM</strong>.
  </div>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Bilan d'avancement post-réunion n°3 (1er novembre 2026)</span>
    <span>Page 1 / 2</span>
  </div>

  <!-- ==================== PAGE 2 ==================== -->
  <div class="page-break"></div>

  <!-- Header Page 2 -->
  <table class="logos-table" style="margin-bottom: 3px;">
    <tr>
      <td style="text-align: left;">
        <span style="font-size: 7.8pt; font-weight: 700; color: #1e40af;">[ESI-SBA-Ecole-Souhaib] • Bilan d'avancement &amp; Note stratégique</span>
      </td>
      <td style="text-align: right;">
        <span style="font-size: 7.8pt; color: #64748b;">Post-Réunion n°3 &bull; Livrables L5–L9 (01/11/2026)</span>
      </td>
    </tr>
  </table>
  <div style="border-bottom: 1.5px solid #1d4ed8; margin-bottom: 6px;"></div>

  <!-- SECTION 3 -->
  <h2 class="section-h2">3. Évolution du Product Backlog v0.2 &amp; Métriques comparatives (L9)</h2>
  <p>
    L'intégration des conclusions de l'état de l'art algérien et des directives pédagogiques porte le Product Backlog de 137 à <strong>158 Features</strong> :
  </p>
  <table class="table-data" style="margin-bottom: 5px;">
    <thead>
      <tr>
        <th style="width: 28%;">Périmètre fonctionnel</th>
        <th style="width: 24%;">Epics de référence</th>
        <th style="width: 12%; text-align: center;">Must</th>
        <th style="width: 12%; text-align: center;">Should</th>
        <th style="width: 12%; text-align: center;">Could/Won't</th>
        <th style="width: 12%; text-align: center;">Total</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Axe 1 — Gestion &amp; Scolarité</strong></td>
        <td><code>E01</code> à <code>E15</code> (dont E02, E05, E07, E09, E13 modifiées)</td>
        <td style="text-align: center;"><span class="badge badge-m">60</span></td>
        <td style="text-align: center;"><span class="badge badge-s">32</span></td>
        <td style="text-align: center;"><span class="badge badge-c">13</span></td>
        <td style="text-align: center;"><strong>105</strong></td>
      </tr>
      <tr>
        <td><strong>Axe 2 — Services IA &amp; RAG</strong></td>
        <td><code>E16</code> à <code>E23</code> (AI Gateway, Tuteur Socratique, RAG)</td>
        <td style="text-align: center;"><span class="badge badge-m">25</span></td>
        <td style="text-align: center;"><span class="badge badge-s">15</span></td>
        <td style="text-align: center;"><span class="badge badge-c">9</span></td>
        <td style="text-align: center;"><strong>49</strong></td>
      </tr>
      <tr>
        <td><strong>NOUVEAU — Contexte algérien</strong></td>
        <td><code>E24</code> (Programmes MEN, Bilinguisme, Niveaux 1AP–3AS)</td>
        <td style="text-align: center;"><span class="badge badge-m">1</span></td>
        <td style="text-align: center;"><span class="badge badge-s">3</span></td>
        <td style="text-align: center;"><span class="badge badge-c">0</span></td>
        <td style="text-align: center;"><strong>4</strong></td>
      </tr>
      <tr style="background-color: #f1f5f9; font-weight: 700;">
        <td><strong>Total Product Backlog v0.2</strong></td>
        <td><strong>24 Epics (+1 Epic)</strong></td>
        <td style="text-align: center;"><span class="badge badge-m">86 (+14)</span></td>
        <td style="text-align: center;"><span class="badge badge-s">50 (+5)</span></td>
        <td style="text-align: center;"><span class="badge badge-c">22 (+2)</span></td>
        <td style="text-align: center;"><strong>158 (+21)</strong></td>
      </tr>
    </tbody>
  </table>
  <div class="highlight-box">
    <strong>Focus nouveautés v0.2 :</strong> Ajout du mode <em>« classe inversée »</em> (ressources pré-séance <code>F07.8</code>, <code>F09.7</code>), formalisation de la caisse et des échéanciers (<code>F13.11</code>, <code>F13.12</code>), et modèle de données adapté aux paliers nationaux algériens (<code>F24.4</code>).
  </div>

  <!-- SECTION 4 -->
  <h2 class="section-h2">4. Cadrage du Sujet de Recherche Master (AI4SE &amp; SE4AI)</h2>
  <p>
    Lors de la réunion n°3, l'encadrant a attribué et cadré le sujet de recherche d'excellence associé au PFE : <strong>« Génération et évaluation assistées par LLM de spécifications et d'architectures logicielles applicables aux plateformes éducatives »</strong>.
  </p>
  <table class="table-data" style="margin-bottom: 5px;">
    <thead>
      <tr>
        <th style="width: 22%;">Dimension scientifique</th>
        <th style="width: 40%;">Question de recherche &amp; Problématique</th>
        <th style="width: 38%;">Terrain d'expérimentation dans Ecole_AI</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>AI for SE (AI4SE)</strong><br><span style="font-size: 7pt; color: #64748b;">Génération de spécifications</span></td>
        <td>Comment exploiter les LLM guidés par des ontologies pédagogiques pour générer automatiquement des use cases cohérents et des scénarios Gherkin ?</td>
        <td>Pipeline de génération automatique des cas de tests et critères d'acceptation BDD à partir des Epics E02 à E15.</td>
      </tr>
      <tr>
        <td><strong>SE for AI (SE4AI)</strong><br><span style="font-size: 7pt; color: #64748b;">Robustesse des architectures IA</span></td>
        <td>Comment architecturer un pipeline RAG multi-tenant garantissant l'absence d'hallucinations et le respect de la confidentialité des mineurs ?</td>
        <td>Conception de l'<strong>AI Gateway</strong> (<code>E16</code>), banc d'évaluation comparatif (RAG naïf vs Agentic RAG) et conformité RGPD/Décret 26-310.</td>
      </tr>
    </tbody>
  </table>

  <!-- SECTION 5 -->
  <h2 class="section-h2">5. Ordre du jour proposé pour la prochaine réunion avec l'encadrant</h2>
  <p>
    En vue de la prochaine séance de travail (réunion n°3 seconde partie / réunion n°4), l'étudiant soumet les 3 points d'arbitrage suivants :
  </p>
  <ol style="margin-bottom: 5px;">
    <li><strong>Validation formelle des Livrables L5 à L9 :</strong> Examen conjoint du document de synthèse et validation officielle de la version v0.2 du Product Backlog.</li>
    <li><strong>Arbitrage de la planification &amp; Ordonnancement :</strong> Validation de la méthode de planification prévisionnelle (diagramme de PERT, chemin critique, calcul des marges) et définition du périmètre exact du <strong>Sprint 0 / Release R1</strong>.</li>
    <li><strong>Protocole expérimental de recherche :</strong> Sélection des modèles LLM à benchmarker (Llama 3, Mistral, GPT-4o-mini) et calibration des métriques de précision (Faithfulness, Answer Relevance).</li>
  </ol>

  <!-- SECTION 6 -->
  <h2 class="section-h2">6. Plan d'action immédiat</h2>
  <p style="font-size: 7.7pt; margin-bottom: 4px;">
    <strong>Post-séance :</strong> (1) Figer le Product Backlog définitif sous Jira/GitHub Projects, (2) Dresser le diagramme de PERT prévisionnel du second semestre, et (3) Initialiser le repository de code et l'environnement technique de développement.
  </p>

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
    <span>[ESI-SBA-Ecole-Souhaib] — Bilan d'avancement post-réunion n°3 (1er novembre 2026)</span>
    <span>Page 2 / 2</span>
  </div>

</body>
</html>
"""

    html_out = os.path.join(base_dir, "bilan_01_11_2026.html")
    with open(html_out, "w", encoding="utf-8") as f:
        f.write(html_content)

    print(f"HTML successfully generated: {html_out}")

if __name__ == "__main__":
    main()
