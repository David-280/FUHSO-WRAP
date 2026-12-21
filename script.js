// Questions from the "My FUHSO Wrapped – 2026 Edition" flyer
const QUESTIONS = [
  { id: "academicWin",  label: "My biggest academic win",         title: "What was your biggest academic win this year?",  placeholder: "e.g. Passed my 200L exams with a distinction", long: true },
  { id: "campusMemory", label: "My favourite campus memory",      title: "What’s your favourite campus memory?",           placeholder: "That one moment you’ll never forget…",        long: true },
  { id: "fuhsoEvent",   label: "My most memorable FUHSO event",   title: "What was your most memorable FUHSO event?",      placeholder: "e.g. Health Week, Dinner Night, Sports Fiesta" },
  { id: "campusPhrase", label: "My most-used campus phrase",      title: "What was your most-used campus phrase?",         placeholder: "The thing you said way too often" },
  { id: "personality",  label: "My campus personality",           title: "How would you describe your campus personality?", placeholder: "e.g. The library loyalist, the vibe curator" },
  { id: "plotTwist",    label: "My biggest plot-twist of 2026",   title: "What was your biggest plot-twist of 2026?",      placeholder: "Didn’t see that one coming…",                 long: true },
  { id: "madeMyYear",   label: "The person who made my year",     title: "Who was the person who made your year?",         placeholder: "Name them!" },
  { id: "shoutOut",     label: "My biggest shout out goes to",    title: "Who does your biggest shout out go to?",         placeholder: "A friend, lecturer, roommate…" },
  { id: "lesson",       label: "One thing FUHSO taught me",       title: "What’s one thing FUHSO taught you?",             placeholder: "The lesson you’re taking with you",           long: true },
  { id: "expectation",  label: "My 2027 expectation",             title: "What’s your 2027 expectation?",                  placeholder: "Big plans for next year…",                    long: true },
];

const MAX_LEN = 120;
const STORAGE_KEY = "fuhsoWrapped2026";
const SUBMISSIONS_KEY = "fuhsoWrapped2026_submissions";

const $ = (id) => document.getElementById(id);

const screens = {
  welcome: $("welcome"),
  question: $("questionScreen"),
  summary: $("summary"),
  done: $("done"),
};

const els = {
  progress: $("progress"),
  qBody: $("qBody"),
  qLabel: $("qLabel"),
  qTitle: $("qTitle"),
  qField: $("qField"),
  qError: $("qError"),
  form: $("questionForm"),
  back: $("backBtn"),
  next: $("nextBtn"),
  close: $("closeBtn"),
  summaryList: $("summaryList"),
  submit: $("submitBtn"),
};

let answers = loadDraft();
let current = 0;
let returnToSummary = false; // true when editing a single answer from the summary

/* ---------- Persistence (draft survives refresh) ---------- */
function loadDraft() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch { return {}; }
}
function saveDraft() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
}

/* ---------- Screen switching ---------- */
function show(name) {
  Object.values(screens).forEach((s) => s.classList.remove("is-active"));
  screens[name].classList.add("is-active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- Progress dashes ---------- */
function buildProgress() {
  els.progress.innerHTML = QUESTIONS.map(() => "<span></span>").join("");
}
function updateProgress() {
  [...els.progress.children].forEach((dash, i) => {
    dash.classList.toggle("done", i < current);
    dash.classList.toggle("current", i === current);
  });
}

/* ---------- Render a question ---------- */
function renderQuestion(direction = "forward") {
  const q = QUESTIONS[current];

  els.qLabel.textContent = `QUESTION ${String(current + 1).padStart(2, "0")}`;
  els.qTitle.textContent = q.title;
  els.qError.textContent = "";

  const tag = q.long ? "textarea" : "input";
  const field = document.createElement(tag);
  field.className = "q-input";
  field.id = "answer";
  field.name = q.id;
  field.placeholder = q.placeholder;
  field.maxLength = MAX_LEN;
  field.autocomplete = "off";
  field.setAttribute("aria-labelledby", "qTitle");
  if (!q.long) field.type = "text";
  field.value = answers[q.id] || "";

  const count = document.createElement("p");
  count.className = "q-count";
  const setCount = () => (count.textContent = `${field.value.length}/${MAX_LEN}`);
  setCount();

  field.addEventListener("input", () => {
    setCount();
    field.classList.remove("invalid");
    els.qError.textContent = "";
  });

  // Enter = Next (Shift+Enter makes a new line in long answers)
  if (q.long) {
    field.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        els.form.requestSubmit();
      }
    });
  }

  els.qField.replaceChildren(field, count);

  // Buttons
  els.back.hidden = current === 0 && !returnToSummary;
  els.back.textContent = returnToSummary ? "Cancel" : "Back";
  els.next.textContent = returnToSummary
    ? "Save"
    : current === QUESTIONS.length - 1 ? "Finish" : "Next";

  updateProgress();

  // Animate
  els.qBody.classList.remove("slide-in", "slide-back");
  void els.qBody.offsetWidth;
  els.qBody.classList.add(direction === "back" ? "slide-back" : "slide-in");

  setTimeout(() => field.focus({ preventScroll: true }), 60);
}

