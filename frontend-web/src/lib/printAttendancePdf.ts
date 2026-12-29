export interface PrintableAttendanceItem {
  personName?: string;
  studentName?: string;
  teacherName?: string;
  sessionTitle?: string;
  title?: string;
  subjectName?: string;
  className?: string;
  dateIso?: string;
  status?: string;
}

export interface PrintableAttendanceOptions {
  title: string;
  subtitle?: string;
  personLabel?: string;
  items: PrintableAttendanceItem[];
  total?: number;
  stats?: {
    present?: number;
    retard?: number;
    absent?: number;
    excuse?: number;
  } | null;
}

export function filterItemsByPeriod<T extends { dateIso?: string }>(
  items: T[],
  period: string
): T[] {
  if (!period || period === "ALL") return items;
  const now = new Date();
  let start: Date | null = null;
  let end: Date | null = null;

  if (period === "7D") {
    start = new Date(now.getTime() - 7 * 86400000);
  } else if (period === "30D") {
    start = new Date(now.getTime() - 30 * 86400000);
  } else if (period === "90D") {
    start = new Date(now.getTime() - 90 * 86400000);
  } else if (period === "THIS_MONTH") {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
  } else if (period === "LAST_MONTH") {
    start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
  }

  return items.filter((it) => {
    if (!it.dateIso) return true;
    const d = new Date(it.dateIso);
    if (Number.isNaN(d.getTime())) return true;
    if (start && d < start) return false;
    if (end && d > end) return false;
    return true;
  });
}

export function printAttendancePdf(opts: PrintableAttendanceOptions) {
  const presentCount =
    opts.stats?.present ??
    opts.items.filter((i) => (i.status || "PRESENT") === "PRESENT").length;
  const retardCount =
    opts.stats?.retard ??
    opts.items.filter((i) => i.status === "RETARD").length;
  const absentCount =
    opts.stats?.absent ??
    opts.items.filter((i) => i.status === "ABSENT").length;
  const excuseCount =
    opts.stats?.excuse ??
    opts.items.filter((i) => i.status === "EXCUSE").length;
  const totalCount = opts.total ?? opts.items.length;

  const rowsHtml = opts.items
    .map((it) => {
      const person = it.personName || it.studentName || it.teacherName || "—";
      const sessionTitle = it.sessionTitle || it.title || "Séance";
      const subjectName = it.subjectName || "—";
      const className = it.className || "—";
      const dateStr = it.dateIso
        ? new Date(it.dateIso).toLocaleDateString("fr-FR", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "—";
      const status = it.status || "PRESENT";
      return `<tr>
        <td>${person}</td>
        <td>${sessionTitle}</td>
        <td>${subjectName}</td>
        <td>${className}</td>
        <td>${dateStr}</td>
        <td><strong>${status}</strong></td>
      </tr>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>${opts.title}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    body { font-family: Arial, Helvetica, sans-serif; color: #111; font-size: 11px; margin: 0; }
    h1 { margin: 0 0 4px; font-size: 16px; border-bottom: 1.5px solid #111; padding-bottom: 6px; }
    .sub { color: #444; margin: 6px 0 14px; font-size: 10px; }
    .kpis { display: flex; gap: 10px; margin-bottom: 14px; }
    .kpi { border: 1px solid #999; padding: 7px 12px; border-radius: 4px; min-width: 82px; }
    .kpi .label { font-size: 9px; text-transform: uppercase; color: #555; }
    .kpi .val { font-size: 15px; font-weight: bold; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 10px; }
    th, td { border: 1px solid #999; padding: 5px 7px; text-align: left; }
    th { background: #f3f4f6; font-weight: bold; }
    .sig { margin-top: 32px; display: flex; justify-content: space-between; font-size: 10px; }
  </style>
</head>
<body>
  <h1>École SoutienPlus — ${opts.title}</h1>
  <div class="sub">${opts.subtitle ? `${opts.subtitle} • ` : ""}Généré le ${new Date().toLocaleString("fr-DZ")}</div>
  <div class="kpis">
    <div class="kpi"><div class="label">Total</div><div class="val">${totalCount}</div></div>
    <div class="kpi"><div class="label">Présents</div><div class="val">${presentCount}</div></div>
    <div class="kpi"><div class="label">Retards</div><div class="val">${retardCount}</div></div>
    <div class="kpi"><div class="label">Absents</div><div class="val">${absentCount}</div></div>
    <div class="kpi"><div class="label">Excusés</div><div class="val">${excuseCount}</div></div>
  </div>
  <table>
    <thead>
      <tr>
        <th>${opts.personLabel || "Utilisateur"}</th>
        <th>Séance</th>
        <th>Matière</th>
        <th>Classe</th>
        <th>Date</th>
        <th>Statut</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="6" style="text-align:center;">Aucun enregistrement pour cette période.</td></tr>'}
    </tbody>
  </table>
  <div class="sig">
    <div><strong>Vie Scolaire / Administration</strong><br/><br/>Signature : ______________________</div>
    <div><strong>Direction</strong><br/><br/>Cachet &amp; Signature : ______________________</div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

  const win = window.open("", "_blank", "width=920,height=700");
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}
