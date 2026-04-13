// Waterloo Math Contest Prep - App Logic
// Features: save/resume, past papers tab, history, email

const qs = (s) => document.querySelector(s);
const qsa = (s) => document.querySelectorAll(s);

// State
let currentTest = [];
let userAnswers = [];
let currentIdx = 0;
let timerInterval = null;
let elapsedSeconds = 0;
let testTitle = "";
let testKey = "";

// Storage keys
const SAVE_KEY = "wmc_savedTest";
const HISTORY_KEY = "wmc_history";

// ── Storage helpers ──
function saveProgress() {
  const data = {
    testKey, testTitle,
    currentTest: currentTest.map(q => ({ contest: q.contest, year: q.year, qNum: q.qNum })),
    userAnswers, currentIdx, elapsedSeconds,
    savedAt: new Date().toISOString()
  };
  localStorage.setItem(SAVE_KEY, JSON.stringify(data));
}

function loadSavedProgress() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)); }
  catch(e) { return null; }
}

function clearSavedProgress() { localStorage.removeItem(SAVE_KEY); }

function getHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; }
  catch(e) { return []; }
}

function saveToHistory(entry) {
  const h = getHistory();
  h.unshift(entry);
  if (h.length > 50) h.length = 50;
  localStorage.setItem(HISTORY_KEY, JSON.stringify(h));
}

function clearHistory() {
  if (!confirm("Delete all test history?")) return;
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
}

// ── Screen & Tab management ──
function showScreen(id) {
  qsa(".screen").forEach(s => s.classList.remove("active"));
  qs(id).classList.add("active");
  window.scrollTo(0, 0);
}

function switchHomeTab(tab) {
  qsa(".home-tab").forEach(t => t.classList.remove("active"));
  qsa(".home-tab-content").forEach(c => c.classList.remove("active"));
  const btnMap = { practice: "htPractice", pastpapers: "htPastPapers", history: "htHistory" };
  const panelMap = { practice: "practiceTab", pastpapers: "pastpapersTab", history: "historyTab" };
  qs("#" + btnMap[tab]).classList.add("active");
  qs("#" + panelMap[tab]).classList.add("active");
  if (tab === "history") renderHistory();
  if (tab === "pastpapers") renderPastPapers();
}

// ── Past Papers tab ──
function renderPastPapers() {
  ["Pascal", "Cayley", "Fermat"].forEach(contest => {
    const container = qs("#" + contest.toLowerCase() + "Papers");
    const years = [...new Set(questions.filter(q => q.contest === contest).map(q => q.year))].sort((a, b) => b - a);
    container.innerHTML = "";
    if (years.length === 0) {
      container.innerHTML = '<p class="empty-msg">No papers available yet</p>';
      return;
    }
    const hist = getHistory();
    years.forEach(year => {
      const qCount = questions.filter(q => q.contest === contest && q.year === year).length;
      const btn = document.createElement("button");
      btn.className = "paper-btn";
      const pastResult = hist.find(h => h.testKey === "mock_" + contest + "_" + year);
      if (pastResult) {
        btn.classList.add("completed");
        btn.innerHTML = contest + " " + year + '<span class="paper-count">' + qCount + ' Qs</span><span class="paper-badge">' + pastResult.pct + '%</span>';
      } else {
        btn.innerHTML = contest + " " + year + '<span class="paper-count">' + qCount + ' Qs</span>';
      }
      btn.addEventListener("click", () => startPaperMock(contest, year));
      container.appendChild(btn);
    });
  });
}

function startPaperMock(contest, year) {
  const q = questions.filter(x => x.contest === contest && x.year === year).sort((a, b) => a.qNum - b.qNum);
  beginTest(contest + " " + year + " — Mock Test", q, "mock_" + contest + "_" + year);
}

