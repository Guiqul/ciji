const STORE = "kaoyan-vocab-system-v3";
const DAY = 24 * 60 * 60 * 1000;
const INTERVALS = [0, 1, 2, 4, 7, 15, 30];

const seedRows = [
  ["pit", "n. 坑；陷阱；矿井", "pitfall n. 陷阱；pitted adj. 有坑的", "The argument fell into a common logical pit.", 28, 1],
  ["trash", "n. 垃圾；废话 v. 丢弃", "trashy adj. 劣质的；garbage n. 垃圾", "The draft improves after removing verbal trash.", 25, 1],
  ["queer", "adj. 奇怪的；异常的", "queerness n. 奇异；odd adj. 奇怪的", "The data showed a queer pattern.", 30, 1],
  ["proximate", "adj. 近因的；直接的", "proximity n. 接近；approximate adj. 近似的", "The proximate cause was a policy change.", 50, 1],
  ["deprive", "v. 剥夺；使丧失", "deprivation n. 剥夺；deprived adj. 贫困的", "Noise can deprive students of concentration.", 70, 3],
  ["formulate", "v. 制定；系统表达", "formula n. 公式；formulation n. 表述", "Researchers formulated a new hypothesis.", 80, 1],
  ["vanish", "v. 消失；突然不见", "vanishing adj. 逐渐消失的；disappear v. 消失", "Old customs rarely vanish overnight.", 42, 1],
  ["ascertain", "v. 查明；确定", "ascertainable adj. 可确定的；certain adj. 确定的", "The survey aims to ascertain public opinion.", 78, 1],
  ["drastic", "adj. 激烈的；严厉的", "drastically adv. 大幅地；radical adj. 根本的", "The city took drastic measures.", 76, 2],
  ["smash", "v. 打碎；粉碎 n. 猛击", "smashing adj. 极好的；break v. 打破", "The report helped smash that assumption.", 34, 2],
  ["persecute", "v. 迫害；骚扰", "persecution n. 迫害；persecutor n. 迫害者", "Minorities should not be persecuted for belief.", 48, 2],
  ["unanimous", "adj. 一致同意的", "unanimously adv. 一致地；consensus n. 共识", "The committee reached a unanimous decision.", 67, 1],
  ["lucrative", "adj. 有利可图的；赚钱的", "lucratively adv. 有利润地；profitability n. 盈利能力", "Online education became a lucrative market.", 58, 4],
  ["prudent", "adj. 谨慎的；审慎的", "prudence n. 谨慎；prudently adv. 谨慎地", "A prudent investor avoids unnecessary risk.", 82, 4],
  ["artificial", "adj. 人工的；虚假的", "artifice n. 技巧；artificially adv. 人为地", "Artificial intelligence changes reading habits.", 90, 1],
  ["discrete", "adj. 分离的；离散的", "discretely adv. 分离地；discreteness n. 离散性", "The results fall into three discrete groups.", 74, 1],
  ["compulsory", "adj. 强制的；必修的", "compulsion n. 强迫；compel v. 迫使", "Compulsory education is a public good.", 72, 2],
  ["assault", "n./v. 攻击；袭击", "assail v. 攻击；attacker n. 攻击者", "The proposal came under assault.", 46, 1],
  ["oppress", "v. 压迫；使烦恼", "oppression n. 压迫；oppressive adj. 压迫性的", "Unfair rules can oppress the vulnerable.", 56, 1],
  ["integrate", "v. 整合；融入", "integration n. 整合；integral adj. 必需的", "The course integrates reading and writing.", 92, 1],
  ["degenerate", "v. 恶化；退化 adj. 堕落的", "degeneration n. 退化；regenerate v. 再生", "Debate can degenerate into personal attack.", 54, 1],
  ["retrospect", "n. 回顾；追溯", "retrospective adj. 回顾的；retrospectively adv. 回顾地", "In retrospect, the warning signs were clear.", 38, 1],
  ["contempt", "n. 轻视；蔑视", "contemptuous adj. 轻蔑的；scorn n. 轻蔑", "He showed contempt for shallow arguments.", 63, 1],
  ["alienate", "v. 使疏远；离间", "alienation n. 疏离；alien adj. 陌生的", "Poor communication may alienate readers.", 61, 1],
  ["sophisticated", "adj. 复杂精密的；老练的", "sophistication n. 复杂性；sophisticate v. 使复杂", "The model uses sophisticated methods.", 88, 1],
  ["commute", "v. 通勤；减刑 n. 通勤", "commuter n. 通勤者；commutable adj. 可通勤的", "Many workers commute by subway.", 65, 1],
  ["default", "n. 默认；违约 v. 违约", "defaulted adj. 违约的；by default 默认地", "The app saves by default.", 84, 1],
  ["malignant", "adj. 恶性的；有害的", "malignancy n. 恶性肿瘤；benign adj. 良性的", "A malignant rumor can damage trust.", 36, 1]
];

