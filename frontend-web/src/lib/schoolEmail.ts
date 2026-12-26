// Générateur d'adresse email scolaire normalisée (ex: Souhaib BELMAKSENE -> s.belmaksene@monecoleenlive.fr)
export function generateSchoolEmail(firstName: string, lastName: string): string {
  const cleanFirst = (firstName || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");

  const cleanLast = (lastName || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");

  if (!cleanFirst && !cleanLast) return "utilisateur@monecoleenlive.fr";
  if (!cleanFirst) return `${cleanLast}@monecoleenlive.fr`;
  if (!cleanLast) return `${cleanFirst}@monecoleenlive.fr`;

  const initial = cleanFirst.charAt(0);
  return `${initial}.${cleanLast}@monecoleenlive.fr`;
}
