// Supabase-Zugangsdaten aus Project Settings -> API eintragen.
const SUPABASE_URL = "HIER_SUPABASE_PROJECT_URL_EINTRAGEN";
const SUPABASE_ANON_KEY = "HIER_SUPABASE_ANON_KEY_EINTRAGEN";

const form = document.querySelector("#feedback-form");
const message = document.querySelector("#form-message");
const submitButton = document.querySelector("#submit-button");
const summary = document.querySelector("#summary");
const configured = SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("HIER_") && !SUPABASE_ANON_KEY.includes("HIER_");
const db = configured && window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

let outcomeChart = null, ratingChart = null, courseChart = null;
let latestRows = [];

const schoolInputs = [...document.querySelectorAll('input[name="school"]')];
const epsCourses = document.querySelector("#eps-courses");
const flsCourses = document.querySelector("#fls-courses");

function updateCourseChoices() {
  const selectedSchool = form.querySelector('input[name="school"]:checked')?.value;
  const showEps = selectedSchool === "Emil-Possehl-Schule";
  const showFls = selectedSchool === "Friedrich-List-Schule";
  epsCourses.hidden = !showEps;
  flsCourses.hidden = !showFls;
  [epsCourses, flsCourses].forEach(fieldset => {
    const active = !fieldset.hidden;
    fieldset.querySelectorAll('input[name="course"]').forEach(input => {
      input.required = active;
      if (!active) input.checked = false;
    });
  });
}
schoolInputs.forEach(input => input.addEventListener("change", updateCourseChoices));

const outcomeLabels = [
  "Ausbildungsplatz erhalten",
  "Praktikumsplatz erhalten",
  "Ausbildungs- und Praktikumsplatz erhalten",
  "Gespräche oder Bewerbung laufen",
  "Noch kein konkretes Ergebnis"
];

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!db) {
    showMessage("Die App ist noch nicht mit der Datenbank verbunden. Bitte zuerst die Einrichtung in der README abschließen.", "error");
    return;
  }
  const data = new FormData(form);
  const payload = {
    school: data.get("school"),
    course: data.get("course"),
    result: data.get("result"),
    rating: Number(data.get("rating"))
  };
  submitButton.disabled = true;
  submitButton.textContent = "Wird gesendet …";
  try {
    const { error } = await db.from("feedback").insert(payload);
    if (error) throw error;
    form.reset();
    updateCourseChoices();
    showMessage("Vielen Dank! Deine Rückmeldung wurde anonym übermittelt.", "success");
    await loadSummary();
  } catch (error) {
    console.error(error);
    showMessage("Das hat leider nicht geklappt. Bitte versuche es später erneut.", "error");
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = 'Rückmeldung absenden <span aria-hidden="true">→</span>';
  }
});

function showMessage(text, type) {
  message.textContent = text;
  message.className = `message ${type}`;
}

function stat(label, value) {
  const el = document.createElement("div");
  el.className = "stat";
  const strong = document.createElement("strong");
  strong.textContent = value;
  const span = document.createElement("span");
  span.textContent = label;
  el.append(strong, span);
  return el;
}

function renderCharts(rows) {
  if (!window.Chart) return;
  const countFor = (dimension, label) => rows
    .filter(r => r.dimension === dimension && r.label === String(label))
    .reduce((sum, r) => sum + Number(r.response_count), 0);

  const outcomes = outcomeLabels.map(label => ({label, count: countFor("result", label)}))
    .filter(x => x.count > 0);
  const ratings = [1,2,3,4,5].map(n => ({
    label: `${n} ${n === 1 ? "Punkt" : "Punkte"}`, count: countFor("rating", n)
  })).filter(x => x.count > 0);
  const courses = rows.filter(r => r.dimension === "course")
    .map(r => ({label: r.label, count: Number(r.response_count)}))
    .filter(x => x.count > 0);

  [outcomeChart, ratingChart, courseChart].forEach(chart => chart?.destroy());
  const options = {responsive:true, plugins:{legend:{position:"bottom", labels:{boxWidth:12, padding:12}}}};
  outcomeChart = new Chart(document.querySelector("#outcome-chart"), {
    type:"pie", data:{labels:outcomes.map(x=>x.label), datasets:[{data:outcomes.map(x=>x.count)}]}, options
  });
  ratingChart = new Chart(document.querySelector("#rating-chart"), {
    type:"pie", data:{labels:ratings.map(x=>x.label), datasets:[{data:ratings.map(x=>x.count)}]}, options
  });
  courseChart = new Chart(document.querySelector("#course-chart"), {
    type:"pie", data:{labels:courses.map(x=>x.label), datasets:[{data:courses.map(x=>x.count)}]}, options
  });
}

