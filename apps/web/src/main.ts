import { ROLES, getRole } from "@tw-resume-grader/rubric";
import {
  COUNTRIES,
  CURRENCIES,
  buildSalaryMarket,
  findCountry,
  formatMoney,
  getCountry,
  getCurrency,
  type GradeResult,
  type SalaryMarket,
} from "@tw-resume-grader/grader";
import { extractResumeText } from "./parse-resume.js";

type UiState = {
  role: string;
  file: File | null;
  text: string;
  grading: boolean;
  hasReport: boolean;
};

const state: UiState = {
  role: "technical-writer",
  file: null,
  text: "",
  grading: false,
  hasReport: false,
};

/** Re-run once after the in-flight grade finishes (country/salary changes). */
let pendingGrade: { silent?: boolean } | null = null;

const workspace = document.querySelector<HTMLElement>("#grade-workspace")!;
const roleRow = document.querySelector<HTMLDivElement>("#role-row")!;
const roleBlurb = document.querySelector<HTMLParagraphElement>("#role-blurb")!;
const fileInput = document.querySelector<HTMLInputElement>("#resume-file")!;
const dropzone = document.querySelector<HTMLLabelElement>("#dropzone")!;
const fileNameEl = document.querySelector<HTMLElement>("#file-name")!;
const companyInput = document.querySelector<HTMLInputElement>("#company")!;
const salaryInput = document.querySelector<HTMLInputElement>("#salary")!;
const countrySelect = document.querySelector<HTMLSelectElement>("#country")!;
const currencySelect = document.querySelector<HTMLSelectElement>("#currency")!;
const industryInput = document.querySelector<HTMLInputElement>("#industry")!;
const jdInput = document.querySelector<HTMLTextAreaElement>("#job-description")!;
const gradeBtn = document.querySelector<HTMLButtonElement>("#grade-btn")!;
const formError = document.querySelector<HTMLParagraphElement>("#form-error")!;
const progressLine = document.querySelector<HTMLDivElement>("#progress-line")!;
const progressFill = document.querySelector<HTMLDivElement>("#progress-line-fill")!;
const resultsRoot = document.querySelector<HTMLDivElement>("#results")!;
const toast = document.querySelector<HTMLDivElement>("#toast")!;

const EMPTY_RESULTS_HTML = `
  <div class="empty-state" id="results-empty">
    <div>
      <svg class="ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg>
      <p class="label">Results</p>
      <p>Your analysis will show here after we grade your resume.</p>
    </div>
  </div>
`;

function showToast(message: string): void {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2400);
}

function setError(message: string | null): void {
  if (!message) {
    formError.hidden = true;
    formError.textContent = "";
    return;
  }
  formError.hidden = false;
  formError.textContent = message;
}

function setHasReport(value: boolean): void {
  state.hasReport = value;
  workspace.classList.toggle("has-report", value);
  if (!value) {
    resultsRoot.innerHTML = EMPTY_RESULTS_HTML;
  }
}

function renderRoles(): void {
  roleRow.innerHTML = "";
  for (const role of ROLES) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "role-pill";
    button.textContent = role.label;
    button.setAttribute("aria-pressed", String(role.id === state.role));
    button.addEventListener("click", () => {
      state.role = role.id;
      renderRoles();
      if (state.hasReport) void gradeResume({ silent: true });
    });
    roleRow.append(button);
  }
  const active = getRole(state.role);
  roleBlurb.textContent = active.blurb;
}

function populateMarkets(): void {
  countrySelect.innerHTML = "";
  const blankCountry = document.createElement("option");
  blankCountry.value = "";
  blankCountry.textContent = "Select country";
  countrySelect.append(blankCountry);

  for (const country of COUNTRIES) {
    const option = document.createElement("option");
    option.value = country.code;
    option.textContent = country.label;
    countrySelect.append(option);
  }

  currencySelect.innerHTML = "";
  for (const currency of CURRENCIES) {
    const option = document.createElement("option");
    option.value = currency.code;
    option.textContent = currency.code;
    option.title = currency.label;
    currencySelect.append(option);
  }
  currencySelect.value = "USD";

  const refreshMarket = () => {
    if (state.hasReport) void gradeResume({ silent: true });
  };

  countrySelect.addEventListener("change", () => {
    const code = countrySelect.value;
    if (code) {
      const country = getCountry(code);
      currencySelect.value = country.defaultCurrency;
    }
    refreshMarket();
  });
  currencySelect.addEventListener("change", refreshMarket);
  salaryInput.addEventListener("change", refreshMarket);
  salaryInput.addEventListener("blur", refreshMarket);
}