let state = loadState();
let mode = "review";
let activeId = null;
let meaningVisible = false;
let reviewOrder = [];

const $ = (id) => document.getElementById(id);

function today() {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix = "id") {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function freshState() {
  const date = today();
  return {
    words: seedRows.map(([word, meaning, family, example, frequency, marks]) => ({
      id: word,
      word,
      meaning,
      family,
      example,
      frequency,
      marks,
      sourceDate: date,
      intervalStep: 0,
      dueAt: Date.now(),
      knownCount: 0,
      seenToday: 0,
      lastSeenDay: ""
    })),
    photos: []
  };
}

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORE) || "null");
    if (stored?.words?.length) return stored;
  } catch {}
  return freshState();
}

function save() {
  localStorage.setItem(STORE, JSON.stringify(state));
}

function cleanWord(text) {
  return text.toLowerCase().replace(/^[^a-z]+|[^a-z-]+$/g, "").replace(/--+/g, "-");
}

function extractWords(text) {
  return [...new Set((text.match(/[A-Za-z][A-Za-z-]{1,}/g) || []).map(cleanWord).filter(Boolean))];
}

function knownWordSet() {
  return new Set([...seedRows.map((row) => row[0]), ...state.words.map((item) => item.word)]);
}

function looksLikeWord(word) {
  const known = knownWordSet();
  if (known.has(word)) return true;
  if (word.length < 3) return false;
  if (word.length > 18) return false;
  if (!/[aeiou]/.test(word)) return false;
  if (/(.)\1\1/.test(word)) return false;
  if (/^[a-z]{1,2}$/.test(word)) return false;
  return true;
}

function levDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}

