const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const fs = require('fs');
const path = require('path');

const WEB_URL = process.env.WEB_URL || 'http://localhost:3005';
const API_DOCS_URL = process.env.API_DOCS_URL || 'http://localhost:4000/api/docs';
const OUT_DIR = path.resolve(__dirname, '../docs/sources/screenshots');

async function saveShot(driver, filename) {
  const b64 = await driver.takeScreenshot();
  const fullPath = path.join(OUT_DIR, filename);
  fs.writeFileSync(fullPath, b64, 'base64');
  console.log(`📸 Capture enregistrée : ${filename}`);
  return fullPath;
}

async function runCapture() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const options = new chrome.Options();
  options.addArguments('--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1440,900');

  const driver = await new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();

  try {
    // 1. Hero / Landing Page
    await driver.get(WEB_URL);
    await driver.wait(until.elementLocated(By.css('[data-testid="offer-card-PACK-BAC-SCI"]')), 10000);
    await driver.sleep(900);
    await saveShot(driver, '01_landing_hero.png');

    // 2. Catalogue des offres en DA
    const catEl = await driver.findElement(By.id('catalogue'));
    await driver.executeScript('arguments[0].scrollIntoView({behavior: "instant", block: "start"});', catEl);
    await driver.sleep(800);
    await saveShot(driver, '02_catalogue_da.png');

    // 3. Fiche unité 5 onglets (clic sur le bouton livre du Pack BAC)
    const card = await driver.findElement(By.css('[data-testid="offer-card-PACK-BAC-SCI"]'));
    const infoBtn = await card.findElement(By.css('button[title="Voir la fiche unité"]'));
    await driver.executeScript('arguments[0].click();', infoBtn);
    await driver.sleep(600);
    await saveShot(driver, '03_fiche_unite_modal.png');

    // Fermer la fiche
    await driver.actions().sendKeys('\uE00C').perform(); // ESC
    await driver.sleep(300);
    // Cliquer sur le bouton fermer de la modal si encore présente
    try {
      const closeBtn = await driver.findElement(By.css('.fixed.inset-0 button'));
      await driver.executeScript('arguments[0].click();', closeBtn);
    } catch {}
    await driver.sleep(400);

    // 4. Ajout au panier et ouverture du tiroir Panier (Étape 1)
    const addBtn = await driver.findElement(By.css('[data-testid="add-offer-PACK-BAC-SCI"]'));
    await driver.executeScript('arguments[0].click();', addBtn);
    await driver.executeScript('window.scrollTo({top: 0, behavior: "instant"});');
    await driver.sleep(400);
    await driver.findElement(By.css('[data-testid="open-cart-btn"]')).click();
    await driver.sleep(700);
    await saveShot(driver, '04_panier_etape1.png');

    // Passer à l'étape 3 (Échéancier)
    await driver.findElement(By.css('[data-testid="cart-next-info-btn"]')).click();
    await driver.sleep(400);
    await driver.findElement(By.css('[data-testid="cart-next-payment-btn"]')).click();
    await driver.sleep(500);
    await saveShot(driver, '05_panier_echeancier_da.png');

    // 5. Espace Élève - Cas bloqué (taleb.meriem1 -> VALIDE_NON_AUTORISE)
    await driver.get(`${WEB_URL}/etudiant`);
    await driver.wait(until.elementLocated(By.css('[data-testid="portal-student-select"]')), 10000);
    await driver.sleep(500);
    await saveShot(driver, '06_espace_eleve_autorise.png');

    const selectEl = await driver.findElement(By.css('[data-testid="portal-student-select"]'));
    const optionsList = await selectEl.findElements(By.tagName('option'));
    for (const opt of optionsList) {
      const txt = await opt.getText();
      if (txt.includes('taleb.meriem1')) {
        await opt.click();
        break;
      }
    }
    await driver.sleep(700);
    await saveShot(driver, '07_espace_eleve_bloque.png');

    // 6. Administration & Caisse DA (Matrice 4 statuts)
    await driver.get(`${WEB_URL}/admin`);
    await driver.wait(until.elementLocated(By.css('[data-testid="admin-enrollment-INS-2026-0001"]')), 10000);
    await driver.sleep(700);
    await saveShot(driver, '08_admin_caisse_4statuts.png');

    // 7. Documentation Swagger API Gateway
    await driver.get(API_DOCS_URL);
    await driver.sleep(1000);
    await saveShot(driver, '09_swagger_microservices.png');

    console.log('✅ Toutes les captures d’écran réelles ont été générées !');
  } finally {
    await driver.quit();
  }
}

runCapture().catch((err) => {
  console.error('❌ Erreur capture:', err);
  process.exit(1);
});