function scrollToMarket(): void {
  document
    .querySelector("#market-block")
    ?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function setFile(file: File | null): void {
  state.file = file;
  state.text = "";
  if (!file) {
    fileNameEl.textContent = "Drop PDF or DOCX here";
    fileNameEl.classList.remove("file-name");
    return;
  }
  fileNameEl.textContent = file.name;
  fileNameEl.classList.add("file-name");
}

async function ensureText(): Promise<string> {
  if (state.text) return state.text;
  if (!state.file) throw new Error("Upload your resume first.");
  const text = await extractResumeText(state.file);
  state.text = text;
  return text;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

type ParsedTip = {
  lead: string;
  found?: string;
  rewrite?: string;
};

function parseTip(tip: string): ParsedTip {
  const foundMatch = tip.match(/\bFound:\s*[“"](.+?)[”"]/s);
  const rewriteMatch = tip.match(/\bRewrite to:\s*[“"](.+?)[”"]/s);
  let lead = tip
    .replace(/\bFound:\s*[“"].*?[”"]/gs, "")
    .replace(/\bRewrite to:\s*[“"].*?[”"]/gs, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!lead) lead = tip.trim();
  return {
    lead,
    found: foundMatch?.[1]?.trim(),
    rewrite: rewriteMatch?.[1]?.trim(),
  };
}

function renderMarketChart(market: SalaryMarket): string {
  const currency = getCurrency(market.currencyCode);
  const values = [
    market.band.low,
    market.band.mid,
    market.band.high,
    ...(market.yourAsk !== undefined ? [market.yourAsk] : []),
  ];
  const max = Math.max(...values) * 1.08;
  const bar = (value: number, kind: string, label: string) => {
    const width = Math.max(8, Math.round((value / max) * 100));
    return `
      <div class="market-bar-row">
        <span class="market-bar-label">${escapeHtml(label)}</span>
        <div class="market-bar-track">
          <span class="market-bar-fill ${kind}" style="width:${width}%"></span>
        </div>
        <span class="market-bar-value">${escapeHtml(formatMoney(value, currency))}</span>
      </div>
    `;
  };

  const askRow =
    market.yourAsk !== undefined
      ? bar(market.yourAsk, "ask", "Your ask")
      : `<p class="market-chart-hint">Add a salary above to plot your ask on this chart.</p>`;

  const positionBadge =
    market.positionLabel && market.yourAsk !== undefined
      ? `<span class="market-badge">${escapeHtml(market.positionLabel)}</span>`
      : `<span class="market-badge muted">Senior cash band</span>`;

  const sources = market.sources
    .map(
      (source) =>
        `<a class="market-source" href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(source.label)}</span><span aria-hidden="true">↗</span></a>`,
    )
    .join("");

  return `
    <section class="insight-card market-panel">
      <div class="insight-card-head">
        <div>
          <p class="label">Market</p>
          <h3>${escapeHtml(market.countryLabel)}</h3>
        </div>
        ${positionBadge}
      </div>
      <div class="market-chart" aria-label="Salary market comparison">
        ${bar(market.band.low, "low", "Low")}
        ${bar(market.band.mid, "mid", "Mid")}
        ${bar(market.band.high, "high", "High")}
        ${askRow}
      </div>
      <p class="market-basis">${escapeHtml(market.bandBasis)}</p>
      <div class="market-sources">${sources}</div>
    </section>
  `;
}

function marketFromForm(): SalaryMarket | undefined {
  const code = countrySelect.value;
  if (!code) return undefined;
  return buildSalaryMarket({
    country: findCountry(code),
    currencyCode: currencySelect.value || getCountry(code).defaultCurrency,
    salary: salaryInput.value.trim(),
  });
}

function renderLockedMarket(): string {
  return `
    <section class="insight-card market-panel locked">
      <p class="label">Market</p>
      <h3>No country selected</h3>
      <p class="insight-copy">Choose a country in Upload to unlock a senior salary band for that market, see where your ask sits, and open AmbitionBox, Glassdoor, Levels.fyi, or Write the Docs to verify.</p>
    </section>
  `;
}

function renderAdviceBlock(result: GradeResult): string {
  const market = result.salaryMarket ?? marketFromForm();
  const marketCard = market ? renderMarketChart(market) : renderLockedMarket();
  const salaryCard = result.salaryAdvice
    ? `<section class="insight-card salary-card">
        <p class="label">Salary read</p>
        <p class="insight-copy">${escapeHtml(result.salaryAdvice)}</p>
      </section>`
    : "";
  const companyCard = result.companyAdvice
    ? `<section class="insight-card company-card">
        <p class="label">Company fit</p>
        <p class="insight-copy">${escapeHtml(result.companyAdvice)}</p>
      </section>`
    : "";
  const notes =
    salaryCard || companyCard
      ? `<div class="advice-notes">${salaryCard}${companyCard}</div>`
      : "";

  return `<div class="advice-grid" id="market-block">${marketCard}${notes}</div>`;
}

function ringSvg(score: number, size: number, stroke: number): string {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(100, score)) / 100);
  return `
    <svg class="ring-svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <circle class="ring-track" cx="${size / 2}" cy="${size / 2}" r="${radius}" stroke-width="${stroke}" />
      <circle class="ring-value" cx="${size / 2}" cy="${size / 2}" r="${radius}" stroke-width="${stroke}"
        stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" />
    </svg>
  `;
}

