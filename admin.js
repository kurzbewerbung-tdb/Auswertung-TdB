const SUPABASE_URL = "https://eyxmofyhybuoacijfpvh.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_HnigiKOqY4qEE4tpV2N5mA_xk5PvJlj";
const SUPABASE_URL = "HIER_SUPABASE_PROJECT_URL_EINTRAGEN";
const SUPABASE_ANON_KEY = "HIER_SUPABASE_ANON_ODER_PUBLISHABLE_KEY_EINTRAGEN";
const configured = SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("HIER_") && !SUPABASE_ANON_KEY.includes("HIER_");
const db = configured && window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    })
  : null;

const loginPanel = document.querySelector("#login-panel");
const loginForm = document.querySelector("#login-form");
const loginMessage = document.querySelector("#login-message");
const loginButton = document.querySelector("#login-button");
const dashboard = document.querySelector("#dashboard");
const summary = document.querySelector("#summary");
const signedInAs = document.querySelector("#signed-in-as");
let latestData = null;
let charts = [];

function message(text, type = "error") {
  loginMessage.textContent = text;
  loginMessage.className = `message ${type}`;
}
function makeStat(label, value) {
  const el = document.createElement("div");
  el.className = "stat";
  const strong = document.createElement("strong");
  strong.textContent = value;
  const span = document.createElement("span");
  span.textContent = label;
  el.append(strong, span);
  return el;
}
function clearCharts() {
  charts.forEach(chart => chart.destroy());
  charts = [];
}
function renderChart(canvasId, labels, values) {
  const canvas = document.getElementById(canvasId);
  if (!labels.length) {
    const parent = canvas.parentElement;
    canvas.hidden = true;
    let empty = parent.querySelector(".empty-chart");
    if (!empty) {
      empty = document.createElement("p");
      empty.className = "hint empty-chart";
      parent.append(empty);
    }
    empty.textContent = "Noch keine Rückmeldungen vorhanden.";
    return;
  }
  canvas.hidden = false;
  const empty = canvas.parentElement.querySelector(".empty-chart");
  if (empty) empty.remove();
  charts.push(new Chart(canvas, {
    type: "pie",
    data: { labels, datasets: [{ data: values }] },
    options: { responsive: true, plugins: { legend: { position: "bottom", labels: { boxWidth: 12, padding: 12 } } } }
  }));
}
function resultLabel(key) {
  return ({
    apprenticeship: "Ausbildungsplatz erhalten",
    internship: "Praktikumsplatz erhalten",
    both: "Ausbildungs- und Praktikumsplatz erhalten",
    in_progress: "Gespräche oder Bewerbung laufen",
    none: "Noch kein konkretes Ergebnis"
  })[key] || key;
}
function renderDashboard(data) {
  latestData = data;
  const resultRows = data.by_result || [];
  const ratingRows = data.by_rating || [];
  const courseRows = data.by_course || [];
  const total = Number(data.total || 0);
  const ratingTotal = ratingRows.reduce((s, r) => s + Number(r.count), 0);
  const ratingSum = ratingRows.reduce((s, r) => s + Number(r.rating) * Number(r.count), 0);
  const avg = ratingTotal ? (ratingSum / ratingTotal).toFixed(1).replace(".", ",") : "–";
  summary.replaceChildren(
    makeStat("Rückmeldungen insgesamt", total),
    makeStat("Durchschnittliche Zielnähe (1–5)", avg)
  );
  clearCharts();
  renderChart("outcome-chart", resultRows.map(r => resultLabel(r.result)), resultRows.map(r => Number(r.count)));
  renderChart("rating-chart", ratingRows.map(r => `${r.rating} ${Number(r.rating) === 1 ? "Punkt" : "Punkte"}`), ratingRows.map(r => Number(r.count)));
  renderChart("course-chart", courseRows.map(r => `${r.school} · ${r.course}`), courseRows.map(r => Number(r.count)));
}
async function loadDashboard() {
  if (!db) {
    message("Die Supabase-Verbindung ist noch nicht eingerichtet.");
    return;
  }
  summary.textContent = "Auswertung wird geladen …";
  const { data, error } = await db.rpc("tdb_get_results");
  if (error) {
    console.error(error);
    summary.textContent = "";
    message("Keine Auswertungsberechtigung oder die Datenbankfunktion ist nicht erreichbar. Bitte Berechtigung prüfen.");
    return;
  }
  renderDashboard(data || {});
}
async function showSession(session) {
  if (!session) {
    loginPanel.hidden = false;
    dashboard.hidden = true;
    return;
  }
  loginPanel.hidden = true;
  dashboard.hidden = false;
  signedInAs.textContent = `Angemeldet als ${session.user.email || "berechtigter Benutzer"}`;
  await loadDashboard();
}
loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!db) {
    message("Bitte zuerst die Supabase-Projekt-URL und den öffentlichen Schlüssel in admin.js eintragen.");
    return;
  }
  loginButton.disabled = true;
  message("Anmeldung wird geprüft …", "success");
  const values = new FormData(loginForm);
  const { data, error } = await db.auth.signInWithPassword({
    email: values.get("email"),
    password: values.get("password")
  });
  loginButton.disabled = false;
  if (error) {
    message("Anmeldung fehlgeschlagen. Bitte E-Mail-Adresse und Passwort prüfen.");
    return;
  }
  await showSession(data.session);
});
document.querySelector("#refresh-button").addEventListener("click", loadDashboard);
document.querySelector("#logout-button").addEventListener("click", async () => {
  if (db) await db.auth.signOut();
  latestData = null;
  clearCharts();
  await showSession(null);
});
document.querySelector("#pdf-button").addEventListener("click", () => {
  if (!latestData || !window.jspdf?.jsPDF) return;
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const data = latestData;
  const total = Number(data.total || 0);
  const ratings = data.by_rating || [];
  const ratingTotal = ratings.reduce((s, r) => s + Number(r.count), 0);
  const ratingSum = ratings.reduce((s, r) => s + Number(r.rating) * Number(r.count), 0);
  const average = ratingTotal ? (ratingSum / ratingTotal).toFixed(1).replace(".", ",") : "–";
  doc.setFillColor(18, 59, 93); doc.rect(0, 0, 210, 38, "F");
  doc.setTextColor(255, 255, 255); doc.setFontSize(20); doc.text("Tag des Berufs", 16, 20);
  doc.setFontSize(10); doc.text("Interne, zusammengefasste Auswertung · 19.11.2026", 16, 29);
  doc.setTextColor(18, 59, 93); doc.setFontSize(12);
  doc.text(`Rückmeldungen insgesamt: ${total}`, 16, 52);
  doc.text(`Durchschnittliche Zielnähe: ${average} von 5`, 16, 61);
  let y = 78;
  const sections = [
    ["Ergebnis", (data.by_result || []).map(r => `${resultLabel(r.result)}: ${r.count}`)],
    ["Zielnähe", ratings.map(r => `${r.rating} Punkte: ${r.count}`)],
    ["Bildungsgänge", (data.by_course || []).map(r => `${r.school} – ${r.course}: ${r.count}`)]
  ];
  for (const [heading, lines] of sections) {
    if (y > 255) { doc.addPage(); y = 25; }
    doc.setFontSize(14); doc.text(heading, 16, y); y += 8;
    doc.setFontSize(10);
    for (const line of lines) {
      const wrapped = doc.splitTextToSize(line, 175);
      if (y + wrapped.length * 5 > 280) { doc.addPage(); y = 25; }
      doc.text(wrapped, 18, y); y += wrapped.length * 5 + 2;
    }
    y += 5;
  }
  doc.setTextColor(90, 100, 110); doc.setFontSize(8);
  doc.text("Nur aggregierte Ergebnisse; keine Einzelantworten enthalten.", 16, 290);
  doc.save("TdB-interne-Auswertung.pdf");
});
if (!db) {
  message("Die Supabase-Verbindung ist noch nicht eingerichtet.");
} else {
  db.auth.getSession().then(({ data }) => showSession(data.session));
  db.auth.onAuthStateChange((_event, session) => showSession(session));
}
