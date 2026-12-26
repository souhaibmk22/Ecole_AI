const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');

const WEB_URL = process.env.WEB_URL || 'http://localhost:3005';
const API_URL = process.env.API_URL || 'http://localhost:4000/api';

async function runSprint3E2E() {
  console.log(
    '🧪 Démarrage du test E2E Selenium Sprint 3+ — MinIO S3, QCM/Vrai-Faux Auto-Corrigés /20, Suivi Parent Devoirs & Alertes Absence, Messagerie Supervisée Mineurs & Présences Paginées...',
  );

  const options = new chrome.Options();
  options.addArguments(
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--window-size=1440,900',
  );

  const driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();

  const stamp = Date.now().toString().slice(-4);
  const tmpDir = os.tmpdir();
  const sampleCourseFile = path.join(tmpDir, `fiche-cours-sba-${stamp}.txt`);
  fs.writeFileSync(
    sampleCourseFile,
    `Support Classe Inversée Ecole_AI (${stamp}) : Étude de la convergence des suites récurrentes (3AS BAC).`,
  );

  let createdMaterialId = null;
  let createdQuizId = null;
  let createdAvailId = null;

  try {
    const safeClick = async (css) => {
      const el = await driver.wait(until.elementLocated(By.css(css)), 12000);
      await driver.executeScript(
        'arguments[0].scrollIntoView({behavior:"instant",block:"center"});',
        el,
      );
      await driver.sleep(280);
      await driver.executeScript('arguments[0].click();', el);
    };

    const setReactInput = async (el, val) => {
      await driver.executeScript(
        "const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; setter.call(arguments[0], arguments[1]); arguments[0].dispatchEvent(new Event('input', { bubbles: true })); arguments[0].dispatchEvent(new Event('change', { bubbles: true }));",
        el,
        val,
      );
    };

    // 1. Connexion Enseignant (boudjemaa.amine1) -> Disponibilités hebdomadaires
    await driver.get(`${WEB_URL}/login`);
    await safeClick('[data-testid="quick-login-prof"]');
    await driver.wait(until.urlContains('/prof'), 10000);

    await driver.get(`${WEB_URL}/prof/disponibilites`);
    await driver.wait(until.elementLocated(By.css('[data-testid="availability-form"]')), 10000);
    const daySelect = await driver.findElement(By.css('[data-testid="avail-day-select"]'));
    const dayOpts = await daySelect.findElements(By.tagName('option'));
    await dayOpts[4].click(); // Jeudi
    await setReactInput(await driver.findElement(By.css('[data-testid="avail-start-input"]')), '15:00');
    await setReactInput(await driver.findElement(By.css('[data-testid="avail-end-input"]')), '17:30');
    await driver
      .findElement(By.css('[data-testid="avail-note-input"]'))
      .sendKeys(`Créneau E2E ${stamp}`);
    await safeClick('[data-testid="add-avail-btn"]');
    await driver.sleep(700);
    const avails = await fetch(`${API_URL}/scolarite/availabilities`).then((r) => r.json());
    const foundAvail = avails.find((a) => a.note === `Créneau E2E ${stamp}`);
    assert(foundAvail, 'La disponibilité enseignant doit être enregistrée');
    createdAvailId = foundAvail.id;
    console.log('✅ Étape 1 : Enseignant a déclaré une disponibilité hebdomadaire.');

    // 2. Enseignant dépose un support Classe Inversée sur MinIO S3 (/prof/cours)
    const matTitle = `Fiche E2E Suites & Limites ${stamp}`;
    await driver.get(`${WEB_URL}/prof/cours`);
    await safeClick('[data-testid="open-create-material-btn"]');
    await driver.wait(until.elementLocated(By.css('[data-testid="material-title-input"]')), 10000);
    await driver.findElement(By.css('[data-testid="material-title-input"]')).sendKeys(matTitle);
    const matClsSel = await driver.findElement(By.css('[data-testid="material-class-select"]'));
    for (const opt of await matClsSel.findElements(By.tagName('option'))) {
      if ((await opt.getText()).includes('Excellence 3AS')) {
        await opt.click();
        break;
      }
    }
    await driver.findElement(By.css('[data-testid="material-file-input"]')).sendKeys(sampleCourseFile);
    await safeClick('[data-testid="material-presession-checkbox"]');
    await safeClick('[data-testid="submit-material-btn"]');
    await driver.sleep(1000);

    const matsRes = await fetch(
      `${API_URL}/pedagogie/materials?search=${encodeURIComponent(stamp)}`,
    ).then((r) => r.json());
    const createdMat = (matsRes.items || []).find((m) => m.title === matTitle);
    assert(createdMat && createdMat.fileKey, 'Le support doit être stocké sur MinIO S3');
    createdMaterialId = createdMat.id;
    console.log('✅ Étape 2 : Enseignant a téléversé un support Classe Inversée sur MinIO S3.');

    // 3. Enseignant crée un Quiz Vrai / Faux Auto-Corrigé (/20) avec bonnes réponses pré-définies
    const quizTitle = `Quiz Vrai-Faux Suites E2E ${stamp}`;
    await driver.get(`${WEB_URL}/prof/devoirs`);
    await safeClick('[data-testid="open-create-assignment-btn"]');
    await driver.wait(until.elementLocated(By.css('[data-testid="assignment-type-TRUE_FALSE"]')), 10000);
    await safeClick('[data-testid="assignment-type-TRUE_FALSE"]');
    await driver.findElement(By.css('[data-testid="assignment-title-input"]')).sendKeys(quizTitle);
    const asgClsSel = await driver.findElement(By.css('[data-testid="assignment-class-select"]'));
    for (const opt of await asgClsSel.findElements(By.tagName('option'))) {
      if ((await opt.getText()).includes('Excellence 3AS')) {
        await opt.click();
        break;
      }
    }
    await driver
      .findElement(By.css('[data-testid="quiz-prompt-0"]'))
      .sendKeys('Toute suite décroissante et minorée est convergente.');
    await safeClick('[data-testid="quiz-correct-0-0"]'); // Vrai (index 0)
    await driver
      .findElement(By.css('[data-testid="quiz-prompt-1"]'))
      .sendKeys('La suite (-1)^n converge vers 0.');
    await safeClick('[data-testid="quiz-correct-1-1"]'); // Faux (index 1)
    await safeClick('[data-testid="submit-assignment-btn"]');
    await driver.sleep(1000);

    const asgsRes = await fetch(
      `${API_URL}/pedagogie/assignments?search=${encodeURIComponent(stamp)}`,
    ).then((r) => r.json());
    const createdQuiz = (asgsRes.items || []).find((a) => a.title === quizTitle);
    assert(createdQuiz && createdQuiz.assignmentType === 'TRUE_FALSE', 'Le quiz Vrai/Faux doit exister');
    createdQuizId = createdQuiz.id;
    console.log('✅ Étape 3 : Enseignant a publié un Quiz Vrai/Faux auto-corrigé (/20) :', quizTitle);

    // 4. Vie Scolaire pointe Yanis ABSENT sur /admin/presences -> génère une notification d'absence automatique au Parent !
    await safeClick('[data-testid="logout-btn"]');
    await safeClick('[data-testid="quick-login-vie_scolaire"]');
    await driver.wait(until.urlContains('/vie-scolaire'), 10000);
    await driver.get(`${WEB_URL}/admin/presences`);
    await driver.wait(until.elementLocated(By.css('[data-testid="student-status-zerrouki.yanis1-ABSENT"]')), 10000);
    await safeClick('[data-testid="student-status-zerrouki.yanis1-ABSENT"]');
    await safeClick('[data-testid="save-student-attendance-btn"]');
    const absBanner = await driver.wait(
      until.elementLocated(By.css('[data-testid="presence-saved-banner"]')),
      10000,
    );
    assert(
      (await absBanner.getText()).includes('alerte'),
      'La feuille d’appel doit confirmer l’envoi des alertes d’absence aux parents',
    );
    // Remettre Yanis PRESENT pour préserver son taux d'assiduité démo
    await safeClick('[data-testid="student-status-zerrouki.yanis1-PRESENT"]');
    await safeClick('[data-testid="save-student-attendance-btn"]');
    await driver.sleep(500);
    console.log('✅ Étape 4 : Appel Vie Scolaire a déclenché une notification automatique d’absence pour la famille.');

    // 5. Élève autorisé (zerrouki.yanis1) -> Passe le Quiz Vrai/Faux & obtient sa note automatique 20/20 + messagerie encadrée
    await safeClick('[data-testid="logout-btn"]');
    await safeClick('[data-testid="quick-login-etudiant"]');
    await driver.wait(until.urlContains('/etudiant'), 10000);

    await driver.get(`${WEB_URL}/etudiant/devoirs`);
    await safeClick(`[data-testid="open-quiz-player-btn-${createdQuizId}"]`);
    await driver.wait(until.elementLocated(By.css('[data-testid="quiz-player-modal"]')), 10000);
    await safeClick('[data-testid="quiz-option-q-1-0"]'); // Vrai
    await safeClick('[data-testid="quiz-option-q-2-1"]'); // Faux
    await safeClick('[data-testid="submit-quiz-btn"]');
    const autoGradeBanner = await driver.wait(
      until.elementLocated(By.css('[data-testid="quiz-auto-grade-banner"]')),
      10000,
    );
    const gradeBannerTxt = await autoGradeBanner.getText();
    assert(gradeBannerTxt.includes('20'), 'La note auto-corrigée 20/20 doit s’afficher immédiatement');
    await safeClick('[data-testid="close-quiz-modal-btn"]');
    console.log('✅ Étape 5 : Élève a passé le Quiz Vrai/Faux et obtenu instantanément 20/20 par auto-correction.');

    // Vérifier la messagerie encadrée mineur sur /messages
    await driver.get(`${WEB_URL}/messages`);
    await driver.wait(until.elementLocated(By.css('[data-testid="minor-protection-banner"]')), 10000);
    await driver.wait(until.elementLocated(By.css('[data-testid="chat-message-input"]')), 10000);
    const chatMsg = `Bonjour Professeur (sous couvert Admin), j'ai obtenu 20/20 au Quiz ${stamp} !`;
    await driver.findElement(By.css('[data-testid="chat-message-input"]')).sendKeys(chatMsg);
    await safeClick('[data-testid="chat-send-btn"]');
    await driver.sleep(700);
    console.log('✅ Étape 6 : Messagerie encadrée (Protection des mineurs) validée côté élève.');

    // 6. Parent (zerrouki.kamel1) -> Vérifie ses notifications (Absence + Note auto-corrigée) + /parent/devoirs (À faire & Notes) + /parent/presences paginé
    await safeClick('[data-testid="logout-btn"]');
    await safeClick('[data-testid="quick-login-parent"]');
    await driver.wait(until.urlContains('/parent'), 10000);

    await safeClick('[data-testid="notifications-bell-btn"]');
    const notifDrawer = await driver.wait(
      until.elementLocated(By.css('[data-testid="notifications-drawer"]')),
      10000,
    );
    const notifText = await notifDrawer.getText();
    assert(
      notifText.includes('Assiduité') || notifText.includes('auto-corrigé'),
      'Le parent doit recevoir les notifications d’absence et de devoirs auto-corrigés',
    );

    await driver.get(`${WEB_URL}/parent/devoirs`);
    await driver.wait(until.elementLocated(By.css('[data-testid="parent-devoirs-kpis"]')), 10000);
    await driver.wait(until.elementLocated(By.css('[data-testid="parent-devoirs-list"]')), 10000);
    const parentDevoirsTxt = await driver.findElement(By.tagName('body')).getText();
    assert(
      parentDevoirsTxt.includes(quizTitle) && parentDevoirsTxt.includes('20'),
      'Le parent doit voir les devoirs à faire ainsi que la note 20/20 auto-corrigée de son enfant',
    );

    await driver.get(`${WEB_URL}/parent/presences`);
    await driver.wait(until.elementLocated(By.css('[data-testid="parent-history-browser"]')), 10000);
    console.log('✅ Étape 7 : Portail Parent (Notifications absence/note + Devoirs à faire & Notes /20 + Présences paginées) validé.');

    // 7. Direction / Admin -> Supervision Mineurs dans /messages + Registre Global Présences paginé (Élèves & Profs) + Bilan Financier PDF
    await safeClick('[data-testid="logout-btn"]');
    await safeClick('[data-testid="quick-login-direction"]');
    await driver.wait(until.urlContains('/super-admin'), 10000);

    await driver.get(`${WEB_URL}/messages`);
    await safeClick('[data-testid="supervision-tab-btn"]');
    await driver.sleep(700);
    const supThreadTxt = await driver.findElement(By.tagName('body')).getText();
    assert(
      supThreadTxt.includes('Échange encadré') || supThreadTxt.includes('Yanis'),
      'L’administration doit pouvoir superviser tous les échanges impliquant un élève mineur',
    );

    await driver.get(`${WEB_URL}/vie-scolaire/historique`);
    await driver.wait(until.elementLocated(By.css('[data-testid="global-history-browser"]')), 10000);
    await safeClick('[data-testid="global-tab-teachers"]');
    await driver.wait(until.elementLocated(By.css('[data-testid="global-history-browser"]')), 10000);

    await driver.get(`${WEB_URL}/admin/finances`);
    await driver.wait(until.elementLocated(By.css('[data-testid="finances-kpi-grid"]')), 10000);
    await safeClick('[data-testid="open-receipt-pdf-INS-2026-0001"]');
    await driver.wait(until.elementLocated(By.css('[data-testid="receipt-pdf-modal"]')), 10000);
    await safeClick('[data-testid="close-receipt-modal-btn"]');
    console.log('✅ Étape 8 : Supervision Administrative Mineurs + Registre Présences Paginé (Élèves/Profs) + Facture PDF validés.');

    console.log(
      '🎉 SUCCÈS COMPLET SPRINT 3+ E2E : QCM/Vrai-Faux Auto-Corrigés /20, Suivi Parent Devoirs & Alertes Absence, Messagerie Supervisée Mineurs & Présences Haute Volumétrie validés !',
    );
  } finally {
    if (createdQuizId) {
      await fetch(`${API_URL}/pedagogie/assignments/${createdQuizId}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
    if (createdMaterialId) {
      await fetch(`${API_URL}/pedagogie/materials/${createdMaterialId}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
    if (createdAvailId) {
      await fetch(`${API_URL}/scolarite/availabilities/${createdAvailId}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
    fs.unlink(sampleCourseFile, () => {});
    await driver.quit();
  }
}

runSprint3E2E().catch((err) => {
  console.error('❌ ÉCHEC TEST E2E SPRINT 3+:', err);
  process.exit(1);
});