async function loadSummary() {
  if (!db) {
    summary.replaceChildren();
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = "Noch nicht verbunden: Nach dem Einrichten von Supabase erscheint hier die gemeinsame Auswertung.";
    summary.append(p);
    return;
  }
  summary.textContent = "Auswertung wird geladen …";
  try {
    const {data, error} = await db.rpc("get_feedback_summary");
    if (error) throw error;
    latestRows = data || [];
    const total = latestRows.filter(r=>r.dimension==="result")
      .reduce((sum,r)=>sum+Number(r.response_count),0);
    const ratingRows = latestRows.filter(r=>r.dimension==="rating");
    const ratingTotal = ratingRows.reduce((sum,r)=>sum+Number(r.response_count),0);
    const ratingSum = ratingRows.reduce((sum,r)=>sum+Number(r.label)*Number(r.response_count),0);
    const average = ratingTotal ? (ratingSum/ratingTotal).toFixed(1).replace(".",",") : "–";
    summary.replaceChildren(stat("Teilnahmen insgesamt",total),stat("Durchschnittliche Zielnähe (1–5)",average));
    renderCharts(latestRows);
  } catch (error) {
    console.error(error);
    summary.textContent = "Die Auswertung konnte nicht geladen werden. Bitte Datenbank-Einrichtung prüfen.";
  }
}

async function exportPdf() {
  if (!latestRows.length || !window.jspdf?.jsPDF) {
    showMessage("Es liegen noch keine auswertbaren Daten vor oder die PDF-Bibliothek ist nicht geladen.", "error");
    return;
  }
  const {jsPDF} = window.jspdf;
  const doc = new jsPDF({orientation:"portrait",unit:"mm",format:"a4"});
  const total = latestRows.filter(r=>r.dimension==="result")
    .reduce((sum,r)=>sum+Number(r.response_count),0);
  const ratingRows = latestRows.filter(r=>r.dimension==="rating");
  const ratingTotal = ratingRows.reduce((sum,r)=>sum+Number(r.response_count),0);
  const ratingSum = ratingRows.reduce((sum,r)=>sum+Number(r.label)*Number(r.response_count),0);
  const average = ratingTotal ? (ratingSum/ratingTotal).toFixed(1).replace(".",",") : "–";

  function header(subtitle) {
    doc.setFillColor(38,32,91); doc.rect(0,0,210,43,"F");
    doc.setTextColor(255,255,255); doc.setFontSize(9);
    doc.text("FRIEDRICH-LIST-SCHULE  ·  EMIL-POSSEHL-SCHULE",16,13);
    doc.setFontSize(22); doc.text("Tag des Berufs",16,26);
    doc.setFontSize(10); doc.text(subtitle,16,35);
  }
  function pie(canvasId, heading, y, imageY, imageHeight) {
    doc.setTextColor(38,32,91); doc.setFontSize(13); doc.text(heading,16,y);
    const canvas = document.querySelector(`#${canvasId}`);
    if (canvas) doc.addImage(canvas.toDataURL("image/png"),"PNG",25,imageY,160,imageHeight);
  }

  header("Anonyme Auswertung · 19. November 2026");
  doc.setTextColor(38,32,91); doc.setFontSize(12);
  doc.text(`Rückmeldungen: ${total}`,16,56);
  doc.text(`Durchschnittliche Zielnähe: ${average} von 5`,16,64);
  pie("outcome-chart","Was ist aus den Kontakten geworden?",82,88,105);
  pie("rating-chart","Wie nah kamen die Teilnehmenden ihrem Ziel?",211,216,67);

  doc.addPage();
  header("Anonyme Auswertung · Bildungsgänge");
  pie("course-chart","Aus welchen Bildungsgängen kommen die Rückmeldungen?",62,70,125);
  doc.setTextColor(90,105,115); doc.setFontSize(8);
  doc.text("Nur zusammengefasste Ergebnisse. Keine Namen oder Einzelantworten werden veröffentlicht.",16,287);
  doc.save("Tag-des-Berufs-anonyme-Auswertung.pdf");
}

document.querySelector("#refresh-button").addEventListener("click", loadSummary);
document.querySelector("#pdf-button").addEventListener("click", exportPdf);
loadSummary();
