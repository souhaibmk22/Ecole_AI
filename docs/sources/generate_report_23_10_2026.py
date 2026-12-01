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
  <title>[ESI-SBA-Ecole-Souhaib] Compte rendu du 23 octobre 2026</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');

    @page {{
      size: A4 portrait;
      margin: 9mm 15mm 9mm 15mm;
    }}

    * {{
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}

    body {{
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 8.2pt;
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
      border-bottom: 2px solid #0f172a;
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
      color: #1e40af;
      margin: 0 0 1.5px 0;
    }}

    .doc-ref {{
      font-size: 7.5pt;
      color: #64748b;
      margin: 0;
    }}

    /* Callout Note */
    .callout-note {{
      background-color: #eff6ff;
      border-left: 3.5px solid #2563eb;
      padding: 3.5px 7px;
      margin: 4px 0 6px 0;
      font-size: 7.8pt;
      color: #1e3a8a;
      border-radius: 0 4px 4px 0;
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
      padding: 2.5px 6px;
      border: 1px solid #e2e8f0;
      vertical-align: top;
    }}

    .meta-table td.label {{
      width: 24%;
      font-weight: 700;
      color: #334155;
      background-color: #f1f5f9;
    }}

    .meta-table td.value {{
      width: 76%;
      color: #0f172a;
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
      padding-left: 5px;
      page-break-after: avoid;
    }}

    h3.section-h3 {{
      font-size: 8.3pt;
      font-weight: 700;
      color: #1e40af;
      margin-top: 5px;
      margin-bottom: 2px;
      page-break-after: avoid;
    }}

    p {{
      margin: 0 0 3.5px 0;
      text-align: justify;
    }}

    ul {{
      margin: 0 0 3.5px 0;
      padding-left: 15px;
    }}

    ol {{
      margin: 0 0 3.5px 0;
      padding-left: 15px;
    }}

    li {{
      margin-bottom: 1.5px;
      text-align: justify;
    }}

    li strong {{
      color: #0f172a;
    }}

    /* Custom Tables */
    .table-simple {{
      width: 100%;
      border-collapse: collapse;
      margin: 3px 0 5px 0;
      font-size: 7.6pt;
      page-break-inside: auto;
    }}

    .table-simple tr {{
      page-break-inside: avoid;
    }}

    .table-simple th,
    .table-simple td {{
      border: 1px solid #cbd5e1;
      padding: 2.8px 5px;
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

    /* Highlight box / rule */
    .box-rule {{
      background-color: #fef2f2;
      border-left: 3.5px solid #dc2626;
      border-radius: 0 4px 4px 0;
      padding: 3.5px 7px;
      margin: 3px 0 5px 0;
      font-size: 7.7pt;
      color: #991b1b;
    }}

    .box-rule strong {{
      color: #7f1d1d;
    }}

    .badge-todo {{
      display: inline-block;
      background-color: #fef3c7;
      color: #92400e;
      border: 1px solid #fde68a;
      padding: 0.5px 4px;
      border-radius: 3px;
      font-size: 7pt;
      font-weight: 600;
      font-style: italic;
    }}

    /* Signatures */
    .signatures-block {{
      margin-top: 8px;
      padding-top: 5px;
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
      font-size: 7pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
      margin-bottom: 2px;
    }}

    .sig-name {{
      font-size: 8.3pt;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 16px;
    }}

    .sig-line {{
      border-bottom: 1px dotted #94a3b8;
      width: 75%;
    }}

    /* Footers */
    .page-footer-container {{
      border-top: 1px solid #e2e8f0;
      padding-top: 3px;
      margin-top: 6px;
      font-size: 7.1pt;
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
    <div class="doc-ref">Projet de Fin d'Études (PFE) • ESI-SBA & Université de Montpellier • Référence : <strong>[ESI-SBA-Ecole-Souhaib]</strong></div>
  </div>

  <div class="callout-note">
    <strong>Version 1 — Partie 1 de la réunion.</strong> Ce document sera complété à l'issue de la seconde partie de la réunion.
  </div>

  <table class="meta-table">
    <tr>
      <td class="label">Cadre</td>
      <td class="value">Projet de Fin d'Études (PFE) — ESI-SBA — Année universitaire 2026/2027</td>
    </tr>
    <tr>
      <td class="label">Objet de la réunion</td>
      <td class="value">Attribution du sujet de recherche Master, orientation de l'étude du contexte algérien et conception de l'offre de formation et du parcours d'inscription</td>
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
      <td class="value"><strong>23 octobre 2026, 11h00</strong> (heure d'Algérie, UTC+1)</td>
    </tr>
    <tr>
      <td class="label">Type de réunion</td>
      <td class="value">Troisième réunion de suivi (réunion n°3) — <strong>première partie</strong></td>
    </tr>
  </table>

  <!-- SECTION 1 -->
  <h2 class="section-h2">1. Objectif de la réunion</h2>
  <p>
    Cette troisième réunion avait pour objectif d'approfondir le cadrage fonctionnel du projet Ecole_AI et de préciser le <strong>contexte algérien</strong> dans lequel la plateforme sera déployée : fonctionnement des centres de formation, types de formations proposées, parcours d'inscription et modes pédagogiques. Elle a également pour objet de poursuivre la consolidation du Product Backlog Général et de traiter le sujet de recherche Master (AI4SE / SE4AI).
  </p>
  <p style="font-style: italic; color: #475569;">
    *La seconde partie de la réunion complétera ce compte rendu.*
  </p>

  <!-- SECTION 2 -->
  <h2 class="section-h2">2. Points abordés (première partie)</h2>

  <h3 class="section-h3">2.1. Étude spécifique du contexte algérien</h3>
  <p>
    Il a été décidé de mener une <strong>étude spécifique sur l'Algérie</strong>, en complément de l'état de l'art mondial déjà réalisé. Cette étude portera sur :
  </p>
  <ul>
    <li><strong>Le fonctionnement des centres de formation en Algérie :</strong> organisation, types d'offres, modes d'inscription, tarification, relations avec les familles.</li>
    <li><strong>Les plateformes numériques existantes</strong> utilisées dans le contexte algérien, en particulier <strong>la plateforme de l'ESI-SBA</strong>.</li>
    <li><strong>Les écoles privées en Algérie :</strong> leur organisation et leurs pratiques de gestion.</li>
  </ul>

  <h3 class="section-h3">2.2. Typologie des formations</h3>
  <p>La plateforme devra prendre en charge plusieurs <strong>types de formations</strong> :</p>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 32%;">Type</th>
        <th style="width: 68%;">Description</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Formation initiale</strong></td>
        <td><span class="badge-todo">[À COMPLÉTER]</span></td>
      </tr>
      <tr>
        <td><strong>Formation continue</strong></td>
        <td><span class="badge-todo">[À COMPLÉTER]</span></td>
      </tr>
      <tr>
        <td><strong>Soutien scolaire</strong></td>
        <td>Renforcement des connaissances scolaires et préparation aux examens</td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">2.3. Soutien à la carte : par unité ou par package</h3>
  <p>
    Un système de <strong>soutien à la carte</strong> a été envisagé. L'apprenant (ou son parent) pourra choisir :
  </p>
  <ul>
    <li><strong>une prestation à l'unité</strong> (par exemple une matière, un chapitre ou un nombre de séances) ;</li>
    <li><strong>un package</strong> regroupant plusieurs prestations (par exemple un <strong>package « Terminale — Mathématiques »</strong>).</li>
  </ul>
  <p>
    Ce modèle nécessite un <strong>catalogue d'offres</strong> configurable (unités, packages, tarifs, durées) relié à la gestion des abonnements et des paiements.
  </p>

  <h3 class="section-h3">2.4. Processus d'inscription en deux étapes</h3>
  <p>Le parcours d'inscription a été précisé comme suit :</p>
  <ol>
    <li><strong>Inscription pédagogique :</strong> choix de la formation, du niveau, de la matière ou du package.</li>
    <li><strong>Inscription administrative :</strong> constitution du dossier, <strong>paiement des frais</strong>, puis <strong>validation</strong> par l'administration.</li>
  </ol>
  <div class="box-rule">
    <strong>Règle de gestion clé :</strong> L'apprenant doit être <strong>validé et autorisé</strong> (inscription administrative complète, <strong>payée et validée</strong>) pour pouvoir <strong>accéder à la classe</strong> et aux séances. Sans validation, l'accès aux groupes et aux ressources est refusé.
  </div>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu du 23 octobre 2026 — Page 1 / 2</span>
  </div>

  <!-- ==================== PAGE 2 ==================== -->
  <div class="page-separator"></div>

  <table class="logos-table" style="margin-bottom: 3px;">
    <tr>
      <td style="text-align: left;">
        <span style="font-size: 7.8pt; font-weight: 700; color: #1e40af;">[ESI-SBA-Ecole-Souhaib] • Compte rendu de réunion n°3 (partie 1)</span>
      </td>
      <td style="text-align: right;">
        <span style="font-size: 7.8pt; color: #64748b;">23 octobre 2026, 11h00</span>
      </td>
    </tr>
  </table>
  <div style="border-bottom: 1.5px solid #0f172a; margin-bottom: 5px;"></div>

  <h3 class="section-h3" style="margin-top: 2px;">2.5. Méthodes pédagogiques : classe inversée</h3>
  <p>
    Il a été demandé que la plateforme <strong>supporte des méthodes pédagogiques innovantes</strong>, notamment la <strong>classe inversée</strong> : l'apprenant consulte les ressources (cours, vidéos, fiches) <strong>avant</strong> la séance, et le temps de présence est consacré aux exercices, aux échanges et à l'accompagnement. D'autres méthodes de même nature pourront être étudiées. <span class="badge-todo">[À COMPLÉTER : liste des méthodes retenues]</span>
  </p>

  <h3 class="section-h3">2.6. Sujet de recherche Master (AI4SE / SE4AI)</h3>
  <p><span class="badge-todo">[À COMPLÉTER — sujet communiqué par l'encadrant lors de la réunion]</span></p>

  <h3 class="section-h3">2.7. Product Backlog Général</h3>
  <p><span class="badge-todo">[À COMPLÉTER — résultat de la comparaison entre la proposition de l'étudiant (backlog v0.1) et celle de l'encadrant]</span></p>

  <!-- SECTION 3 -->
  <h2 class="section-h2">3. Décisions actées (première partie)</h2>
  <ul>
    <li><strong>Étude du contexte algérien :</strong> réaliser une étude spécifique couvrant le fonctionnement des centres de formation, la plateforme de l'ESI-SBA et les écoles privées en Algérie.</li>
    <li><strong>Typologie des formations :</strong> prendre en charge la formation initiale, la formation continue et le soutien scolaire.</li>
    <li><strong>Soutien à la carte :</strong> concevoir un système d'offres à l'unité et par package (exemple : package Terminale — Mathématiques).</li>
    <li><strong>Inscription :</strong> adopter un parcours en deux étapes (pédagogique puis administrative), avec <strong>accès à la classe conditionné</strong> par un paiement effectué et une validation administrative.</li>
    <li><strong>Pédagogie :</strong> intégrer le support de la <strong>classe inversée</strong> et de méthodes similaires.</li>
    <li><span class="badge-todo">[À COMPLÉTER : décisions de la seconde partie]</span></li>
  </ul>

  <!-- SECTION 4 -->
  <h2 class="section-h2">4. Impacts identifiés sur le Product Backlog (v0.1 &rarr; v0.2)</h2>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 38%;">Élément</th>
        <th style="width: 62%;">Impact</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Epic <strong>Admission et inscription</strong> (E02)</td>
        <td>Ajouter inscription pédagogique puis administrative, validation de dossier</td>
      </tr>
      <tr>
        <td>Epic <strong>Gestion financière</strong> (E13)</td>
        <td>Ajouter catalogue d'offres à l'unité et en packages, validation des paiements</td>
      </tr>
      <tr>
        <td><strong>Règle transverse</strong></td>
        <td>Contrôle d'accès : un apprenant non validé ne peut pas accéder à une classe</td>
      </tr>
      <tr>
        <td>Epic <strong>Ressources pédagogiques</strong> (E09) et <strong>Séances</strong> (E07)</td>
        <td>Prévoir un mode « classe inversée » (ressources préalables à la séance, activités en séance)</td>
      </tr>
      <tr>
        <td><strong>Référentiel pédagogique</strong> (E05)</td>
        <td>Intégrer les types de formation (initiale, continue, soutien)</td>
      </tr>
      <tr>
        <td><strong>Contexte local</strong></td>
        <td>Reprendre les règles de gestion spécifiques à l'Algérie à l'issue de l'étude</td>
      </tr>
    </tbody>
  </table>

  <!-- SECTION 5 -->
  <h2 class="section-h2">5. Plan d'action et livrables</h2>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 8%; text-align: center;">N°</th>
        <th style="width: 54%;">Livrable</th>
        <th style="width: 18%;">Responsable</th>
        <th style="width: 20%;">Échéance</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="text-align: center;"><strong>L5</strong></td>
        <td>Étude du fonctionnement des centres de formation en Algérie</td>
        <td>Étudiant</td>
        <td><span class="badge-todo">[À COMPLÉTER]</span></td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>L6</strong></td>
        <td>Étude de la plateforme de l'ESI-SBA et des écoles privées en Algérie</td>
        <td>Étudiant</td>
        <td><span class="badge-todo">[À COMPLÉTER]</span></td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>L7</strong></td>
        <td>Typologie des formations (initiale, continue, soutien) et modèle de soutien à la carte (unité / package)</td>
        <td>Étudiant</td>
        <td><span class="badge-todo">[À COMPLÉTER]</span></td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>L8</strong></td>
        <td>Spécification du parcours d'inscription (pédagogique &rarr; administratif &rarr; paiement &rarr; validation &rarr; accès)</td>
        <td>Étudiant</td>
        <td><span class="badge-todo">[À COMPLÉTER]</span></td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>L9</strong></td>
        <td>Mise à jour du Product Backlog Général (v0.2)</td>
        <td>Étudiant</td>
        <td><span class="badge-todo">[À COMPLÉTER]</span></td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>L10</strong></td>
        <td>Envoi du compte rendu après la réunion et du bilan PDF avant la prochaine séance</td>
        <td>Étudiant</td>
        <td><span class="badge-todo">[À COMPLÉTER]</span></td>
      </tr>
    </tbody>
  </table>
  <p style="margin-top: 1px; margin-bottom: 3px;"><span class="badge-todo">[À COMPLÉTER : livrables de la seconde partie]</span></p>

  <!-- SECTION 6 -->
  <h2 class="section-h2">6. Prochaine réunion</h2>
  <table class="table-simple" style="margin-bottom: 5px;">
    <tr>
      <td class="label-cell">Date et heure</td>
      <td><span class="badge-todo">[À COMPLÉTER]</span></td>
    </tr>
    <tr>
      <td class="label-cell">Modalité</td>
      <td><strong>Visioconférence (Zoom)</strong></td>
    </tr>
    <tr>
      <td class="label-cell">Ordre du jour</td>
      <td><span class="badge-todo">[À COMPLÉTER]</span></td>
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
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu du 23 octobre 2026 — Page 2 / 2</span>
  </div>

</body>
</html>
"""

    html_out = "/Users/mac/Desktop/pfe/compte_rendu_23_10_2026.html"
    with open(html_out, "w", encoding="utf-8") as f:
        f.write(html_content)

    print("HTML created successfully for 23-10-2026.")

if __name__ == "__main__":
    main()
