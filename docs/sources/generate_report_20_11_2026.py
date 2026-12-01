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
  <title>[ESI-SBA-Ecole-Souhaib] Compte rendu du 20 novembre 2026</title>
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
      font-size: 7.7pt;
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
      font-size: 7.3pt;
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
      font-size: 7.5pt;
    }}

    .meta-table td {{
      padding: 2.2px 5px;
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

    /* Page Top Micro Header (Pages 2+) */
    .page-top-header {{
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1.5px solid #1d4ed8;
      padding-bottom: 2px;
      margin-bottom: 5px;
      font-size: 7.3pt;
    }}

    .page-top-header .left {{
      font-weight: 700;
      color: #1e40af;
    }}

    .page-top-header .right {{
      color: #64748b;
    }}

    /* Section Headings */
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
      font-size: 8pt;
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
      font-size: 7.2pt;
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
      padding: 2.2px 4.5px;
      text-align: left;
      vertical-align: top;
    }}

    .table-simple th {{
      background-color: #f1f5f9;
      font-weight: 700;
      color: #0f172a;
    }}

    .table-simple tr:nth-child(even) {{
      background-color: #f8fafc;
    }}

    .table-simple td.label-cell {{
      font-weight: 700;
      background-color: #f8fafc;
      width: 22%;
    }}

    /* Badges */
    .badge {{
      display: inline-block;
      padding: 0.5px 3.5px;
      border-radius: 2.5px;
      font-size: 6.5pt;
      font-weight: 700;
      line-height: 1.2;
      text-transform: uppercase;
      white-space: nowrap;
    }}

    .badge-ok {{ background-color: #dcfce7; color: #166534; border: 1px solid #86efac; }}
    .badge-warn {{ background-color: #fef3c7; color: #92400e; border: 1px solid #fde68a; }}
    .badge-blue {{ background-color: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }}
    .badge-purple {{ background-color: #f3e8ff; color: #6b21a8; border: 1px solid #d8b4fe; }}

    /* Highlight box / rule */
    .box-highlight {{
      background-color: #eff6ff;
      border-left: 3px solid #2563eb;
      border-radius: 0 3px 3px 0;
      padding: 3px 6px;
      margin: 2.5px 0 4px 0;
      font-size: 7.3pt;
      color: #1e3a8a;
      page-break-inside: avoid;
    }}

    .box-concept {{
      background-color: #faf5ff;
      border-left: 3px solid #9333ea;
      border-radius: 0 3px 3px 0;
      padding: 3px 6px;
      margin: 2.5px 0 4px 0;
      font-size: 7.3pt;
      color: #581c87;
      page-break-inside: avoid;
    }}

    /* Grid cards */
    .cards-grid-3 {{
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      margin: 3px 0 4px 0;
      page-break-inside: avoid;
    }}

    .card-item {{
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 3.5px;
      padding: 3.5px 5px;
      font-size: 7pt;
    }}

    .card-item-title {{
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 1.5px;
      display: flex;
      align-items: center;
      gap: 3px;
    }}

    /* Code styling */
    code {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.9pt;
      background-color: #f1f5f9;
      color: #0f172a;
      padding: 0.5px 2.5px;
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
      margin-bottom: 13px;
    }}

    .sig-line {{
      border-bottom: 1px dotted #94a3b8;
      width: 75%;
    }}

    /* Footers */
    .page-footer-container {{
      border-top: 1px solid #e2e8f0;
      padding-top: 2.5px;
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
    <div class="doc-title">COMPTE RENDU DE RÉUNION</div>
    <div class="doc-subtitle">Projet Ecole_AI — Plateforme intelligente de gestion d'un centre de formation basée sur un LLM</div>
    <div class="doc-ref">Projet de Fin d'Études (PFE) • ESI-SBA &amp; Université de Montpellier • Référence : <strong>[ESI-SBA-Ecole-Souhaib]</strong></div>
  </div>

  <table class="meta-table">
    <tr>
      <td class="label">Cadre</td>
      <td class="value">Projet de Fin d'Études (PFE) — ESI-SBA — Année universitaire 2026/2027</td>
    </tr>
    <tr>
      <td class="label">Objet de la réunion</td>
      <td class="value">Revue de conception IHM, architecture Microservices, exigences non fonctionnelles (CIA, SonarQube, Tests), pair-programming IA &amp; calendrier Gantt</td>
    </tr>
    <tr>
      <td class="label">Modalité</td>
      <td class="value">Visioconférence (Zoom)</td>
    </tr>
    <tr>
      <td class="label">Étudiant</td>
      <td class="value"><strong>BELMAKSENE Souhaib</strong> — ESI-SBA • Master 2 — Système d'Information et Web (SIW)</td>
    </tr>
    <tr>
      <td class="label">Encadrant</td>
      <td class="value"><strong>Pr. Abdelhak-Djamel SERIAI</strong> — Professeur des universités • Université de Montpellier</td>
    </tr>
    <tr>
      <td class="label">Date de la réunion</td>
      <td class="value"><strong>20 novembre 2026</strong>, 11h00 (heure d'Algérie, UTC+1)</td>
    </tr>
    <tr>
      <td class="label">Type de réunion</td>
      <td class="value">Cinquième réunion de suivi technique et méthodologique (réunion n°5)</td>
    </tr>
  </table>

  <!-- SECTION 1 -->
  <h2 class="section-h2">1. Objectifs de la réunion</h2>
  <p>
    Cette cinquième séance de travail avec le <strong>Pr. Seriai</strong> a marqué le passage opérationnel de la phase de conception fonctionnelle vers l'<strong>ingénierie logicielle d'implémentation</strong>. Les échanges ont porté sur :
  </p>
  <ul>
    <li>La revue conjointe et la validation du <strong>design des maquettes IHM</strong>.</li>
    <li>L'arbitrage technique majeur : validation de l'architecture logicielle en <strong>Microservices</strong>.</li>
    <li>La formalisation des exigences <strong>non fonctionnelles (Behind the Scene)</strong> : Observabilité, Maintenabilité, Tests automatisés (Unitaires, Système, Selenium), Qualité de code (SonarQube) et Sécurité (Confidentialité, Intégrité, Disponibilité).</li>
    <li>La méthodologie de développement : développement parallèle <strong>Web &amp; Mobile</strong>, localisation monétaire stricte en <strong>Dinars Algériens (DA)</strong>, et capture empirique de l'expérience de <strong>Pair Programming avec assistants IA</strong>.</li>
    <li>L'exigence de <strong>pérennité conceptuelle</strong> garantissant l'indépendance de la conception par rapport aux outils et frameworks d'implémentation.</li>
    <li>La planification immédiate : livraison du <strong>Gantt prévisionnel dimanche 22/11</strong> et réunion de validation <strong>lundi 23/11</strong>.</li>
  </ul>

  <!-- SECTION 2 -->
  <h2 class="section-h2">2. Revue du Design, Architecture Microservices &amp; Pérennité Conceptuelle</h2>

  <h3 class="section-h3">2.1. Revue conjointe du design et des parcours utilisateurs</h3>
  <p>
    L'encadrant a salué la clarté et l'ergonomie des maquettes présentées :
  </p>
  <ul>
    <li><strong>Interface Web Desktop :</strong> Structuration validée en 6 rubriques maîtresses (*Accueil*, *Enseignements*, *Mon apprentissage*, *Ma progression*, *Communications*, *Mon compte*).</li>
    <li><strong>Interface Mobile :</strong> Navigation condensée à 5 destinations prioritaires sur la Bottom Bar (*Accueil*, *Cours*, *Planning*, *IA*, *Plus*).</li>
    <li><strong>Règle ergonomique du catalogue :</strong> Fiches d'unités d'enseignement uniques et mutualisées entre visiteurs et inscrits, avec affichage explicite des statuts payants via cadenas.</li>
  </ul>

  <h3 class="section-h3">2.2. Décision architecturale : Adoption d'une architecture Microservices</h3>
  <p>
    Après analyse comparative, l'architecture en <strong>Microservices</strong> a été formellement adoptée pour les raisons suivantes :
  </p>
  <ul>
    <li><strong>Découplage fort des domaines métier :</strong> Séparation nette entre le service de *Gestion académique/Scolarité*, le service de *Facturation/Caisse/Paiements*, le service de *Planification/EDT*, et le sous-système d'*Intelligence Artificielle*.</li>
    <li><strong>Scalabilité asymétrique des services IA :</strong> Les modules de calcul intensif (LLM local/distant, vectorisation RAG, embeddings) nécessitent des ressources machine distinctes (GPU/mémoire) sans impacter les services transactionnels CRUD.</li>
    <li><strong>Tolérance aux pannes et résilience :</strong> Une indisponibilité temporaire du composant d'IA n'interrompt ni les émargements physiques ni les encaissements de scolarité.</li>
  </ul>

  <h3 class="section-h3">2.3. Primauté et indépendance de la conception logicielle</h3>
  <div class="box-concept">
    <strong>Principe fondamental de pérennité conceptuelle édicté par le Pr. Seriai :</strong><br>
    La conception architecturale et métier doit rester <strong>totalement indépendante des technologies et des outils spécifiques</strong>. Si demain BELMAKSENE Souhaib développe un service avec un framework donné (ex: FastAPI/Django) et qu'un autre membre de l'équipe intervient sur un autre module ou avec un autre outil, <strong>la conception sous-jacente reste strictement identique, unifiée et pérenne</strong>. Les contrats d'API, les modèles de données canoniques et les processus métier constituent le socle immuable du PFE.
  </div>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu de réunion n°5 (20 novembre 2026)</span>
    <span>Page 1 / 3</span>
  </div>

  <!-- ==================== PAGE 2 ==================== -->
  <div class="page-break"></div>

  <div class="page-top-header">
    <span class="left">[ESI-SBA-Ecole-Souhaib] • Compte rendu de réunion n°5</span>
    <span class="right">20 novembre 2026 &bull; Exigences Non Fonctionnelles &amp; Méthode</span>
  </div>

  <!-- SECTION 3 -->
  <h2 class="section-h2">3. Exigences Non Fonctionnelles « Behind the Scene » &amp; Qualité Système</h2>
  <p>
    L'encadrant a insisté sur l'importance cruciale de l'ingénierie « invisible » (<em>Behind the Scene</em>) qui garantit la viabilité industrielle et académique de la plateforme Ecole_AI :
  </p>

  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 24%;">Pilier Non Fonctionnel</th>
        <th style="width: 38%;">Objectifs &amp; Enjeux d'Ingénierie</th>
        <th style="width: 38%;">Outils &amp; Dispositifs Prévus</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Maintenabilité &amp; Qualité de code</strong></td>
        <td>Respect strict des standards Clean Code, détection précoce des odeurs de code (<em>code smells</em>), prévention de la dette technique.</td>
        <td>Intégration continue avec <strong>SonarQube / SonarQube Cloud</strong>. Définition d'un <em>Quality Gate</em> bloquant (couverture &ge; 80%, zéro vulnérabilité critique).</td>
      </tr>
      <tr>
        <td><strong>Tests Unitaires &amp; Système</strong></td>
        <td>Vérification unitaire systématique de chaque fonction et vérification fonctionnelle globale des enchaînements inter-modules.</td>
        <td>Suites de tests unitaires (PyTest / JUnit / Jest). Tests d'intégration d'API REST automatisés avec validation des schémas JSON/OpenAPI.</td>
      </tr>
      <tr>
        <td><strong>Automatisation des tests E2E</strong></td>
        <td>Validation automatisée des parcours utilisateurs critiques (inscription à la carte, constitution de panier, validation administrative).</td>
        <td>Automatisation des scénarios navigateurs de bout en bout avec <strong>Selenium WebDriver</strong> (reproductibilité des tests de régression IHM).</td>
      </tr>
      <tr>
        <td><strong>Sécurité du Système : Triade C-I-A</strong></td>
        <td>
          Protection des données scolaires des mineurs et conformité réglementaire :<br>
          &bull; <strong>Confidentialité :</strong> Chiffrement au repos (AES-256) et en transit (TLS 1.3), tokens JWT sécurisés, RBAC strict.<br>
          &bull; <strong>Intégrité :</strong> Audit trail (journaux immuables) pour notes, présences et caisse. Hashs de contrôle anti-falsification.<br>
          &bull; <strong>Disponibilité :</strong> Résilience microservices, rate-limiting, disjoncteurs (<em>circuit breakers</em>) et fallbacks en cas de panne LLM.
        </td>
        <td>Architecture zéro-trust, gestionnaire de secrets (Vault/Env), sauvegardes automatiques décentralisées et politiques de reprise d'activité.</td>
      </tr>
      <tr>
        <td><strong>Observabilité &amp; Monitoring</strong></td>
        <td>Visibilité totale en temps réel sur la santé des microservices, traçabilité des requêtes distribuées et latence des inférences IA.</td>
        <td>Triptyque de l'observabilité : Logs structurés JSON, métriques système/métier (Prometheus + Grafana), et traçage distribué OpenTelemetry.</td>
      </tr>
    </tbody>
  </table>

  <!-- SECTION 4 -->
  <h2 class="section-h2">4. Méthodologie de Développement &amp; Expérimentation IA (AI4SE)</h2>

  <h3 class="section-h3">4.1. Développement agile et simultané Web &amp; Mobile</h3>
  <p>
    Le développement applicatif s'effectuera <strong>en parallèle pour le Web et le Mobile</strong>. Les API des microservices serviront de contrat unique pour les deux clients, garantissant une synchronisation stricte des fonctionnalités (notamment la gestion du panier, les notifications et le dialogue avec le tuteur IA).
  </p>

  <h3 class="section-h3">4.2. Localisation monétaire stricte en Dinars Algériens (DA)</h3>
  <div class="box-highlight">
    <strong>Directive de conformité terrain :</strong> L'encadrant a expressément demandé de <strong>convertir toute référence monétaire en Dinars Algériens (DA)</strong> dans l'ensemble des modules du système : fiches d'enseignement, forfaits packages, règlements à la séance, factures, et maquettes IHM (remplacement définitif des montants en Euros résiduels).
  </div>

  <h3 class="section-h3">4.3. Protocole empirique de Pair Programming assisté par IA</h3>
  <p>
    Au titre du volet de recherche Master (<strong>AI for Software Engineering — AI4SE</strong>), la phase de développement sera exploitée comme un laboratoire d'expérimentation scientifique :
  </p>
  <ul>
    <li><strong>Pratique du Pair Programming IA :</strong> L'étudiant développera en binôme avec des assistants intelligents de codage (LLM, Copilot, Gemini CLI).</li>
    <li><strong>Capture et télémétrie de l'expérience développeur (DevEx) :</strong> Formalisation d'un journal de bord consignant :
      <ul>
        <li>Les types de tâches déléguées à l'IA (génération de code boilerplate, écriture de tests unitaires, refactoring, détection de bugs).</li>
        <li>Les prompts utilisés et le nombre d'itérations nécessaires pour obtenir un code conforme aux Quality Gates.</li>
        <li>Le taux d'acceptation du code généré sans modification vs après correction humaine.</li>
        <li>L'impact mesuré sur la vélocité et la maintenabilité globale (mesurée par SonarQube).</li>
      </ul>
    </li>
  </ul>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu de réunion n°5 (20 novembre 2026)</span>
    <span>Page 2 / 3</span>
  </div>

  <!-- ==================== PAGE 3 ==================== -->
  <div class="page-break"></div>

  <div class="page-top-header">
    <span class="left">[ESI-SBA-Ecole-Souhaib] • Compte rendu de réunion n°5</span>
    <span class="right">20 novembre 2026 &bull; Planification Gantt, Décisions &amp; Signatures</span>
  </div>

  <!-- SECTION 5 -->
  <h2 class="section-h2">5. Planification Opérationnelle &amp; Prochaines Échéances Immédiates</h2>
  <p>
    Pour encadrer le passage au code, l'encadrant a fixé un calendrier précis à très court terme :
  </p>
  <ul>
    <li><strong>Livraison d'un diagramme de Gantt prévisionnel détaillé (Dimanche 22 novembre 2026) :</strong> L'étudiant doit élaborer et transmettre un planning d'ordonnancement complet ventilant l'ensemble des chantiers de développement (Backends microservices, Frontends Web et Mobile, chaîne de tests et pipelines IA) avec les dépendances, jalons et marges prévisionnelles.</li>
    <li><strong>Réunion de validation et lancement du codage (Lundi 23 novembre 2026) :</strong> Séance dédiée à l'arbitrage du diagramme de Gantt, à la validation des outils de développement et au coup d'envoi officiel du premier cycle de développement agile (Sprint 1).</li>
  </ul>

  <!-- SECTION 6 -->
  <h2 class="section-h2">6. Synthèse des Décisions &amp; Plan d'Action Arrêté</h2>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 8%; text-align: center;">N°</th>
        <th style="width: 52%;">Décision / Livrable Arrêté</th>
        <th style="width: 18%;">Responsable</th>
        <th style="width: 22%;">Échéance</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="text-align: center;"><strong>D01</strong></td>
        <td>Validation de l'architecture logicielle globale en <strong>Microservices</strong></td>
        <td>Encadrant &amp; Étudiant</td>
        <td><span class="badge badge-ok">Validé (20/11)</span></td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>D02</strong></td>
        <td>Harmonisation monétaire intégrale des offres et maquettes en <strong>Dinars (DA)</strong></td>
        <td>Étudiant</td>
        <td>22 novembre 2026</td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>L16</strong></td>
        <td><strong>Diagramme de Gantt prévisionnel détaillé</strong> pour la phase de codage</td>
        <td>Étudiant</td>
        <td><strong>Dimanche 22/11/2026</strong></td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>L17</strong></td>
        <td>Protocole expérimental de capture du Pair Programming assisté par IA (AI4SE)</td>
        <td>Étudiant</td>
        <td>30 novembre 2026</td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>L18</strong></td>
        <td>Configuration de l'environnement de qualité logicielle (SonarQube Cloud &amp; Selenium)</td>
        <td>Étudiant</td>
        <td>05 décembre 2026</td>
      </tr>
    </tbody>
  </table>

  <!-- SECTION 7 -->
  <h2 class="section-h2">7. Prochaine Réunion</h2>
  <table class="table-simple" style="margin-bottom: 5px;">
    <tr>
      <td class="label-cell">Date et heure</td>
      <td><strong>Lundi 23 novembre 2026</strong> (heure à confirmer par échange email)</td>
    </tr>
    <tr>
      <td class="label-cell">Modalité</td>
      <td><strong>Visioconférence (Zoom)</strong></td>
    </tr>
    <tr>
      <td class="label-cell">Ordre du jour</td>
      <td>
        <strong>1.</strong> Examen critique et validation du diagramme de Gantt détaillé transmis dimanche.<br>
        <strong>2.</strong> Validation de l'environnement d'intégration continue (SonarQube Cloud, tests).<br>
        <strong>3.</strong> Lancement officiel du Sprint 1 de développement applicatif (Web &amp; Mobile en parallèle).
      </td>
    </tr>
  </table>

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
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu de réunion n°5 (20 novembre 2026)</span>
    <span>Page 3 / 3</span>
  </div>

</body>
</html>
"""

    html_out = os.path.join(base_dir, "compte_rendu_20_11_2026.html")
    with open(html_out, "w", encoding="utf-8") as f:
        f.write(html_content)

    print(f"HTML successfully generated: {html_out}")

if __name__ == "__main__":
    main()
