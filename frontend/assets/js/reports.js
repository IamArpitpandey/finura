Finura.guard();

let reportRows = [];

function defaultRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(1);
  from.setMonth(from.getMonth() - 2);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

async function buildReport() {
  const type = document.getElementById("reportType").value;
  const from = document.getElementById("reportFrom").value;
  const to = document.getElementById("reportTo").value;
  const tbody = document.getElementById("reportBody");
  tbody.innerHTML = `<tr><td colspan="5" class="page-loader">Building report…</td></tr>`;

  try {
    const [{ entries: incomeEntries }, { entries: expenseEntries }] = await Promise.all([
      Finura.get("/income"),
      Finura.get("/expenses"),
    ]);

    const inRange = (d) => {
      const dt = new Date(d).getTime();
      if (from && dt < new Date(from).getTime()) return false;
      if (to && dt > new Date(to).getTime() + 86399999) return false;
      return true;
    };

    let rows = [];
    if (type !== "expense") {
      rows.push(
        ...incomeEntries
          .filter((e) => inRange(e.date))
          .map((e) => ({ date: e.date, type: "Income", label: e.source, category: e.category, amount: e.amount }))
      );
    }
    if (type !== "income") {
      rows.push(
        ...expenseEntries
          .filter((e) => inRange(e.date))
          .map((e) => ({ date: e.date, type: "Expense", label: e.description || "—", category: e.category, amount: e.amount }))
      );
    }
    rows.sort((a, b) => new Date(a.date) - new Date(b.date));
    reportRows = rows;

    const totalIncome = rows.filter((r) => r.type === "Income").reduce((s, r) => s + r.amount, 0);
    const totalExpense = rows.filter((r) => r.type === "Expense").reduce((s, r) => s + r.amount, 0);
    document.getElementById("repIncome").textContent = formatCurrency(totalIncome);
    document.getElementById("repExpense").textContent = formatCurrency(totalExpense);
    const netEl = document.getElementById("repNet");
    netEl.textContent = formatCurrency(totalIncome - totalExpense);
    netEl.className = "value " + (totalIncome - totalExpense >= 0 ? "mint" : "coral");

    document.getElementById("reportMeta").textContent = `${rows.length} entr${rows.length === 1 ? "y" : "ies"}${from || to ? ` · ${from || "…"} to ${to || "…"}` : ""}`;

    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-state">No transactions found in this range.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map(
        (r) => `
        <tr>
          <td>${formatDate(r.date)}</td>
          <td><span class="chip ${r.type === "Income" ? "gold" : ""}">${r.type}</span></td>
          <td>${r.label}</td>
          <td>${r.category}</td>
          <td class="amt ${r.type === "Income" ? "in" : "out"}" style="text-align:right">${r.type === "Income" ? "+" : "−"} ${formatCurrency(r.amount)}</td>
        </tr>`
      )
      .join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Could not build report. ${err.message}</td></tr>`;
  }
}

function exportCsv() {
  if (!reportRows.length) {
    showToast("Build a preview first", "error");
    return;
  }
  const header = ["Date", "Type", "Description/Source", "Category", "Amount"];
  const lines = [header.join(",")];
  reportRows.forEach((r) => {
    const safeLabel = String(r.label).replace(/"/g, '""');
    lines.push([formatDate(r.date), r.type, `"${safeLabel}"`, r.category, r.amount].join(","));
  });
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `finura-report-${todayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("CSV downloaded", "success");
}

function exportPdf() {
  if (!reportRows.length) {
    showToast("Build a preview first", "error");
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.text("Finura — Statement", 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(120);
  const user = Finura.getUser();
  doc.text(`${user?.fullName || ""}  ·  Generated ${formatDate(todayISO())}`, 14, 25);

  doc.autoTable({
    startY: 32,
    head: [["Date", "Type", "Description / Source", "Category", "Amount"]],
    body: reportRows.map((r) => [
      formatDate(r.date),
      r.type,
      r.label,
      r.category,
      `${r.type === "Income" ? "+" : "-"} ${formatCurrency(r.amount).replace("₹", "Rs. ")}`,
    ]),
    headStyles: { fillColor: [17, 21, 29] },
    styles: { fontSize: 9 },
  });

  doc.save(`finura-report-${todayISO()}.pdf`);
  showToast("PDF downloaded", "success");
}

document.addEventListener("DOMContentLoaded", () => {
  const { from, to } = defaultRange();
  document.getElementById("reportFrom").value = from;
  document.getElementById("reportTo").value = to;

  buildReport();

  document.getElementById("buildReportBtn").addEventListener("click", buildReport);
  document.getElementById("exportCsvBtn").addEventListener("click", exportCsv);
  document.getElementById("exportPdfBtn").addEventListener("click", exportPdf);
});
