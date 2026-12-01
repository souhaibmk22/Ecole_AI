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
  <title>[ESI-SBA-Ecole-Souhaib] Compte rendu du 14 octobre 2026</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');

    @page {{
      size: A4 portrait;
      margin: 12mm 17mm 12mm 17mm;
    }}

    * {{
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}

    body {{
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 8.7pt;
      line-height: 1.4;
      color: #1e293b;
      background-color: #ffffff;
      margin: 0;
      padding: 0;
    }}

    /* Logos Header Banner */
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

    .logo-img-esi {{
      height: 40px;
      width: auto;
      object-fit: contain;
    }}

    .logo-img-um {{
      height: 35px;
      width: auto;
      object-fit: contain;
    }}

    /* Header Titles */
    .doc-header {{
      margin-bottom: 10px;
      padding-bottom: 5px;
      border-bottom: 2px solid #0f172a;
    }}

    .doc-title {{
      font-size: 14pt;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 2px 0;
      letter-spacing: -0.02em;
      text-transform: uppercase;
    }}

    .doc-subtitle {{
      font-size: 9.3pt;
      font-weight: 700;
      color: #1e40af;
      margin: 0 0 2px 0;
    }}

    .doc-ref {{
      font-size: 8pt;
      color: #64748b;
      margin: 0;
    }}

    /* Metadata Table */
    .meta-table {{
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10px;
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      font-size: 8.2pt;
    }}

    .meta-table td {{
      padding: 4px 8px;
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
      font-size: 10.2pt;
      font-weight: 800;
      color: #0f172a;
      margin-top: 10px;
      margin-bottom: 4px;
      letter-spacing: -0.01em;
      border-left: 3.5px solid #1d4ed8;
      padding-left: 6px;
      page-break-after: avoid;
    }}

    h3.section-h3 {{
      font-size: 8.9pt;
      font-weight: 700;
      color: #1e40af;
      margin-top: 8px;
      margin-bottom: 3px;
      page-break-after: avoid;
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
      margin-bottom: 2.5px;
      text-align: justify;
    }}

    li strong {{
      color: #0f172a;
    }}

    /* Custom Tables */
    .table-simple {{
      width: 100%;
      border-collapse: collapse;
      margin: 6px 0 8px 0;
      font-size: 8.2pt;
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
      width: 24%;
    }}

    /* Code tags */
    code {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 7.5pt;
      background-color: #f1f5f9;
      color: #0f172a;
      padding: 1px 3.5px;
      border-radius: 3px;
      border: 1px solid #e2e8f0;
    }}

    /* Highlight box */
    .box-highlight {{
      background-color: #eff6ff;
      border-left: 3.5px solid #2563eb;
      border-radius: 4px;
      padding: 6px 9px;
      margin: 5px 0 7px 0;
      font-size: 8.2pt;
    }}

    /* Signatures */
    .signatures-block {{
      margin-top: 14px;
      padding-top: 8px;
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
      font-size: 7.2pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
      margin-bottom: 2px;
    }}

    .sig-name {{
      font-size: 8.5pt;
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
      padding-top: 3px;
      margin-top: 8px;
      font-size: 7.2pt;
      font-style: italic;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }}

    .page-separator {{
      page-break-after: always;
      break-after: page;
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
      <td class="value">Démarrage effectif du projet, cadrage du Product Backlog général, état de l'art métier, diagrammes de cas d'utilisation et orientation du sujet de recherche Master</td>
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
      <td class="value"><strong>14 octobre 2026</strong></td>
    </tr>
    <tr>
      <td class="label">Type de réunion</td>
      <td class="value">Deuxième réunion de suivi — Démarrage effectif et cadrage fonctionnel (réunion n°2)</td>
    </tr>
  </table>

  <!-- SECTION 1 -->
  <h2 class="section-h2">1. Objectif de la réunion</h2>
  <p>
    Cette deuxième réunion avait pour objectif d'officialiser le <strong>démarrage effectif des travaux du PFE</strong> pour le mois d'octobre 2026, de structurer la conception du <strong>Product Backlog général</strong> en s'appuyant sur un état de l'art métier approfondi et une modélisation par <strong>diagrammes de cas d'utilisation (Use Case Diagrams)</strong>, de définir la méthodologie collaborative de consolidation conjointe du backlog entre l'étudiant et l'encadrant, et de planifier l'attribution du sujet de recherche Master dans le domaine <em>AI4SE / SE4AI</em>.
  </p>

  <!-- SECTION 2 -->
  <h2 class="section-h2">2. Points abordés</h2>

  <h3 class="section-h3">2.1. Démarrage effectif du projet et confirmation des outils collaboratifs</h3>
  <p>
    La réunion a acté le lancement opérationnel des travaux du PFE. Les supports collaboratifs mis en place suite à la réunion de cadrage (dépôt GitHub officiel et espace Google Drive partagé pour les documents et bilans) ont été confirmés comme canaux de travail. L'encadrant a réitéré son soutien et ses encouragements pour cette phase de lancement.
  </p>

  <h3 class="section-h3">2.2. État de l'art métier et benchmarking des plateformes de formation</h3>
  <p>
    Pour bâtir une plateforme adaptée aux besoins concrets, les échanges ont souligné l'importance de mener une étude de l'existant :
  </p>
  <ul>
    <li><strong>Benchmarking des centres de formation et LMS :</strong> Analyser les fonctionnalités clés des plateformes de gestion scolaire, centres de perfectionnement et systèmes de soutien en ligne.</li>
    <li><strong>Cartographie des processus métiers :</strong> Gestion complète du cycle de vie des apprenants (inscriptions, niveaux, groupes, présences, suivi pédagogique), des enseignants (affectations, plannings, devoirs), des parents (suivi assiduité et notes) et de la direction (salles, facturation, tableaux de bord).</li>
    <li><strong>Spécificité multi-niveaux :</strong> Adapter les règles de gestion aux réalités d'un établissement couvrant de la maternelle au lycée.</li>
  </ul>

  <h3 class="section-h3">2.3. Diagramme de cas d'utilisation global (Use Case Diagram)</h3>
  <p>
    Afin de formaliser les besoins fonctionnels identifiés dans l'état de l'art, il a été convenu de réaliser une modélisation UML rigoureuse :
  </p>
  <ul>
    <li><strong>Identification des acteurs du système :</strong> <em>Apprenant / Élève</em>, <em>Enseignant</em>, <em>Parent</em>, <em>Administrateur / Responsable pédagogique / Gestionnaire</em>.</li>
    <li><strong>Modélisation des interactions :</strong> Délimiter les cas d'utilisation pour chaque profil, avec spécification des relations (<code>&lt;&lt;include&gt;&gt;</code>, <code>&lt;&lt;extend&gt;&gt;</code>) pour les services standards (Axe 1) et les futurs services intelligents (Axe 2).</li>
  </ul>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu du 14 octobre 2026</span>
    <span>Page 1 / 2</span>
  </div>

  <!-- ==================== PAGE 2 ==================== -->
  <div class="page-separator"></div>

  <h3 class="section-h3">2.4. Démarche collaborative pour le Product Backlog Général</h3>
  <p>
    Une approche itérative et collaborative a été arrêtée pour construire le Product Backlog Général :
  </p>
  <div class="box-highlight">
    <strong>Méthode de consolidation conjointe :</strong>
    <ul style="margin: 3px 0 0 0; padding-left: 15px;">
      <li><strong>Proposition de l'étudiant :</strong> Rédaction d'une proposition complète de Product Backlog fonctionnel (Epics, Features, User Stories) nourrie par l'état de l'art métier, son retour d'expérience freelance et les diagrammes de cas d'utilisation.</li>
      <li><strong>Proposition de l'encadrant :</strong> Élaboration en parallèle d'une structuration et de recommandations par l'encadrant.</li>
      <li><strong>Fusion et validation finale :</strong> Combinaison et alignement des deux propositions lors de la prochaine réunion pour obtenir un <strong>Product Backlog Général complet et validé</strong> servant de référence pour démarrer les développements.</li>
    </ul>
  </div>

  <h3 class="section-h3">2.5. Orientation du sujet de recherche Master : AI4SE et SE4AI</h3>
  <p>
    L'encadrant a annoncé qu'il transmettra officiellement à l'étudiant, lors de la prochaine séance, son <strong>sujet de recherche de Master 2</strong>. Ce travail de recherche portera sur la double thématique de pointe en génie logiciel et intelligence artificielle :
  </p>
  <ul>
    <li><strong>AI for Software Engineering (AI4SE) :</strong> Exploitation des modèles de langage (LLM) et techniques d'IA générative pour assister et automatiser les phases de développement logiciel (génération de code, complétion intelligente, tests automatisés, refactorisation, maintenance).</li>
    <li><strong>Software Engineering for AI (SE4AI) :</strong> Application des méthodes, patterns d'architecture et standards de qualité du génie logiciel pour concevoir des systèmes à base d'IA fiables, modulaires et maintenables (AI Gateway, architectures RAG, robustesse, monitoring et observabilité).</li>
  </ul>
  <p>
    Ce volet recherche permettra de coupler directement la réalisation concrète de la plateforme <em>Ecole_AI</em> avec une contribution scientifique rigoureuse adaptée au niveau Master 2 SIW.
  </p>

  <!-- SECTION 3 -->
  <h2 class="section-h2">3. Décisions actées</h2>
  <ul>
    <li><strong>Lancement officiel du projet :</strong> Démarrage effectif acté pour ce mois d'octobre 2026.</li>
    <li><strong>Élaboration de l'état de l'art métier :</strong> Analyse comparative et identification exhaustive des processus des centres de formation.</li>
    <li><strong>Modélisation par cas d'utilisation :</strong> Réalisation des diagrammes de Use Cases couvrant l'ensemble des acteurs (Apprenant, Enseignant, Parent, Admin).</li>
    <li><strong>Processus de co-construction du Backlog :</strong> Combinaison planifiée entre la proposition de l'étudiant et celle de l'encadrant lors de la prochaine réunion pour finaliser le Backlog Général complet.</li>
    <li><strong>Attribution du sujet de recherche :</strong> Programmation de la présentation du sujet Master <em>AI4SE / SE4AI</em> lors de la prochaine séance.</li>
    <li><strong>Protocole de communication :</strong> Envoi du compte rendu présent après la réunion, et envoi du bilan d'avancement PDF avant la prochaine séance.</li>
  </ul>

  <!-- SECTION 4 -->
  <h2 class="section-h2">4. Plan d'action et livrables immédiats</h2>
  <ul>
    <li><strong>Livrable 1 :</strong> Document de synthèse sur l'<strong>état de l'art métier</strong> des plateformes de centres de formation.</li>
    <li><strong>Livrable 2 :</strong> <strong>Diagrammes de cas d'utilisation (Use Cases)</strong> structurés par profils d'utilisateurs.</li>
    <li><strong>Livrable 3 :</strong> Proposition initiale de <strong>Product Backlog Général</strong> détaillée (Epics, fonctionnalités prioritaires Axe 1).</li>
    <li><strong>Livrable 4 :</strong> Envoi du <strong>bilan d'avancement</strong> au format PDF avant la réunion sous l'objet <code>[ESI-SBA-Ecole-Souhaib] bilan + date</code>.</li>
  </ul>

  <!-- SECTION 5 -->
  <h2 class="section-h2">5. Prochaine réunion</h2>
  <table class="table-simple">
    <tr>
      <td class="label-cell">Date et heure</td>
      <td><strong>Mardi 20 octobre 2026 à 14h00</strong> (heure d'Algérie / UTC+1)</td>
    </tr>
    <tr>
      <td class="label-cell">Modalité</td>
      <td><strong>Visioconférence (Zoom)</strong></td>
    </tr>
    <tr>
      <td class="label-cell">Ordre du jour</td>
      <td>
        <strong>1.</strong> Présentation et attribution officielle du <strong>sujet de recherche Master (AI4SE & SE4AI)</strong>.<br>
        <strong>2.</strong> Revue, combinaison et consolidation conjointe des propositions pour arrêter le <strong>Product Backlog Général complet</strong>.
      </td>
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
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu du 14 octobre 2026</span>
    <span>Page 2 / 2</span>
  </div>

</body>
</html>
"""

    html_out = "/Users/mac/Desktop/pfe/compte_rendu_14_10_2026.html"
    with open(html_out, "w", encoding="utf-8") as f:
        f.write(html_content)

    print("HTML created successfully for 14-10-2026 (exact 2 pages).")

if __name__ == "__main__":
    main()