/* ---------- Navigation ---------- */
function goNext(e) {
  e.preventDefault();
  const q = QUESTIONS[current];
  const field = $("answer");
  const value = field.value.trim();

  if (!value) {
    field.classList.add("invalid");
    els.qError.textContent = "Please fill this in before continuing.";
    field.focus();
    return;
  }

  answers[q.id] = value;
  saveDraft();

  if (returnToSummary || current === QUESTIONS.length - 1) {
    returnToSummary = false;
    renderSummary();
    show("summary");
    return;
  }

  current++;
  renderQuestion("forward");
}

function goBack() {
  if (returnToSummary) {
    returnToSummary = false;
    show("summary");
    return;
  }
  const field = $("answer");
  if (field && field.value.trim()) {
    answers[QUESTIONS[current].id] = field.value.trim();
    saveDraft();
  }
  if (current > 0) {
    current--;
    renderQuestion("back");
  }
}

function exitFlow() {
  if (confirm("Leave your Wrapped? Your answers so far are saved on this device.")) {
    returnToSummary = false;
    show("welcome");
  }
}

/* ---------- Summary ---------- */
function renderSummary() {
  els.summaryList.innerHTML = "";
  QUESTIONS.forEach((q, i) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "summary-item";
    btn.setAttribute("aria-label", `Edit: ${q.label}`);

    const qCell = document.createElement("span");
    qCell.className = "summary-q";
    qCell.textContent = `${q.label}:`;

    const aCell = document.createElement("span");
    aCell.className = "summary-a";
    const text = document.createElement("span");
    text.textContent = answers[q.id] || "—";
    const edit = document.createElement("span");
    edit.className = "edit";
    edit.textContent = "EDIT";
    aCell.append(text, edit);

    btn.append(qCell, aCell);
    btn.addEventListener("click", () => {
      current = i;
      returnToSummary = true;
      show("question");
      renderQuestion("forward");
    });

    li.appendChild(btn);
    els.summaryList.appendChild(li);
  });
}

/* ---------- Submit ---------- */
async function submitWrapped() {
  const missing = QUESTIONS.find((q) => !answers[q.id]);
  if (missing) {
    current = QUESTIONS.indexOf(missing);
    returnToSummary = true;
    show("question");
    renderQuestion();
    return;
  }

  els.submit.disabled = true;
  els.submit.textContent = "Proceeding…";

  const entry = { ...answers, submittedAt: new Date().toISOString() };

  // TODO: send `entry` to your backend / Google Sheet / form endpoint here, e.g.
  // await fetch("YOUR_ENDPOINT_URL", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(entry) });
  const all = JSON.parse(localStorage.getItem(SUBMISSIONS_KEY) || "[]");
  all.push(entry);
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(all));

  try {
    await renderFlyer();
  } catch (err) {
    console.error(err);
    alert("Sorry, we couldn't create your flyer. Please try again.");
    els.submit.disabled = false;
    els.submit.textContent = "Submit my Wrapped";
    return;
  }

  localStorage.removeItem(STORAGE_KEY);
  els.submit.disabled = false;
  els.submit.textContent = "Submit my Wrapped";
  show("done");
}

