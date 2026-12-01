# [ESI-SBA-Ecole-Souhaib] Livrables L5 à L9 — Étude du contexte algérien, Typologie des formations, Flux d'inscription & Product Backlog v0.2

> **Projet :** Ecole_AI — Plateforme intelligente de gestion d'un centre de formation basée sur un LLM  
> **Auteur :** BELMAKSENE Souhaib (ESI-SBA) • Encadré par : Pr. Abdelhak-Djamel SERIAI (Université de Montpellier)  
> **Date :** 27 octobre 2026  
> **Statut :** Document de travail — Brouillon v0.2 (intégrant les décisions de la réunion n°3 du 23/10/2026)

---

## Table des matières

1. [L5 — Étude du fonctionnement des centres de formation en Algérie](#l5--étude-du-fonctionnement-des-centres-de-formation-en-algérie)
2. [L6 — Plateforme e-learning de l'ESI-SBA & Écoles privées en Algérie](#l6--plateforme-e-learning-de-lesi-sba--écoles-privées-en-algérie)
3. [L7 — Typologie des formations & Modèle de soutien à la carte](#l7--typologie-des-formations--modèle-de-soutien-à-la-carte)
4. [L8 — Spécification du flux d'inscription complet](#l8--spécification-du-flux-dinscription-complet)
5. [L9 — Product Backlog Général v0.2 (mise à jour)](#l9--product-backlog-général-v02-mise-à-jour)
6. [Sources & Références](#sources--références)

---

# L5 — Étude du fonctionnement des centres de formation en Algérie

## 1.1. Panorama général : un phénomène massif et structurant

Le soutien scolaire en Algérie est un phénomène de société profondément enraciné. Ce qui a commencé il y a plus de 20 ans dans des appartements et des garages s'est progressivement transformé en un véritable système parallèle d'éducation, qualifié d'**« écoles parallèles »** par la presse algérienne. Le phénomène touche l'ensemble du territoire national avec une intensité particulière dans les grandes métropoles (Alger, Oran, Constantine, Sétif, Annaba).

### 1.1.1. Ampleur du phénomène

- **Demande massive :** La quasi-totalité des élèves des classes d'examen (BEM et BAC) suivent des cours de soutien, les familles investissant massivement pour garantir la réussite scolaire.
- **Prolifération des centres :** Des locaux sont transformés « à tous les coins de rue » en salles de cours. Le secteur opère dans un spectre large allant de structures agréées et professionnelles à des pratiques totalement informelles.
- **Pression des examens nationaux :** Les examens décisifs (CEP/5e, BEM, BAC) constituent le principal moteur de la demande. La course aux notes pour accéder aux filières d'excellence alimente un marché florissant.
- **Impact socio-économique :** Pour une famille avec deux enfants (l'un au BEM, l'autre au lycée), le budget mensuel de cours de soutien peut facilement dépasser **30 000 à 60 000 DA/mois**, un poids financier considérable pour les ménages à revenu moyen.

### 1.1.2. Évolution historique

| Période | Caractéristiques |
|---|---|
| **Années 2000** | Cours informels dans des appartements et garages, dispensés par des enseignants du secteur public à titre privé |
| **Années 2010** | Apparition des premiers centres de soutien structurés avec locaux dédiés, début de professionnalisation |
| **2018–2022** | Explosion du nombre de centres, débats sur la régulation, apparition des premières plateformes en ligne algériennes |
| **2024–2026** | Structuration accrue, formules hybrides (présentiel + en ligne), émergence de plateformes comme Madrasti, renforcement du cadre réglementaire |

## 1.2. Organisation et fonctionnement des centres de soutien scolaire

### 1.2.1. Modèles organisationnels

Les centres de formation et de soutien scolaire en Algérie fonctionnent selon plusieurs modèles :

| Modèle | Description | Public cible |
|---|---|---|
| **Séances hebdomadaires régulières** | Suivi tout au long de l'année dans les matières fondamentales (Maths, Physique-Chimie, Arabe, Français, Anglais, Sciences) | Tous niveaux (primaire au lycée) |
| **Stages intensifs (*Dawarat*)** | Formules accélérées lors des vacances scolaires (hiver, printemps) et à l'approche des examens | Classes d'examen (BEM, BAC) |
| **Formules hybrides / en ligne** | Cours en présentiel combinés à des classes virtuelles avec replay des séances | Tout public, familles éloignées des centres urbains |
| **Cours particuliers à domicile** | Enseignement individuel ou en très petit groupe chez l'élève ou chez l'enseignant | Élèves en difficulté ou préparant un examen |

### 1.2.2. Corps professoral et ressources humaines

- **Enseignants du secteur public :** Très recherchés pour leur maîtrise des programmes officiels et des exigences des examens nationaux. Ils exercent souvent en parallèle de leur fonction principale.
- **Formateurs privés et diplômés universitaires :** Jeunes diplômés spécialisés dans certaines matières, offrant une approche souvent plus moderne et interactive.
- **Taux d'encadrement :** Variable — de 5 à 10 élèves par groupe dans les cours particuliers, jusqu'à 30-40 dans les centres de masse.

### 1.2.3. Supports pédagogiques et suivi

Les centres structurés fournissent :
- **Supports de cours polycopiés** et séries d'exercices types
- **Examens blancs** conformes aux standards nationaux
- **Retour régulier aux parents** via des carnets de suivi physiques ou, de plus en plus, via des plateformes numériques (groupes WhatsApp, applications de suivi)

### 1.2.4. Grille tarifaire observée (2024–2026)

| Type de prestation | Tarif par séance | Tarif mensuel (par matière) |
|---|---|---|
| **Cours en groupe (centre privé)** | 1 500 – 3 000 DA/élève | 2 500 – 4 000 DA/mois |
| **Cours en groupe (classes d'examen BEM/BAC)** | 2 000 – 4 000 DA/élève | 6 000 – 10 000 DA/mois |
| **Cours particulier individuel** | 1 000 – 3 000 DA/heure | Variable |
| **Aide aux devoirs à domicile** | 800 – 2 500 DA/séance | Variable |
| **Soutien en ligne (plateforme algérienne)** | — | 2 000 – 3 500 DA/mois (multi-matières) |

**Packages couramment proposés :**

| Package | Contenu | Prix mensuel moyen |
|---|---|---|
| **Pack « Matières Essentielles »** | Maths + Physique + Sciences (3 matières) | 7 000 – 12 000 DA |
| **Pack « Spécial Examen BEM/BAC »** | Révision intensive par matière (stage) | 5 000 – 15 000 DA / matière |
| **Abonnement annuel en ligne** | Accès illimité multi-matières + replay | 18 000 – 20 000 DA / an |

## 1.3. Le cadre juridique et réglementaire

### 1.3.1. Conditions d'agrément

Pour opérer légalement, les centres de soutien scolaire doivent obtenir des autorisations administratives conformes aux cahiers des charges régissant les établissements privés de formation. Cependant, une partie significative du secteur reste informelle.

### 1.3.2. Position du Ministère de l'Éducation Nationale

- Les cours de soutien sont reconnus comme un **complément pédagogique** légitime, mais leur prolifération anarchique est surveillée.
- Des initiatives législatives sont régulièrement débattues pour :
  - **Encadrer les tarifs** et protéger le pouvoir d'achat des familles
  - **Professionnaliser l'activité** (formation des enseignants, normes de qualité)
  - **Centraliser l'offre** via des plateformes numériques officielles

### 1.3.3. Interdiction des cours particuliers ?

Contrairement à une idée reçue, les cours particuliers ne sont pas formellement interdits en Algérie. Le cadre légal distingue entre les activités encadrées (centres agréés) et les pratiques informelles non régulées (cours à domicile sans déclaration). La tendance est à une **régularisation progressive** plutôt qu'à une interdiction.

## 1.4. Constats et lacunes identifiés (opportunités pour Ecole_AI)

| Constat observé | Lacune / Problème | Opportunité pour Ecole_AI |
|---|---|---|
| Gestion artisanale des inscriptions | Pas de système centralisé, carnets papier | Module d'inscription pédagogique + administrative en ligne |
| Suivi pédagogique fragile | Communication par WhatsApp ou cahier de notes | Tableaux de bord parents/enseignants en temps réel |
| Absence de catalogue d'offres numérique | Tarifs communiqués oralement ou par affichage | Catalogue configurable (unités, packages, tarifs) |
| Aucune traçabilité des paiements | Paiements en espèces, pas de reçus systématiques | Module financier avec échéanciers et reçus numériques |
| Pas d'IA contextualisée | Aucun tuteur intelligent adapté au contexte algérien | Tuteur RAG ancré dans les programmes officiels algériens |

---

# L6 — Plateforme e-learning de l'ESI-SBA & Écoles privées en Algérie

## 2.1. La plateforme e-learning de l'ESI-SBA

L'**École nationale Supérieure d'Informatique de Sidi Bel Abbès (ESI-SBA)** dispose d'une infrastructure numérique pédagogique complète, déployée pour ses étudiants en informatique (Classes préparatoires, Cycle ingénieur et Master) :

### 2.1.1. Plateforme Moodle (E-Learn)

| Caractéristique | Détail |
|---|---|
| **URL** | `https://elearn.esi-sba.dz/` |
| **Technologie** | Moodle (Learning Management System open-source) |
| **Fonctionnalités principales** | Cours en ligne par module et filière, dépôt de supports pédagogiques (PDF, présentations), soumission de devoirs (assignments), quiz et évaluations en ligne, forums de discussion par module, suivi de progression |
| **Organisation** | Sections par parcours : 1re et 2e année CP, puis par filière du Second Cycle (ISI, IASD, Cybersécurité, SIW), Master et Doctorat |
| **Accès** | Réservé aux étudiants et enseignants de l'ESI-SBA (authentification institutionnelle) |

### 2.1.2. Plateforme Open edX (MOOCs)

| Caractéristique | Détail |
|---|---|
| **URL** | `https://edx.esi-sba.dz/` |
| **Technologie** | Open edX (plateforme de MOOCs) |
| **Fonctionnalités** | Cours ouverts structurés en modules, vidéos de cours, exercices auto-évalués, certificats de complétion |
| **Usage** | Contenus d'apprentissage en ligne pour certains modules spécifiques, potentiellement accessibles au-delà de la communauté étudiante |

### 2.1.3. Analyse critique : forces et limites de la plateforme ESI-SBA

| Ce que la plateforme fait bien | Ce qui manque pour un centre de formation privé |
|---|---|
| ✅ Structuration par filières et modules | ❌ Pas de gestion d'inscription/admission en ligne |
| ✅ Dépôt de cours (PDF, vidéos) | ❌ Pas de gestion financière (paiements, factures) |
| ✅ Devoirs et soumissions | ❌ Pas de catalogue d'offres / packages tarifaires |
| ✅ Quiz et évaluations | ❌ Pas de gestion multi-niveaux (maternelle → lycée) |
| ✅ Forums de discussion | ❌ Pas de tuteur IA contextualisé |
| ✅ Suivi de progression basique | ❌ Pas de portail parent, pas de gestion des présences physiques |

> **Enseignement pour Ecole_AI :** La plateforme de l'ESI-SBA (Moodle) excelle dans la gestion de contenu pédagogique et l'évaluation en ligne, mais elle n'a pas été conçue pour la gestion opérationnelle complète d'un centre de formation privé. Ecole_AI doit combiner les forces du LMS (cours, devoirs, évaluations) avec la gestion administrative, financière et la logistique physique (salles, présences, inscriptions).

## 2.2. Les écoles privées en Algérie : nouveau cadre réglementaire

### 2.2.1. Cadre juridique renforcé (Décret exécutif n° 26-310)

Le gouvernement algérien a considérablement durci le cadre réglementaire des écoles privées :

| Exigence réglementaire | Détail |
|---|---|
| **Mission de service public** | L'école privée n'est plus un simple commerce mais un établissement exerçant une mission de service public |
| **Programmes nationaux obligatoires** | Application exclusive des programmes officiels du MEN ; interdiction formelle des programmes étrangers |
| **Langue arabe obligatoire** | Utilisation obligatoire de la langue arabe pour toutes les disciplines (sauf langues étrangères) |
| **Agrément et carte scolaire** | Soumis à l'avis de conformité de la carte scolaire de la wilaya + garantie bancaire |
| **Transparence financière** | Publication des frais de scolarité au moins 3 mois avant la rentrée ; contrat type avec les familles |
| **Infrastructures** | Normes strictes : bibliothèque, laboratoires, espaces sportifs, infirmerie, sécurité |
| **Gestion** | Interdiction du cumul gérant/directeur ; tenue de tous les registres officiels |
| **Obligations numériques** | Utilisation des outils de gestion en ligne imposés par la tutelle ; site web officiel hébergé localement |

### 2.2.2. Numérisation de l'éducation en Algérie

Le Ministère de l'Éducation nationale poursuit une stratégie nationale **« zéro papier »** :

- **Inscriptions dématérialisées :** Inscriptions en 1re année primaire et réinscriptions accessibles en ligne.
- **Portails numériques ministériels :** Gestion centralisée des parcours, transferts, orientations et documents administratifs.
- **Obligations pour le secteur privé :** Utilisation des outils numériques imposés par la tutelle pour assurer la transparence et le suivi rigoureux de la scolarité.

### 2.2.3. Synthèse comparative des acteurs numériques éducatifs en Algérie

| Acteur / Plateforme | Type | Forces | Limites |
|---|---|---|---|
| **Plateforme ESI-SBA (Moodle/edX)** | LMS académique (enseignement supérieur) | Cours structurés, devoirs, quiz, forums | Pas de gestion administrative ni financière |
| **Madrasti.education** | Plateforme de soutien en ligne | Cours en live, replays, prix compétitifs (~2 000 DA/mois) | Pas de gestion de centre physique |
| **Centres de soutien privés** | Structures physiques | Proximité, encadrement direct, émulation collective | Gestion artisanale, pas de numérique intégré |
| **Portails du MEN** | Plateformes ministérielles | Inscriptions, orientation, cadre officiel | Non adapté aux centres privés de soutien |

---

# L7 — Typologie des formations & Modèle de soutien à la carte

## 3.1. Typologie des formations prises en charge par Ecole_AI

La plateforme Ecole_AI devra gérer trois grandes catégories de formation, conformément aux décisions de la réunion n°3 :

| Type de formation | Description | Exemple concret | Durée typique |
|---|---|---|---|
| **Formation initiale** | Parcours complet et structuré couvrant une année scolaire ou un cycle entier. L'apprenant suit un cursus continu avec progression pédagogique séquentielle | Inscription à l'année en 3e AS — programme complet de Mathématiques, Physique et Sciences | Année scolaire complète (septembre → juin) |
| **Formation continue** | Parcours thématique court destiné au perfectionnement ou à l'acquisition de compétences spécifiques. Public adulte ou professionnel | Stage de 3 mois en « Programmation Python », formation en langues (Anglais B2), préparation DELF | 1 à 6 mois (modules) |
| **Soutien scolaire** | Renforcement ponctuel ou régulier des connaissances scolaires, préparation aux examens nationaux (BEM, BAC) | Cours de soutien en Maths pour la 4AM, révisions intensives BAC Sciences Expérimentales | Par séance, par mois ou par stage intensif |

## 3.2. Modèle de soutien à la carte : unité vs package

### 3.2.1. Architecture du catalogue d'offres

```
Catalogue d'offres (configurable par le gestionnaire)
│
├── 📦 OFFRES À L'UNITÉ
│   ├── Par matière / module
│   │   └── Ex: "Mathématiques 3AS" — 4 séances/mois — 3 500 DA/mois
│   ├── Par chapitre / thème
│   │   └── Ex: "Les suites numériques" — 6 séances — 4 000 DA
│   └── Par nombre de séances (carnet)
│       └── Ex: "Carnet 10 séances" — 12 000 DA (valable 3 mois)
│
├── 📦 PACKAGES (regroupements)
│   ├── Pack par niveau
│   │   └── Ex: "Pack Terminale Sciences" — Maths + Physique + Sciences — 9 500 DA/mois
│   ├── Pack par examen
│   │   └── Ex: "Pack Révision BAC" — 5 matières principales — Stage 3 semaines — 15 000 DA
│   └── Pack personnalisé
│       └── Ex: L'apprenant ou le parent compose son pack sur mesure
│
└── 💎 ABONNEMENTS
    ├── Mensuel
    ├── Trimestriel (remise -10%)
    └── Annuel (remise -20%)
```

### 3.2.2. Matrice tarification

| Élément du catalogue | Attributs à configurer |
|---|---|
| **Nom de l'offre** | Titre libre (ex: "Pack Terminale Maths-Physique") |
| **Type** | Unité / Package / Abonnement |
| **Matières incluses** | Liste des matières liées au référentiel pédagogique (E05) |
| **Niveau(x) concerné(s)** | Primaire / Moyen / Secondaire / Adulte |
| **Volume horaire** | Nombre de séances ou d'heures par période |
| **Durée de validité** | Mois / trimestre / année / stage (dates fixes) |
| **Tarif TTC** | Prix en DA (modifiable par le gestionnaire) |
| **Modalité de paiement** | Comptant / Échéancier (2, 3 ou 4 versements) |
| **Statut** | Actif / Archivé / Brouillon |

### 3.2.3. Règles de gestion du catalogue

1. Le **gestionnaire d'établissement** crée et modifie les offres du catalogue.
2. Chaque offre est liée au **référentiel pédagogique** (niveaux, matières, compétences).
3. Un **apprenant** (ou son parent) peut souscrire à une ou plusieurs offres lors de l'inscription pédagogique.
4. Le système calcule automatiquement le **montant total** et génère un **échéancier de paiement** si applicable.
5. Les offres archivées restent consultables pour historique mais ne sont plus proposées aux nouvelles inscriptions.

---

# L8 — Spécification du flux d'inscription complet

## 4.1. Vue d'ensemble du parcours d'inscription

Le processus d'inscription se décompose en **deux étapes principales**, conformément aux décisions de la réunion n°3 :

```
┌─────────────────────────────────────────────────────────────────────┐
│                    PARCOURS D'INSCRIPTION COMPLET                   │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ÉTAPE 1 — INSCRIPTION PÉDAGOGIQUE                                 │
│  ┌─────────┐   ┌──────────────┐   ┌──────────────┐   ┌─────────┐  │
│  │ Choix   │──▶│  Choix du    │──▶│  Choix de    │──▶│ Panier  │  │
│  │ type de │   │  niveau et   │   │  l'offre     │   │ validé  │  │
│  │formation│   │  de la       │   │  (unité ou   │   │         │  │
│  │         │   │  matière     │   │  package)    │   │         │  │
│  └─────────┘   └──────────────┘   └──────────────┘   └────┬────┘  │
│                                                            │       │
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─│─ ─ ─ │
│                                                            ▼       │
│  ÉTAPE 2 — INSCRIPTION ADMINISTRATIVE                              │
│  ┌─────────┐   ┌──────────────┐   ┌──────────────┐   ┌─────────┐  │
│  │Constitu-│──▶│  Paiement    │──▶│  Validation  │──▶│ ACCÈS   │  │
│  │tion du  │   │  des frais   │   │  par         │   │ AUTORISÉ│  │
│  │ dossier │   │  (total ou   │   │  l'adminis-  │   │ à la    │  │
│  │         │   │  1er verse-  │   │  tration     │   │ classe  │  │
│  │         │   │  ment)       │   │              │   │         │  │
│  └─────────┘   └──────────────┘   └──────────────┘   └─────────┘  │
│                                                                     │
│  ⛔ RÈGLE : Sans validation → accès REFUSÉ aux groupes/ressources  │
└─────────────────────────────────────────────────────────────────────┘
```

## 4.2. Détail de l'Étape 1 — Inscription pédagogique

| # | Action | Acteur | Données saisies / sélectionnées | Résultat |
|---|---|---|---|---|
| 1.1 | Créer un compte ou se connecter | Parent / Apprenant | Nom, prénom, email, téléphone, mot de passe | Compte créé (profil de base) |
| 1.2 | Compléter le profil apprenant | Parent / Apprenant | Date de naissance, niveau scolaire actuel, établissement d'origine, photo (optionnel) | Profil apprenant enrichi |
| 1.3 | Choisir le type de formation | Parent / Apprenant | Formation initiale / continue / soutien scolaire | Type sélectionné |
| 1.4 | Sélectionner le niveau et les matières | Parent / Apprenant | Niveau (ex: 3AS), Filière (ex: Sciences Expérimentales), Matière(s) | Choix pédagogique enregistré |
| 1.5 | Choisir l'offre du catalogue | Parent / Apprenant | Offre à l'unité, package ou abonnement | Panier constitué avec montant calculé |
| 1.6 | Confirmer le choix pédagogique | Parent / Apprenant | Validation du panier | **Inscription pédagogique validée** → passage à l'étape 2 |

## 4.3. Détail de l'Étape 2 — Inscription administrative

| # | Action | Acteur | Données / Documents | Résultat |
|---|---|---|---|---|
| 2.1 | Constituer le dossier administratif | Parent / Apprenant | Pièces justificatives (certificat de scolarité, acte de naissance, photos, attestation médicale le cas échéant) | Dossier en attente de paiement |
| 2.2 | Choisir la modalité de paiement | Parent / Apprenant | Comptant / Échéancier (2, 3 ou 4 versements) | Échéancier généré automatiquement |
| 2.3 | Effectuer le paiement | Parent / Apprenant | Espèces (au guichet) / Virement / Chèque — Le système enregistre le paiement (v1 : saisie manuelle par le gestionnaire) | Paiement enregistré (total ou 1er versement) |
| 2.4 | Vérifier le dossier et le paiement | Gestionnaire | Contrôle de complétude du dossier + confirmation du paiement | Dossier vérifié |
| 2.5 | Valider l'inscription | Gestionnaire | Approbation finale | **Inscription validée** |
| 2.6 | Affecter aux groupes et plannings | Gestionnaire / Responsable pédagogique | Association de l'apprenant aux groupes de classe, créneaux horaires, enseignants | **Accès autorisé à la classe** |

## 4.4. Règle de gestion critique

> **⛔ RÈGLE TRANSVERSE :** Un apprenant dont l'inscription administrative n'est **pas complète** (dossier incomplet, paiement non effectué, ou non validé par le gestionnaire) **ne peut pas** :
> - Accéder à un groupe de classe
> - Consulter les ressources pédagogiques liées à sa formation
> - Être marqué présent à une séance
> - Interagir avec le tuteur IA
>
> Le système affiche un **message d'état clair** indiquant les étapes manquantes et propose au parent/apprenant de les compléter.

## 4.5. Diagramme des états de l'inscription

```
[Création du compte]
        │
        ▼
[Inscription pédagogique en cours]
        │
        ▼
[Inscription pédagogique validée]  ◄── Panier confirmé
        │
        ▼
[Dossier administratif en cours]
        │
        ▼
[En attente de paiement]
        │
        ▼
[Paiement enregistré]
        │
        ▼
[En attente de validation]  ◄── Vérification par le gestionnaire
        │
        ├──▶ [VALIDÉE ✅]  → Accès autorisé aux groupes, séances et ressources
        │
        └──▶ [REFUSÉE ❌]  → Notification au parent avec motif + invitation à corriger
```

---

# L9 — Product Backlog Général v0.2 (mise à jour)

## 5.1. Résumé des modifications v0.1 → v0.2

Les décisions de la réunion n°3 du 23 octobre 2026 entraînent les évolutions suivantes du Product Backlog :

| Epic impactée | Nature de la modification | Priorité |
|---|---|---|
| **E02 — Admission et inscription** | Refonte complète : inscription pédagogique → administrative → paiement → validation → accès | Must |
| **E05 — Référentiel pédagogique** | Intégration des 3 types de formation (initiale, continue, soutien) | Must |
| **E07 — Salles, planning et séances** | Ajout du mode « classe inversée » (ressources pré-séance + activités en séance) | Must |
| **E09 — Ressources pédagogiques** | Adaptation pour le flux de classe inversée (mise à disposition avant la séance) | Must |
| **E13 — Gestion financière** | Ajout du catalogue d'offres (unité / package / abonnement), échéanciers de paiement | Must |
| **NOUVEAU — E24 — Contexte algérien** | Règles de gestion spécifiques à l'Algérie (programmes MEN, langue arabe, carte scolaire) | Should |
| **Règle transverse** | Contrôle d'accès : apprenant non validé → accès refusé | Must |

## 5.2. Nouvelles fonctionnalités ajoutées (détail)

### Epic E02 — Admission et inscription (mise à jour v0.2)

| ID | Fonctionnalité (Feature) | Acteurs | MoSCoW | Orig. |
|---|---|---|---|---|
| `F02.1` | Création de compte apprenant / parent en ligne | Parent, Apprenant | M | S |
| `F02.2` | Inscription pédagogique : choix du type de formation, niveau, matières | Parent, Apprenant | M | B |
| `F02.3` | Sélection d'offres du catalogue (unité, package, abonnement) | Parent, Apprenant | M | B |
| `F02.4` | Constitution du dossier administratif numérique (pièces justificatives) | Parent, Apprenant | M | B |
| `F02.5` | Workflow de validation de l'inscription (vérification + approbation par le gestionnaire) | Gestionnaire | M | B |
| `F02.6` | Contrôle d'accès conditionné : pas de validation → pas d'accès à la classe | Système (transverse) | M | B |
| `F02.7` | Notification automatique au parent des étapes manquantes et de l'état de l'inscription | Système → Parent | M | B |
| `F02.8` | Tableau de bord des inscriptions (en cours, validées, refusées, incomplètes) | Gestionnaire | S | B |

### Epic E05 — Référentiel pédagogique (mise à jour v0.2)

| ID | Fonctionnalité (Feature) | Acteurs | MoSCoW | Orig. |
|---|---|---|---|---|
| `F05.9` | Classification des formations par type : initiale / continue / soutien scolaire | Responsable pédagogique | M | B |
| `F05.10` | Association type de formation → niveaux → matières → compétences | Responsable pédagogique | M | B |
| `F05.11` | Support des programmes officiels algériens (conformité MEN) | Responsable pédagogique | S | R |

### Epic E07 — Salles, planning et séances (mise à jour v0.2)

| ID | Fonctionnalité (Feature) | Acteurs | MoSCoW | Orig. |
|---|---|---|---|---|
| `F07.8` | Mode « classe inversée » : définition des ressources pré-séance et des activités en séance | Enseignant, Responsable pédagogique | M | B |
| `F07.9` | Notification automatique aux apprenants pour la consultation des ressources avant la séance | Système → Apprenant, Parent | S | B |

### Epic E09 — Ressources pédagogiques (mise à jour v0.2)

| ID | Fonctionnalité (Feature) | Acteurs | MoSCoW | Orig. |
|---|---|---|---|---|
| `F09.7` | Tag « pré-séance » sur les ressources destinées à la classe inversée | Enseignant | M | B |
| `F09.8` | Suivi de consultation pré-séance (l'apprenant a-t-il consulté les ressources avant le cours ?) | Enseignant, Système | S | B |

### Epic E13 — Gestion financière (mise à jour v0.2)

| ID | Fonctionnalité (Feature) | Acteurs | MoSCoW | Orig. |
|---|---|---|---|---|
| `F13.7` | Catalogue d'offres configurable : création, modification, archivage d'offres | Gestionnaire | M | B |
| `F13.8` | Gestion des offres à l'unité (par matière, par chapitre, par carnet de séances) | Gestionnaire | M | B |
| `F13.9` | Gestion des packages (regroupement d'offres avec tarif combiné et remises) | Gestionnaire | M | B |
| `F13.10` | Gestion des abonnements (mensuel, trimestriel, annuel) avec renouvellement et rappels | Gestionnaire | S | B |
| `F13.11` | Génération automatique d'échéanciers de paiement (2, 3 ou 4 versements) | Système | M | B |
| `F13.12` | Enregistrement des paiements (saisie manuelle v1 : espèces, virement, chèque) | Gestionnaire | M | S |
| `F13.13` | Alerte de paiement en retard (notification parent + gestionnaire) | Système | S | B |

### NOUVELLE Epic E24 — Contexte algérien et conformité locale

| ID | Fonctionnalité (Feature) | Acteurs | MoSCoW | Orig. |
|---|---|---|---|---|
| `F24.1` | Paramétrage des programmes officiels algériens (MEN) dans le référentiel | Admin, Resp. pédagogique | S | R |
| `F24.2` | Support du bilinguisme Arabe/Français pour les intitulés et les contenus | Admin technique | S | R |
| `F24.3` | Conformité aux exigences réglementaires algériennes (décret n° 26-310) : registres, transparence tarifaire | Gestionnaire | S | R |
| `F24.4` | Modèle de données adapté aux niveaux algériens (1AP–5AP, 1AM–4AM, 1AS–3AS) | Admin technique | M | R |

## 5.3. Métriques du Product Backlog v0.2

| Métrique | v0.1 | v0.2 | Delta |
|---|---|---|---|
| **Nombre d'Epics** | 23 | 24 (+1 nouvelle : E24) | +1 |
| **Nombre total de Features** | 137 | 158 | +21 |
| **Features Must Have** | 72 | 86 | +14 |
| **Features Should** | 45 | 50 | +5 |
| **Features Could / Won't** | 20 | 22 | +2 |

---

# Sources & Références

## Contexte algérien — Soutien scolaire et centres de formation

1. **Algerie360 :** *20 ans après l'apparition des cours de soutien : des appartements et des garages aux écoles parallèles* — https://www.algerie360.com/20-ans-apres-lapparition-des-cours-de-soutien-des-appartements-et-des-garages-aux-ecoles-paralleles/
2. **Algerie360 :** *Cours particuliers de soutien scolaire à Sétif : L'anarchie règne en maître* — https://www.algerie360.com/cours-particuliers-de-soutien-scolaire-a-setif-lanarchie-regne-en-maitre/
3. **Algerie360 :** *Le phénomène prend de l'ampleur — Cours de soutien : propension inquiétante* — https://www.algerie360.com/le-phenomene-prend-de-lampleur-a-travers-le-territoire-national-cours-de-soutien-propension-inquietante-2
4. **TSA Algérie :** *Algérie : les cours particuliers sont-ils interdits ?* — https://www.tsa-algerie.com/algerie-les-cours-particuliers-sont-ils-interdits/
5. **Revue UMC :** *Étude sur les cours de soutien* — https://revue.umc.edu.dz/h/article/download/3043/3193/6144
6. **INSANIYAT (CRASC) :** *Le soutien scolaire à l'heure de la réforme : logiques d'action des parents-enseignants* — https://www.insaniyat.crasc.dz/en/article/le-soutien-scolaire-a-lheure-de-la-reforme-logiques-daction-des-parents-enseignants

## Plateforme ESI-SBA

7. **ESI-SBA E-Learn (Moodle) :** https://elearn.esi-sba.dz/
8. **ESI-SBA EDX (Open edX) :** https://edx.esi-sba.dz/
9. **Site officiel ESI-SBA :** https://www.esi-sba.dz/

## Réglementation des écoles privées en Algérie

10. **Horizons DZ :** *Nouveau cadre réglementaire des établissements privés* — horizons.dz
11. **Agence Ecofin :** *Numérisation de l'éducation en Algérie* — agenceecofin.com
12. **Cap DZ :** *Décret exécutif n° 26-310 sur les écoles privées* — capdz.dz
13. **L'Algérie Aujourd'hui :** *Mission de service public des écoles privées* — lalgerieaujourdhui.dz

## Benchmark international du soutien scolaire

14. **Sherpas.com :** *Comment le soutien scolaire en centre pédagogique peut transformer les résultats* — https://sherpas.com/p/centre-pedagogique.html
15. **L'Étudiant :** *Soutien scolaire : quel est le cours qui vous convient* — https://www.letudiant.fr/lycee/soutien-scolaire-quel-est-le-cours-qui-vous-convient.html
16. **AllAfrica :** *Tunisie : cours particuliers, une école parallèle qui s'impose ?* — https://fr.allafrica.com/stories/202410010319.html

---

*[ESI-SBA-Ecole-Souhaib] — Document de travail L5-L9 — 27 octobre 2026*