// ── History tab ──
function renderHistory() {
  const hist = getHistory();
  const list = qs("#historyList");
  const empty = qs("#historyEmpty");
  if (hist.length === 0) {
    list.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  list.innerHTML = hist.map(function(h, idx) {
    var d = new Date(h.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
    return '<div class="history-item" onclick="viewHistoryResult(' + idx + ')">' +
      '<div class="hi-top"><span class="hi-title">' + escapeHTML(h.title) + '</span><span class="hi-date">' + d + '</span></div>' +
      '<div class="hi-stats"><span class="hi-correct">✅ ' + h.correct + '</span><span class="hi-wrong">❌ ' + h.wrong + '</span><span>⬜ ' + h.skipped + '</span><span class="hi-pct">' + h.pct + '%</span><span>' + h.timeStr + '</span></div>' +
      '<div class="hi-bar"><div class="hi-bar-fill" style="width:' + h.pct + '%"></div></div></div>';
  }).join("");
}

function viewHistoryResult(idx) {
  var hist = getHistory();
  var h = hist[idx];
  if (!h || !h.results) return;
  currentTest = h.results.map(function(r) {
    return questions.find(q => q.contest === r.contest && q.year === r.year && q.qNum === r.qNum) || r;
  });
  userAnswers = h.results.map(r => r.userAnswer);
  elapsedSeconds = h.elapsed || 0;
  testTitle = h.title;
  showResultsFromData();
}

// ── Start test functions ──
function startByContest(contest) {
  beginTest(contest + " — All Questions", shuffle(questions.filter(q => q.contest === contest)), "practice_" + contest);
}

function startByDifficulty(diff) {
  beginTest(capitalize(diff) + " Questions — All Contests", shuffle(questions.filter(q => q.difficulty === diff)), "difficulty_" + diff);
}

function startMixedRandom() {
  var count = parseInt(qs("#randomCount").value);
  beginTest("Mixed Random — " + count + " Questions", shuffle([...questions]).slice(0, count), "mixed_" + Date.now());
}

// ── Test engine ──
function beginTest(title, testQs, key) {
  if (testQs.length === 0) { alert("No questions found for this selection."); return; }
  currentTest = testQs;
  userAnswers = new Array(testQs.length).fill(null);
  currentIdx = 0;
  elapsedSeconds = 0;
  testTitle = title;
  testKey = key || "test_" + Date.now();
  qs("#testTitle").textContent = title;
  buildDots();
  renderQuestion();
  startTimer();
  showScreen("#testScreen");
  saveProgress();
}

function renderQuestion() {
  var q = currentTest[currentIdx];
  qs("#qNumber").textContent = "Q" + (currentIdx + 1);
  qs("#qDifficulty").textContent = q.difficulty.toUpperCase();
  qs("#qDifficulty").className = "q-difficulty " + q.difficulty;
  qs("#qSource").textContent = q.contest + " " + q.year + " Q" + q.qNum;
  qs("#qText").innerHTML = formatText(q.text);
  qs("#testProgress").textContent = (currentIdx + 1) + " / " + currentTest.length;

  var choicesEl = qs("#qChoices");
  choicesEl.innerHTML = "";
  var letters = ["A", "B", "C", "D", "E"];
  q.choices.forEach(function(ch, i) {
    var btn = document.createElement("button");
    btn.className = "choice-btn";
    btn.textContent = ch;
    if (userAnswers[currentIdx] === letters[i]) btn.classList.add("selected");
    btn.addEventListener("click", function() { selectAnswer(letters[i]); });
    choicesEl.appendChild(btn);
  });
  updateDots();
}

function selectAnswer(letter) {
  userAnswers[currentIdx] = letter;
  renderQuestion();
  saveProgress();
}

function nextQuestion() {
  if (currentIdx < currentTest.length - 1) { currentIdx++; renderQuestion(); saveProgress(); }
}

function prevQuestion() {
  if (currentIdx > 0) { currentIdx--; renderQuestion(); saveProgress(); }
}

function buildDots() {
  var container = qs("#qDots");
  container.innerHTML = "";
  currentTest.forEach(function(_, i) {
    var dot = document.createElement("button");
    dot.className = "q-dot";
    dot.title = "Question " + (i + 1);
    dot.setAttribute("aria-label", "Go to question " + (i + 1));
    dot.addEventListener("click", function() { currentIdx = i; renderQuestion(); saveProgress(); });
    container.appendChild(dot);
  });
}

function updateDots() {
  qsa("#qDots .q-dot").forEach(function(d, i) {
    d.classList.toggle("answered", userAnswers[i] !== null);
    d.classList.toggle("current", i === currentIdx);
  });
}

function startTimer() {
  clearInterval(timerInterval);
  timerInterval = setInterval(function() {
    elapsedSeconds++;
    var m = Math.floor(elapsedSeconds / 60);
    var s = elapsedSeconds % 60;
    qs("#testTimer").textContent = m + ":" + String(s).padStart(2, "0");
  }, 1000);
}

// ── Pause / Resume / Exit ──
function pauseAndExit() {
  clearInterval(timerInterval);
  saveProgress();
  showScreen("#homeScreen");
  checkForSavedTest();
}

function resumeTest() {
  var saved = loadSavedProgress();
  if (!saved) return;
  currentTest = saved.currentTest.map(function(ref) {
    return questions.find(q => q.contest === ref.contest && q.year === ref.year && q.qNum === ref.qNum);
  }).filter(Boolean);
  if (currentTest.length === 0) { clearSavedProgress(); checkForSavedTest(); return; }
  userAnswers = saved.userAnswers.slice(0, currentTest.length);
  currentIdx = Math.min(saved.currentIdx, currentTest.length - 1);
  elapsedSeconds = saved.elapsedSeconds || 0;
  testTitle = saved.testTitle;
  testKey = saved.testKey;
  qs("#testTitle").textContent = testTitle;
  buildDots();
  renderQuestion();
  startTimer();
  showScreen("#testScreen");
  qs("#resumeBanner").classList.add("hidden");
}

function discardSaved() {
  clearSavedProgress();
  qs("#resumeBanner").classList.add("hidden");
}

function checkForSavedTest() {
  var saved = loadSavedProgress();
  if (saved) {
    var answered = saved.userAnswers.filter(a => a !== null).length;
    var total = saved.userAnswers.length;
    qs("#resumeText").textContent = "⏸ Paused: " + saved.testTitle + " (" + answered + "/" + total + " answered)";
    qs("#resumeBanner").classList.remove("hidden");
  } else {
    qs("#resumeBanner").classList.add("hidden");
  }
}

window.addEventListener("beforeunload", function() {
  if (qs("#testScreen").classList.contains("active")) saveProgress();
});

// ── Submit & Results ──
function submitTest() {
  var unanswered = userAnswers.filter(a => a === null).length;
  if (unanswered > 0 && !confirm("You have " + unanswered + " unanswered question(s). Submit anyway?")) return;
  clearInterval(timerInterval);
  clearSavedProgress();

  var correct = 0, wrong = 0, skipped = 0;
  var results = currentTest.map(function(q, i) {
    var ua = userAnswers[i];
    if (ua === null) skipped++;
    else if (ua === q.answer) correct++;
    else wrong++;
    return { contest: q.contest, year: q.year, qNum: q.qNum, userAnswer: ua, correctAnswer: q.answer, text: q.text, choices: q.choices, solution: q.solution, difficulty: q.difficulty };
  });

  var pct = Math.round((correct / currentTest.length) * 100);
  var mins = Math.floor(elapsedSeconds / 60);
  var secs = elapsedSeconds % 60;

  saveToHistory({
    testKey: testKey, title: testTitle, date: new Date().toISOString(),
    correct: correct, wrong: wrong, skipped: skipped, total: currentTest.length,
    pct: pct, elapsed: elapsedSeconds, timeStr: mins + ":" + String(secs).padStart(2, "0"),
    results: results
  });

  showResultsFromData();
}

function showResultsFromData() {
  var correct = 0, wrong = 0, skipped = 0;
  currentTest.forEach(function(q, i) {
    if (userAnswers[i] === null) skipped++;
    else if (userAnswers[i] === q.answer) correct++;
    else wrong++;
  });
  var pct = Math.round((correct / currentTest.length) * 100);
  var mins = Math.floor(elapsedSeconds / 60);
  var secs = elapsedSeconds % 60;

  qs("#scoreSummary").innerHTML =
    '<div class="stat good"><span class="num">' + correct + '</span><span class="label">Correct</span></div>' +
    '<div class="stat bad"><span class="num">' + wrong + '</span><span class="label">Wrong</span></div>' +
    '<div class="stat neutral"><span class="num">' + skipped + '</span><span class="label">Skipped</span></div>' +
    '<div class="stat"><span class="num">' + pct + '%</span><span class="label">Score</span></div>' +
    '<div class="stat"><span class="num">' + mins + ':' + String(secs).padStart(2, "0") + '</span><span class="label">Time</span></div>';

  // Overview
  var overviewHTML = "";
  currentTest.forEach(function(q, i) {
    var icon = userAnswers[i] === null ? "⬜" : userAnswers[i] === q.answer ? "✅" : "❌";
    var preview = q.text.substring(0, 80) + (q.text.length > 80 ? "…" : "");
    overviewHTML += '<div class="overview-item"><span class="ov-num">' + (i+1) + '</span><span class="ov-result">' + icon + '</span><span class="ov-text">' + escapeHTML(preview) + '</span></div>';
  });
  qs("#overviewPanel").innerHTML = overviewHTML;

  // Detailed solutions
  var solHTML = "";
  currentTest.forEach(function(q, i) {
    var isCorrect = userAnswers[i] === q.answer;
    var isSkipped = userAnswers[i] === null;
    var icon = isSkipped ? "⬜ Skipped" : isCorrect ? "✅ Correct" : "❌ Wrong";
    var yourAns = isSkipped ? "Not answered" : "Your answer: " + userAnswers[i];
    solHTML += '<div class="solution-item">' +
      '<div class="sol-header"><span class="q-number">Q' + (i+1) + '</span><span class="q-difficulty ' + q.difficulty + '">' + q.difficulty.toUpperCase() + '</span><span class="q-source">' + q.contest + ' ' + q.year + ' Q' + q.qNum + '</span><span class="sol-status">' + icon + '</span></div>' +
      '<div class="sol-q">' + formatText(q.text) + '</div>' +
      '<div class="sol-your-answer">' + yourAns + ' &nbsp;|&nbsp; Correct answer: ' + q.answer + '</div>' +
      '<div class="sol-steps">' + formatSolution(q.solution) + '</div></div>';
  });
  qs("#solutionsPanel").innerHTML = solHTML;

  qs("#emailInput").value = "";
  qs("#emailStatus").textContent = "";
  qs("#emailStatus").className = "email-status";
  showResultsTab("overview");
  showScreen("#resultsScreen");
}

function showResultsTab(tab) {
  qs("#tabOverview").classList.toggle("active", tab === "overview");
  qs("#tabSolutions").classList.toggle("active", tab === "solutions");
  qs("#overviewPanel").classList.toggle("hidden", tab !== "overview");
  qs("#solutionsPanel").classList.toggle("hidden", tab !== "solutions");
}

function retryWrong() {
  var wrongQs = currentTest.filter(function(q, i) { return userAnswers[i] !== null && userAnswers[i] !== q.answer; });
  if (wrongQs.length === 0) { alert("No wrong answers to retry!"); return; }
  beginTest("Retry — Wrong Answers", wrongQs, "retry_" + Date.now());
}

function goHome() {
  clearInterval(timerInterval);
  showScreen("#homeScreen");
  checkForSavedTest();
}

// ── Email results ──
function emailResults() {
  var email = qs("#emailInput").value.trim();
  var status = qs("#emailStatus");
  if (!email || !email.includes("@")) {
    status.textContent = "Please enter a valid email address.";
    status.className = "email-status error";
    return;
  }

  var correct = 0, wrong = 0, skipped = 0;
  currentTest.forEach(function(q, i) {
    if (userAnswers[i] === null) skipped++;
    else if (userAnswers[i] === q.answer) correct++;
    else wrong++;
  });
  var pct = Math.round((correct / currentTest.length) * 100);

  var body = testTitle + "\n";
  body += "Score: " + correct + "/" + currentTest.length + " (" + pct + "%)\n";
  body += "Correct: " + correct + " | Wrong: " + wrong + " | Skipped: " + skipped + "\n\n";
  body += "--- Detailed Solutions ---\n\n";

  currentTest.forEach(function(q, i) {
    var ua = userAnswers[i];
    var mark = ua === null ? "SKIPPED" : ua === q.answer ? "CORRECT" : "WRONG";
    body += "Q" + (i+1) + " [" + mark + "] - " + q.contest + " " + q.year + " Q" + q.qNum + " (" + q.difficulty + ")\n";
    body += q.text + "\n";
    body += "Your answer: " + (ua || "-") + " | Correct: " + q.answer + "\n\n";
    body += "Solution:\n" + q.solution + "\n";
    body += "\n----------------------------------------\n\n";
  });

  var subject = encodeURIComponent("Waterloo Contest Results - " + testTitle + " - " + pct + "%");
  var mailBody = encodeURIComponent(body);
  var mailtoUrl = "mailto:" + email + "?subject=" + subject + "&body=" + mailBody;

  try {
    window.open(mailtoUrl, "_blank");
    status.textContent = "Email client opened! Results also copied to clipboard as backup.";
    status.className = "email-status success";
    navigator.clipboard.writeText(body).catch(function() {});
  } catch(e) {
    navigator.clipboard.writeText(body).then(function() {
      status.textContent = "Results copied to clipboard - paste into an email.";
      status.className = "email-status success";
    }).catch(function() {
      status.textContent = "Could not open email client. Please copy results manually.";
      status.className = "email-status error";
    });
  }
}

// ── Keyboard nav ──
document.addEventListener("keydown", function(e) {
  if (qs("#testScreen").classList.contains("active")) {
    if (e.key === "ArrowRight") nextQuestion();
    if (e.key === "ArrowLeft") prevQuestion();
    var keys = ["1","2","3","4","5"];
    var letters = ["A","B","C","D","E"];
    var ki = keys.indexOf(e.key);
    if (ki >= 0) selectAnswer(letters[ki]);
  }
});

// ── Utilities ──
function shuffle(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

function escapeHTML(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatText(text) {
  return escapeHTML(text).replace(/\n/g, "<br>");
}

function formatSolution(sol) {
  var html = escapeHTML(sol);
  html = html.replace(/(Step \d+:)/g, "<strong>$1</strong>");
  html = html.replace(/(Answer:)/g, "<strong>$1</strong>");
  html = html.replace(/(Key concept:)/g, "<strong>$1</strong>");
  html = html.replace(/\n/g, "<br>");
  return html;
}

// ── Init ──
(function init() {
  checkForSavedTest();
  renderPastPapers();
})();
