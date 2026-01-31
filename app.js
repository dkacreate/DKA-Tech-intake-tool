/* ============================
   DKATech – Client Intake Tool
   Frontend-only app.js
   ============================ */

/* ---------- DOM ---------- */
const form = document.getElementById("intakeForm");
const btnReset = document.getElementById("btnReset");
const btnCopy = document.getElementById("btnCopy");
const btnDownloadJson = document.getElementById("btnDownloadJson");

const summaryEl = document.getElementById("summary");
const recommendationEl = document.getElementById("recommendation");

const riskBar = document.getElementById("riskBar");
const riskScoreEl = document.getElementById("riskScore");
const riskLevelEl = document.getElementById("riskLevel");
const riskReasonsEl = document.getElementById("riskReasons");

/* ---------- Helpers ---------- */
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const today = new Date();
  const d = new Date(dateStr + "T00:00:00");
  const diff = d.getTime() - today.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function getFormData(formEl) {
  const fd = new FormData(formEl);
  const data = Object.fromEntries(fd.entries());
  data.features = fd.getAll("features");
  data.pages = Number(data.pages || 0);
  return data;
}

function formatList(arr) {
  if (!arr || arr.length === 0) return "—";
  return arr.map(v => `- ${v}`).join("\n");
}

/* ---------- Feature labels ---------- */
function featureLabel(f) {
  const map = {
    contactform: "Contactformulier",
    cms: "CMS (content beheren)",
    seo: "SEO basis",
    booking: "Booking / afspraken",
    payments: "Betalingen",
    multilang: "Meertalig",
    login: "Login / rollen",
    integrations: "Integraties (CRM / Email / tools)",
    analytics: "Analytics / tracking",
    performance: "Extra performance focus"
  };
  return map[f] || f;
}

/* ---------- Risk model (DKATech-style) ---------- */
function riskModel(data) {
  let score = 0;
  const reasons = [];

  const deadlineDays = daysUntil(data.deadline);

  if (deadlineDays !== null) {
    if (deadlineDays < 0) {
      score += 30;
      reasons.push("Deadline ligt in het verleden (planning onduidelijk).");
    } else if (deadlineDays <= 7) {
      score += 35;
      reasons.push("Zeer korte deadline (≤ 7 dagen).");
    } else if (deadlineDays <= 14) {
      score += 25;
      reasons.push("Korte deadline (≤ 14 dagen).");
    } else if (deadlineDays <= 30) {
      score += 10;
      reasons.push("Relatief strakke deadline (≤ 30 dagen).");
    }
  }

  if (data.scopeClarity === "vague") {
    score += 18;
    reasons.push("Scope is nog vaag (hoog scope creep risico).");
  }
  if (data.scopeClarity === "somewhat") {
    score += 10;
    reasons.push("Scope deels onduidelijk (details volgen later).");
  }

  if (data.contentReady === "no") {
    score += 12;
    reasons.push("Content niet aangeleverd (kan planning vertragen).");
  }
  if (data.contentReady === "partial") {
    score += 6;
    reasons.push("Content deels aangeleverd.");
  }

  if (data.brandReady === "no") {
    score += 8;
    reasons.push("Geen huisstijl/brand guide beschikbaar.");
  }

  const complexFeatures = new Set([
    "payments",
    "booking",
    "login",
    "cms",
    "integrations",
    "multilang"
  ]);
  const complexCount = (data.features || []).filter(f =>
    complexFeatures.has(f)
  ).length;

  if (complexCount >= 3) {
    score += 18;
    reasons.push("Meerdere complexe features/integraties.");
  } else if (complexCount === 2) {
    score += 10;
    reasons.push("Twee complexe features.");
  } else if (complexCount === 1) {
    score += 5;
    reasons.push("Eén complex feature.");
  }

  if (data.budget === "lt500" && data.pages >= 6) {
    score += 20;
    reasons.push("Budget te laag voor aantal pagina’s.");
  }

  if (data.approval === "slow") {
    score += 12;
    reasons.push("Langzaam goedkeuringsproces (veel stakeholders).");
  }

  if (data.decisionMaker === "no") {
    score += 10;
    reasons.push("Beslisser niet direct betrokken.");
  }

  if (data.urgency === "asap") {
    score += 18;
    reasons.push("ASAP-urgentie (zeer strakke planning).");
  }
  if (data.urgency === "soon") {
    score += 10;
    reasons.push("Snelle oplevering gewenst.");
  }

  score = clamp(score, 0, 100);
  const level = score < 25 ? "Groen" : score < 55 ? "Oranje" : "Rood";

  return { score, level, reasons };
}

