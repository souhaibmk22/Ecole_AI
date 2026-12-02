import { AccessStatus, PaymentMode } from '@prisma/client';
import {
  buildBasePseudo,
  calculateCartTotalDa,
  generatePaymentInstallments,
  isAccessGranted,
} from './business-rules';

describe('Règles métier Ecole_AI (Dinars DA, Pseudo & Matrice 4 Statuts)', () => {
  describe('calculateCartTotalDa', () => {
    it('calcule correctement le montant total en Dinars Algériens (DA)', () => {
      const total = calculateCartTotalDa([
        { priceDa: 3500, quantity: 1 }, // Soutien Maths 3AS
        { priceDa: 9500, quantity: 1 }, // Pack Réussite BAC
      ]);
      expect(total).toBe(13000);
    });

    it('rejette un prix négatif ou une quantité nulle', () => {
      expect(() => calculateCartTotalDa([{ priceDa: -100, quantity: 1 }])).toThrow();
      expect(() => calculateCartTotalDa([{ priceDa: 3500, quantity: 0 }])).toThrow();
    });
  });

  describe('generatePaymentInstallments', () => {
    it('génère 1 seule tranche en mode COMPTANT', () => {
      const result = generatePaymentInstallments(9500, PaymentMode.COMPTANT);
      expect(result).toHaveLength(1);
      expect(result[0].amountDa).toBe(9500);
    });

    it('répartit un montant avec reste entier en 3 versements sans perte de dinar', () => {
      const result = generatePaymentInstallments(10000, PaymentMode.ECHEANCIER_3);
      expect(result).toHaveLength(3);
      expect(result[0].amountDa).toBe(3334);
      expect(result[1].amountDa).toBe(3333);
      expect(result[2].amountDa).toBe(3333);
      expect(result.reduce((s, x) => s + x.amountDa, 0)).toBe(10000);
    });
  });

  describe('Matrice des 4 statuts d’autorisation (Feature F02.6)', () => {
    it('autorise uniquement VALIDE_AUTORISE et NON_VALIDE_AUTORISE', () => {
      expect(isAccessGranted(AccessStatus.VALIDE_AUTORISE)).toBe(true);
      expect(isAccessGranted(AccessStatus.NON_VALIDE_AUTORISE)).toBe(true);
      expect(isAccessGranted(AccessStatus.VALIDE_NON_AUTORISE)).toBe(false);
      expect(isAccessGranted(AccessStatus.NON_VALIDE_NON_AUTORISE)).toBe(false);
    });
  });

  describe('buildBasePseudo', () => {
    it('normalise les accents et caractères spéciaux pour nom.prenom', () => {
      expect(buildBasePseudo('Yánis', 'Ben-Abdallah')).toBe('benabdallah.yanis');
    });
  });
});