function renderTipCard(tip: string, index: number, total: number): string {
  const parsed = parseTip(tip);
  return `
    <article class="tip-card-item" data-tip-index="${index}" ${index === 0 ? "" : "hidden"}>
      <p class="tip-card-label">Suggestion ${index + 1} of ${total}</p>
      <p class="tip-card-lead">${escapeHtml(parsed.lead)}</p>
      ${
        parsed.found
          ? `<div class="tip-card-block tip-card-found">
              <p class="tip-card-kicker">On your resume</p>
              <p>${escapeHtml(parsed.found)}</p>
            </div>`
          : ""
      }
      ${
        parsed.rewrite
          ? `<div class="tip-card-block tip-card-rewrite">
              <p class="tip-card-kicker">Try this instead</p>
              <p>${escapeHtml(parsed.rewrite)}</p>
            </div>`
          : ""
      }
    </article>
  `;
}

function renderTipStepper(tips: string[]): string {
  if (!tips.length) return "";
  const cards = tips
    .map((tip, index) => renderTipCard(tip, index, tips.length))
    .join("");
  const nav =
    tips.length > 1
      ? `<div class="tip-nav">
          <button type="button" class="tip-nav-btn" data-tip-dir="prev" disabled>Previous</button>
          <button type="button" class="tip-nav-btn" data-tip-dir="next">Next suggestion</button>
        </div>`
      : "";
  return `<div class="tip-stepper" data-tip-total="${tips.length}" data-tip-active="0">${cards}${nav}</div>`;
}

function wireTipSteppers(root: HTMLElement): void {
  root.querySelectorAll<HTMLElement>(".tip-stepper").forEach((stepper) => {
    const total = Number(stepper.dataset.tipTotal || "0");
    const prev = stepper.querySelector<HTMLButtonElement>('[data-tip-dir="prev"]');
    const next = stepper.querySelector<HTMLButtonElement>('[data-tip-dir="next"]');
    const show = (index: number) => {
      stepper.dataset.tipActive = String(index);
      stepper.querySelectorAll<HTMLElement>(".tip-card-item").forEach((card) => {
        const cardIndex = Number(card.dataset.tipIndex || "0");
        card.hidden = cardIndex !== index;
      });
      if (prev) prev.disabled = index <= 0;
      if (next) next.disabled = index >= total - 1;
    };
    prev?.addEventListener("click", () => {
      show(Math.max(0, Number(stepper.dataset.tipActive || "0") - 1));
    });
    next?.addEventListener("click", () => {
      show(Math.min(total - 1, Number(stepper.dataset.tipActive || "0") + 1));
    });
  });
}

