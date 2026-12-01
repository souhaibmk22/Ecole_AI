import base64
import os
import subprocess
import re

def get_base64_image(image_path):
    if os.path.exists(image_path):
        with open(image_path, "rb") as f:
            return base64.b64encode(f.read()).decode("utf-8")
    return ""

def build_html():
    esi_b64 = get_base64_image("/Users/mac/Desktop/pfe/assets/logo_esi_sba.png")
    um_b64 = get_base64_image("/Users/mac/Desktop/pfe/assets/logo_univ_montpellier.png")

    html = f"""<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>[ESI-SBA-Ecole-Souhaib] Compte rendu de réunion du 28 novembre 2026</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

    @page {{
      size: A4 portrait;
      margin: 12mm 16mm 12mm 16mm;
    }}

    * {{
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}

    body {{
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 8.5pt;
      line-height: 1.42;
      color: #1f2937;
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
      height: 38px;
      width: auto;
      object-fit: contain;
    }}

    .logo-img-um {{
      height: 33px;
      width: auto;
      object-fit: contain;
    }}

    .doc-header {{
      margin-bottom: 8px;
      padding-bottom: 4px;
      border-bottom: 1.5px solid #111827;
    }}

    .doc-title {{
      font-size: 13pt;
      font-weight: 700;
      color: #111827;
      margin: 0 0 2px 0;
      letter-spacing: -0.01em;
      text-transform: uppercase;
    }}

    .doc-subtitle {{
      font-size: 9pt;
      font-weight: 600;
      color: #1e3a8a;
      margin: 0 0 1px 0;
    }}

    .doc-ref {{
      font-size: 7.8pt;
      color: #4b5563;
      margin: 0;
    }}

    .meta-table {{
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 8px;
      border: 1px solid #d1d5db;
      font-size: 8.2pt;
    }}

    .meta-table td {{
      padding: 3.5px 6px;
      border: 1px solid #d1d5db;
      vertical-align: middle;
    }}

    .meta-table td.label {{
      width: 22%;
      font-weight: 600;
      color: #374151;
      background-color: #f9fafb;
    }}

    .meta-table td.value {{
      width: 78%;
      color: #111827;
    }}

    .page-top-header {{
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 2px;
      margin-bottom: 8px;
      font-size: 7.5pt;
      color: #4b5563;
    }}

    .page-top-header .left {{
      font-weight: 600;
      color: #1e3a8a;
    }}

    h2.section-h2 {{
      font-size: 9.3pt;
      font-weight: 700;
      color: #111827;
      margin-top: 8px;
      margin-bottom: 4px;
      border-bottom: 1px solid #e5e7eb;
      padding-bottom: 2px;
      page-break-after: avoid;
    }}

    p {{
      margin: 0 0 4px 0;
      text-align: justify;
    }}

    ul {{
      margin: 0 0 5px 0;
      padding-left: 16px;
    }}

    li {{
      margin-bottom: 3px;
      text-align: justify;
    }}

    li strong {{
      color: #111827;
    }}

    .table-data {{
      width: 100%;
      border-collapse: collapse;
      margin-top: 4px;
      margin-bottom: 6px;
      font-size: 8pt;
    }}

    .table-data th {{
      background-color: #f3f4f6;
      color: #111827;
      font-weight: 600;
      padding: 4px 6px;
      text-align: left;
      border: 1px solid #d1d5db;
    }}

    .table-data td {{
      padding: 4px 6px;
      border: 1px solid #d1d5db;
      vertical-align: top;
    }}

    .page-break {{
      page-break-before: always;
    }}

    .page-footer-container {{
      border-top: 1px solid #d1d5db;
      padding-top: 3px;
      margin-top: 8px;
      font-size: 7.3pt;
      color: #6b7280;
      display: flex;
      justify-content: space-between;
    }}

    .signatures-block {{
      margin-top: 16px;
      padding-top: 8px;
      border-top: 1px solid #e5e7eb;
    }}

    .signatures-table {{
      width: 100%;
      border-collapse: collapse;
    }}

    .signatures-table td {{
      border: none;
      padding: 0;
      width: 50%;
      vertical-align: top;
    }}

    .sig-label {{
      font-size: 7.5pt;
      font-weight: 600;
      color: #4b5563;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }}

    .sig-name {{
      font-size: 9pt;
      font-weight: 700;
      color: #111827;
      margin: 2px 0 28px 0;
    }}

    .sig-line {{
      width: 75%;
      border-top: 1px dashed #9ca3af;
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
    <div class="doc-title">Compte Rendu de Réunion</div>
    <div class="doc-subtitle">Validation du calendrier prévisionnel, méthodologie des sprints et exigences de test</div>
    <div class="doc-ref">Projet : <strong>Ecole_AI</strong> • Référence : <strong>[ESI-SBA-Ecole-Souhaib]</strong> • Master 2 SIW</div>
  </div>

  <table class="meta-table">
    <tr>
      <td class="label">Date & Heure</td>
      <td class="value">Samedi 28 novembre 2026 — de 10h00 à 11h15</td>
    </tr>
    <tr>
      <td class="label">Lieu / Modalité</td>
      <td class="value">Visioconférence (Zoom)</td>
    </tr>
    <tr>
      <td class="label">Participants</td>
      <td class="value">
        <strong>Pr. Abdelhak-Djamel SERIAI</strong> (Encadrant, Université de Montpellier)<br>
        <strong>BELMAKSENE Souhaib</strong> (Étudiant stagiaire M2 SIW, ESI-SBA)
      </td>
    </tr>
    <tr>
      <td class="label">Objet de la séance</td>
      <td class="value">Revue du diagramme de Gantt prévisionnel, organisation du travail par sprints (Back, Web, Mobile), intégration obligatoire des tests et planification des prochains jalons.</td>
    </tr>
  </table>

  <h2 class="section-h2">1. Calendrier global du projet en 4 phases</h2>
  <p>
    Au cours de cette réunion, nous avons fait le point sur le planning prévisionnel du projet. Nous nous sommes accordés sur une organisation claire découpée en quatre phases successives, avec pour objectif d'achever l'ensemble du socle classique d'ici le début du mois de janvier 2027 :
  </p>

  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 22%;">Phase & Période</th>
        <th style="width: 48%;">Contenu et périmètre des travaux</th>
        <th style="width: 30%;">Organisation technique</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Phase 1</strong><br>23/11/2026 – 10/01/2027<br><em>(7 semaines)</em></td>
        <td>
          <strong>Pôle classique sans IA :</strong><br>
          • Inscriptions pédagogiques et administratives<br>
          • Catalogue des offres à la carte et packages (en Dinars DA)<br>
          • Gestion de la caisse et matrice des 4 statuts d'autorisation<br>
          • Emplois du temps, pointage des présences et espace cours (LMS)
        </td>
        <td>
          Développé par sprints incluant en parallèle :<br>
          • Backend (API REST)<br>
          • Frontend Web<br>
          • Application Mobile
        </td>
      </tr>
      <tr>
        <td><strong>Phase 2</strong><br>11/01/2027 – 28/03/2027<br><em>(11 semaines)</em></td>
        <td>
          <strong>Intégration de l'IA & Sujet de recherche :</strong><br>
          • Module IA : tuteur socratique, diagnostic des lacunes, jumeau numérique d'apprentissage, copilote enseignant et alertes parents<br>
          • Travaux de recherche Master menés en parallèle : personnalisation des LLMs, fine-tuning, RAG sur programmes officiels algériens, federated learning, modèles locaux et agents autonomes
        </td>
        <td>
          Intégration applicative couplée aux expérimentations scientifiques du mémoire
        </td>
      </tr>
      <tr>
        <td><strong>Phase 3</strong><br>29/03/2027 – 09/05/2027<br><em>(6 semaines)</em></td>
        <td>
          <strong>DevSecOps, tests et observabilité :</strong><br>
          • Sécurisation globale du système (chiffrement, gestion des rôles, journal d'audit)<br>
          • Campagnes complètes de tests automatisés (Selenium) et analyse continue du code (SonarQube Cloud)<br>
          • Mise en place de l'observabilité et du monitoring des services
        </td>
        <td>
          Validation de la robustesse, des performances et de la maintenabilité
        </td>
      </tr>
      <tr>
        <td><strong>Phase 4</strong><br>10/05/2027 – 01/06/2027<br><em>(3 à 4 semaines)</em></td>
        <td>
          <strong>Rédaction du mémoire et soutenance :</strong><br>
          • Finalisation de la rédaction du mémoire de Master 2<br>
          • Intégration du retour d'expérience (REX) sur le développement assisté par IA<br>
          • Dépôt du document et préparation de la soutenance (début juin 2027)
        </td>
        <td>
          Finalisation académique et soutenance orale
        </td>
      </tr>
    </tbody>
  </table>

  <h2 class="section-h2">2. Consignes et décisions prises lors de la réunion</h2>
  <p>
    Plusieurs points importants ont été soulevés par l'encadrant concernant notre méthode de travail :
  </p>
  <ul>
    <li>
      <strong>Exigence de tests après chaque sprint :</strong> M. Seriai a insisté sur le fait que le développement doit rester professionnel et rigoureux. Il est impératif que chaque sprint comprenne non seulement le code métier, mais aussi sa suite de tests (tests unitaires, tests d'intégration et premiers tests fonctionnels Selenium). Aucun sprint ne doit être clôturé sans avoir validé ses tests.
    </li>
    <li>
      <strong>Avancement simultané Backend, Web et Mobile :</strong> Les tâches de chaque sprint doivent être découpées de manière à faire progresser ensemble l'API, l'interface Web et l'application Mobile. Cela permet de disposer à chaque fin de cycle d'un module utilisable et testable de bout en bout.
    </li>
  </ul>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu de réunion du 28 novembre 2026</span>
    <span>Page 1 / 2</span>
  </div>

  <!-- ==================== PAGE 2 ==================== -->
  <div class="page-break"></div>

  <div class="page-top-header">
    <span class="left">[ESI-SBA-Ecole-Souhaib] • Compte rendu de réunion du 28/11/2026</span>
    <span class="right">Master 2 SIW — ESI-SBA & Université de Montpellier</span>
  </div>

  <ul>
    <li>
      <strong>Augmentation de la fréquence des réunions :</strong> Pour mieux encadrer la réalisation pratique et suivre la qualité du travail, nous avons décidé de rapprocher les réunions de suivi. Cela permettra de valider pas à pas chaque incrément développé et de corriger rapidement les éventuels écarts.
    </li>
    <li>
      <strong>Suivi continu de la qualité logicielle :</strong> Le projet sera surveillé avec des outils d'analyse de code (SonarQube Cloud) pour maintenir un code propre, bien structuré et sans dette technique.
    </li>
  </ul>

  <h2 class="section-h2">3. Prochaine étape et objectifs de travail</h2>
  <p>
    La prochaine séance d'encadrement a été fixée à une date proche pour faire le point sur le démarrage du premier sprint :
  </p>

  <table class="meta-table" style="margin-bottom: 8px;">
    <tr>
      <td class="label">Date et heure</td>
      <td class="value"><strong>Jeudi 3 décembre 2026 à 16h00</strong></td>
    </tr>
    <tr>
      <td class="label">Modalité</td>
      <td class="value">Visioconférence</td>
    </tr>
    <tr>
      <td class="label">Ordre du jour</td>
      <td class="value"><strong>Présentation de l'avancement du développement (Sprint 1)</strong> : démonstration de la base de l'architecture, de la gestion du catalogue d'offres en Dinars, du début du flux d'inscription et exécution des premiers tests automatisés.</td>
    </tr>
  </table>

  <h2 class="section-h2">4. Travail à préparer pour la réunion de jeudi</h2>
  <p>
    D'ici jeudi à 16h00, le travail portera sur la mise en place du Sprint 1 selon les axes suivants :
  </p>

  <table class="table-data">
    <thead>
      <tr>
        <th style="width: 25%;">Axe de travail</th>
        <th style="width: 45%;">Tâches à réaliser</th>
        <th style="width: 30%;">Élément à présenter en séance</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>1. Socle d'architecture</strong></td>
        <td>Mise en place de la structure des dépôts, configuration de l'API Gateway et préparation des conteneurs de base de données.</td>
        <td>Environnement d'exécution opérationnel et arborescence propre.</td>
      </tr>
      <tr>
        <td><strong>2. Catalogue & Offres</strong></td>
        <td>Développement du modèle de données et des routes API pour gérer les offres à l'unité et les packages tarifés en Dinars (DA).</td>
        <td>Endpoints API fonctionnels et interfaces de consultation.</td>
      </tr>
      <tr>
        <td><strong>3. Parcours d'inscription</strong></td>
        <td>Intégration du panier et prise en compte de la matrice des statuts (distinction entre validation et autorisation d'accès).</td>
        <td>Démonstration du parcours utilisateur sur le Web et sur le Mobile.</td>
      </tr>
      <tr>
        <td><strong>4. Batterie de tests</strong></td>
        <td>Écriture des tests unitaires sur les règles de calcul du panier et mise en place des premiers tests d'intégration.</td>
        <td>Exécution des tests et démonstration de leur bon fonctionnement.</td>
      </tr>
    </tbody>
  </table>

  <!-- SIGNATURES -->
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
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu de réunion du 28 novembre 2026</span>
    <span>Page 2 / 2</span>
  </div>

</body>
</html>
"""
    return html

def main():
    html_content = build_html()
    html_path = "/Users/mac/Desktop/pfe/compte_rendu_28_11_2026.html"
    with open(html_path, "w", encoding="utf-8") as f:
        f.write(html_content)
    print(f"HTML saved to {html_path}")

if __name__ == "__main__":
    main()