function correctLikelyWord(word) {
  const known = seedRows.map((row) => row[0]);
  let best = word;
  let bestDistance = 99;
  for (const candidate of known) {
    if (Math.abs(candidate.length - word.length) > 2) continue;
    const distance = levDistance(word, candidate);
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  return bestDistance <= 2 ? best : word;
}

function extractCleanCandidates(text) {
  const raw = extractWords(text);
  const rejected = raw.filter((word) => !looksLikeWord(word));
  const candidates = [...new Set(raw.filter(looksLikeWord).map(correctLikelyWord))];
  return { candidates, rejected };
}

function estimateFrequency(word) {
  if (/(tion|sion|ate|ive|ous|ment|ity|ize|ise)$/.test(word)) return 58;
  if (word.length >= 10) return 48;
  return 38;
}

function makeWord(word, date) {
  return {
    id: uid(word),
    word,
    meaning: "待补充汉语",
    family: "待补充词性延伸",
    example: `The word "${word}" may appear in an academic reading passage.`,
    frequency: estimateFrequency(word),
    marks: 2,
    sourceDate: date,
    intervalStep: 0,
    dueAt: Date.now(),
    knownCount: 0,
    seenToday: 0,
    lastSeenDay: ""
  };
}

function importWords(text, date) {
  const tokens = extractWords(text).filter(looksLikeWord);
  const existing = new Set(state.words.map((w) => w.word));
  const additions = tokens.filter((word) => !existing.has(word)).map((word) => makeWord(word, date));
  state.words = [...additions, ...state.words];
  save();
  return additions.length;
}

function levelOf(item) {
  if (item.marks > 6) return { key: "star", text: "★ 最不熟" };
  if (item.marks >= 4) return { key: "l3", text: "三级重点" };
  if (item.marks >= 2) return { key: "l2", text: "二级巩固" };
  return { key: "l1", text: "一级熟悉" };
}

function freqText(score) {
  if (score >= 75) return `英一高频 ${score}`;
  if (score >= 50) return `英一中频 ${score}`;
  return `英一低频 ${score}`;
}

function freqClass(score) {
  if (score >= 75) return "freq-high";
  if (score >= 50) return "freq-mid";
  return "freq-low";
}

function isDue(item) {
  return item.dueAt <= Date.now() || item.marks >= 4;
}

function activePool() {
  let pool = [...state.words];
  if (mode === "review") {
    const date = $("reviewDate").value || today();
    pool = state.words.filter((word) => word.sourceDate === date || word.marks >= 4);
  }
  if (mode === "shuffle") pool = [...state.words];
  return pool.length ? pool : [...state.words];
}

function sortedPool() {
  if (reviewOrder.length) {
    const order = new Map(reviewOrder.map((id, index) => [id, index]));
    return activePool().sort((a, b) => (order.get(a.id) ?? 9999) - (order.get(b.id) ?? 9999));
  }
  return activePool().sort((a, b) => {
    const due = Number(isDue(b)) - Number(isDue(a));
    if (due) return due;
    return b.marks - a.marks || b.frequency - a.frequency || a.word.localeCompare(b.word);
  });
}

function currentWord() {
  const pool = sortedPool();
  if (!activeId || !pool.some((item) => item.id === activeId)) activeId = pool[0]?.id;
  return state.words.find((item) => item.id === activeId) || pool[0];
}

function go(view, nextMode) {
  document.querySelectorAll(".view").forEach((node) => node.classList.remove("active"));
  if (view === "review" || view === "shuffle") {
    mode = view;
    reviewOrder = [];
    activeId = null;
    meaningVisible = false;
    $("studyView").classList.add("active");
    $("modeLabel").textContent = view === "shuffle" ? "乱序复习" : "手写词单";
    $("listTitle").textContent = view === "shuffle" ? "全词库乱序" : "按日期词单";
    if (view === "shuffle") shuffleOrder();
    renderStudy();
    speakCurrent();
  } else {
    $(`${view}View`).classList.add("active");
    if (view === "gallery") renderGallery();
    if (view === "library") renderLibrary();
    if (view === "reading") renderReadingIntro();
  }
}

function renderStudy() {
  const item = currentWord();
  if (!item) return;
  const level = levelOf(item);
  const pool = sortedPool();
  $("cardTitle").textContent = item.word;
  $("dueCount").textContent = pool.filter(isDue).length;
  $("starCount").textContent = state.words.filter((w) => levelOf(w).key === "star").length;
  $("knownCount").textContent = state.words.filter((w) => w.knownCount >= 2).length;
  $("flashcard").className = `flashcard ${level.key}`;
  $("cardWord").textContent = item.word;
  $("cardExample").textContent = item.example;
  $("cardMeaning").textContent = item.meaning;
  $("cardFamily").textContent = item.family;
  $("freqPill").textContent = freqText(item.frequency);
  $("freqPill").className = `freq-pill ${freqClass(item.frequency)}`;
  $("levelPill").textContent = `${level.text} · ${item.marks}`;
  $("levelPill").className = `level-pill level-${level.key}`;
  $("meaningBox").classList.toggle("hidden", !meaningVisible);
  $("showBtn").textContent = meaningVisible ? "隐藏中文" : "显示中文";
  renderWordList(pool);
}

function renderWordList(pool) {
  $("wordList").innerHTML = "";
  for (const item of pool) {
    const level = levelOf(item);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `word-row ${level.key}${item.id === activeId ? " active" : ""}`;
    btn.innerHTML = `<span><span class="word-name">${item.word}</span></span><span class="level-chip level-${level.key}">${level.text}</span>`;
    btn.addEventListener("click", () => {
      activeId = item.id;
      meaningVisible = false;
      renderStudy();
    });
    $("wordList").appendChild(btn);
  }
}

function speakCurrent() {
  const item = currentWord();
  if (!item || !("speechSynthesis" in window)) return;
  const utterance = new SpeechSynthesisUtterance(item.word);
  utterance.lang = "en-US";
  utterance.rate = 0.82;
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
}

function markSeen(item) {
  const key = today();
  if (item.lastSeenDay !== key) {
    item.lastSeenDay = key;
    item.seenToday = 0;
  }
  item.seenToday += 1;
}

function schedule(level) {
  const item = currentWord();
  if (!item) return;
  markSeen(item);
  if (level === "again") {
    item.marks += 1;
    item.intervalStep = 0;
    item.dueAt = Date.now() + 20 * 60 * 1000;
  }
  if (level === "know") {
    item.knownCount += 1;
    item.intervalStep = Math.min(INTERVALS.length - 1, item.intervalStep + 1);
    item.dueAt = Date.now() + INTERVALS[item.intervalStep] * DAY;
  }
  if (level === "master") {
    item.knownCount += 2;
    item.marks = Math.max(1, item.marks - 1);
    item.intervalStep = Math.min(INTERVALS.length - 1, item.intervalStep + 2);
    item.dueAt = Date.now() + INTERVALS[item.intervalStep] * DAY;
  }
  save();
  nextWord(true);
}

function nextWord(shouldSpeak) {
  const pool = sortedPool();
  const index = pool.findIndex((item) => item.id === activeId);
  activeId = pool[(index + 1 + pool.length) % pool.length]?.id;
  meaningVisible = false;
  renderStudy();
  if (shouldSpeak) speakCurrent();
}

function shuffleOrder() {
  reviewOrder = activePool().map((item) => item.id).sort(() => Math.random() - 0.5);
  activeId = reviewOrder[0];
}

function renderGallery() {
  const grid = $("galleryGrid");
  grid.innerHTML = "";
  if (!state.photos.length) {
    grid.innerHTML = `<p class="kicker">还没有上传照片。</p>`;
    return;
  }
  for (const photo of state.photos) {
    const card = document.createElement("article");
    card.className = "photo-card";
    card.innerHTML = `<img src="${photo.dataUrl}" alt="${photo.date} 词单"><div><strong>${photo.date}</strong><span>${photo.words.join(", ") || "未识别到单词"}</span></div>`;
    grid.appendChild(card);
  }
}

function filteredLibraryRows() {
  const query = $("librarySearch").value.trim().toLowerCase();
  const meaningFilter = $("meaningFilter").value;
  const levelFilter = $("levelFilter").value;
  return state.words.filter((item) => {
    const hasMeaning = item.meaning && item.meaning !== "待补充汉语";
    const level = levelOf(item).key;
    const hay = `${item.word} ${item.meaning} ${item.family}`.toLowerCase();
    return (!query || hay.includes(query))
      && (meaningFilter === "all" || (meaningFilter === "with" ? hasMeaning : !hasMeaning))
      && (levelFilter === "all" || levelFilter === level);
  });
}

function removeWord(id) {
  const target = state.words.find((item) => item.id === id);
  if (!target) return;
  if (!confirm(`删除单词 "${target.word}"？`)) return;
  state.words = state.words.filter((item) => item.id !== id);
  for (const photo of state.photos) {
    photo.words = (photo.words || []).filter((word) => word !== target.word);
  }
  if (activeId === id) activeId = null;
  save();
  renderLibrary();
  if ($("studyView").classList.contains("active")) renderStudy();
}

function deleteFilteredWords() {
  const rows = filteredLibraryRows();
  if (!rows.length) return;
  if (!confirm(`删除当前筛选出的 ${rows.length} 个单词？`)) return;
  const ids = new Set(rows.map((item) => item.id));
  const names = new Set(rows.map((item) => item.word));
  state.words = state.words.filter((item) => !ids.has(item.id));
  for (const photo of state.photos) {
    photo.words = (photo.words || []).filter((word) => !names.has(word));
  }
  activeId = null;
  save();
  renderLibrary();
}

function renderLibrary() {
  const rows = filteredLibraryRows();
  $("libraryBody").innerHTML = rows.map((item) => {
    const level = levelOf(item);
    return `<tr>
      <td><strong class="${level.key === "l3" || level.key === "star" ? "red" : ""}">${item.word}</strong></td>
      <td>${item.meaning}</td>
      <td><span class="level-chip level-${level.key}">${level.text} · ${item.marks}</span></td>
      <td><span class="mini-freq ${freqClass(item.frequency)}">${freqText(item.frequency)}</span></td>
      <td>${item.sourceDate}</td>
      <td><button class="delete-word-btn" data-delete-word="${item.id}" type="button">删除</button></td>
    </tr>`;
  }).join("");
  document.querySelectorAll("[data-delete-word]").forEach((btn) => {
    btn.addEventListener("click", () => removeWord(btn.dataset.deleteWord));
  });
}

function renderReadingIntro() {
  $("readingDate").value ||= today();
  $("readingPaper").innerHTML = `<p class="kicker">选择日期后生成。系统会优先使用当天上传和星标/三级重点词。</p>`;
}

function readingWords() {
  const date = $("readingDate").value || today();
  const chosen = state.words.filter((item) => item.sourceDate === date || item.marks >= 4);
  return (chosen.length ? chosen : state.words).sort((a, b) => b.marks - a.marks || b.frequency - a.frequency).slice(0, 12);
}

function generateReading() {
  const chosen = readingWords();
  const list = chosen.map((w) => w.word);
  const [a, b, c, d, e, f, g, h] = list;
  $("readingPaper").innerHTML = `
    <h3>Text 1</h3>
    <p>In recent years, public institutions have tried to <strong>${a || "integrate"}</strong> digital tools into ordinary services. The change appears <strong>${b || "artificial"}</strong> to some observers, yet it also reflects a <strong>${c || "prudent"}</strong> attempt to reduce waste and make decisions more transparent. A policy that looks <strong>${d || "drastic"}</strong> at first may, in retrospect, be a modest response to pressure from citizens and markets.</p>
    <p>The difficulty is that reform rarely proceeds in a <strong>${e || "discrete"}</strong> sequence. New rules can <strong>${f || "alienate"}</strong> workers if managers fail to explain their purpose; old routines can <strong>${g || "degenerate"}</strong> into empty rituals if no one is willing to <strong>${h || "ascertain"}</strong> whether they still work. For this reason, the most successful reforms are not merely technical. They ask how people read evidence, how they define fairness, and how they respond when familiar habits vanish.</p>
    <p>Such a view is close to the style of English I reading: the passage is less interested in a single fact than in the author's attitude toward social change. The author would probably support reform, but only when it is cautious, evidence-based, and sensitive to unintended consequences.</p>
    <h3>Questions</h3>
    <ol>
      <li>The first paragraph suggests that digital reform is mainly driven by ____.<br>A. fashion in technology B. pressure for efficiency and transparency C. contempt for old workers D. compulsory entertainment</li>
      <li>The word "${f || "alienate"}" most probably means ____.<br>A. bring closer B. make distant C. make profitable D. prove false</li>
      <li>According to the passage, reforms may fail when managers ____.<br>A. over-explain every detail B. ignore evidence and communication C. formulate cautious plans D. examine old routines</li>
      <li>The author's attitude toward reform is best described as ____.<br>A. blindly enthusiastic B. cautiously supportive C. openly hostile D. completely indifferent</li>
      <li>Which of the following would be the best title?<br>A. The End of Public Institutions B. Why Habits Should Never Vanish C. Reform, Evidence and Caution D. The Lucrative Side of Technology</li>
    </ol>
    <p class="answer"><strong>答案：</strong>1-B，2-B，3-B，4-B，5-C</p>
    <p class="kicker">本篇嵌入词：${list.join(", ")}</p>
  `;
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const maxSide = 1400;
        const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.onerror = () => resolve(reader.result);
      image.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function downloadText(filename, text, type = "text/plain;charset=utf-8") {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function exportAllData() {
  const payload = {
    app: "kaoyan-vocab-system",
    version: 3,
    exportedAt: new Date().toISOString(),
    state
  };
  downloadText(`kaoyan-vocab-backup-${today()}.json`, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
  $("backupStatus").textContent = "已导出全部数据备份。";
}

function csvCell(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function exportVocabCsv() {
  const header = ["word", "meaning", "family", "frequency", "level", "marks", "sourceDate", "knownCount", "dueAt"];
  const rows = state.words.map((item) => {
    const level = levelOf(item);
    return [
      item.word,
      item.meaning,
      item.family,
      item.frequency,
      level.text,
      item.marks,
      item.sourceDate,
      item.knownCount,
      item.dueAt ? new Date(item.dueAt).toISOString() : ""
    ].map(csvCell).join(",");
  });
  downloadText(`kaoyan-vocab-library-${today()}.csv`, [header.join(","), ...rows].join("\n"), "text/csv;charset=utf-8");
}

async function importBackup(file) {
  if (!file) return;
  const text = await file.text();
  const payload = JSON.parse(text);
  const nextState = payload.state || payload;
  if (!Array.isArray(nextState.words)) throw new Error("Invalid backup");
  state = {
    words: nextState.words,
    photos: Array.isArray(nextState.photos) ? nextState.photos : []
  };
  save();
  activeId = null;
  meaningVisible = false;
  reviewOrder = [];
  $("backupStatus").textContent = `已导入备份：${state.words.length} 个词，${state.photos.length} 张照片。`;
}

async function processImageFile(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    $("ocrStatus").textContent = "请拖入图片文件。";
    return;
  }
  const dateValue = $("importDate").value || today();
  $("ocrStatus").textContent = "正在保存图片并识别单词...";
  const dataUrl = await fileToDataUrl(file);
  let text = "";
  try {
    if (!window.Tesseract) throw new Error("Tesseract not loaded");
    const result = await Tesseract.recognize(file, "eng", {
      logger: (m) => {
        if (m.status) $("ocrStatus").textContent = `${m.status}${m.progress ? ` ${Math.round(m.progress * 100)}%` : ""}`;
      }
    });
    text = result.data.text;
  } catch {
    $("ocrStatus").textContent = "OCR 暂时不可用，图片已保存，可手动输入后导入。";
  }
  const { candidates, rejected } = extractCleanCandidates(text);
  $("ocrText").value = candidates.join("\n");
  state.photos.unshift({ id: uid("photo"), date: dateValue, dataUrl, words: candidates, createdAt: Date.now() });
  save();
  if (candidates.length) {
    $("ocrStatus").textContent = `识别出 ${candidates.length} 个候选词，过滤 ${rejected.length} 个疑似碎片；请校对后确认导入。`;
  } else {
    $("ocrStatus").textContent = "图片已保存到相册；没有识别到可靠候选词，可以手动输入后导入。";
  }
}

function bind() {
  const date = today();
  $("importDate").value = date;
  $("reviewDate").value = date;
  $("readingDate").value = date;

  document.querySelectorAll("[data-go]").forEach((btn) => {
    btn.addEventListener("click", () => go(btn.dataset.go));
  });
  $("wordButton").addEventListener("click", () => { meaningVisible = !meaningVisible; renderStudy(); });
  $("showBtn").addEventListener("click", () => { meaningVisible = !meaningVisible; renderStudy(); });
  $("speakBtn").addEventListener("click", speakCurrent);
  $("againBtn").addEventListener("click", () => schedule("again"));
  $("knowBtn").addEventListener("click", () => schedule("know"));
  $("masterBtn").addEventListener("click", () => schedule("master"));
  $("shuffleBtn").addEventListener("click", () => { shuffleOrder(); renderStudy(); speakCurrent(); });
  $("reviewDate").addEventListener("change", () => { activeId = null; meaningVisible = false; renderStudy(); });
  ["librarySearch", "meaningFilter", "levelFilter"].forEach((id) => $(id).addEventListener("input", renderLibrary));
  $("deleteFilteredBtn").addEventListener("click", deleteFilteredWords);
  $("generateReadingBtn").addEventListener("click", generateReading);
  $("commitOcrBtn").addEventListener("click", () => {
    const count = importWords($("ocrText").value, $("importDate").value || today());
    $("ocrStatus").textContent = `已导入 ${count} 个新词。`;
    $("ocrText").value = "";
  });
  $("imageInput").addEventListener("change", (event) => processImageFile(event.target.files[0]));
  const uploadZone = document.querySelector(".upload-zone");
  ["dragenter", "dragover"].forEach((eventName) => {
    uploadZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      uploadZone.classList.add("drag-over");
      $("ocrStatus").textContent = "松开鼠标即可上传图片。";
    });
  });
  ["dragleave", "drop"].forEach((eventName) => {
    uploadZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      uploadZone.classList.remove("drag-over");
    });
  });
  uploadZone.addEventListener("drop", (event) => processImageFile(event.dataTransfer.files[0]));
  $("exportAllBtn").addEventListener("click", exportAllData);
  $("exportVocabBtn").addEventListener("click", exportVocabCsv);
  $("importBackupInput").addEventListener("change", async (event) => {
    try {
      await importBackup(event.target.files[0]);
      renderLibrary();
      renderGallery();
    } catch {
      $("backupStatus").textContent = "备份导入失败，请确认选择的是 JSON 备份文件。";
    }
  });
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (!["http:", "https:"].includes(location.protocol)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

bind();
registerServiceWorker();