function renderResults(result: GradeResult): void {
  setHasReport(true);

  const categoryRings = result.categories
    .map(
      (category) => `
      <div class="cat-ring">
        <div class="cat-ring-visual">
          ${ringSvg(category.score, 72, 6)}
          <span class="cat-ring-score">${category.score}</span>
        </div>
        <p class="cat-ring-label">${escapeHtml(category.label)}</p>
      </div>
    `,
    )
    .join("");

  const areas = result.categories
    .map((category, index) => {
      return `
        <article class="area-card ${index === 0 ? "open" : ""}">
          <button type="button" class="area-card-row">
            <span class="area-card-score">${category.score}<small>/100</small></span>
            <span class="area-card-name">${escapeHtml(category.label)}</span>
            <span class="area-card-chevron" aria-hidden="true"></span>
          </button>
          <div class="area-card-detail">
            <p class="area-summary">${escapeHtml(category.summary)}</p>
            ${renderTipStepper(category.tips)}
          </div>
        </article>
      `;
    })
    .join("");

  const matched = result.ats.matchedKeywords
    .slice(0, 10)
    .map((word) => `<span class="chip">${escapeHtml(word)}</span>`)
    .join("");
  const missing = result.ats.missingKeywords
    .slice(0, 8)
    .map((word) => `<span class="chip missing">${escapeHtml(word)}</span>`)
    .join("");

  const marketMeta = result.countryLabel
    ? `<span class="market-pill">${escapeHtml(result.countryLabel)} · ${escapeHtml(result.currencyCode || "")}</span>`
    : "";

  resultsRoot.innerHTML = `
    <section class="sheet">
      <div class="report-header">
        <div>
          <p class="ai-badge">AI Powered Resume Checker</p>
          <p class="label">${escapeHtml(result.roleLabel)}</p>
          <h2 class="report-title">Here is your resume analysis</h2>
          ${marketMeta}
        </div>
      </div>

      <div class="score-hero">
        <div class="score-ring-wrap">
          ${ringSvg(result.overallScore, 148, 10)}
          <div class="score-ring-center">
            <span class="score-ring-number">${result.overallScore}</span>
            <span class="score-ring-label">${escapeHtml(result.ratingLabel)}</span>
          </div>
        </div>
        <p class="score-ring-meta">out of 100 · scored for ${escapeHtml(result.roleLabel)}</p>
      </div>

      <div class="cat-ring-row" aria-label="Category breakdown">
        ${categoryRings}
      </div>

      ${renderAdviceBlock(result)}

      <div class="area-cards">
        <h3 class="area-cards-title">Category details</h3>
        ${areas}
      </div>

      <div class="list-section">
        <h3>Strengths</h3>
        <ul class="list-block">
          ${result.strengths.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
        </ul>
      </div>

      <div class="list-section">
        <h3>Start with these</h3>
        <div class="priority-list">
          ${result.priorityImprovements
            .map((item, index) => {
              const parsed = parseTip(item);
              return `
                <article class="priority-item">
                  <p class="priority-num">${String(index + 1).padStart(2, "0")}</p>
                  <div>
                    <p class="priority-lead">${escapeHtml(parsed.lead)}</p>
                    ${
                      parsed.found
                        ? `<p class="priority-meta"><span>Found</span> ${escapeHtml(parsed.found)}</p>`
                        : ""
                    }
                    ${
                      parsed.rewrite
                        ? `<p class="priority-meta rewrite"><span>Rewrite</span> ${escapeHtml(parsed.rewrite)}</p>`
                        : ""
                    }
                  </div>
                </article>
              `;
            })
            .join("")}
        </div>
      </div>

      <div class="list-section">
        <h3>Keywords</h3>
        <p class="ats-meta">Matched vs missing</p>
        <div class="ats-chips">${matched}${missing}</div>
      </div>

      <div class="list-section">
        <h3>Next edits</h3>
        <div class="tips-grid">
          ${result.quickTips
            .map(
              (tip) => `
                <article class="tip-card">
                  <h3>${escapeHtml(tip.title)}</h3>
                  <p>${escapeHtml(tip.body)}</p>
                </article>
              `,
            )
            .join("")}
        </div>
      </div>
    </section>
  `;
  resultsRoot.querySelectorAll<HTMLElement>(".area-card-row").forEach((button) => {
    button.addEventListener("click", () => {
      button.parentElement?.classList.toggle("open");
    });
  });
  wireTipSteppers(resultsRoot);
}

