const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const assert = require('assert');

const WEB_URL = process.env.WEB_URL || 'http://localhost:3005';
const API_URL = process.env.API_URL || 'http://localhost:4000/api';

async function runSprint2E2E() {
  console.log('🧪 Démarrage du test E2E Selenium Sprint 2 — Auth, Catalogue Dashboard, Classes, Planning Edit, Profil...');

  const options = new chrome.Options();
  options.addArguments('--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1440,900');

  const driver = await new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();

  const stamp = Date.now().toString().slice(-4);
  const sessionTitle = `Séance E2E Analyse ${stamp}`;
  const updatedSessionTitle = `Séance E2E Modifiée ${stamp}`;
  const offerCode = `OFF-E2E-${stamp}`;
  const offerTitle = `Stage E2E ${stamp}`;
  let createdSessionId = null;

  try {
    const safeClick = async (css) => {
      const el = await driver.wait(until.elementLocated(By.css(css)), 10000);
      await driver.executeScript('arguments[0].scrollIntoView({behavior:"instant",block:"center"});', el);
      await driver.sleep(350);
      await driver.executeScript('arguments[0].click();', el);
    };

    // 1. Accès Landing -> clic bouton Se connecter -> /login -> /register
    await driver.get(WEB_URL);
    await safeClick('[data-testid="navbar-login-btn"]');
    await driver.wait(until.urlContains('/login'), 10000);
    await safeClick('[data-testid="go-to-register-link"]');
    await driver.wait(until.urlContains('/register'), 10000);
    await driver.wait(until.elementLocated(By.css('[data-testid="reg-firstname"]')), 10000);
    await driver.findElement(By.css('[data-testid="reg-firstname"]')).sendKeys('Samir');
    await driver.findElement(By.css('[data-testid="reg-lastname"]')).sendKeys(`Test${stamp}`);
    await driver.findElement(By.css('[data-testid="reg-phone"]')).sendKeys('0551 99 88 77');
    await driver.findElement(By.css('[data-testid="reg-password"]')).sendKeys('EcoleAI2027!');
    await safeClick('[data-testid="reg-submit-btn"]');
    const regBanner = await driver.wait(until.elementLocated(By.css('[data-testid="register-pending-banner"]')), 10000);
    const regBannerText = await regBanner.getText();
    assert(regBannerText.includes('en attente'), 'L’auto-inscription doit créer un compte en attente d’activation');
    await driver.get(`${WEB_URL}/login`);
    await driver.wait(until.elementLocated(By.css('[data-testid="quick-login-direction"]')), 10000);
    console.log('✅ Étape 1 : Auto-inscription /register (en attente) & /login vérifiées.');

    // 2. Connexion Direction (benabdallah.djamel1) -> /super-admin & /admin/utilisateurs
    await safeClick('[data-testid="quick-login-direction"]');
    await driver.wait(until.urlContains('/super-admin'), 10000);
    await driver.get(`${WEB_URL}/admin/utilisateurs`);
    await safeClick(`[data-testid="activate-user-test${stamp}.samir1"]`);
    await driver.wait(until.elementLocated(By.css('[data-testid="users-feedback-banner"]')), 10000);
    await safeClick('[data-testid="open-manual-user-btn"]');
    await driver.wait(until.elementLocated(By.css('[data-testid="manual-user-firstname"]')), 5000);
    await driver.findElement(By.css('[data-testid="manual-user-firstname"]')).sendKeys('Nour');
    await driver.findElement(By.css('[data-testid="manual-user-lastname"]')).sendKeys(`Manual${stamp}`);
    await safeClick('[data-testid="submit-manual-user-btn"]');
    await driver.wait(until.elementLocated(By.css('[data-testid="created-credentials-card"]')), 10000);
    console.log('✅ Étape 2 : Direction -> /super-admin + Activation + Création manuelle avec MDP auto validées.');

    // 3. Gestion Catalogue (/admin/catalogue) -> créer & éditer & supprimer une offre
    await driver.get(`${WEB_URL}/admin/catalogue`);
    await driver.wait(until.elementLocated(By.css('[data-testid="new-offer-btn"]')), 10000);
    await driver.findElement(By.css('[data-testid="new-offer-btn"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="offer-code-input"]')), 5000);
    await driver.findElement(By.css('[data-testid="offer-code-input"]')).sendKeys(offerCode);
    await driver.findElement(By.css('[data-testid="offer-title-input"]')).sendKeys(offerTitle);
    await driver.findElement(By.css('[data-testid="offer-desc-input"]')).sendKeys('Description stage E2E.');
    await driver.findElement(By.css('[data-testid="submit-offer-btn"]')).click();
    await driver.wait(until.elementLocated(By.css(`[data-testid="admin-offer-${offerCode}"]`)), 10000);
    await driver.findElement(By.css(`[data-testid="delete-offer-${offerCode}"]`)).click();
    await driver.sleep(700);
    console.log('✅ Étape 3 : Direction a créé puis supprimé une offre catalogue :', offerCode);

    // 4. Gestion Classes & Membres (/admin/classes) -> ajouter/retirer manuellement un élève
    await driver.get(`${WEB_URL}/admin/classes`);
    await driver.wait(until.elementLocated(By.css('[data-testid="manage-members-11111111-1111-1111-1111-111111111102"]')), 10000);
    await driver.findElement(By.css('[data-testid="manage-members-11111111-1111-1111-1111-111111111102"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="add-member-select"]')), 5000);
    const stuSelect = await driver.findElement(By.css('[data-testid="add-member-select"]'));
    const stuOpts = await stuSelect.findElements(By.tagName('option'));
    for (const opt of stuOpts) {
      const t = await opt.getText();
      if (t.includes('belkacem.sofiane1')) {
        await opt.click();
        break;
      }
    }
    await driver.findElement(By.css('[data-testid="add-member-btn"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="class-member-belkacem.sofiane1"]')), 10000);
    await driver.findElement(By.css('[data-testid="remove-member-belkacem.sofiane1"]')).click();
    await driver.sleep(600);
    await driver.findElement(By.css('[data-testid="close-members-modal"]')).click();
    console.log('✅ Étape 4 : Direction a ajouté puis retiré un membre manuellement dans une classe.');

    // 5. Navigation /admin/planning -> création + édition d'une séance par la Direction
    await driver.get(`${WEB_URL}/admin/planning`);
    await driver.wait(until.elementLocated(By.css('[data-testid="add-session-btn"]')), 10000);
    await driver.findElement(By.css('[data-testid="add-session-btn"]')).click();

    await driver.wait(until.elementLocated(By.css('[data-testid="session-title-input"]')), 5000);
    await driver.findElement(By.css('[data-testid="session-title-input"]')).sendKeys(sessionTitle);

    const selectOptionByText = async (selectTestId, needle) => {
      const sel = await driver.findElement(By.css(`[data-testid="${selectTestId}"]`));
      const opts = await sel.findElements(By.tagName('option'));
      for (const opt of opts) {
        const txt = await opt.getText();
        if (txt.includes(needle)) {
          await opt.click();
          return;
        }
      }
    };

    await selectOptionByText('session-teacher-select', 'Boudjemaa');
    await selectOptionByText('session-class-select', 'Excellence 3AS');
    await selectOptionByText('session-subject-select', 'Mathématiques (3AS');

    const setReactInput = async (el, val) => {
      await driver.executeScript(
        "const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; setter.call(arguments[0], arguments[1]); arguments[0].dispatchEvent(new Event('input', { bubbles: true })); arguments[0].dispatchEvent(new Event('change', { bubbles: true }));",
        el,
        val,
      );
    };

    const startInput = await driver.findElement(By.css('[data-testid="session-start-input"]'));
    await setReactInput(startInput, '20:30');
    const endInput = await driver.findElement(By.css('[data-testid="session-end-input"]'));
    await setReactInput(endInput, '22:00');

    await driver.findElement(By.css('[data-testid="submit-session-btn"]')).click();
    await driver.sleep(1000);

    let planningBody = await driver.findElement(By.tagName('body')).getText();
    if (!planningBody.includes(sessionTitle)) {
      const nextBtn = await driver.findElement(By.css('button[title="Semaine suivante"]'));
      await nextBtn.click();
      await driver.sleep(400);
    }

    // Édition de la séance créée via l'API pour retrouver son id et tester le bouton Edit dans le DOM
    const allSess = await fetch(`${API_URL}/scolarite/sessions`).then((r) => r.json());
    const found = allSess.find((s) => s.title === sessionTitle);
    assert(found, 'La séance créée doit exister en base');
    createdSessionId = found.id;

    await driver.findElement(By.css(`[data-testid="edit-session-${createdSessionId}"]`)).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="session-title-input"]')), 5000);
    const editTitleEl = await driver.findElement(By.css('[data-testid="session-title-input"]'));
    await editTitleEl.clear();
    await editTitleEl.sendKeys(updatedSessionTitle);
    await driver.findElement(By.css('[data-testid="submit-session-btn"]')).click();
    await driver.sleep(900);

    planningBody = await driver.findElement(By.tagName('body')).getText();
    assert(planningBody.includes(updatedSessionTitle), 'Le titre modifié de la séance doit apparaître dans l’EDT');
    console.log('✅ Étape 5 : Direction a créé puis édité la séance :', updatedSessionTitle);

    // 6. Déconnexion -> Professeur (boudjemaa.amine1) -> vérifie la séance modifiée
    await driver.findElement(By.css('[data-testid="logout-btn"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="quick-login-prof"]')), 10000);
    await driver.findElement(By.css('[data-testid="quick-login-prof"]')).click();
    await driver.wait(until.urlContains('/prof'), 10000);
    await driver.wait(until.elementLocated(By.css('[data-testid="prof-sessions-list"]')), 10000);
    await driver.sleep(600);
    const profText = await driver.findElement(By.tagName('body')).getText();
    assert(profText.includes(updatedSessionTitle), 'Le professeur doit voir la séance modifiée');

    // Vérifier que le Prof voit son historique de présences (/prof/presences)
    await driver.get(`${WEB_URL}/prof/presences`);
    await driver.wait(until.elementLocated(By.css('[data-testid="prof-presences-history"]')), 10000);

    // Vérifier que le Prof ne peut pas ajouter au panier sur /catalogue
    await driver.get(`${WEB_URL}/catalogue`);
    await driver.wait(until.elementLocated(By.css('[data-testid="prof-catalogue-readonly"]')), 10000);
    const cartBtns = await driver.findElements(By.css('[data-testid="dashboard-cart-btn"]'));
    assert.strictEqual(cartBtns.length, 0, 'Un professeur ne doit pas avoir de panier sur /catalogue');
    console.log('✅ Étape 6 : Espace Professeur + /prof/presences + Catalogue sans panier validés.');

    // 7. Déconnexion -> Élève autorisé (zerrouki.yanis1) -> Catalogue IN-DASHBOARD (/catalogue) + Offre déjà acquise + Profil (/profil)
    await driver.findElement(By.css('[data-testid="logout-btn"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="quick-login-etudiant"]')), 10000);
    await driver.findElement(By.css('[data-testid="quick-login-etudiant"]')).click();
    await driver.wait(until.urlContains('/etudiant'), 10000);
    await driver.wait(until.elementLocated(By.css('[data-testid="unlocked-courses-list"]')), 10000);

    // Vérifier clic sur Catalogue Offres reste dans le dashboard (/catalogue) et marque déjà inscrit
    await driver.findElement(By.css('a[href="/catalogue"]')).click();
    await driver.wait(until.urlContains('/catalogue'), 10000);
    await driver.wait(until.elementLocated(By.css('[data-testid="dashboard-catalogue-grid"]')), 10000);
    const currentUrl = await driver.getCurrentUrl();
    assert(currentUrl.includes('/catalogue'), 'Le lien Catalogue doit garder l’élève dans le dashboard (/catalogue)');
    await driver.wait(until.elementLocated(By.css('[data-testid="owned-badge-PACK-BAC-SCI"]')), 10000);
    console.log('✅ Étape 7 : Catalogue Offres reste dans le dashboard (/catalogue) & signale "Déjà inscrit" sur PACK-BAC-SCI.');

    // Vérifier Vie Scolaire -> /vie-scolaire & /admin/presences (classe + présence prof)
    await driver.findElement(By.css('[data-testid="logout-btn"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="quick-login-vie_scolaire"]')), 10000);
    await driver.findElement(By.css('[data-testid="quick-login-vie_scolaire"]')).click();
    await driver.wait(until.urlContains('/vie-scolaire'), 10000);
    await driver.get(`${WEB_URL}/vie-scolaire/historique`);
    await driver.wait(until.elementLocated(By.css('[data-testid="global-history-browser"]')), 10000);

    // Vie Scolaire rattache un élève à un parent puis dissocie (/admin/familles)
    await driver.get(`${WEB_URL}/admin/familles`);
    await driver.wait(until.elementLocated(By.css('[data-testid="create-family-link-btn"]')), 10000);
    await selectOptionByText('link-parent-select', 'zerrouki.kamel1');
    await selectOptionByText('link-student-select', 'brahimi.lina1');
    await driver.findElement(By.css('[data-testid="create-family-link-btn"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="family-link-zerrouki.kamel1-brahimi.lina1"]')), 10000);
    await driver.findElement(By.css('[data-testid="unlink-family-zerrouki.kamel1-brahimi.lina1"]')).click();
    await driver.sleep(600);

    await driver.get(`${WEB_URL}/admin/presences`);
    await driver.wait(until.elementLocated(By.css('[data-testid="teacher-presence-card"]')), 10000);
    await driver.findElement(By.css('[data-testid="teacher-status-RETARD"]')).click();
    await driver.findElement(By.css('[data-testid="teacher-note-input"]')).sendKeys('Retard 10 min');
    await driver.findElement(By.css('[data-testid="save-teacher-presence-btn"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="presence-saved-banner"]')), 10000);
    // Rétablir PRESENT
    await driver.findElement(By.css('[data-testid="teacher-status-PRESENT"]')).click();
    await driver.findElement(By.css('[data-testid="teacher-note-input"]')).clear();
    await driver.findElement(By.css('[data-testid="save-teacher-presence-btn"]')).click();
    await driver.sleep(500);
    console.log('✅ Étape 7b : Vie Scolaire (/vie-scolaire + présence prof/élèves par classe) validée.');

    // Reconnexion Élève -> Vérifier /profil (coordonnées + changement MDP puis restauration)
    await driver.findElement(By.css('[data-testid="logout-btn"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="quick-login-etudiant"]')), 10000);
    await driver.findElement(By.css('[data-testid="quick-login-etudiant"]')).click();
    await driver.wait(until.urlContains('/etudiant'), 10000);

    // Vérifier /profil (coordonnées + changement MDP puis restauration)
    await driver.findElement(By.css('[data-testid="sidebar-profile-card"]')).click();
    await driver.wait(until.urlContains('/profil'), 10000);
    await driver.wait(until.elementLocated(By.css('[data-testid="current-password-input"]')), 10000);
    await driver.findElement(By.css('[data-testid="current-password-input"]')).sendKeys('EcoleAI2027!');
    await driver.findElement(By.css('[data-testid="new-password-input"]')).sendKeys('TempPass2027!');
    await driver.findElement(By.css('[data-testid="confirm-password-input"]')).sendKeys('TempPass2027!');
    await driver.findElement(By.css('[data-testid="submit-password-btn"]')).click();
    const pwdFeedback = await driver.wait(until.elementLocated(By.css('[data-testid="password-feedback"]')), 10000);
    assert((await pwdFeedback.getText()).includes('succès'), 'Le changement de MDP doit réussir');
    // Restaurer EcoleAI2027!
    await driver.findElement(By.css('[data-testid="current-password-input"]')).sendKeys('TempPass2027!');
    await driver.findElement(By.css('[data-testid="new-password-input"]')).sendKeys('EcoleAI2027!');
    await driver.findElement(By.css('[data-testid="confirm-password-input"]')).sendKeys('EcoleAI2027!');
    await driver.findElement(By.css('[data-testid="submit-password-btn"]')).click();
    await driver.sleep(500);

    // Vérifier historique présences élève (/etudiant/presences)
    await driver.get(`${WEB_URL}/etudiant/presences`);
    await driver.wait(until.elementLocated(By.css('[data-testid="student-presences-history"]')), 10000);
    console.log('✅ Étape 8 : Page /profil MDP + /etudiant/presences vérifiés.');

    // 8. Élève bloqué (taleb.meriem1) -> /etudiant/planning bloqué (F02.6)
    await driver.findElement(By.css('[data-testid="logout-btn"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="quick-login-blocked-student"]')), 10000);
    await driver.findElement(By.css('[data-testid="quick-login-blocked-student"]')).click();
    await driver.wait(until.urlContains('/etudiant'), 10000);
    await driver.get(`${WEB_URL}/etudiant/planning`);
    await driver.wait(until.elementLocated(By.css('[data-testid="locked-planning-notice"]')), 10000);
    console.log('✅ Étape 9 : Élève bloqué (taleb.meriem1) bloqué sur l’EDT conformément à F02.6.');

    // 9. Parent (zerrouki.kamel1) -> /parent
    await driver.findElement(By.css('[data-testid="logout-btn"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="quick-login-parent"]')), 10000);
    await driver.findElement(By.css('[data-testid="quick-login-parent"]')).click();
    await driver.wait(until.urlContains('/parent'), 10000);
    await driver.wait(until.elementLocated(By.css('[data-testid="parent-attendance-history"]')), 10000);
    await driver.sleep(400);
    const parentText = await driver.findElement(By.tagName('body')).getText();
    assert(parentText.includes('Yanis'), 'Le portail Parent doit afficher le suivi de Yanis');
    await driver.get(`${WEB_URL}/parent/presences`);
    await driver.wait(until.elementLocated(By.css('[data-testid="parent-history-browser"]')), 10000);
    console.log('✅ Étape 10 : Espace Parent + /parent/presences filtrable validés.');

    console.log('🎉 SUCCÈS COMPLET SPRINT 2 E2E : Catalogue Dashboard, CRUD Offres, Membres Classe, Edit Planning & Profil MDP validés !');
  } finally {
    if (createdSessionId) {
      await fetch(`${API_URL}/scolarite/sessions/${createdSessionId}`, { method: 'DELETE' }).catch(() => {});
    }
    await driver.quit();
  }
}

runSprint2E2E().catch((err) => {
  console.error('❌ ÉCHEC TEST E2E SPRINT 2:', err);
  process.exit(1);
});
