import {
  PrismaClient,
  UserRole,
  TrainingType,
  OfferKind,
  UnitFormat,
  DurationType,
  OfferStatus,
  InscriptionStatus,
  AccessStatus,
  PaymentMode,
  PaymentMethod,
  PaymentStatus,
  SessionMode,
  SessionStatus,
  AttendanceStatus,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Démarrage du seed Ecole_AI (Contexte Algérien — Prix en Dinars DA)...');

  // 1. Niveaux du système éducatif algérien (Epic E24 - F24.4)
  const levelsData = [
    { code: '5AP', labelFr: '5e Année Primaire', labelAr: 'السنة الخامسة ابتدائي', cycle: 'Primaire', orderIndex: 1 },
    { code: '4AM', labelFr: '4e Année Moyenne (BEM)', labelAr: 'السنة الرابعة متوسط (شهادة التعليم المتوسط)', cycle: 'Moyen (BEM)', orderIndex: 2 },
    { code: '1AS', labelFr: '1re Année Secondaire (Sciences)', labelAr: 'السنة الأولى ثانوي', cycle: 'Secondaire', orderIndex: 3 },
    { code: '2AS', labelFr: '2e Année Secondaire', labelAr: 'السنة الثانية ثانوي', cycle: 'Secondaire', orderIndex: 4 },
    { code: '3AS', labelFr: '3e Année Secondaire (BAC Sciences Exp.)', labelAr: 'السنة الثالثة ثانوي (بكالوريا)', cycle: 'Secondaire (BAC)', orderIndex: 5 },
    { code: 'ADULTE', labelFr: 'Formation Continue & Pro', labelAr: 'التكوين المتواصل', cycle: 'Formation Continue', orderIndex: 6 },
  ];

  for (const lvl of levelsData) {
    await prisma.level.upsert({
      where: { code: lvl.code },
      update: lvl,
      create: lvl,
    });
  }

  // 2. Matières structurées (Epic E05)
  const subjectsData = [
    { code: 'MATH-3AS', name: 'Mathématiques (3AS BAC)', nameAr: 'الرياضيات', levelCode: '3AS', description: 'Analyse, suites numériques, nombres complexes, probabilités et géométrie dans l’espace.' },
    { code: 'PHYS-3AS', name: 'Physique-Chimie (3AS BAC)', nameAr: 'العلوم الفيزيائية', levelCode: '3AS', description: 'Cinétique chimique, mécanique de Newton, électricité RC/RL et réactions acido-basiques.' },
    { code: 'SCI-3AS', name: 'Sciences Naturelles (3AS BAC)', nameAr: 'علوم الطبيعة والحياة', levelCode: '3AS', description: 'Synthèse des protéines, enzymologie, immunologie et génétique.' },
    { code: 'MATH-4AM', name: 'Mathématiques (4AM BEM)', nameAr: 'الرياضيات - رابعة متوسط', levelCode: '4AM', description: 'Calcul algébrique, théorèmes de Thalès et Pythagore, fonctions et annales BEM.' },
    { code: 'PHYS-4AM', name: 'Physique (4AM BEM)', nameAr: 'الفيزياء - رابعة متوسط', levelCode: '4AM', description: 'Courant électrique, matière et mécanique niveau BEM.' },
    { code: 'FR-4AM', name: 'Français (4AM BEM)', nameAr: 'اللغة الفرنسية', levelCode: '4AM', description: 'Compréhension de l’écrit, grammaire et production écrite type BEM.' },
    { code: 'PY-CONT', name: 'Développement Python & IA', nameAr: 'برمجة بايثون والذكاء الاصطناعي', levelCode: 'ADULTE', description: 'Atelier pratique de programmation Python, APIs et bases du Machine Learning.' },
  ];

  const subjectsMap: Record<string, string> = {};
  for (const sub of subjectsData) {
    const created = await prisma.subject.upsert({
      where: { code: sub.code },
      update: sub,
      create: sub,
    });
    subjectsMap[sub.code] = created.id;
  }

  // 3. Salles (Epic E07)
  const roomsData = [
    { name: 'Salle Ibn Khaldoun', campus: 'Centre Pédagogique Sidi Bel Abbès', capacity: 24, isVirtual: false },
    { name: 'Salle Al-Khwarizmi', campus: 'Centre Pédagogique Sidi Bel Abbès', capacity: 20, isVirtual: false },
    { name: 'Labo Info 01', campus: 'Centre Pédagogique Sidi Bel Abbès', capacity: 16, isVirtual: false },
    { name: 'Classe Virtuelle Jitsi A', campus: 'En ligne (Distanciel)', capacity: 100, isVirtual: true },
  ];
  for (const room of roomsData) {
    await prisma.room.upsert({
      where: { name: room.name },
      update: room,
      create: room,
    });
  }

  // 4. Groupes / Cohortes (Epic E06)
  const classBac = await prisma.classGroup.upsert({
    where: { id: '11111111-1111-1111-1111-111111111101' },
    update: {},
    create: {
      id: '11111111-1111-1111-1111-111111111101',
      name: 'Groupe Excellence 3AS — Sciences Exp. A',
      levelCode: '3AS',
      trainingType: TrainingType.SOUTIEN,
      academicYear: '2026-2027',
      maxCapacity: 20,
    },
  });

  await prisma.classGroup.upsert({
    where: { id: '11111111-1111-1111-1111-111111111102' },
    update: {},
    create: {
      id: '11111111-1111-1111-1111-111111111102',
      name: 'Groupe Prépa BEM 4AM — B',
      levelCode: '4AM',
      trainingType: TrainingType.SOUTIEN,
      academicYear: '2026-2027',
      maxCapacity: 22,
    },
  });

  // 5. Utilisateurs & Acteurs (Epic E01 — Pseudos conformes réunion 09/11)
  const passwordHash = await bcrypt.hash('EcoleAI2027!', 10);

  const direction = await prisma.profile.upsert({
    where: { pseudo: 'benabdallah.djamel1' },
    update: {},
    create: {
      pseudo: 'benabdallah.djamel1',
      email: 'direction@ecole-ai.dz',
      phone: '0550 10 20 30',
      passwordHash,
      role: UserRole.DIRECTION,
      firstName: 'Djamel',
      lastName: 'Benabdallah',
      address: 'Cité Gambetta, Sidi Bel Abbès',
    },
  });

  const adminNadia = await prisma.profile.upsert({
    where: { pseudo: 'khelifi.nadia1' },
    update: {},
    create: {
      pseudo: 'khelifi.nadia1',
      email: 'admin@ecole-ai.dz',
      phone: '0551 22 33 44',
      passwordHash,
      role: UserRole.ADMIN,
      firstName: 'Nadia',
      lastName: 'Khelifi',
      address: 'Sidi Bel Abbès',
    },
  });

  await prisma.profile.upsert({
    where: { pseudo: 'mansouri.rachid1' },
    update: {},
    create: {
      pseudo: 'mansouri.rachid1',
      email: 'viescolaire@ecole-ai.dz',
      phone: '0552 44 55 66',
      passwordHash,
      role: UserRole.VIE_SCOLAIRE,
      firstName: 'Rachid',
      lastName: 'Mansouri',
    },
  });

  const profAmine = await prisma.profile.upsert({
    where: { pseudo: 'boudjemaa.amine1' },
    update: {},
    create: {
      pseudo: 'boudjemaa.amine1',
      email: 'amine.prof@ecole-ai.dz',
      phone: '0661 77 88 99',
      passwordHash,
      role: UserRole.PROF,
      firstName: 'Amine',
      lastName: 'Boudjemaa',
    },
  });

  const profSamira = await prisma.profile.upsert({
    where: { pseudo: 'meziane.samira1' },
    update: {},
    create: {
      pseudo: 'meziane.samira1',
      email: 'samira.prof@ecole-ai.dz',
      phone: '0662 11 22 33',
      passwordHash,
      role: UserRole.PROF,
      firstName: 'Samira',
      lastName: 'Meziane',
    },
  });

  await prisma.teacherSubject.upsert({
    where: { teacherId_subjectId: { teacherId: profAmine.id, subjectId: subjectsMap['MATH-3AS'] } },
    update: {},
    create: { teacherId: profAmine.id, subjectId: subjectsMap['MATH-3AS'] },
  });
  await prisma.teacherSubject.upsert({
    where: { teacherId_subjectId: { teacherId: profSamira.id, subjectId: subjectsMap['PHYS-3AS'] } },
    update: {},
    create: { teacherId: profSamira.id, subjectId: subjectsMap['PHYS-3AS'] },
  });

  const parentKamel = await prisma.profile.upsert({
    where: { pseudo: 'zerrouki.kamel1' },
    update: {},
    create: {
      pseudo: 'zerrouki.kamel1',
      email: 'kamel.parent@ecole-ai.dz',
      phone: '0770 30 40 50',
      passwordHash,
      role: UserRole.PARENT,
      firstName: 'Kamel',
      lastName: 'Zerrouki',
      address: 'Hai El Badr, Sidi Bel Abbès',
    },
  });

  const eleveYanis = await prisma.profile.upsert({
    where: { pseudo: 'zerrouki.yanis1' },
    update: {},
    create: {
      pseudo: 'zerrouki.yanis1',
      email: 'yanis.eleve@ecole-ai.dz',
      phone: '0771 30 40 51',
      passwordHash,
      role: UserRole.ETUDIANT,
      firstName: 'Yanis',
      lastName: 'Zerrouki',
      dateOfBirth: new Date('2009-04-12'),
      schoolOrigin: 'Lycée Azza Abdelkader (SBA)',
      levelCode: '3AS',
      emergencyContact: '0770 30 40 50 (Père)',
      canStudentViewFinance: false,
    },
  });

  await prisma.parentStudent.upsert({
    where: { parentId_studentId: { parentId: parentKamel.id, studentId: eleveYanis.id } },
    update: {},
    create: { parentId: parentKamel.id, studentId: eleveYanis.id, relationshipType: 'Père' },
  });

  const eleveLina = await prisma.profile.upsert({
    where: { pseudo: 'brahimi.lina1' },
    update: {},
    create: {
      pseudo: 'brahimi.lina1',
      email: 'lina.eleve@ecole-ai.dz',
      phone: '0555 88 99 00',
      passwordHash,
      role: UserRole.ETUDIANT,
      firstName: 'Lina',
      lastName: 'Brahimi',
      dateOfBirth: new Date('2012-09-21'),
      schoolOrigin: 'CEM Ibn Sina (SBA)',
      levelCode: '4AM',
      emergencyContact: '0555 88 99 01 (Mère)',
      canStudentViewFinance: true,
    },
  });

  const eleveMeriem = await prisma.profile.upsert({
    where: { pseudo: 'taleb.meriem1' },
    update: {},
    create: {
      pseudo: 'taleb.meriem1',
      email: 'meriem.eleve@ecole-ai.dz',
      phone: '0668 12 34 56',
      passwordHash,
      role: UserRole.ETUDIANT,
      firstName: 'Meriem',
      lastName: 'Taleb',
      dateOfBirth: new Date('2009-01-19'),
      schoolOrigin: 'Lycée El Mokrani',
      levelCode: '3AS',
      canStudentViewFinance: true,
    },
  });

  const eleveSofiane = await prisma.profile.upsert({
    where: { pseudo: 'belkacem.sofiane1' },
    update: {},
    create: {
      pseudo: 'belkacem.sofiane1',
      email: 'sofiane.apprenant@ecole-ai.dz',
      phone: '0779 65 43 21',
      passwordHash,
      role: UserRole.ETUDIANT,
      firstName: 'Sofiane',
      lastName: 'Belkacem',
      schoolOrigin: 'Université Djillali Liabès',
      levelCode: 'ADULTE',
      canStudentViewFinance: true,
    },
  });

  // 6. Catalogue d'Offres 100% en Dinars Algériens (DA) — L7 / E13 / E24
  const offersData = [
    {
      code: 'OFF-MATH-3AS',
      title: 'Soutien Mathématiques — 3AS (BAC)',
      titleAr: 'دعم الرياضيات - الثالثة ثانوي',
      description: 'Séances hebdomadaires en petit groupe orientées maîtrise du programme officiel algérien et sujets types BAC.',
      trainingType: TrainingType.SOUTIEN,
      offerKind: OfferKind.UNITE,
      unitFormat: UnitFormat.COURS_TD,
      durationType: DurationType.MENSUEL,
      levelCode: '3AS',
      priceDa: 3500,
      sessionsCount: 4,
      hoursPerWeek: 3.0,
      scheduleSummary: 'Sam. 09h00-11h00 & Mar. 17h30-18h30',
      objectives: ['Étude complète des fonctions exponentielles et logarithmiques', 'Suites numériques et raisonnement par récurrence', 'Nombres complexes et transformations', 'Annales corrigées BAC 2018-2026'],
      recommended: true,
      subjectCodes: ['MATH-3AS'],
    },
    {
      code: 'OFF-PHYS-3AS',
      title: 'Soutien Physique-Chimie — 3AS (BAC)',
      titleAr: 'دعم الفيزياء والكيمياء - الثالثة ثانوي',
      description: 'Travaux dirigés intensifs sur la cinétique chimique, mécanique de Newton, dipôles RC/RL et acides-bases.',
      trainingType: TrainingType.SOUTIEN,
      offerKind: OfferKind.UNITE,
      unitFormat: UnitFormat.COURS_TD,
      durationType: DurationType.MENSUEL,
      levelCode: '3AS',
      priceDa: 3500,
      sessionsCount: 4,
      hoursPerWeek: 3.0,
      scheduleSummary: 'Dim. 17h30-19h00 & Jeu. 17h30-19h00',
      objectives: ['Suivi temporel d’une transformation chimique', 'Lois de Newton et mouvements plans', 'Dipôles RC, RL et oscillations', 'Méthodologie rigoureuse des schémas expérimentaux'],
      recommended: false,
      subjectCodes: ['PHYS-3AS'],
    },
    {
      code: 'PACK-BAC-SCI',
      title: 'Pack Réussite BAC Sciences Exp. (3 Matières)',
      titleAr: 'باقة النجاح في البكالوريا - علوم تجريبية',
      description: 'Formule combinée Maths + Physique-Chimie + Sciences Naturelles avec tarif préférentiel mensuel et examens blancs inclus.',
      trainingType: TrainingType.SOUTIEN,
      offerKind: OfferKind.PACKAGE,
      unitFormat: UnitFormat.COURS_TD,
      durationType: DurationType.MENSUEL,
      levelCode: '3AS',
      priceDa: 9500,
      originalPriceDa: 10500,
      sessionsCount: 12,
      hoursPerWeek: 8.0,
      scheduleSummary: 'Ven. & Sam. matin + séances TD semaine',
      objectives: ['Couverture complète des 3 matières à fort coefficient', '1 examen blanc mensuel corrigé type BAC', 'Accès aux supports PDF et replays HD', 'Suivi mensuel transmis aux parents'],
      recommended: true,
      subjectCodes: ['MATH-3AS', 'PHYS-3AS', 'SCI-3AS'],
    },
    {
      code: 'STAGE-SUITES-3AS',
      title: 'Atelier Chapitre : Suites Numériques (Carnet 6 séances)',
      titleAr: 'ورشة المتتاليات العددية',
      description: 'Module ciblé par chapitre pour lever tous les blocages sur les suites arithmétiques, géométriques et convergence.',
      trainingType: TrainingType.SOUTIEN,
      offerKind: OfferKind.UNITE,
      unitFormat: UnitFormat.ATELIER,
      durationType: DurationType.CARNET,
      levelCode: '3AS',
      priceDa: 4000,
      sessionsCount: 6,
      hoursPerWeek: 4.0,
      scheduleSummary: 'Mer. 14h00-16h00 (3 semaines)',
      objectives: ['Démonstration par récurrence sans erreur', 'Monotonie, bornage et convergence', 'Sujets BAC spécialité Maths & Sciences'],
      recommended: false,
      subjectCodes: ['MATH-3AS'],
    },
    {
      code: 'PACK-BEM-4AM',
      title: 'Pack Prépa BEM (4AM) — Stage Vacances Intensif',
      titleAr: 'دورة التحضير المكثف لشهادة التعليم المتوسط',
      description: 'Stage intensif (Dawra) de 15 jours pendant les vacances pour Maths, Physique et Français avec sujets blancs BEM.',
      trainingType: TrainingType.SOUTIEN,
      offerKind: OfferKind.PACKAGE,
      unitFormat: UnitFormat.STAGE_INTENSIF,
      durationType: DurationType.HEBDO,
      levelCode: '4AM',
      priceDa: 12000,
      originalPriceDa: 14500,
      sessionsCount: 18,
      hoursPerWeek: 12.0,
      scheduleSummary: 'Vacances d’hiver • 09h00-12h00',
      objectives: ['Révision accélérée du 1er trimestre 4AM', 'Entraînement sur sujets officiels BEM', 'Correction méthodologique individualisée'],
      recommended: true,
      subjectCodes: ['MATH-4AM', 'PHYS-4AM', 'FR-4AM'],
    },
    {
      code: 'INIT-3AS-ANNUEL',
      title: 'Formation Initiale 3AS — Scolarité Annuelle Complète',
      titleAr: 'التكوين الأولي السنوي - السنة الثالثة ثانوي',
      description: 'Cursus scolaire complet de septembre à juin conforme aux programmes du Ministère de l’Éducation Nationale (MEN).',
      trainingType: TrainingType.INITIALE,
      offerKind: OfferKind.ABONNEMENT,
      unitFormat: UnitFormat.COURS_TD,
      durationType: DurationType.ANNEE,
      levelCode: '3AS',
      priceDa: 180000,
      sessionsCount: 160,
      hoursPerWeek: 24.0,
      scheduleSummary: 'Dimanche au Jeudi • 08h30-16h00',
      objectives: ['Application intégrale du programme national algérien', 'Encadrement pédagogique continu et contrôle continu', 'Payable en 3 ou 4 tranches'],
      recommended: false,
      subjectCodes: ['MATH-3AS', 'PHYS-3AS', 'SCI-3AS'],
    },
    {
      code: 'CONT-PYTHON-IA',
      title: 'Formation Continue — Python & Bases de l’IA',
      titleAr: 'التكوين المتواصل - بايثون والذكاء الاصطناعي',
      description: 'Parcours pratique en laboratoire pour étudiants et professionnels : Python moderne, manipulation de données et APIs.',
      trainingType: TrainingType.CONTINUE,
      offerKind: OfferKind.UNITE,
      unitFormat: UnitFormat.TP,
      durationType: DurationType.TRIMESTRE,
      levelCode: 'ADULTE',
      priceDa: 18000,
      sessionsCount: 24,
      hoursPerWeek: 4.0,
      scheduleSummary: 'Sam. 13h30-17h30 (Labo Info 01)',
      objectives: ['Syntaxe Python et structures de données', 'Automatisation et scripts professionnels', 'Mini-projet IA pratique en fin de trimestre'],
      recommended: false,
      subjectCodes: ['PY-CONT'],
    },
  ];

  // Fix stage durationType safely (DurationType enum has JOURNEE/HEBDO/MENSUEL/TRIMESTRE/ANNEE/SEANCE/CARNET)
  offersData[4].durationType = DurationType.HEBDO;

  const offersMap: Record<string, { id: string; priceDa: number }> = {};
  for (const off of offersData) {
    const { subjectCodes, ...offerFields } = off;
    const created = await prisma.offer.upsert({
      where: { code: offerFields.code },
      update: offerFields,
      create: offerFields,
    });
    offersMap[offerFields.code] = { id: created.id, priceDa: created.priceDa };

    for (const sCode of subjectCodes) {
      await prisma.offerSubject.upsert({
        where: { offerId_subjectId: { offerId: created.id, subjectId: subjectsMap[sCode] } },
        update: {},
        create: { offerId: created.id, subjectId: subjectsMap[sCode] },
      });
    }
  }

  // 7. Cas d'usage Inscriptions illustrant la MATRICE DES 4 STATUTS (Réunion 09/11)
  // Cas 1 : Yanis Zerrouki -> VALIDE_AUTORISE (Dossier validé + Paiement comptant OK)
  const ins1 = await prisma.enrollment.upsert({
    where: { reference: 'INS-2026-0001' },
    update: {},
    create: {
      reference: 'INS-2026-0001',
      studentId: eleveYanis.id,
      parentId: parentKamel.id,
      classGroupId: classBac.id,
      inscriptionStatus: InscriptionStatus.VALIDEE,
      accessStatus: AccessStatus.VALIDE_AUTORISE,
      validatedById: adminNadia.id,
      authorizedById: adminNadia.id,
      authorizationNote: 'Dossier complet et 1er mois réglé au guichet.',
      validatedAt: new Date(),
      totalAmountDa: 9500,
      paymentMode: PaymentMode.COMPTANT,
      items: {
        create: [{ offerId: offersMap['PACK-BAC-SCI'].id, unitPriceDa: 9500, quantity: 1 }],
      },
      payments: {
        create: [{
          installmentNum: 1,
          dueDate: new Date(),
          amountDa: 9500,
          status: PaymentStatus.PAYE,
          method: PaymentMethod.ESPECES_GUICHET,
          paidAt: new Date(),
          receiptNumber: 'REC-2026-0001',
          recordedById: adminNadia.id,
        }],
      },
    },
  });

  // Cas 2 : Meriem Taleb -> VALIDE_NON_AUTORISE (Dossier validé mais 2e tranche impayée)
  await prisma.enrollment.upsert({
    where: { reference: 'INS-2026-0002' },
    update: {},
    create: {
      reference: 'INS-2026-0002',
      studentId: eleveMeriem.id,
      classGroupId: classBac.id,
      inscriptionStatus: InscriptionStatus.VALIDEE,
      accessStatus: AccessStatus.VALIDE_NON_AUTORISE,
      validatedById: adminNadia.id,
      authorizationNote: 'Suspension temporaire : tranche 2 en retard de paiement.',
      validatedAt: new Date(),
      totalAmountDa: 7000,
      paymentMode: PaymentMode.ECHEANCIER_2,
      items: {
        create: [
          { offerId: offersMap['OFF-MATH-3AS'].id, unitPriceDa: 3500, quantity: 1 },
          { offerId: offersMap['OFF-PHYS-3AS'].id, unitPriceDa: 3500, quantity: 1 },
        ],
      },
      payments: {
        create: [
          { installmentNum: 1, dueDate: new Date('2026-11-01'), amountDa: 3500, status: PaymentStatus.PAYE, method: PaymentMethod.ESPECES_GUICHET, paidAt: new Date('2026-11-01'), receiptNumber: 'REC-2026-0002', recordedById: adminNadia.id },
          { installmentNum: 2, dueDate: new Date('2026-11-25'), amountDa: 3500, status: PaymentStatus.EN_RETARD },
        ],
      },
    },
  });

  // Cas 3 : Sofiane Belkacem -> NON_VALIDE_AUTORISE (Dérogation provisoire Direction)
  await prisma.enrollment.upsert({
    where: { reference: 'INS-2026-0003' },
    update: {},
    create: {
      reference: 'INS-2026-0003',
      studentId: eleveSofiane.id,
      inscriptionStatus: InscriptionStatus.EN_ATTENTE_VALIDATION,
      accessStatus: AccessStatus.NON_VALIDE_AUTORISE,
      authorizedById: direction.id,
      authorizationNote: 'Dérogation exceptionnelle : accès autorisé 7 jours en attendant virement.',
      totalAmountDa: 18000,
      paymentMode: PaymentMode.ECHEANCIER_3,
      items: {
        create: [{ offerId: offersMap['CONT-PYTHON-IA'].id, unitPriceDa: 18000, quantity: 1 }],
      },
      payments: {
        create: [
          { installmentNum: 1, dueDate: new Date(), amountDa: 6000, status: PaymentStatus.EN_ATTENTE },
          { installmentNum: 2, dueDate: new Date('2027-01-01'), amountDa: 6000, status: PaymentStatus.EN_ATTENTE },
          { installmentNum: 3, dueDate: new Date('2027-02-01'), amountDa: 6000, status: PaymentStatus.EN_ATTENTE },
        ],
      },
    },
  });

  // Cas 4 : Lina Brahimi -> NON_VALIDE_NON_AUTORISE (Panier soumis, paiement non encore réglé)
  await prisma.enrollment.upsert({
    where: { reference: 'INS-2026-0004' },
    update: {},
    create: {
      reference: 'INS-2026-0004',
      studentId: eleveLina.id,
      inscriptionStatus: InscriptionStatus.EN_ATTENTE_PAIEMENT,
      accessStatus: AccessStatus.NON_VALIDE_NON_AUTORISE,
      authorizationNote: 'En attente de règlement au guichet.',
      totalAmountDa: 12000,
      paymentMode: PaymentMode.COMPTANT,
      items: {
        create: [{ offerId: offersMap['PACK-BEM-4AM'].id, unitPriceDa: 12000, quantity: 1 }],
      },
      payments: {
        create: [
          { installmentNum: 1, dueDate: new Date(), amountDa: 12000, status: PaymentStatus.EN_ATTENTE },
        ],
      },
    },
  });

  const roomK = await prisma.room.findUnique({ where: { name: 'Salle Ibn Khaldoun' } });
  const roomA = await prisma.room.findUnique({ where: { name: 'Salle Al-Khwarizmi' } });
  const roomJ = await prisma.room.findUnique({ where: { name: 'Classe Virtuelle Jitsi A' } });

  // 8. Emploi du temps initial (Séances de cette semaine & semaine prochaine — Epic E07)
  const now = new Date();
  const makeSlot = (daysOffset: number, startHour: number, durationHours: number) => {
    const start = new Date(now);
    start.setDate(start.getDate() + daysOffset);
    start.setHours(startHour, 0, 0, 0);
    const end = new Date(start);
    end.setHours(startHour + durationHours, 0, 0, 0);
    return { start, end };
  };

  const s1 = makeSlot(1, 9, 2);
  const s2 = makeSlot(2, 14, 2);
  const s3 = makeSlot(3, 17, 2);

  const liveMath = await prisma.liveSession.upsert({
    where: { roomName: 'session-math-3as-suites' },
    update: { startTime: s1.start, endTime: s1.end },
    create: {
      subjectId: subjectsMap['MATH-3AS'],
      classGroupId: classBac.id,
      teacherId: profAmine.id,
      roomId: roomK?.id || null,
      title: 'Mathématiques 3AS — Étude des Suites Numériques',
      sessionFormat: UnitFormat.COURS_TD,
      mode: SessionMode.PRESENTIEL,
      startTime: s1.start,
      endTime: s1.end,
      roomName: 'session-math-3as-suites',
      status: SessionStatus.SCHEDULED,
      isFlippedClassroom: true,
    },
  });

  await prisma.liveSession.upsert({
    where: { roomName: 'session-phys-3as-cinetique' },
    update: { startTime: s2.start, endTime: s2.end },
    create: {
      subjectId: subjectsMap['PHYS-3AS'],
      classGroupId: classBac.id,
      teacherId: profSamira.id,
      roomId: roomA?.id || null,
      title: 'Physique-Chimie 3AS — Cinétique & Mécanique de Newton',
      sessionFormat: UnitFormat.COURS_TD,
      mode: SessionMode.HYBRIDE,
      startTime: s2.start,
      endTime: s2.end,
      roomName: 'session-phys-3as-cinetique',
      status: SessionStatus.SCHEDULED,
    },
  });

  await prisma.liveSession.upsert({
    where: { roomName: 'session-math-3as-bac-live' },
    update: { startTime: s3.start, endTime: s3.end },
    create: {
      subjectId: subjectsMap['MATH-3AS'],
      classGroupId: classBac.id,
      teacherId: profAmine.id,
      roomId: roomJ?.id || null,
      title: 'Séance Live Q&R — Annales BAC Sciences Exp.',
      sessionFormat: UnitFormat.EXAMEN_BLANC,
      mode: SessionMode.EN_LIGNE,
      startTime: s3.start,
      endTime: s3.end,
      roomName: 'session-math-3as-bac-live',
      status: SessionStatus.SCHEDULED,
    },
  });

  await prisma.attendance.upsert({
    where: { sessionId_studentId: { sessionId: liveMath.id, studentId: eleveYanis.id } },
    update: {},
    create: {
      sessionId: liveMath.id,
      studentId: eleveYanis.id,
      status: AttendanceStatus.PRESENT,
    },
  });

  // 9. Ressources Pédagogiques (Classe Inversée + Option Payante Cadenassée), Devoir, Disponibilités & Messagerie (Sprint 3)
  await prisma.courseMaterial.upsert({
    where: { id: '22222222-2222-2222-2222-222222222201' },
    update: {},
    create: {
      id: '22222222-2222-2222-2222-222222222201',
      subjectId: subjectsMap['MATH-3AS'],
      classGroupId: classBac.id,
      authorId: profAmine.id,
      title: 'Fiche Pré-Séance : Suites Numériques & Raisonnement par Récurrence',
      description: 'À étudier avant la séance de Samedi 09h00 (Classe inversée) : rappels de cours et 3 exercices d’échauffement.',
      materialType: 'link',
      externalUrl: 'https://www.dzexams.com/fr/3as/mathematiques',
      isPreSession: true,
      isPaidExtra: false,
    },
  });

  await prisma.courseMaterial.upsert({
    where: { id: '22222222-2222-2222-2222-222222222202' },
    update: {},
    create: {
      id: '22222222-2222-2222-2222-222222222202',
      subjectId: subjectsMap['MATH-3AS'],
      classGroupId: classBac.id,
      authorId: profAmine.id,
      title: 'Pack Annales Corrigées BAC Algérie (2015–2026) — Méthodologie détaillée',
      description: 'Recueil exclusif de 45 sujets corrigés pas-à-pas avec barèmes officiels du Ministère de l’Éducation Nationale.',
      materialType: 'link',
      externalUrl: 'https://www.dzexams.com/fr/bac',
      isPreSession: false,
      isPaidExtra: true,
      extraPriceDa: 800,
    },
  });

  const dueNextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.assignment.upsert({
    where: { id: '33333333-3333-3333-3333-333333333301' },
    update: { dueDate: dueNextWeek, assignmentType: 'FILE' },
    create: {
      id: '33333333-3333-3333-3333-333333333301',
      subjectId: subjectsMap['MATH-3AS'],
      classGroupId: classBac.id,
      teacherId: profAmine.id,
      assignmentType: 'FILE',
      title: 'Devoir Surveillé N°1 — Étude d’une Suite Récurrente (Type BAC)',
      description: 'Résoudre les questions 1 à 4 en rédigeant soigneusement l’hérédité et la convergence. Déposez votre copie en PDF ou photo.',
      dueDate: dueNextWeek,
      maxPoints: 20,
      solutionText: 'Corrigé synthèse : U_n est minorée par 2 et strictement décroissante, donc convergente vers l = 2.',
      solutionPublished: false,
    },
  });

  await prisma.assignment.upsert({
    where: { id: '33333333-3333-3333-3333-333333333302' },
    update: { dueDate: dueNextWeek },
    create: {
      id: '33333333-3333-3333-3333-333333333302',
      subjectId: subjectsMap['MATH-3AS'],
      classGroupId: classBac.id,
      teacherId: profAmine.id,
      assignmentType: 'QCM',
      title: 'QCM Auto-Corrigé — Convergence des Suites Numériques (3AS BAC)',
      description: 'Évaluation rapide auto-corrigée sur /20. Votre note et les explications détaillées s’affichent immédiatement après validation.',
      dueDate: dueNextWeek,
      maxPoints: 20,
      questions: [
        {
          id: 'q-1',
          type: 'QCM',
          prompt: 'Toute suite réelle décroissante et minorée est :',
          options: ['Divergente vers -∞', 'Convergente', 'Constante à partir d’un certain rang', 'Majorée par 0'],
          correctIndex: 1,
          points: 5,
          explanation: 'Théorème de la convergence monotone : toute suite décroissante et minorée converge.',
        },
        {
          id: 'q-2',
          type: 'QCM',
          prompt: 'Si U_n = 3 × (1/2)^n, alors la limite de (U_n) quand n tend vers +∞ vaut :',
          options: ['3', '1/2', '0', '+∞'],
          correctIndex: 2,
          points: 5,
          explanation: 'Comme -1 < 1/2 < 1, lim (1/2)^n = 0, donc lim U_n = 0.',
        },
        {
          id: 'q-3',
          type: 'QCM',
          prompt: 'Pour une suite arithmétique de premier terme U_0 = 4 et de raison r = 3, U_10 vaut :',
          options: ['30', '34', '37', '120'],
          correctIndex: 1,
          points: 5,
          explanation: 'U_10 = U_0 + 10 × r = 4 + 30 = 34.',
        },
        {
          id: 'q-4',
          type: 'QCM',
          prompt: 'Dans un raisonnement par récurrence, l’étape où l’on montre P(n) ⇒ P(n+1) s’appelle :',
          options: ['L’initialisation', 'La contraposée', 'L’hérédité', 'La disjonction des cas'],
          correctIndex: 2,
          points: 5,
          explanation: 'L’initialisation vérifie le premier rang et l’hérédité transmet la propriété au rang suivant.',
        },
      ],
    },
  });

  await prisma.assignment.upsert({
    where: { id: '33333333-3333-3333-3333-333333333303' },
    update: { dueDate: dueNextWeek },
    create: {
      id: '33333333-3333-3333-3333-333333333303',
      subjectId: subjectsMap['PHYS-3AS'],
      classGroupId: classBac.id,
      teacherId: profSamira.id,
      assignmentType: 'TRUE_FALSE',
      title: 'Quiz Vrai / Faux — Cinétique Chimique & Catalyse (3AS BAC)',
      description: 'Répondez par Vrai ou Faux aux 4 affirmations suivantes. Correction et note /20 immédiates.',
      dueDate: dueNextWeek,
      maxPoints: 20,
      questions: [
        {
          id: 'q-1',
          type: 'TRUE_FALSE',
          prompt: 'Une élévation de la température accélère généralement une transformation chimique.',
          options: ['Vrai', 'Faux'],
          correctIndex: 0,
          points: 5,
          explanation: 'La température est un facteur cinétique qui augmente la fréquence des chocs efficaces.',
        },
        {
          id: 'q-2',
          type: 'TRUE_FALSE',
          prompt: 'Un catalyseur modifie l’état final d’équilibre et le rendement d’une réaction.',
          options: ['Vrai', 'Faux'],
          correctIndex: 1,
          points: 5,
          explanation: 'Faux : un catalyseur augmente la vitesse de réaction sans modifier l’état final.',
        },
        {
          id: 'q-3',
          type: 'TRUE_FALSE',
          prompt: 'Le temps de demi-réaction t_(1/2) correspond à x(t_(1/2)) = x_final / 2.',
          options: ['Vrai', 'Faux'],
          correctIndex: 0,
          points: 5,
          explanation: 'Par définition, t_(1/2) est la durée nécessaire pour que l’avancement atteigne la moitié de sa valeur finale.',
        },
        {
          id: 'q-4',
          type: 'TRUE_FALSE',
          prompt: 'La vitesse volumique de réaction est maximale à la fin de la transformation.',
          options: ['Vrai', 'Faux'],
          correctIndex: 1,
          points: 5,
          explanation: 'Faux : elle est généralement maximale à t = 0 lorsque les concentrations des réactifs sont maximales.',
        },
      ],
    },
  });

  await prisma.teacherAvailability.upsert({
    where: { id: '44444444-4444-4444-4444-444444444401' },
    update: {},
    create: {
      id: '44444444-4444-4444-4444-444444444401',
      teacherId: profAmine.id,
      dayOfWeek: 6, // Samedi
      startTime: '08:30',
      endTime: '13:00',
      mode: SessionMode.PRESENTIEL,
      note: 'Campus Sidi Bel Abbès (Groupes 3AS BAC)',
    },
  });

  await prisma.teacherAvailability.upsert({
    where: { id: '44444444-4444-4444-4444-444444444402' },
    update: {},
    create: {
      id: '44444444-4444-4444-4444-444444444402',
      teacherId: profAmine.id,
      dayOfWeek: 2, // Mardi
      startTime: '17:00',
      endTime: '20:30',
      mode: SessionMode.HYBRIDE,
      note: 'Soutien du soir & Visio Jitsi',
    },
  });

  const existingConv = await prisma.chatConversation.findUnique({
    where: { id: '55555555-5555-5555-5555-555555555501' },
  });
  if (!existingConv) {
    await prisma.chatConversation.create({
      data: {
        id: '55555555-5555-5555-5555-555555555501',
        type: 'supervised',
        studentId: eleveYanis.id,
        title: 'Échange encadré — Yanis Zerrouki & Pr. Boudjemaa',
        participants: {
          create: [
            { userId: profAmine.id },
            { userId: eleveYanis.id },
            { userId: adminNadia.id },
            { userId: parentKamel.id },
          ],
        },
        messages: {
          create: [
            {
              senderId: profAmine.id,
              content: 'Bonjour Yanis (copie Administration & Parent), pense à consulter la fiche pré-séance et le QCM sur les suites avant samedi !',
            },
          ],
        },
      },
    });
  } else {
    await prisma.chatConversation.update({
      where: { id: '55555555-5555-5555-5555-555555555501' },
      data: {
        type: 'supervised',
        studentId: eleveYanis.id,
        title: 'Échange encadré — Yanis Zerrouki & Pr. Boudjemaa',
      },
    });
    for (const uid of [adminNadia.id, parentKamel.id]) {
      await prisma.chatParticipant.upsert({
        where: {
          conversationId_userId: {
            conversationId: '55555555-5555-5555-5555-555555555501',
            userId: uid,
          },
        },
        update: {},
        create: {
          conversationId: '55555555-5555-5555-5555-555555555501',
          userId: uid,
        },
      });
    }
  }

  // 10. Notification & Audit Log de démo
  await prisma.auditLog.create({
    data: {
      actorId: adminNadia.id,
      action: 'ENROLLMENT_VALIDATED',
      targetResource: ins1.reference,
      details: { studentPseudo: eleveYanis.pseudo, accessStatus: 'VALIDE_AUTORISE', amountDa: 9500 },
    },
  });

  console.log('✅ Seed Ecole_AI terminé avec succès (6 niveaux, 7 matières, 7 offres en DA, 4 cas statuts, EDT, Cours, Devoirs & Messagerie) !');
}

main()
  .catch((e) => {
    console.error('❌ Erreur seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

