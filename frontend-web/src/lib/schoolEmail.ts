// Générateur d'adresse email scolaire normalisée et unique (ex: Souhaib BELMAKSENE -> s.belmaksene@ecole-ai.dz, puis s.belmaksene2@ecole-ai.dz)
export function generateSchoolEmail(
  firstName: string,
  lastName: string,
  existingEmails: string[] = []
): string {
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

  let base = "utilisateur";
  if (!cleanFirst && !cleanLast) base = "utilisateur";
  else if (!cleanFirst) base = cleanLast;
  else if (!cleanLast) base = cleanFirst;
  else base = `${cleanFirst.charAt(0)}.${cleanLast}`;

  const taken = new Set(existingEmails.map((e) => (e || "").trim().toLowerCase()));
  let candidate = `${base}@ecole-ai.dz`;
  let counter = 2;
  while (taken.has(candidate)) {
    candidate = `${base}${counter}@ecole-ai.dz`;
    counter += 1;
  }
  return candidate;
}