function setGradingUi(active: boolean): void {
  gradeBtn.disabled = active;
  gradeBtn.setAttribute("aria-busy", String(active));
  gradeBtn.classList.toggle("is-busy", active);
  const idle = gradeBtn.querySelector<HTMLElement>(".btn-idle");
  const busy = gradeBtn.querySelector<HTMLElement>(".btn-busy");
  if (idle) idle.hidden = active;
  if (busy) busy.hidden = !active;
  progressLine.hidden = !active;
  if (!active) {
    progressFill.style.width = "0%";
    return;
  }
  progressFill.style.width = "20%";
  if (!state.hasReport) {
    resultsRoot.innerHTML = `
      <div class="empty-state grading-state" id="results-empty">
        <div>
          <span class="spinner lg" aria-hidden="true"></span>
          <p class="label">Analyzing</p>
          <p>Reading your resume and building the score…</p>
        </div>
      </div>
    `;
  }
}

async function gradeResume(options?: { silent?: boolean }): Promise<void> {
  if (state.grading) {
    pendingGrade = { silent: options?.silent ?? pendingGrade?.silent };
    return;
  }
  setError(null);
  state.grading = true;
  setGradingUi(true);

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 45_000);

  try {
    const text = await ensureText();
    progressFill.style.width = "55%";
    const country = countrySelect.value || undefined;

    // Always try Gemini first (server). If LLM fails/quota, server returns heuristic.
    const response = await fetch("/api/grade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        text,
        role: state.role,
        company: companyInput.value.trim(),
        salary: salaryInput.value.trim(),
        country,
        currency: currencySelect.value || undefined,
        industry: industryInput.value.trim(),
        jobDescription: jdInput.value.trim(),
        skipLlm: false,
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || "Grading failed");
    }
    progressFill.style.width = "100%";
    const result = payload as GradeResult;
    if (!result.salaryMarket && country) {
      result.salaryMarket = marketFromForm();
    }
    renderResults(result);

    if (options?.silent) {
      const where = country ? getCountry(country).label : "your targets";
      showToast(`Updated for ${where}`);
      scrollToMarket();
    } else if (result.engine === "gemini" || result.engine === "groq") {
      showToast("Done · AI powered");
      resultsRoot.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      showToast("Graded (local analysis)");
      resultsRoot.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  } catch (error) {
    if (!state.hasReport) {
      resultsRoot.innerHTML = EMPTY_RESULTS_HTML;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      setError("Grading timed out. Try again — local analysis still works if AI is slow.");
    } else {
      setError(error instanceof Error ? error.message : "Grading failed");
    }
  } finally {
    window.clearTimeout(timeout);
    state.grading = false;
    setGradingUi(false);
    if (pendingGrade) {
      const next = pendingGrade;
      pendingGrade = null;
      void gradeResume(next);
    }
  }
}

function wireUpload(): void {
  dropzone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropzone.classList.add("dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropzone.classList.remove("dragover");
    const file = event.dataTransfer?.files?.[0];
    if (file) setFile(file);
  });
  fileInput.addEventListener("change", () => {
    setFile(fileInput.files?.[0] ?? null);
  });
}

populateMarkets();
renderRoles();
wireUpload();
gradeBtn.addEventListener("click", () => {
  void gradeResume();
});

const navToggle = document.querySelector<HTMLButtonElement>("#nav-toggle");
const headerNav = document.querySelector<HTMLElement>("#header-nav");

function setMobileNavOpen(open: boolean): void {
  if (!navToggle || !headerNav) return;
  headerNav.classList.toggle("is-open", open);
  navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

function closeMobileNav(): void {
  setMobileNavOpen(false);
}

navToggle?.addEventListener("click", () => {
  const open = navToggle.getAttribute("aria-expanded") !== "true";
  setMobileNavOpen(open);
});

headerNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    closeMobileNav();
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMobileNav();
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 960) closeMobileNav();
});

document.querySelector("#brand-home")?.addEventListener("click", () => {
  closeMobileNav();
  setHasReport(false);
  window.scrollTo({ top: 0, behavior: "smooth" });
});