/* ---------- Recommendation logic ---------- */
function recommendTrack(data, risk) {
  const complex = new Set([
    "payments",
    "booking",
    "login",
    "cms",
    "integrations",
    "multilang"
  ]);
  const complexCount = (data.features || []).filter(f =>
    complex.has(f)
  ).length;

  if (risk.score >= 55 || data.scopeClarity === "vague") {
    return {
      title: "Discovery & Design Sprint",
      text:
        "Scope is nog niet scherp. We adviseren eerst een discovery fase " +
        "om structuur, content en functionaliteit vast te leggen."
    };
  }

  if (data.projectType === "landing" && complexCount === 0) {
    return {
      title: "Landing Page Sprint",
      text:
        "Snelle realisatie met focus op conversie, performance en heldere CTA’s."
    };
  }

  if (data.projectType === "webapp" || complexCount >= 2 || data.pages >= 10) {
    return {
      title: "Gefaseerde MVP Build",
      text:
        "Complex project. We leveren in fases om risico’s te beperken en " +
        "sneller waarde te leveren."
    };
  }

  return {
    title: "Website Build (performance-first)",
    text:
      "Duidelijke scope. We kunnen direct door naar design, build en launch " +
      "met focus op snelheid en uitstraling."
  };
}

/* ---------- Summary ---------- */
function generateSummary(data, risk, track) {
  const featuresHuman = (data.features || []).map(featureLabel);

  return [
    "DKA TECH – PROJECT INTAKE SAMENVATTING",
    "",
    `Klant: ${data.clientName} ${data.company ? `(${data.company})` : ""}`,
    `Email: ${data.email}`,
    `Telefoon: ${data.phone || "—"}`,
    `Branche: ${data.industry || "—"}`,
    "",
    `Doel: ${data.goal}`,
    `Primair doel: ${data.primaryGoal}`,
    `KPI: ${data.kpi || "—"}`,
    "",
    "Scope:",
    `- Projecttype: ${data.projectType}`,
    `- Pagina’s (schatting): ${data.pages}`,
    `- Features:`,
    formatList(featuresHuman),
    "",
    "Design & content:",
    `- Content klaar: ${data.contentReady}`,
    `- Brand guide: ${data.brandReady}`,
    `- Voorbeelden: ${data.examples || "—"}`,
    "",
    "Planning & budget:",
    `- Deadline: ${data.deadline || "—"}`,
    `- Budget: ${data.budget}`,
    `- Urgentie: ${data.urgency}`,
    "",
    `Risico-indicator: ${risk.score}/100 (${risk.level})`,
    formatList(risk.reasons.slice(0, 5)),
    "",
    `Aanbevolen traject: ${track.title}`,
    track.text
  ].join("\n");
}

/* ---------- UI ---------- */
function setRiskUI(risk) {
  riskScoreEl.textContent = risk.score;
  riskLevelEl.textContent = risk.level;

  let color = "var(--good)";
  if (risk.level === "Oranje") color = "var(--warn)";
  if (risk.level === "Rood") color = "var(--bad)";

  riskBar.style.width = `${risk.score}%`;
  riskBar.style.background = color;

  riskReasonsEl.innerHTML = "";
  (risk.reasons.length ? risk.reasons : ["Geen opvallende risico’s."]).forEach(r => {
    const li = document.createElement("li");
    li.textContent = r;
    riskReasonsEl.appendChild(li);
  });
}

/* ---------- Events ---------- */
form.addEventListener("submit", e => {
  e.preventDefault();

  const data = getFormData(form);
  const risk = riskModel(data);
  const track = recommendTrack(data, risk);

  setRiskUI(risk);

  recommendationEl.value =
    `${track.title}\n` +
    `${track.text}`;

  summaryEl.value = generateSummary(data, risk, track);

  localStorage.setItem(
    "dkaLastIntake",
    JSON.stringify({ data, risk, track, summary: summaryEl.value })
  );
});

btnReset.addEventListener("click", () => {
  form.reset();
  summaryEl.value = "";
  recommendationEl.value = "";
  setRiskUI({ score: 0, level: "—", reasons: [] });
  localStorage.removeItem("dkaLastIntake");
});

btnCopy.addEventListener("click", async () => {
  if (!summaryEl.value) return;
  await navigator.clipboard.writeText(summaryEl.value);
  btnCopy.textContent = "Gekopieerd ✓";
  setTimeout(() => (btnCopy.textContent = "Copy"), 900);
});

btnDownloadJson.addEventListener("click", () => {
  const raw = localStorage.getItem("dkaLastIntake");
  if (!raw) return;

  const blob = new Blob([raw], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "dka-client-intake.json";
  a.click();

  URL.revokeObjectURL(url);
});

/* ---------- Restore last intake ---------- */
(() => {
  const raw = localStorage.getItem("dkaLastIntake");
  if (!raw) return;

  try {
    const { data, risk, track, summary } = JSON.parse(raw);
    for (const [k, v] of Object.entries(data)) {
      const el = form.elements.namedItem(k);
      if (!el || el.type === "checkbox") continue;
      el.value = v;
    }

    document
      .querySelectorAll('input[name="features"]')
      .forEach(cb => (cb.checked = data.features.includes(cb.value)));

    setRiskUI(risk);
    recommendationEl.value = `${track.title}\n${track.text}`;
    summaryEl.value = summary;
  } catch {
    localStorage.removeItem("dkaLastIntake");
  }
})();
