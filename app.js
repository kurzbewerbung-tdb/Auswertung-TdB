const SUPABASE_URL = "https://eyxmofyhybuoacijfpvh.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_HnigiKOqY4qEE4tpV2N5mA_xk5PvJlj";
const SUPABASE_URL = "HIER_SUPABASE_PROJECT_URL_EINTRAGEN";
const SUPABASE_ANON_KEY = "HIER_SUPABASE_ANON_ODER_PUBLISHABLE_KEY_EINTRAGEN";

const configured = SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("HIER_") && !SUPABASE_ANON_KEY.includes("HIER_");
const db = configured && window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const form = document.querySelector("#feedback-form");
const message = document.querySelector("#form-message");
const submitButton = document.querySelector("#submit-button");
const schoolInputs = [...document.querySelectorAll('input[name="school"]')];
const epsCourses = document.querySelector("#eps-courses");
const flsCourses = document.querySelector("#fls-courses");

function updateCourseChoices() {
  const school = form.querySelector('input[name="school"]:checked')?.value;
  epsCourses.hidden = school !== "EPS";
  flsCourses.hidden = school !== "FLS";
  [epsCourses, flsCourses].forEach(group => {
    const active = !group.hidden;
    group.querySelectorAll('input[name="course"]').forEach(input => {
      input.required = active;
      if (!active) input.checked = false;
    });
  });
}
schoolInputs.forEach(input => input.addEventListener("change", updateCourseChoices));

function showMessage(text, type) {
  message.textContent = text;
  message.className = `message ${type}`;
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!db) {
    showMessage("Die Datenbankverbindung ist noch nicht eingerichtet. Bitte später erneut versuchen.", "error");
    return;
  }
  const values = new FormData(form);
  const payload = {
    school: values.get("school"),
    course: values.get("course"),
    result: values.get("result"),
    rating: Number(values.get("rating"))
  };
  submitButton.disabled = true;
  submitButton.textContent = "Wird gesendet …";
  try {
    const { error } = await db.from("tdb_responses").insert(payload);
    if (error) throw error;
    form.reset();
    updateCourseChoices();
    showMessage("Vielen Dank! Deine Rückmeldung wurde übermittelt.", "success");
  } catch (error) {
    console.error("Submission failed:", error);
    showMessage("Das Absenden hat leider nicht geklappt. Bitte versuche es später erneut.", "error");
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = 'Rückmeldung absenden <span aria-hidden="true">→</span>';
  }
});
