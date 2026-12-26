const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const assert = require('assert');

const WEB_URL = process.env.WEB_URL || 'http://localhost:3005';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'EcoleAI2027!';

async function loginAs(driver, email, password = DEMO_PASSWORD) {
  await driver.manage().deleteAllCookies();
  await driver.get(`${WEB_URL}/login`);
  await driver.wait(until.elementLocated(By.css('input[type="email"], input[name="identifier"], input[type="text"]')), 10000);
  const idInput = await driver.findElement(By.css('input[type="email"], input[name="identifier"], input[type="text"]'));
  const pwdInput = await driver.findElement(By.css('input[type="password"]'));
  await idInput.clear();
  await idInput.sendKeys(email);
  await pwdInput.clear();
  await pwdInput.sendKeys(password);
  const submitBtn = await driver.findElement(By.css('button[type="submit"]'));
  await submitBtn.click();
  await driver.wait(async () => {
    const url = await driver.getCurrentUrl();
    return !url.includes('/login');
  }, 15000);
}

async function runUnifiedE2E() {
  console.log('🧪 Démarrage Suite E2E Selenium — Frontend Unifié École SoutienPlus...');
  const options = new chrome.Options();
  options.addArguments('--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1440,900');

  const driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();

  try {
    // 1. Vitrine publique & absence totale d'Euro
    await driver.get(WEB_URL);
    await driver.sleep(1000);
    const homeText = await driver.findElement(By.tagName('body')).getText();
    assert(!homeText.includes('€'), 'Aucun symbole Euro (€) ne doit apparaître sur la vitrine');
    console.log('✅ 1/8 Vitrine publique chargée sans Euro (€).');

    // 2. Page /register accessible
    await driver.get(`${WEB_URL}/register`);
    await driver.wait(until.elementLocated(By.css('form')), 10000);
    const regText = await driver.findElement(By.tagName('body')).getText();
    assert(regText.includes('Créer un compte'), 'La page /register doit s’afficher');
    console.log('✅ 2/8 Page auto-inscription /register vérifiée.');

    // 3. Connexion Direction → Vérification sidebar Gouvernance (non Élève)
    await loginAs(driver, 'direction@ecole-ai.dz');
    await driver.wait(until.urlContains('/super-admin'), 10000);
    await driver.sleep(500);
    const dirBody = await driver.findElement(By.tagName('body')).getText();
    assert(dirBody.includes('Caisse & Finances') || dirBody.includes('Gouvernance'), 'Direction doit voir sa barre latérale Direction');
    assert(!dirBody.includes('Mes Notes & Progrès'), 'Direction ne doit plus voir le menu Élève');
    console.log('✅ 3/8 Direction connectée avec la bonne sidebar Gouvernance & Caisse.');

    // 4. Caisse & Catalogue DA
    await driver.get(`${WEB_URL}/admin/caisse`);
    await driver.sleep(800);
    const caisseText = await driver.findElement(By.tagName('body')).getText();
    assert(!caisseText.includes('€'), 'Caisse ne doit afficher que des Dinars (DA)');
    await driver.get(`${WEB_URL}/admin/catalogue`);
    await driver.sleep(800);
    console.log('✅ 4/8 Pages /admin/caisse et /admin/catalogue chargées.');

    // 5. Présences paginées & Pointage Profs
    await driver.get(`${WEB_URL}/admin/presences`);
    await driver.sleep(800);
    const presButtons = await driver.findElements(By.xpath("//button[contains(., 'Historique paginé')]"));
    assert(presButtons.length > 0, 'L’onglet Historique paginé & Présence Profs doit exister');
    await presButtons[0].click();
    await driver.sleep(800);
    const presText = await driver.findElement(By.tagName('body')).getText();
    assert(presText.includes('Pointage Présence Enseignant'), 'Le panneau présence enseignant doit apparaître');
    console.log('✅ 5/8 Historique paginé serveur & pointage profs vérifiés.');

    // 6. Messagerie — Onglet Supervision Mineurs
    await driver.get(`${WEB_URL}/admin/messages`);
    await driver.sleep(800);
    const msgText = await driver.findElement(By.tagName('body')).getText();
    assert(msgText.includes('Supervision Mineurs'), 'L’onglet Supervision Mineurs doit être présent pour la Direction');
    console.log('✅ 6/8 Onglet Supervision Mineurs présent dans /admin/messages.');

    // 7. Connexion Prof → /prof/devoirs & /prof/disponibilites
    await loginAs(driver, 'amine.prof@ecole-ai.dz');
    await driver.get(`${WEB_URL}/prof/disponibilites`);
    await driver.sleep(800);
    const dispoText = await driver.findElement(By.tagName('body')).getText();
    assert(dispoText.includes('Disponibilités'), 'La page /prof/disponibilites doit s’afficher');
    await driver.get(`${WEB_URL}/profil`);
    await driver.sleep(800);
    const profProfilText = await driver.findElement(By.tagName('body')).getText();
    assert(profProfilText.includes('Changer de mot de passe'), 'La page /profil doit permettre le changement de MDP');
    console.log('✅ 7/8 Pages /prof/disponibilites et /profil vérifiées.');

    // 8. Connexion Parent → /parent/paiements
    await loginAs(driver, 'kamel.parent@ecole-ai.dz');
    await driver.get(`${WEB_URL}/parent/paiements`);
    await driver.sleep(800);
    const payText = await driver.findElement(By.tagName('body')).getText();
    assert(!payText.includes('€'), 'Aucun Euro sur /parent/paiements');
    console.log('✅ 8/8 Portail /parent/paiements vérifié en Dinars (DA).');

    console.log('🎉 SUCCÈS COMPLET : 8/8 scénarios E2E du frontend unifié validés !');
  } finally {
    await driver.quit();
  }
}

runUnifiedE2E().catch((err) => {
  console.error('❌ ÉCHEC SUITE E2E UNIFIÉE:', err);
  process.exit(1);
});
