import { AccessStatus, PaymentMode } from '@prisma/client';

/**
 * Calcule le montant total du panier en Dinars Algériens (DA)
 * et génère les tranches d'échéancier correspondantes.
 */
export function calculateCartTotalDa(items: { priceDa: number; quantity: number }[]): number {
  return items.reduce((sum, item) => {
    if (item.priceDa < 0 || item.quantity <= 0) {
      throw new Error('Prix et quantité doivent être strictement positifs');
    }
    return sum + item.priceDa * item.quantity;
  }, 0);
}

export function generatePaymentInstallments(
  totalAmountDa: number,
  paymentMode: PaymentMode,
  baseDate: Date = new Date(),
): { installmentNum: number; amountDa: number; dueDate: Date }[] {
  const countMap: Record<PaymentMode, number> = {
    COMPTANT: 1,
    ECHEANCIER_2: 2,
    ECHEANCIER_3: 3,
    ECHEANCIER_4: 4,
  };
  const count = countMap[paymentMode] || 1;
  const baseInstallment = Math.floor(totalAmountDa / count);
  const remainder = totalAmountDa - baseInstallment * count;

  const schedules: { installmentNum: number; amountDa: number; dueDate: Date }[] = [];
  for (let i = 0; i < count; i++) {
    const dueDate = new Date(baseDate);
    dueDate.setMonth(dueDate.getMonth() + i);
    schedules.push({
      installmentNum: i + 1,
      amountDa: i === 0 ? baseInstallment + remainder : baseInstallment,
      dueDate,
    });
  }
  return schedules;
}

/**
 * Évalue si un apprenant est autorisé à accéder aux classes, ressources et cours
 * selon la matrice des 4 statuts (Réunion 09/11 & Feature F02.6).
 */
export function isAccessGranted(accessStatus: AccessStatus): boolean {
  return (
    accessStatus === AccessStatus.VALIDE_AUTORISE ||
    accessStatus === AccessStatus.NON_VALIDE_AUTORISE
  );
}

/**
 * Génère un pseudo unique basé sur le nom + prénom + suffixe numérique (Réunion 09/11).
 */
export function buildBasePseudo(firstName: string, lastName: string): string {
  const clean = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  return `${clean(lastName)}.${clean(firstName)}`;
}

