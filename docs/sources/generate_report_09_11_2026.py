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
  <title>[ESI-SBA-Ecole-Souhaib] Compte rendu du 9 novembre 2026</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&display=swap');

    @page {{
      size: A4 portrait;
      margin: 9mm 13mm 9mm 13mm;
    }}

    * {{
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}

    body {{
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 7.8pt;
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
      font-size: 7.6pt;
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
      font-size: 7.4pt;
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
      font-size: 8.9pt;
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
      font-size: 8.1pt;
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
      font-size: 7.3pt;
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
      font-size: 6.6pt;
      font-weight: 700;
      line-height: 1.2;
      text-transform: uppercase;
      white-space: nowrap;
    }}

    .badge-ok {{ background-color: #dcfce7; color: #166534; border: 1px solid #86efac; }}
    .badge-warn {{ background-color: #fef3c7; color: #92400e; border: 1px solid #fde68a; }}
    .badge-err {{ background-color: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }}
    .badge-blue {{ background-color: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }}
    .badge-purple {{ background-color: #f3e8ff; color: #6b21a8; border: 1px solid #d8b4fe; }}

    /* Highlight box / rule */
    .box-rule {{
      background-color: #fef2f2;
      border-left: 3px solid #dc2626;
      border-radius: 0 3px 3px 0;
      padding: 3px 6px;
      margin: 2.5px 0 4px 0;
      font-size: 7.4pt;
      color: #991b1b;
      page-break-inside: avoid;
    }}

    .box-highlight {{
      background-color: #eff6ff;
      border-left: 3px solid #2563eb;
      border-radius: 0 3px 3px 0;
      padding: 3px 6px;
      margin: 2.5px 0 4px 0;
      font-size: 7.4pt;
      color: #1e3a8a;
      page-break-inside: avoid;
    }}

    /* Grid cards */
    .cards-grid-4 {{
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 4px;
      margin: 3px 0 5px 0;
      page-break-inside: avoid;
    }}

    .card-item {{
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 3.5px;
      padding: 3.5px 5px;
      font-size: 7.1pt;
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
      font-size: 7pt;
      background-color: #f1f5f9;
      color: #0f172a;
      padding: 0.5px 2.5px;
      border-radius: 2px;
      border: 1px solid #e2e8f0;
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
      border: none;
      width: 50%;
      vertical-align: top;
      padding: 0 8px;
    }}

    .sig-label {{
      font-size: 6.8pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
      margin-bottom: 2px;
    }}

    .sig-name {{
      font-size: 8.1pt;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 14px;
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
      font-size: 6.8pt;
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
      <td class="value">Modélisation fine des inscriptions à la carte &amp; autorisations, cartographie des services par acteur, écosystème IA agentique, architecture IHM Web/Mobile et feuille de route agile</td>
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
      <td class="value"><strong>9 novembre 2026</strong>, 11h00 (heure d'Algérie, UTC+1)</td>
    </tr>
    <tr>
      <td class="label">Type de réunion</td>
      <td class="value">Quatrième réunion de suivi (réunion n°4)</td>
    </tr>
  </table>

  <!-- SECTION 1 -->
  <h2 class="section-h2">1. Objectifs de la réunion</h2>
  <p>
    Cette quatrième réunion de travail avec le <strong>Pr. Seriai</strong> a permis d'arrêter les spécifications fonctionnelles, architecturales et ergonomiques détaillées du projet <strong>Ecole_AI</strong>. Faisant suite aux livrables de cadrage algérien (L5 à L9), la séance a permis de :
  </p>
  <ul>
    <li>Formaliser avec rigueur le modèle d'<strong>inscription à la carte</strong> et expliciter la dissociation entre <strong>validation administrative/financière</strong> et <strong>autorisation d'accès</strong>.</li>
    <li>Définir la cartographie complète des <strong>8 acteurs</strong> du système (7 profils humains et l'Agent IA) et la matrice exhaustive de leurs services.</li>
    <li>Structurer l'<strong>écosystème d'IA agentique</strong> en spécifiant 30 micro-services spécialisés et 4 agents transversaux à haute valeur ajoutée.</li>
    <li>Arrêter l'architecture ergonomique des interfaces <strong>Web Desktop (6 rubriques)</strong> et <strong>Mobile (5 onglets)</strong>.</li>
    <li>Adopter la feuille de route prévisionnelle du PFE découpée en <strong>4 étapes majeures</strong> de novembre 2026 à la soutenance de juin 2027.</li>
  </ul>

  <!-- SECTION 2 -->
  <h2 class="section-h2">2. Inscription à la Carte, Gestion des Statuts &amp; Matrice d'Autorisation</h2>

  <h3 class="section-h3">2.1. Triptyque fondamental : Inscription pédagogique, administrative &amp; Paiement</h3>
  <p>
    L'encadrant a souligné la nécessité d'une stricte imperméabilité entre trois dimensions pour sécuriser la gestion du centre :
  </p>
  <ul>
    <li><strong>Inscription pédagogique :</strong> Choix des unités d'enseignement (UE) ou packages, composition du panier d'apprentissage adapté au niveau.</li>
    <li><strong>Inscription administrative :</strong> Dépôt des pièces d'identité, justificatifs de scolarité, contacts d'urgence et validation légale du dossier.</li>
    <li><strong>Gestion de paiement :</strong> Règlement par CB en ligne ou au guichet physique (espèces/chèque/virement) avec gestion des échéanciers et délais de grâce.</li>
  </ul>

  <h3 class="section-h3">2.2. Validation par unité &amp; Matrice combinatoire des 4 statuts d'autorisation</h3>
  <p>
    La plateforme gère les inscriptions avec une granularité <strong>par unité d'enseignement (UE)</strong>. La <strong>notion d'autorisation d'accès</strong> est placée sous la responsabilité exclusive du <strong>responsable administratif</strong>, conduisant à une matrice combinatoire à 4 états :
  </p>

  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 26%;">Statut Combiné</th>
        <th style="width: 44%;">Signification Métier &amp; Cas Réel</th>
        <th style="width: 30%;">Impact Système &amp; Accès EDT / Cours</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Validé et Autorisé</strong></td>
        <td>Dossier complet et paiement perçu. Cas nominal standard.</td>
        <td><span class="badge badge-ok">Accès total autorisé</span> (EDT, salle physique, supports, IA).</td>
      </tr>
      <tr>
        <td><strong>Validé mais Non autorisé</strong></td>
        <td>Paiement validé mais suspension administrative (litige, pièce manquante, sanction).</td>
        <td><span class="badge badge-err">Accès suspendu</span> (émargement refusé, cours verrouillés).</td>
      </tr>
      <tr>
        <td><strong>Non validé mais Autorisé</strong></td>
        <td><strong>Dérogation administrative temporaire :</strong> paiement ou dossier en cours, tolérance accordée par l'administration (délai de grâce, cas social).</td>
        <td><span class="badge badge-warn">Accès provisoire déverrouillé</span> (présence autorisée pour la séance).</td>
      </tr>
      <tr>
        <td><strong>Non validé et Non autorisé</strong></td>
        <td>État par défaut : panier validé mais aucun paiement ni dérogation administrative.</td>
        <td><span class="badge badge-err">Accès strictement refusé</span> (aucun droit sur l'unité).</td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">2.3. Temporalité, granularité du catalogue et BI de réussite</h3>
  <ul>
    <li><strong>Granularité temporelle :</strong> Inscription à l'<em>Année</em>, au <em>Semestre</em>, au <em>Trimestre</em>, au <em>Mois</em>, à la <em>Semaine</em>, à la <em>Journée</em> ou à la <em>Séance unitaire</em>.</li>
    <li><strong>Structure des offres :</strong> <em>Packages niveau</em> (ex: Terminale Maths), <em>Packages ciblés</em> (ex: Maths + Physique), <em>Cours à l'unité</em> (Cours, TD, TP, Atelier, Examen blanc) et <em>Cumul</em> (Package standard + cours X optionnel).</li>
    <li><strong>Fiche détaillée d'UE :</strong> Affiche impérativement : <strong>Qui ?</strong> (Enseignant/intervenant), <strong>Quand ?</strong> (Créneau EDT), <strong>Pour qui ?</strong> (Niveau/filière), <strong>Où ?</strong> (Salle physique/distanciel) et <strong>Tarif</strong>.</li>
    <li><strong>Vues transversales :</strong> Catalogue consultable par <em>Niveau</em>, par <em>Enseignant</em>, ou par <em>Plage horaire/Unité de temps</em>.</li>
    <li><strong>Business Intelligence (BI) de réussite :</strong> Suivi statistique individuel corrélant l'assiduité, les modules suivis et les notes obtenues.</li>
  </ul>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu de réunion n°4 (9 novembre 2026)</span>
    <span>Page 1 / 5</span>
  </div>

  <!-- ==================== PAGE 2 ==================== -->
  <div class="page-break"></div>

  <div class="page-top-header">
    <span class="left">[ESI-SBA-Ecole-Souhaib] • Compte rendu de réunion n°4</span>
    <span class="right">9 novembre 2026 &bull; Cartographie des 8 Acteurs &amp; Services</span>
  </div>

  <h2 class="section-h2">3. Cartographie des 8 Acteurs &amp; Matrice Détaillée des Services</h2>
  <p>
    La plateforme structure les interactions autour de <strong>7 profils d'utilisateurs humains</strong> et d'un <strong>Agent d'Intelligence Artificielle transverse</strong> :
  </p>

  <div class="cards-grid-4">
    <div class="card-item">
      <div class="card-item-title"><span>👨‍🎓</span> <strong>1. Élève</strong></div>
      Apprenant suivant des cours à la carte, accédant aux ressources et à l'IA.
    </div>
    <div class="card-item">
      <div class="card-item-title"><span>👨‍👩‍👧</span> <strong>2. Parent</strong></div>
      Responsable légal gérant inscriptions, paiements et suivi de ses enfants.
    </div>
    <div class="card-item">
      <div class="card-item-title"><span>👨‍🏫</span> <strong>3. Enseignant</strong></div>
      Formateur dispensant les cours, déposant les cours et évaluant les élèves.
    </div>
    <div class="card-item">
      <div class="card-item-title"><span>🏢</span> <strong>4. Gestionnaire</strong></div>
      Agent administratif gérant catalogue, caisse, contrats et autorisations.
    </div>
    <div class="card-item">
      <div class="card-item-title"><span>📋</span> <strong>5. Vie Scolaire</strong></div>
      Agent gérant l'émargement, assiduité, discipline et flux d'élèves.
    </div>
    <div class="card-item">
      <div class="card-item-title"><span>📊</span> <strong>6. Direction</strong></div>
      Pilotage stratégique, BI financière, occupation des salles et gouvernance.
    </div>
    <div class="card-item">
      <div class="card-item-title"><span>🌐</span> <strong>7. Anonyme</strong></div>
      Visiteur grand public consultant vitrine, locaux, offres et contacts.
    </div>
    <div class="card-item" style="border-color: #9333ea; background: #faf5ff;">
      <div class="card-item-title" style="color: #6b21a8;"><span>🤖</span> <strong>8. Agent IA</strong></div>
      Orchestrateur intelligent : tuteur, diagnostic lacunes et jumeau numérique.
    </div>
  </div>

  <h3 class="section-h3">3.1. Spécification détaillée des services par profil d'acteur</h3>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 17%;">Profil</th>
        <th style="width: 83%;">Fonctionnalités détaillées et règles de gestion associées</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Élève / Apprenti</strong></td>
        <td>
          <ul>
            <li><strong>Inscription &amp; Connexion :</strong> Le formulaire de création de compte public est développé mais sera <strong>masqué en v1</strong> (inscription effectuée par l'administration). Le système génère automatiquement un identifiant unique (pseudo <code>nom.prenomX</code>).</li>
            <li><strong>Profil en lecture seule :</strong> Nom, prénom et date de naissance sont non modifiables par l'élève (seul un agent administratif peut les corriger).</li>
            <li><strong>Catalogue &amp; Panier :</strong> Fiches d'UE détaillées classées par catégories (Cours, Cours+TD, TD, TP, Atelier, Stages intensifs, Examens blancs). Sélection à la carte et panier avec proposition de ressources supplémentaires.</li>
            <li><strong>Paiement bimodal :</strong> Règlement par CB en ligne ou physique à l'école (délai de grâce et RDV guichet). Notifications de synthèse et rappels.</li>
            <li><strong>Ressources avec cadenas :</strong> Distinction <em>Ressources de base</em> (incluses) vs <em>Ressources supplémentaires payantes</em> (visibles avec un cadenas, non cliquables sans option payée). Formats : cours PDF/vidéo, exercices corrigés, QCM, devoirs.</li>
            <li><strong>Suivi &amp; IA :</strong> Consultation EDT dynamique, bilans/recommandations enseignants et IA, assistant IA socratique, QCM adaptatif d'évaluation des lacunes.</li>
            <li><strong>Demande de cours particulier :</strong> Formulaire structuré (matière, objectif, créneau, descriptif, enseignant souhaité, volume horaire).</li>
            <li><strong>Messagerie &amp; Finances :</strong> Évaluation des cours/profs, messagerie interne avec prise de RDV administratif. Consultation de l'état financier conditionnée à l'accord parental si rattaché.</li>
          </ul>
        </td>
      </tr>
      <tr>
        <td><strong>Parent</strong></td>
        <td>
          <ul>
            <li><strong>Gestion multi-enfants :</strong> Espace centralisé permettant de gérer plusieurs profils enfants sous un compte parent unique.</li>
            <li><strong>Inscriptions &amp; Paiement :</strong> Consultation du catalogue, sélection des cours pour chaque enfant, panier et règlement consolidé.</li>
            <li><strong>Suivi pédagogique :</strong> Emplois du temps en direct, ressources, assiduité, notes, bilans enseignants et recommandations IA de chaque enfant.</li>
            <li><strong>Cours particuliers :</strong> Demande de cours particuliers ciblés pour l'un de ses enfants.</li>
            <li><strong>État financier familial :</strong> Synthèse des paiements effectués, en attente, réductions fratrie obtenues et édition de factures acquittées.</li>
            <li><strong>Communications :</strong> Messagerie avec l'école et prise de rendez-vous administratif/pédagogique.</li>
          </ul>
        </td>
      </tr>
      <tr>
        <td><strong>Enseignant</strong></td>
        <td>
          <ul>
            <li><strong>Planning &amp; Disponibilités :</strong> Consultation EDT en temps réel et saisie des créneaux de disponibilité (cours collectifs et particuliers).</li>
            <li><strong>Pédagogie :</strong> Dépôt de ressources (base vs supplémentaire payante), évaluation des élèves et saisie des bilans de compétences.</li>
            <li><strong>Distanciel :</strong> Animation de séances virtuelles programmées directement depuis la plateforme.</li>
            <li><strong>Gestion de vacation :</strong> Suivi des rémunérations/heures, déclaration urgente d'absence/retard, consultation des avis élèves, messagerie.</li>
          </ul>
        </td>
      </tr>
      <tr>
        <td><strong>Agent administratif (Gestionnaire)</strong></td>
        <td>
          <ul>
            <li><strong>Catalogue &amp; Inscriptions :</strong> Paramétrage complet des offres (unités, packages, tarifs), enregistrement et validation des dossiers élèves et parents.</li>
            <li><strong>Caisse &amp; Encaissements :</strong> Gestion des paiements (espèces, chèques, virements CCP/BaridiMob), reçus numériques et suivi des échéanciers.</li>
            <li><strong>Autorisations d'accès :</strong> Attribution souveraine des statuts d'accès aux unités (gestion des dérogations temporaires et suspensions).</li>
            <li><strong>Enseignants &amp; Logistique :</strong> Gestion des enseignants (profils, contrats, paie, plannings), constitution des classes et affectation des salles.</li>
          </ul>
        </td>
      </tr>
      <tr>
        <td><strong>Agent vie scolaire</strong></td>
        <td>
          <ul>
            <li><strong>Émargement &amp; Présences :</strong> Émargement numérique en début de séance physique, saisie des absences/retards avec notification parents.</li>
            <li><strong>Discipline &amp; Départs :</strong> Gestion des billets de rentrée en classe et sécurisation des départs d'élèves mineurs.</li>
          </ul>
        </td>
      </tr>
      <tr>
        <td><strong>Direction</strong></td>
        <td>
          <ul>
            <li><strong>Supervision &amp; BI :</strong> Accès total aux fonctions du gestionnaire administratif + tableaux de bord stratégiques de Business Intelligence.</li>
            <li><strong>Indicateurs clés :</strong> Bilan financier consolidé (école, parents, élèves, enseignants), évolution des inscrits, taux d'occupation des salles, suivi des ressources.</li>
          </ul>
        </td>
      </tr>
      <tr>
        <td><strong>Visiteur Anonyme</strong></td>
        <td>
          <ul>
            <li><strong>Vitrine institutionnelle :</strong> Découverte des locaux, équipements, enseignants, engagements pédagogiques et catalogue public avec tarifs.</li>
            <li><strong>Prise de contact :</strong> Formulaire de contact, lien WhatsApp direct et module de candidature pour postuler comme enseignant.</li>
          </ul>
        </td>
      </tr>
    </tbody>
  </table>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu de réunion n°4 (9 novembre 2026)</span>
    <span>Page 2 / 5</span>
  </div>

  <!-- ==================== PAGE 3 ==================== -->
  <div class="page-break"></div>

  <div class="page-top-header">
    <span class="left">[ESI-SBA-Ecole-Souhaib] • Compte rendu de réunion n°4</span>
    <span class="right">9 novembre 2026 &bull; Écosystème des Services d'Intelligence Artificielle</span>
  </div>

  <h2 class="section-h2">4. Écosystème des Services d'Intelligence Artificielle &amp; Architecture Agentique</h2>
  <p>
    L'encadrant a réaffirmé la thèse centrale d'Ecole_AI : <strong>l'IA ne doit pas être un simple chatbot conversationnel</strong>, mais un véritable moteur d'orchestration pédagogique et de personnalisation continue au service de l'élève, du parent et de l'enseignant.
  </p>

  <h3 class="section-h3">4.1. Catalogue des services IA spécialisés par acteur (30 services)</h3>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 14%;">Cible</th>
        <th style="width: 12%;">Réf.</th>
        <th style="width: 26%;">Intitulé du service IA</th>
        <th style="width: 48%;">Description fonctionnelle &amp; Valeur ajoutée</th>
      </tr>
    </thead>
    <tbody>
      <!-- ELEVES -->
      <tr>
        <td rowspan="6"><strong>Services Élèves</strong><br><span style="font-size: 6.8pt; color: #64748b;">(Apprentissage &amp; remédiation)</span></td>
        <td><code>IA-E01</code></td>
        <td>Tuteur pédagogique intelligent</td>
        <td>Dialogue socratique guidé pas à pas sans donner la solution brute (Service Payant/Premium).</td>
      </tr>
      <tr>
        <td><code>IA-E02</code></td>
        <td>Diagnostic des lacunes</td>
        <td>Tests adaptatifs analysant les erreurs et identifiant les notions non maîtrisées et leurs prérequis.</td>
      </tr>
      <tr>
        <td><code>IA-E03</code></td>
        <td>Parcours personnalisé</td>
        <td>Recommandation dynamique d'activités selon les progrès et le rythme individuel constaté.</td>
      </tr>
      <tr>
        <td><code>IA-E04/E05</code></td>
        <td>Générateur &amp; Correcteur</td>
        <td>Génération d'exercices par difficulté et correction détaillée expliquant les causes d'erreurs.</td>
      </tr>
      <tr>
        <td><code>IA-E06/E07</code></td>
        <td>Assistant révision &amp; Examens</td>
        <td>Fiches, flashcards (répétition espacée) et entraînement ciblé aux examens officiels (BEM/Bac).</td>
      </tr>
      <tr>
        <td><code>IA-E08/E12</code></td>
        <td>Coach &amp; Détection difficultés</td>
        <td>Planification, motivation et détection précoce des blocages chroniques sur des prérequis.</td>
      </tr>

      <!-- PARENTS -->
      <tr>
        <td rowspan="4"><strong>Services Parents</strong><br><span style="font-size: 6.8pt; color: #64748b;">(Compréhension &amp; Suivi)</span></td>
        <td><code>IA-P01</code></td>
        <td>Conseiller pédagogique familial</td>
        <td>Dialogue d'aide à la compréhension de la scolarité et des besoins réels de l'enfant.</td>
      </tr>
      <tr>
        <td><code>IA-P02</code></td>
        <td>Bilan scolaire intelligent</td>
        <td>Synthèse claire des acquis, lacunes et progressions en langage simple sans jargon technique.</td>
      </tr>
      <tr>
        <td><code>IA-P03/P04</code></td>
        <td>Alertes &amp; Recommandations</td>
        <td>Signalement prédictif de stagnation/décrochage et recommandation d'offres de soutien adaptées.</td>
      </tr>
      <tr>
        <td><code>IA-P05/P07</code></td>
        <td>Coach parental &amp; Prépa RDV</td>
        <td>Conseils pour accompagner les devoirs et préparation de synthèses de questions pour l'école.</td>
      </tr>

      <!-- ENSEIGNANTS -->
      <tr>
        <td rowspan="4"><strong>Services Enseignants</strong><br><span style="font-size: 6.8pt; color: #64748b;">(Productivité &amp; Différenciation)</span></td>
        <td><code>IA-T01/T02</code></td>
        <td>Copilote &amp; Diagnostic de classe</td>
        <td>Aide à la préparation de cours/supports et identification des difficultés communes d'une classe.</td>
      </tr>
      <tr>
        <td><code>IA-T03/T04</code></td>
        <td>Générateur &amp; Assistant correction</td>
        <td>Création automatisée de contrôles/variantes et propositions de barèmes et commentaires.</td>
      </tr>
      <tr>
        <td><code>IA-T05/T06</code></td>
        <td>Différenciation &amp; Remédiation</td>
        <td>Adaptation d'un contenu à 3 profils d'élèves et proposition d'activités ciblées selon erreurs.</td>
      </tr>
      <tr>
        <td><code>IA-T07/T10</code></td>
        <td>Analyse progression &amp; Planning</td>
        <td>Suivi continu des compétences et organisation des séances selon les besoins prioritaires.</td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">4.2. Les quatre piliers de l'Architecture Agentique Transversale</h3>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 13%;">Réf.</th>
        <th style="width: 27%;">Pilier Agentique</th>
        <th style="width: 60%;">Rôle architectural &amp; Flux de données dans Ecole_AI</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>IA-X01</code></td>
        <td><strong>Jumeau Pédagogique Numérique</strong><br><em>(Digital Learning Twin)</em></td>
        <td>Modèle évolutif représentant l'état réel des compétences, prérequis maîtrisés, lacunes et style d'apprentissage de chaque élève. Il est actualisé en continu après chaque évaluation.</td>
      </tr>
      <tr>
        <td><code>IA-X02</code></td>
        <td><strong>Moteur de Recommandation</strong><br><em>(Pédagogique &amp; Commercial)</em></td>
        <td>Connecté directement au catalogue des offres et au panier d'inscription : propose à l'élève et au parent les cours, ateliers ou stages intensifs les plus pertinents selon le diagnostic.</td>
      </tr>
      <tr>
        <td><code>IA-X03</code></td>
        <td><strong>Constitution Intelligente des Groupes</strong></td>
        <td>Algorithme de regroupement optimisant la formation des classes selon les niveaux, lacunes communes identifiées par le jumeau numérique et disponibilités horaires.</td>
      </tr>
      <tr>
        <td><code>IA-X04</code></td>
        <td><strong>Agent de Coordination Pédagogique</strong></td>
        <td>Orchestrateur de la boucle continue d'apprentissage : <code>Diagnostic (IA-E02) &rarr; Recommandation (IA-X02) &rarr; Inscription &rarr; Apprentissage supervisé &rarr; Évaluation &rarr; Actualisation du Jumeau (IA-X01)</code>.</td>
      </tr>
    </tbody>
  </table>

  <div class="box-highlight">
    <strong>Exemple concret d'intelligence pédagogique validé lors de la réunion :</strong> Un élève de 4e échoue à des exercices sur les équations. Le système découvre qu'il maîtrise mal les opérations sur les nombres relatifs (prérequis). Plutôt que de lui proposer davantage d'équations, le système recommande une courte séquence de remédiation sur les nombres relatifs, puis réévalue sa maîtrise avant de reprendre les équations.
  </div>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu de réunion n°4 (9 novembre 2026)</span>
    <span>Page 3 / 5</span>
  </div>

  <!-- ==================== PAGE 4 ==================== -->
  <div class="page-break"></div>

  <div class="page-top-header">
    <span class="left">[ESI-SBA-Ecole-Souhaib] • Compte rendu de réunion n°4</span>
    <span class="right">9 novembre 2026 &bull; Architecture IHM &amp; Recherche Master</span>
  </div>

  <!-- SECTION 5 -->
  <h2 class="section-h2">5. Conception Ergonomique &amp; Architecture des Interfaces IHM (Web &amp; Mobile)</h2>

  <h3 class="section-h3">5.1. Structuration en 2 interfaces complémentaires</h3>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 25%;">Environnement</th>
        <th style="width: 25%;">Cible &amp; Accès</th>
        <th style="width: 50%;">Objectif &amp; Contenu principal</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Interface 1 — Grand public</strong></td>
        <td>Visiteur anonyme (sans login)</td>
        <td><em>Découvrir, comprendre, choisir :</em> Présentation de l'école, locaux, équipements, enseignants, catalogue d'offres et formulaires de contact.</td>
      </tr>
      <tr>
        <td><strong>Interface 2 — Espace connecté</strong></td>
        <td>Élève, Parent, Enseignant, etc.</td>
        <td><em>Apprendre, progresser, gérer :</em> Emploi du temps, cours suivis, ressources, paiements, suivi pédagogique, messagerie et assistant IA.</td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">5.2. Architecture de navigation Web Desktop (6 rubriques maîtresses)</h3>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 25%;">Rubrique principale</th>
        <th style="width: 75%;">Services et modules fonctionnels regroupés</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>1. Accueil</strong></td>
        <td>Tableau de bord de synthèse, prochains cours, rappels, notifications urgentes, recommandations personnalisées.</td>
      </tr>
      <tr>
        <td><strong>2. Enseignements</strong></td>
        <td>Catalogue des cours, panier, inscriptions à la carte, paiements, demandes de cours particuliers, historique des cours.</td>
      </tr>
      <tr>
        <td><strong>3. Mon apprentissage</strong></td>
        <td>Emploi du temps interactif, ressources pédagogiques (base vs supplémentaire), devoirs à rendre, quiz d'évaluation.</td>
      </tr>
      <tr>
        <td><strong>4. Ma progression</strong></td>
        <td>Résultats des évaluations, bilans de compétences, cartographie des lacunes, recommandations IA et Assistant IA.</td>
      </tr>
      <tr>
        <td><strong>5. Communications</strong></td>
        <td>Messagerie interne avec enseignants et école, prise de RDV administratif, événements, évaluations et observations.</td>
      </tr>
      <tr>
        <td><strong>6. Mon compte</strong></td>
        <td>Profil personnel (champs officiels verrouillés), sécurité mot de passe, état financier (si autorisé), préférences notifications.</td>
      </tr>
    </tbody>
  </table>

  <h3 class="section-h3">5.3. Ergonomie Mobile Élève (5 destinations prioritaires sur la Bottom Bar)</h3>
  <p>
    Sur mobile, pour garantir une lisibilité optimale, seules 5 destinations apparaissent de manière permanente :
  </p>
  <div style="display: flex; gap: 5px; justify-content: space-between; margin: 3px 0 5px 0;">
    <div style="flex: 1; text-align: center; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 3px; padding: 3px;">
      <strong style="color: #1d4ed8;">🏠 Accueil</strong><br><span style="font-size: 6.6pt; color: #64748b;">Dashboard</span>
    </div>
    <div style="flex: 1; text-align: center; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 3px; padding: 3px;">
      <strong style="color: #1d4ed8;">📚 Cours</strong><br><span style="font-size: 6.6pt; color: #64748b;">Catalogue/Panier</span>
    </div>
    <div style="flex: 1; text-align: center; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 3px; padding: 3px;">
      <strong style="color: #1d4ed8;">📅 Planning</strong><br><span style="font-size: 6.6pt; color: #64748b;">EDT &amp; Séances</span>
    </div>
    <div style="flex: 1; text-align: center; background: #faf5ff; border: 1px solid #7c3aed; border-radius: 3px; padding: 3px;">
      <strong style="color: #7c3aed;">🤖 IA</strong><br><span style="font-size: 6.6pt; color: #64748b;">Tuteur &amp; Bilans</span>
    </div>
    <div style="flex: 1; text-align: center; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 3px; padding: 3px;">
      <strong style="color: #1d4ed8;">⚙️ Plus</strong><br><span style="font-size: 6.6pt; color: #64748b;">Compte/Messages</span>
    </div>
  </div>

  <h3 class="section-h3">5.4. Décisions ergonomiques et fonctionnelles clés validées</h3>
  <ul>
    <li><strong>Catalogue unique :</strong> Une seule base de fiches d'enseignement partagée entre le public et les élèves connectés (seules les actions diffèrent).</li>
    <li><strong>Création de compte masquée en v1 :</strong> Formulaire développé mais non exposé au grand public, l'école créant administrativement les comptes.</li>
    <li><strong>Visualisation des options payantes :</strong> Les ressources supplémentaires payantes s'affichent avec un cadenas et leur prix sans donner accès au contenu.</li>
    <li><strong>Verrouillage de sécurité du profil :</strong> Nom, prénom et date de naissance sont immuables pour l'apprenant (seule l'administration peut corriger).</li>
    <li><strong>Notifications centralisées :</strong> Gestion fine des canaux (notifications in-app, e-mails, SMS/rappels téléphoniques).</li>
  </ul>

  <!-- SECTION 6 -->
  <h2 class="section-h2">6. Cadrage du Sujet de Recherche Master (AI4SE &amp; SE4AI)</h2>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 25%;">Axe scientifique</th>
        <th style="width: 75%;">Thématiques de recherche &amp; Application concrète dans Ecole_AI</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>AI for SE (AI4SE)</strong></td>
        <td>
          L'IA au service du génie logiciel : <code>AI4Testing</code> (génération automatique de scénarios BDD Gherkin et tests de régression à partir des Epics), <code>AI4Coding</code> (génération modulaire d'API) et <code>AI4Quality</code> (vérification formelle de cohérence des spécifications).
        </td>
      </tr>
      <tr>
        <td><strong>SE for AI (SE4AI)</strong></td>
        <td>
          Génie logiciel pour l'IA : <code>SPL4AI</code> (lignes de produits logiciels pour modèles de fondation), <code>Architecturing4AI</code> (conception de passerelles AI Gateway résilientes), <code>Agentic AI</code> (orchestration multi-agents) et <code>Federated Learning</code> (apprentissage préservant la vie privée).
        </td>
      </tr>
    </tbody>
  </table>

  <div class="page-footer-container">
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu de réunion n°4 (9 novembre 2026)</span>
    <span>Page 4 / 5</span>
  </div>

  <!-- ==================== PAGE 5 ==================== -->
  <div class="page-break"></div>

  <div class="page-top-header">
    <span class="left">[ESI-SBA-Ecole-Souhaib] • Compte rendu de réunion n°4</span>
    <span class="right">9 novembre 2026 &bull; Feuille de Route, Livrables &amp; Signatures</span>
  </div>

  <!-- SECTION 7 -->
  <h2 class="section-h2">7. Calendrier Prévisionnel du PFE — Feuille de Route Agile (2026–2027)</h2>
  <p>
    Le projet est planifié selon un calendrier opérationnel rigoureux en <strong>4 étapes majeures</strong> jusqu'à la soutenance de juin 2027 :
  </p>

  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 22%;">Étape &amp; Période</th>
        <th style="width: 48%;">Périmètre des travaux &amp; Objectifs techniques</th>
        <th style="width: 30%;">Livrables attendus</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Étape 1 : Dév. Applicatif Agile</strong><br><span style="font-size: 7pt; color: #64748b;">Novembre &ndash; Décembre 2026</span></td>
        <td>Conception des maquettes IHM, développement du Frontend (interfaces Élève, Parent, Gestionnaire, Enseignant, Direction) et développement du Backend API.</td>
        <td>Maquettes Figma/UI, socle Web &amp; Mobile opérationnel, API d'inscription et de catalogue.</td>
      </tr>
      <tr>
        <td><strong>Étape 2 : Développement IA</strong><br><span style="font-size: 7pt; color: #64748b;">Janvier &ndash; Mars 2027</span></td>
        <td>Implémentation des pipelines RAG, tuteur socratique, modèles de diagnostic des lacunes et jumeau pédagogique numérique.</td>
        <td>AI Gateway opérationnelle, micro-services IA (IA-E, IA-P, IA-T) et banc d'évaluation scientifique.</td>
      </tr>
      <tr>
        <td><strong>Étape 3 : Non-fonctionnel &amp; BI</strong><br><span style="font-size: 7pt; color: #64748b;">Avril &ndash; Mai 2027</span></td>
        <td>Mise en place de la chaîne DevOps, sécurité DevSecOps, observabilité système et tableaux de bord de Business Intelligence pour la direction.</td>
        <td>Pipelines CI/CD, métriques d'audit, dashboards BI et sécurisation des accès conformes RGPD.</td>
      </tr>
      <tr>
        <td><strong>Étape 4 : Rédaction &amp; Soutenance</strong><br><span style="font-size: 7pt; color: #64748b;">Juin 2027</span></td>
        <td>Finalisation de la rédaction du mémoire de Master PFE, préparation du support de soutenance et répétitions orales.</td>
        <td>Manuscrit de PFE finalisé, vidéo de démonstration et soutenance officielle.</td>
      </tr>
    </tbody>
  </table>

  <!-- SECTION 8 -->
  <h2 class="section-h2">8. Plan d'action et Livrables arrêtés</h2>
  <table class="table-simple">
    <thead>
      <tr>
        <th style="width: 8%; text-align: center;">N°</th>
        <th style="width: 52%;">Livrable</th>
        <th style="width: 18%;">Responsable</th>
        <th style="width: 22%;">Échéance</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="text-align: center;"><strong>L11</strong></td>
        <td>Spécification détaillée de la matrice d'autorisation &amp; inscription à la carte</td>
        <td>Étudiant</td>
        <td>18 novembre 2026</td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>L12</strong></td>
        <td>Conception des maquettes ergonomiques IHM Web Desktop (6 rubriques) et Mobile (5 onglets)</td>
        <td>Étudiant</td>
        <td>25 novembre 2026</td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>L13</strong></td>
        <td>Dossier d'architecture de l'écosystème IA agentique (Jumeau numérique, RAG, Tuteur socratique)</td>
        <td>Étudiant</td>
        <td>30 novembre 2026</td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>L14</strong></td>
        <td>Mise à jour du Product Backlog Général vers la version v0.3</td>
        <td>Étudiant</td>
        <td>05 décembre 2026</td>
      </tr>
      <tr>
        <td style="text-align: center;"><strong>L15</strong></td>
        <td>Fiche formelle du sujet de recherche Master (AI4SE / SE4AI)</td>
        <td>Étudiant &amp; Encadrant</td>
        <td>10 décembre 2026</td>
      </tr>
    </tbody>
  </table>

  <!-- SECTION 9 -->
  <h2 class="section-h2">9. Prochaine réunion</h2>
  <table class="table-simple" style="margin-bottom: 5px;">
    <tr>
      <td class="label-cell">Date et heure</td>
      <td><strong>Fin novembre 2026</strong> (date précise à confirmer par email)</td>
    </tr>
    <tr>
      <td class="label-cell">Modalité</td>
      <td><strong>Visioconférence (Zoom)</strong></td>
    </tr>
    <tr>
      <td class="label-cell">Ordre du jour prévisionnel</td>
      <td>
        <strong>1.</strong> Revue des premières maquettes IHM Web et Mobile.<br>
        <strong>2.</strong> Validation des spécifications de l'AI Gateway et du modèle de jumeau numérique.<br>
        <strong>3.</strong> Lancement officiel des sprints de développement de l'Étape 1.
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
    <span>[ESI-SBA-Ecole-Souhaib] — Compte rendu de réunion n°4 (9 novembre 2026)</span>
    <span>Page 5 / 5</span>
  </div>

</body>
</html>
"""

    html_out = os.path.join(base_dir, "compte_rendu_09_11_2026.html")
    with open(html_out, "w", encoding="utf-8") as f:
        f.write(html_content)

    print(f"HTML successfully generated: {html_out}")

if __name__ == "__main__":
    main()
