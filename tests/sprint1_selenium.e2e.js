const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const assert = require('assert');

const WEB_URL = process.env.WEB_URL || 'http://localhost:3005';

async function runE2E() {
  console.log('🧪 Démarrage du test E2E Selenium — Landing Page & Sprint 1 Ecole_AI...');

  const options = new chrome.Options();
  options.addArguments('--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1440,900');

  const driver = await new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();

  try {
    // 1. Chargement de la Landing Page + Catalogue en Dinars Algériens (DA)
    await driver.get(WEB_URL);
    await driver.wait(until.elementLocated(By.css('[data-testid="offer-card-PACK-BAC-SCI"]')), 10000);
    const bodyText = await driver.findElement(By.tagName('body')).getText();
    assert(bodyText.includes('DA'), 'Les tarifs doivent être affichés en Dinars Algériens (DA)');
    assert(!bodyText.includes('€'), 'Aucun tarif en Euro (€) ne doit apparaître');
    assert(bodyText.includes('Sidi Bel Abbès'), 'Le contexte algérien (Sidi Bel Abbès) doit être présent');
    console.log('✅ Étape 1 : Landing Page & Catalogue algérien en Dinars (DA) chargés sans Euro.');

    // 2. Ajout du Pack BAC Sciences au panier & ouverture du Drawer
    const addBtn = await driver.findElement(By.css('[data-testid="add-offer-PACK-BAC-SCI"]'));
    await driver.executeScript('arguments[0].scrollIntoView({behavior: "instant", block: "center"});', addBtn);
    await driver.sleep(700);
    await driver.executeScript('arguments[0].click();', addBtn);

    await driver.executeScript('window.scrollTo({top: 0, behavior: "instant"});');
    await driver.sleep(400);
    await driver.findElement(By.css('[data-testid="open-cart-btn"]')).click();
    const totalEl = await driver.wait(until.elementLocated(By.css('[data-testid="cart-total-da"]')), 5000);
    await driver.wait(until.elementIsVisible(totalEl), 5000);
    await driver.sleep(400);
    const totalTextRaw = await totalEl.getText();
    const totalText = totalTextRaw.replace(/\s+/g, ' ').trim();
    assert(totalText.includes('9 500 DA') || totalText.includes('9500 DA'), `Total attendu 9 500 DA, reçu: ${totalText}`);
    console.log('✅ Étape 2 : Panier calculé automatiquement en DA :', totalText);

    // 3. Tunnel en 3 étapes : Panier -> Élève & Campus -> Règlement & Validation
    await driver.findElement(By.css('[data-testid="cart-next-info-btn"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="student-select"]')), 5000);
    await driver.findElement(By.css('[data-testid="cart-next-payment-btn"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="validate-enrollment-btn"]')), 5000);
    await driver.findElement(By.css('[data-testid="validate-enrollment-btn"]')).click();

    const banner = await driver.wait(until.elementLocated(By.css('[data-testid="enrollment-success-banner"]')), 10000);
    const bannerText = await banner.getText();
    assert(bannerText.includes('NON_VALIDE_NON_AUTORISE'), 'Le statut initial doit bloquer l’accès (NON_VALIDE_NON_AUTORISE)');
    console.log('✅ Étape 3 : Inscription pédagogique validée via le tunnel 3 étapes.');

    // 4. Connexion en tant qu'élève bloqué (taleb.meriem1) & vérification règle F02.6 dans l'Espace Élève
    await driver.get(`${WEB_URL}/login`);
    await driver.wait(until.elementLocated(By.css('[data-testid="quick-login-blocked-student"]')), 10000);
    await driver.findElement(By.css('[data-testid="quick-login-blocked-student"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="access-status-card"]')), 10000);
    await driver.sleep(500);
    const statusCardText = await driver.findElement(By.css('[data-testid="access-status-card"]')).getText();
    assert(statusCardText.includes('ACCÈS REFUSÉ'), 'L’élève VALIDE_NON_AUTORISE doit être bloqué');
    await driver.wait(until.elementLocated(By.css('[data-testid="locked-courses-notice"]')), 5000);
    console.log('✅ Étape 4 : Règle F02.6 vérifiée — élève impayé bloqué.');

    // 5. Déconnexion -> Connexion Admin -> Console Admin & Caisse DA
    await driver.findElement(By.css('[data-testid="logout-btn"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="quick-login-admin"]')), 10000);
    await driver.findElement(By.css('[data-testid="quick-login-admin"]')).click();
    await driver.wait(until.elementLocated(By.css('[data-testid="admin-enrollment-INS-2026-0001"]')), 10000);
    const adminText = await driver.findElement(By.tagName('body')).getText();
    assert(adminText.includes('INS-2026-0001'), 'Les dossiers d’inscription doivent apparaître dans la console Admin');
    console.log('✅ Étape 5 : Console Admin & Caisse DA vérifiée.');

    console.log('🎉 SUCCÈS COMPLET : Landing Page + Tunnel 3 étapes + API NestJS validés !');
  } finally {
    await driver.quit();
  }
}

runE2E().catch((err) => {
  console.error('❌ ÉCHEC TEST E2E SELENIUM:', err);
  process.exit(1);
});