/* ---------- Flyer rendering (answers written onto the real flyer) ---------- */
const FLYER_W = 863;
const FLYER_H = 1080;
const SCALE = 2; // render at 2x for crisp text
// Top edge of each answer box on the flyer, in flyer pixels (same order as QUESTIONS)
const BOX_TOPS = [381, 442, 504, 566, 629, 690, 752, 814, 877, 940];
const BOX = { x: 356, w: 486, h: 51, padX: 14, padY: 5 };

let flyerCanvas = null;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Split text into lines that fit maxWidth (breaks very long words too)
function wrapLines(ctx, text, maxWidth) {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines = [];
  let line = "";
  for (let word of words) {
    while (ctx.measureText(word).width > maxWidth) {
      let cut = word.length - 1;
      while (cut > 1 && ctx.measureText(word.slice(0, cut)).width > maxWidth) cut--;
      if (line) { lines.push(line); line = ""; }
      lines.push(word.slice(0, cut));
      word = word.slice(cut);
    }
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) line = test;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  return lines;
}

// Pick the largest font size that fits the box; ellipsize as a last resort
function fitText(ctx, text, maxW, maxH) {
  for (let size = 19; size >= 10; size--) {
    ctx.font = `600 ${size}px Poppins, sans-serif`;
    const lh = size * 1.18;
    const lines = wrapLines(ctx, text, maxW);
    if (lines.length * lh <= maxH) return { lines, lh };
  }
  const lh = 10 * 1.18;
  const maxLines = Math.floor(maxH / lh);
  let lines = wrapLines(ctx, text, maxW);
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    let last = lines[maxLines - 1];
    while (last && ctx.measureText(`${last}…`).width > maxW) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last.trimEnd()}…`;
  }
  return { lines, lh };
}

async function renderFlyer() {
  await Promise.all([
    document.fonts.load("600 19px Poppins"),
    document.fonts.load("600 10px Poppins"),
  ]).catch(() => {});

  const img = await loadImage(window.FLYER_SRC || "assets/flyer.jpeg");

  const canvas = document.createElement("canvas");
  canvas.width = FLYER_W * SCALE;
  canvas.height = FLYER_H * SCALE;
  const ctx = canvas.getContext("2d");
  ctx.scale(SCALE, SCALE);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, FLYER_W, FLYER_H);

  ctx.fillStyle = "#0b2350";
  ctx.textBaseline = "middle";

  QUESTIONS.forEach((q, i) => {
    const text = answers[q.id] || "";
    if (!text) return;
    const maxW = BOX.w - BOX.padX * 2;
    const maxH = BOX.h - BOX.padY * 2;
    const { lines, lh } = fitText(ctx, text, maxW, maxH);
    const centerY = BOX_TOPS[i] + BOX.h / 2;
    const startY = centerY - ((lines.length - 1) * lh) / 2;
    lines.forEach((line, j) => {
      ctx.fillText(line, BOX.x + BOX.padX, startY + j * lh);
    });
  });

  flyerCanvas = canvas;
  $("flyerImg").src = canvas.toDataURL("image/png");
}

function downloadFlyer() {
  if (!flyerCanvas) return;
  const filename = "My-FUHSO-Wrapped-2026.png";
  flyerCanvas.toBlob((blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }, "image/png");
}

function restart() {
  answers = {};
  current = 0;
  returnToSummary = false;
  show("welcome");
}

/* ---------- Wire up ---------- */
buildProgress();

$("startBtn").addEventListener("click", () => {
  // Resume at the first unanswered question
  const firstEmpty = QUESTIONS.findIndex((q) => !answers[q.id]);
  if (firstEmpty === -1) {
    renderSummary();
    show("summary");
    return;
  }
  current = firstEmpty;
  show("question");
  renderQuestion();
});

els.form.addEventListener("submit", goNext);
els.back.addEventListener("click", goBack);
els.close.addEventListener("click", exitFlow);
els.submit.addEventListener("click", submitWrapped);
$("restartBtn").addEventListener("click", restart);
$("downloadBtn").addEventListener("click", downloadFlyer);
