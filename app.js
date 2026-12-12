const learnTab = document.querySelector("#learn-tab");
const quizTab = document.querySelector("#quiz-tab");
const strengtheningTab = document.querySelector("#strengthening-tab");
const spellingTab = document.querySelector("#spelling-tab");
const learnPanel = document.querySelector("#learn-panel");
const quizPanel = document.querySelector("#quiz-panel");
const strengtheningPanel = document.querySelector("#strengthening-panel");
const spellingPanel = document.querySelector("#spelling-panel");
const loadingMessage = document.querySelector("#loading-message");
const spellingStorageKey = "grade1VocabularySpellingProgress";
const mistakeStorageKey = "grade1VocabularyMistakes";
const audioStorageKey = "grade1VocabularyAudioEnabled";
const spellingProgressVersion = 2;
const mistakeProgressVersion = 1;
const spellingWordsPerStage = 4;
const startingHeroHp = 3;
const spellingMoves = [
  { id: "qigong", name: "氣功炮" },
  { id: "dart", name: "飛鏢" },
  { id: "flying-kick", name: "飛踢" },
  { id: "fireball", name: "火球術" },
  { id: "lightning", name: "雷電擊" },
  { id: "whirlwind-kick", name: "旋風踢" }
];
const spellingStages = [
  { words: ["student", "classmate", "doctor", "prince"], monster: "👾", name: "校園小怪獸", prize: "🎒", prizeName: "勇氣書包" },
  { words: ["ugly", "golden", "dinner", "bridge"], monster: "🐉", name: "金橋小火龍", prize: "🌉", prizeName: "閃亮小橋" },
  { words: ["valley", "river", "place", "dance"], monster: "🦖", name: "山谷小恐龍", prize: "🏞️", prizeName: "綠色山谷" },
  { words: ["famous", "heavy", "strong", "friend"], monster: "👻", name: "友情小幽靈", prize: "🤝", prizeName: "友情徽章" },
  { words: ["different", "please", "fly", "guava"], monster: "🐙", name: "飛飛小章魚", prize: "🪁", prizeName: "快樂風箏" },
  { words: ["sing", "teacher", "nurse", "sister"], monster: "🐝", name: "唱歌小蜜蜂", prize: "🎵", prizeName: "音樂音符" },
  { words: ["brother", "bookbag", "cook", "father"], monster: "🦊", name: "家庭小狐狸", prize: "🏠", prizeName: "溫暖小屋" },
  { words: ["mother", "pilot", "thing", "water"], monster: "🐳", name: "飛行小鯨魚", prize: "✈️", prizeName: "飛行徽章" },
  { words: ["watermelon", "papaya", "pineapple", "family"], monster: "🐢", name: "水果小烏龜", prize: "🍍", prizeName: "鳳梨獎章" },
  { words: ["tiger", "avocado", "pencil", "finger"], monster: "🦕", name: "森林小恐龍", prize: "🌳", prizeName: "森林樹苗" },
  { words: ["swim", "bark", "peach", "king"], monster: "🦈", name: "游泳小鯊魚", prize: "👑", prizeName: "小小皇冠" },
  { words: ["happy", "excited", "zoo", "koala"], monster: "🐼", name: "動物園熊貓", prize: "🐨", prizeName: "可愛無尾熊" },
  { words: ["alligator", "hippo", "lion", "monkey"], monster: "🦁", name: "動物大王", prize: "🦁", prizeName: "勇敢獅子" },
  { words: ["zebra", "animal", "walk", "run"], monster: "🦓", name: "斑馬小跑者", prize: "🏅", prizeName: "跑步獎牌" },
  { words: ["touch", "head", "hand", "knee"], monster: "🤖", name: "機器人小隊長", prize: "🦾", prizeName: "機器手臂" },
  { words: ["shoulder", "toe", "picture", "point"], monster: "🦋", name: "彩色蝴蝶", prize: "🖼️", prizeName: "美麗圖畫" },
  { words: ["marker", "pencil case", "ruler", "eraser"], monster: "🧙", name: "文具小魔法師", prize: "✏️", prizeName: "魔法鉛筆" },
  { words: ["baseball", "robot", "chair", "desk"], monster: "🛸", name: "玩具小飛碟", prize: "🤖", prizeName: "機器人朋友" },
  { words: ["rabbit", "orange", "table", "listen"], monster: "🐰", name: "兔子小冠軍", prize: "🏆", prizeName: "大大的獎盃" }
];

let words = [];
let cardIndex = 0;
let cardIsFlipped = false;
let currentQuestion = null;
let correctCount = 0;
let streakCount = 0;
let questionAnswered = false;
let spellingState = loadSpellingState();
let mistakeStorageAvailable = true;
let mistakeRecords = loadMistakeRecords();
let mistakeSequence = 0;
let activeSpellWord = null;
let activeSpellStage = -1;
let letterTiles = [];
let selectedTileIds = [];
let spellingFeedbackText = "";
let spellingFeedbackKind = "";
let lastSpellingMoveIndex = -1;
let battleInProgress = false;
let battleTimeoutId = null;
let battleActionId = 0;
let battleVisualTimeoutId = null;
let victoryCelebrationTimeoutId = null;
let strengtheningRound = [];
let strengtheningIndex = 0;
let strengtheningTiles = [];
let strengtheningSelectedIds = [];
let strengtheningActive = false;
let strengtheningAnswered = false;
let strengtheningRoundCompleted = false;
let strengtheningFeedbackText = "";
let strengtheningFeedbackKind = "";
let audioEnabled = loadAudioPreference();
let audioContext = null;
let activeAudioNodes = new Set();
let userPronunciationActive = false;
let praiseUtteranceActive = false;

const praisePhrases = {
  spelling: ["Great spelling!", "You did it!", "Nice work!", "You are a star!"],
  quiz: ["Great answer!", "Well done!", "You got it!", "Super thinking!"],
  reinforcement: ["Great job!", "You are learning!", "Keep it up!", "Wonderful work!"],
  victory: ["You are a champion!", "You did it! Great work!", "Amazing! You beat the monster!"],
  failure: ["Good try! You can try again!", "Keep going! You are learning!", "You were brave to try!"]
};

function loadAudioPreference() {
  try {
    return window.localStorage.getItem(audioStorageKey) !== "false";
  } catch {
    return true;
  }
}

function updateAudioToggle() {
  const toggle = document.querySelector("#audio-toggle");
  if (!toggle) return;
  toggle.setAttribute("aria-pressed", String(audioEnabled));
  toggle.textContent = audioEnabled ? "🔊 音效：開" : "🔇 音效：關";
  toggle.setAttribute("aria-label", audioEnabled ? "關閉音效與鼓勵語音" : "開啟音效與鼓勵語音");
}

function stopActiveAudio() {
  activeAudioNodes.forEach((node) => {
    try {
      node.stop();
    } catch {
      // The note may already have ended.
    }
    try {
      node.disconnect();
    } catch {
      // A browser may already have released the node.
    }
  });
  activeAudioNodes.clear();
}

function setAudioEnabled(enabled) {
  audioEnabled = enabled;
  updateAudioToggle();
  try {
    window.localStorage.setItem(audioStorageKey, String(audioEnabled));
  } catch {
    // Audio still works for this visit if storage is unavailable.
  }
  if (!audioEnabled) {
    stopActiveAudio();
    if (praiseUtteranceActive && !userPronunciationActive && "speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch { /* Speech is optional. */ }
      praiseUtteranceActive = false;
    }
  }
}

function playNotes(notes) {
  if (!audioEnabled || !notes.length) return;
  try {
    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioContext = new AudioContextClass();
    }
    const context = audioContext;
    const begin = () => {
      if (!audioEnabled || context !== audioContext) return;
      const now = context.currentTime;
      notes.forEach(({ frequency, delay = 0, duration = 0.16, type = "sine", volume = 0.11 }) => {
        if (!audioEnabled) return;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, now + delay);
        gain.gain.setValueAtTime(0.0001, now + delay);
        gain.gain.exponentialRampToValueAtTime(volume, now + delay + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
        oscillator.connect(gain);
        gain.connect(context.destination);
        activeAudioNodes.add(oscillator);
        oscillator.addEventListener("ended", () => {
          activeAudioNodes.delete(oscillator);
          try { oscillator.disconnect(); gain.disconnect(); } catch { /* Already released. */ }
        }, { once: true });
        oscillator.start(now + delay);
        oscillator.stop(now + delay + duration + 0.02);
      });
    };
    if (context.state === "running") {
      begin();
    } else {
      Promise.resolve(context.resume()).then(begin).catch(() => {
        // Audio can be blocked or unavailable; the game remains playable.
      });
    }
  } catch {
    // Audio is an enhancement and must never interrupt a game action.
  }
}

function playAttackSound(moveId, finisher = false, reducedMotion = false) {
  const attackPatterns = {
    qigong: [[440, 0, "sine"], [660, 0.2, "sine"], [880, 0.43, "triangle"]],
    dart: [[960, 0, "square"], [520, 0.16, "square"], [760, 0.34, "square"]],
    "flying-kick": [[220, 0, "triangle"], [330, 0.22, "triangle"], [440, 0.43, "triangle"]],
    fireball: [[180, 0, "sawtooth"], [260, 0.14, "sawtooth"], [390, 0.38, "triangle"]],
    lightning: [[1040, 0, "sine"], [520, 0.12, "square"], [880, 0.25, "sine"]],
    "whirlwind-kick": [[330, 0, "sine"], [440, 0.14, "triangle"], [550, 0.28, "sine"], [660, 0.42, "triangle"]]
  };
  const pattern = attackPatterns[moveId] || attackPatterns.qigong;
  const delayScale = reducedMotion ? 0.28 : finisher ? 0.85 : 1;
  const notes = pattern.map(([frequency, delay, type]) => ({
    frequency, delay: delay * delayScale, type,
    duration: reducedMotion ? 0.1 : finisher ? 0.28 : 0.2,
    volume: finisher ? 0.13 : 0.09
  }));
  if (finisher) notes.push({
    frequency: 880, delay: reducedMotion ? 0.18 : 0.62,
    duration: reducedMotion ? 0.16 : 0.42, type: "sine", volume: 0.14
  });
  playNotes(notes);
}

function playCorrectChime() {
  playNotes([
    { frequency: 523, delay: 0, duration: 0.22, volume: 0.09 },
    { frequency: 659, delay: 0.12, duration: 0.25, volume: 0.09 },
    { frequency: 784, delay: 0.25, duration: 0.38, volume: 0.1 }
  ]);
}

function playIncorrectSound(failure = false) {
  playNotes(failure
    ? [{ frequency: 330, delay: 0, duration: 0.24, type: "sine", volume: 0.08 },
      { frequency: 262, delay: 0.2, duration: 0.38, type: "sine", volume: 0.07 }]
    : [{ frequency: 392, delay: 0, duration: 0.18, type: "sine", volume: 0.06 },
      { frequency: 330, delay: 0.13, duration: 0.2, type: "sine", volume: 0.05 }]);
}

function playVictoryFanfare() {
  playNotes([
    { frequency: 523, delay: 0, duration: 0.28, type: "triangle", volume: 0.1 },
    { frequency: 659, delay: 0.2, duration: 0.28, type: "triangle", volume: 0.1 },
    { frequency: 784, delay: 0.4, duration: 0.3, type: "triangle", volume: 0.11 },
    { frequency: 1047, delay: 0.62, duration: 0.58, type: "triangle", volume: 0.12 }
  ]);
}

function speakPraise(kind) {
  if (!audioEnabled || userPronunciationActive || praiseUtteranceActive
    || !("speechSynthesis" in window) || !window.SpeechSynthesisUtterance) return;
  try {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) return;
    const phrases = praisePhrases[kind] || praisePhrases.quiz;
    const utterance = new SpeechSynthesisUtterance(phrases[Math.floor(Math.random() * phrases.length)]);
    utterance.lang = "en-US";
    praiseUtteranceActive = true;
    utterance.onend = utterance.onerror = () => { praiseUtteranceActive = false; };
    window.speechSynthesis.speak(utterance);
  } catch {
    praiseUtteranceActive = false;
  }
}

function speakWordPronunciation(word) {
  if (!("speechSynthesis" in window) || !window.SpeechSynthesisUtterance || !word) return false;
  try {
    praiseUtteranceActive = false;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "en-US";
    userPronunciationActive = true;
    utterance.onend = utterance.onerror = () => { userPronunciationActive = false; };
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    userPronunciationActive = false;
    return false;
  }
}

updateAudioToggle();
document.querySelector("#audio-toggle").addEventListener("click", () => setAudioEnabled(!audioEnabled));

function makeFreshSpellingState() {
  return {
    version: spellingProgressVersion,
    unlockedStage: 0,
    selectedStage: 0,
    completedWords: spellingStages.map(() => []),
    wrongWords: spellingStages.map(() => []),
    prizes: [],
    heroHp: spellingStages.map(() => startingHeroHp)
  };
}

function loadSpellingState() {
  const freshState = makeFreshSpellingState();
  let saved;
  try {
    const savedText = window.localStorage.getItem(spellingStorageKey);
    saved = savedText ? JSON.parse(savedText) : null;
    if (!saved || typeof saved !== "object" || saved.version !== spellingProgressVersion) {
      window.localStorage.setItem(spellingStorageKey, JSON.stringify(freshState));
      return freshState;
    }
  } catch {
    // Private browsing or a file opened with restricted storage can still play.
    return freshState;
  }
  try {
    freshState.completedWords = spellingStages.map((stage, index) => {
      const savedWords = Array.isArray(saved.completedWords?.[index]) ? saved.completedWords[index] : [];
      return [...new Set(savedWords.filter((word) => stage.words.includes(word)))];
    });
    // v2 progress stays valid; this field is added when older saves are next written.
    freshState.wrongWords = spellingStages.map((stage, index) => {
      const savedWords = Array.isArray(saved.wrongWords?.[index]) ? saved.wrongWords[index] : [];
      return savedWords.filter((word) => stage.words.includes(word));
    });
    freshState.unlockedStage = Math.max(0, Math.min(spellingStages.length - 1, Number(saved.unlockedStage) || 0));
    freshState.selectedStage = Math.max(0, Math.min(freshState.unlockedStage, Number(saved.selectedStage) || 0));
    freshState.prizes = spellingStages
      .filter((stage, index) => Array.isArray(saved.prizes) && saved.prizes.includes(index))
      .map((stage) => spellingStages.indexOf(stage));
    freshState.heroHp = spellingStages.map((stage, index) => {
      const hp = Number(saved.heroHp?.[index]);
      return Number.isInteger(hp) ? Math.max(0, Math.min(startingHeroHp, hp)) : startingHeroHp;
    });
  } catch {
    // Private browsing or a file opened with restricted storage can still play.
  }
  return freshState;
}

function loadMistakeRecords() {
  try {
    const savedText = window.localStorage.getItem(mistakeStorageKey);
    if (!savedText) return {};
    const saved = JSON.parse(savedText);
    if (!saved || saved.version !== mistakeProgressVersion || !saved.words || typeof saved.words !== "object") return {};
    return saved.words;
  } catch {
    mistakeStorageAvailable = false;
    return {};
  }
}

function saveMistakeRecords() {
  try {
    window.localStorage.setItem(mistakeStorageKey, JSON.stringify({
      version: mistakeProgressVersion,
      words: mistakeRecords
    }));
    mistakeStorageAvailable = true;
  } catch {
    mistakeStorageAvailable = false;
  }
}

function recordMistake(word) {
  if (!word) return;
  const previous = mistakeRecords[word] || {};
  mistakeSequence = Math.max(mistakeSequence + 1, (Number(previous.sequence) || 0) + 1);
  mistakeRecords[word] = {
    count: (Number.isInteger(previous.count) && previous.count > 0 ? previous.count : 0) + 1,
    lastWrongAt: Date.now(),
    sequence: mistakeSequence
  };
  saveMistakeRecords();
  renderMistakeReview();
}

function getMistakeList() {
  return Object.entries(mistakeRecords)
    .map(([word, record]) => ({ word, ...record }))
    .filter((record) => words.some((item) => item.word === record.word)
      && Number.isInteger(record.count) && record.count > 0)
    .sort((a, b) => b.count - a.count
      || b.lastWrongAt - a.lastWrongAt
      || b.sequence - a.sequence
      || a.word.localeCompare(b.word))
    .slice(0, 10);
}

function renderMistakeReview() {
  const list = document.querySelector("#mistake-list");
  if (!list) return;
  list.replaceChildren();
  const mistakes = getMistakeList();
  mistakes.forEach((mistake) => {
    const vocab = words.find((item) => item.word === mistake.word);
    const item = document.createElement("li");
    item.className = "mistake-item";
    const emoji = document.createElement("span");
    emoji.className = "mistake-emoji";
    emoji.setAttribute("aria-hidden", "true");
    emoji.textContent = vocab.emoji;
    const english = document.createElement("strong");
    english.className = "mistake-word";
    english.textContent = vocab.word;
    const meaning = document.createElement("span");
    meaning.className = "mistake-meaning";
    meaning.textContent = vocab.meaning;
    const count = document.createElement("span");
    count.className = "mistake-count";
    count.textContent = `答錯 ${mistake.count} 次`;
    item.append(emoji, english, meaning, count);
    list.append(item);
  });
  document.querySelector("#empty-mistakes").hidden = mistakes.length > 0;
  document.querySelector("#mistake-storage-note").hidden = mistakeStorageAvailable;
  document.querySelector("#start-strengthening").disabled = mistakes.length === 0;
}

function createTilesForWord(word, previousLetters = "") {
  const targetLetters = getSpellingLetters(word);
  const trapLetters = shuffleLetters(
    [..."abcdefghijklmnopqrstuvwxyz"].filter((letter) => !targetLetters.includes(letter))
  ).slice(0, 2 + Math.floor(Math.random() * 2));
  let shuffledLetters = shuffleLetters([...targetLetters, ...trapLetters]);
  if (shuffledLetters.join("") === previousLetters && shuffledLetters.length > 1) {
    shuffledLetters = [...shuffledLetters.slice(1), shuffledLetters[0]];
  }
  return shuffledLetters.map((letter, id) => ({ id, letter }));
}

function emptyAnswerSlots(word) {
  return Array(getSpellingLetters(word).length).fill(null);
}

function answerIsComplete(slots) {
  return slots.length > 0 && slots.every((id) => id !== null);
}

function renderAnswerSlots(container, word, slots, tiles, onRemove, disabled = false) {
  container.replaceChildren();
  let slotIndex = 0;
  const wordGroups = word.split(/\s+/);
  wordGroups.forEach((groupWord, groupIndex) => {
    if (groupIndex > 0) {
      const gap = document.createElement("span");
      gap.className = "answer-word-gap";
      gap.setAttribute("aria-hidden", "true");
      container.append(gap);
    }
    const group = document.createElement("div");
    group.className = "answer-word-group";
    [...groupWord].forEach(() => {
      const currentSlotIndex = slotIndex;
      const id = slots[currentSlotIndex];
      const tile = tiles.find((item) => item.id === id);
      const box = document.createElement("button");
      box.type = "button";
      box.className = `answer-letter${tile ? "" : " is-empty"}`;
      box.textContent = tile?.letter || "";
      box.setAttribute("aria-label", tile ? `移除字母 ${tile.letter}` : "空白字母位置");
      box.disabled = !tile || disabled;
      if (tile) box.addEventListener("click", () => onRemove(currentSlotIndex));
      group.append(box);
      slotIndex += 1;
    });
    container.append(group);
  });
}

function startStrengtheningRound() {
  strengtheningRound = getMistakeList()
    .map((mistake) => words.find((item) => item.word === mistake.word))
    .filter(Boolean);
  if (!strengtheningRound.length) {
    strengtheningActive = false;
    strengtheningRoundCompleted = true;
    renderStrengthening();
    return;
  }
  strengtheningIndex = 0;
  strengtheningActive = true;
  strengtheningRoundCompleted = false;
  strengtheningFeedbackText = "";
  strengtheningFeedbackKind = "";
  prepareStrengtheningQuestion();
  renderStrengthening();
}

function prepareStrengtheningQuestion() {
  const word = strengtheningRound[strengtheningIndex];
  if (!word) {
    strengtheningTiles = [];
    strengtheningSelectedIds = [];
    return;
  }
  const previous = strengtheningTiles.map((tile) => tile.letter).join("");
  strengtheningTiles = createTilesForWord(word.word, previous);
  strengtheningSelectedIds = emptyAnswerSlots(word.word);
  strengtheningAnswered = false;
}

function renderStrengthening() {
  const list = document.querySelector("#mistake-list");
  const empty = document.querySelector("#empty-mistakes");
  const question = document.querySelector("#strengthening-question");
  const result = document.querySelector("#strengthening-result");
  const start = document.querySelector("#start-strengthening");
  const clearButton = document.querySelector("#clear-mistakes");

  if (strengtheningActive) {
    list.replaceChildren();
    list.hidden = true;
    empty.hidden = true;
    result.hidden = true;
    start.hidden = true;
    clearButton.hidden = true;
    question.hidden = false;
    const current = strengtheningRound[strengtheningIndex];
    document.querySelector("#strengthening-progress").textContent =
      `第 ${strengtheningIndex + 1} 題 / 共 ${strengtheningRound.length} 題`;
    document.querySelector("#strengthening-emoji").textContent = current.emoji;
    document.querySelector("#strengthening-meaning").textContent = current.meaning;

    const answer = document.querySelector("#strengthening-answer");
    renderAnswerSlots(
      answer,
      current.word,
      strengtheningSelectedIds,
      strengtheningTiles,
      removeStrengtheningSlot,
      strengtheningAnswered
    );

    const tiles = document.querySelector("#strengthening-tiles");
    tiles.replaceChildren();
    strengtheningTiles.forEach((tile) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "letter-tile";
      button.dataset.tileId = String(tile.id);
      button.textContent = tile.letter;
      button.setAttribute("aria-label", `選擇字母 ${tile.letter}`);
      button.disabled = strengtheningAnswered || strengtheningSelectedIds.includes(tile.id);
      button.addEventListener("click", () => selectStrengtheningTile(tile.id));
      tiles.append(button);
    });
    document.querySelector("#clear-strengthening-answer").disabled =
      strengtheningAnswered || !strengtheningSelectedIds.some((id) => id !== null);
    document.querySelector("#next-strengthening-question").hidden = !strengtheningAnswered;
    document.querySelector("#strengthening-feedback").textContent = strengtheningFeedbackText;
    document.querySelector("#strengthening-feedback").className = `strengthening-feedback ${strengtheningFeedbackKind}`;
    return;
  }

  list.hidden = false;
  question.hidden = true;
  start.hidden = false;
  clearButton.hidden = false;
  start.textContent = strengtheningRoundCompleted ? "再練一輪" : "開始加強練習";
  renderMistakeReview();
  result.hidden = !strengtheningRoundCompleted;
  if (strengtheningRoundCompleted) {
    result.textContent = getMistakeList().length
      ? "做得很好！再練一輪，把錯題慢慢練到 0！"
      : "太棒了！錯題都練好了！繼續保持！🎉";
  }
}

function saveSpellingState() {
  try {
    spellingState.version = spellingProgressVersion;
    window.localStorage.setItem(spellingStorageKey, JSON.stringify(spellingState));
  } catch {
    spellingFeedbackText = "進度暫時無法儲存；關閉頁面後可能不會保留喔。";
    spellingFeedbackKind = "try-again";
  }
}

function showMode(mode) {
  const activeTab = { learn: learnTab, quiz: quizTab, strengthening: strengtheningTab, spelling: spellingTab }[mode];
  const activePanel = { learn: learnPanel, quiz: quizPanel, strengthening: strengtheningPanel, spelling: spellingPanel }[mode];
  [learnTab, quizTab, strengtheningTab, spellingTab].forEach((tab) => {
    const selected = tab === activeTab;
    tab.classList.toggle("is-active", selected);
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  [learnPanel, quizPanel, strengtheningPanel, spellingPanel].forEach((panel) => { panel.hidden = panel !== activePanel; });
  if (mode === "quiz" && !currentQuestion) makeQuestion();
  if (mode === "strengthening") renderStrengthening();
  if (mode === "spelling") renderSpelling();
}

function shuffleLetters(letters) {
  const shuffled = [...letters];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  if (shuffled.join("") === letters.join("") && letters.length > 1) {
    shuffled.push(shuffled.shift());
  }
  return shuffled;
}

function getSpellingLetters(word) {
  return word.replace(/\s/g, "").split("");
}

function prepareSpellingWord() {
  const stage = spellingStages[spellingState.selectedStage];
  const completed = spellingState.completedWords[spellingState.selectedStage];
  const nextWord = stage.words.find((word) => !completed.includes(word));
  activeSpellWord = words.find((word) => word.word === nextWord) || null;
  activeSpellStage = spellingState.selectedStage;
  if (activeSpellWord) {
    makeSpellingTiles();
  } else {
    letterTiles = [];
    selectedTileIds = [];
  }
  spellingFeedbackText = "";
  spellingFeedbackKind = "";
}

function makeSpellingTiles() {
  if (!activeSpellWord) {
    letterTiles = [];
    return;
  }
  const previousLetters = letterTiles.map((tile) => tile.letter).join("");
  letterTiles = createTilesForWord(activeSpellWord.word, previousLetters);
  selectedTileIds = emptyAnswerSlots(activeSpellWord.word);
}

function renderSpelling() {
  if (!words.length) return;
  document.querySelector(".spelling-title").textContent = "拼字闖關";
  document.querySelector(".monster-card").hidden = false;
  document.querySelector("#stage-map").hidden = false;
  if (activeSpellStage !== spellingState.selectedStage) prepareSpellingWord();
  const stageIndex = spellingState.selectedStage;
  const stage = spellingStages[stageIndex];
  const completed = spellingState.completedWords[stageIndex];
  const stageDone = stage.words.every((word) => completed.includes(word));
  const challengeFailed = spellingState.heroHp[stageIndex] === 0 && !stageDone;
  if (!stageDone && !activeSpellWord) prepareSpellingWord();
  const current = activeSpellWord;
  const wordIsDone = Boolean(current && completed.includes(current.word));
  const health = stage.words.length - completed.length;
  const progressIndex = current ? stage.words.indexOf(current.word) + 1 : stage.words.length;

  document.querySelector("#monster-name").textContent = `第 ${stageIndex + 1} 關：${stage.name}`;
  document.querySelector("#monster-emoji").textContent = stageDone ? "✨" : stage.monster;
  document.querySelector("#victory-message").hidden = !stageDone;
  document.querySelector("#failure-message").hidden = !challengeFailed;
  renderFailureAnswers(challengeFailed, spellingState.wrongWords[stageIndex]);
  document.querySelector("#stage-map").hidden = challengeFailed;
  const monsterCard = document.querySelector(".monster-card");
  monsterCard.classList.toggle("is-victory", stageDone);
  document.querySelector("#monster-health-text").textContent = `怪獸血量：${health} / ${spellingWordsPerStage}`;
  document.querySelector("#health-track").setAttribute("aria-valuenow", health);
  document.querySelector("#health-track").setAttribute("aria-valuemax", spellingWordsPerStage);
  document.querySelector("#health-fill").style.width = `${health / spellingWordsPerStage * 100}%`;
  const heroHp = spellingState.heroHp[stageIndex];
  const heroHealth = document.querySelector("#hero-health");
  heroHealth.textContent = `${"❤️".repeat(heroHp)}${"🤍".repeat(startingHeroHp - heroHp)}`;
  heroHealth.setAttribute("aria-label", `英雄還有 ${heroHp} 顆愛心`);
  document.querySelector("#spelling-progress").textContent = stageDone
    ? `本關 ${spellingWordsPerStage} 個單字都完成了！`
    : `第 ${progressIndex} 個 / 共 ${spellingWordsPerStage} 個`;
  document.querySelector("#spelling-emoji").textContent = current?.emoji || stage.prize;
  document.querySelector("#spelling-meaning").textContent = current?.meaning || "本關完成！";
  document.querySelector("#answer-label").hidden = !current || wordIsDone;

  const answer = document.querySelector("#spelling-answer");
  if (current) {
    renderAnswerSlots(answer, current.word, selectedTileIds, letterTiles, removeSpellingTile, battleInProgress);
  } else {
    answer.replaceChildren();
  }
  answer.hidden = !current || wordIsDone || challengeFailed;

  const tiles = document.querySelector("#letter-tiles");
  tiles.replaceChildren();
  letterTiles.forEach((tile) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "letter-tile";
    button.dataset.tileId = String(tile.id);
    button.textContent = tile.letter;
    button.setAttribute("aria-label", `選擇字母 ${tile.letter}`);
    button.disabled = !current || wordIsDone || challengeFailed || battleInProgress || selectedTileIds.includes(tile.id);
    button.addEventListener("click", () => selectSpellingTile(tile.id));
    tiles.append(button);
  });
  tiles.hidden = !current || wordIsDone || challengeFailed;
  document.querySelector("#speak-spelling-word").disabled = !current || wordIsDone || challengeFailed || battleInProgress;
  document.querySelector("#clear-spelling").hidden = !current || wordIsDone || challengeFailed;
  document.querySelector("#clear-spelling").disabled =
    !selectedTileIds.some((id) => id !== null) || challengeFailed || battleInProgress;
  document.querySelector("#next-spelling-word").hidden = !current || !wordIsDone || stageDone;
  document.querySelector("#next-spelling-stage").hidden = !stageDone || stageIndex >= spellingStages.length - 1;
  const replayButton = document.querySelector("#replay-spelling-stage");
  replayButton.hidden = !stageDone && !challengeFailed;
  replayButton.textContent = challengeFailed ? "重新挑戰本關" : "再玩一次";
  document.querySelector("#reset-spelling").disabled = battleInProgress;
  document.querySelector("#spelling-feedback").textContent = challengeFailed
    ? "你可以重新挑戰，這次再試試看！"
    : stageDone
    ? `太棒了！你打敗了怪獸，得到${stage.prizeName}！`
    : spellingFeedbackText || (wordIsDone ? "答對了！怪獸少一格血！🎉" : "慢慢選字母，你可以的！");
  document.querySelector("#spelling-feedback").className = `spelling-feedback ${spellingFeedbackKind}`;
  renderStageMap();
  renderPrizeShelf();
}

function renderFailureAnswers(challengeFailed, wrongWords) {
  const answers = document.querySelector("#failure-answers");
  answers.replaceChildren();
  answers.hidden = !challengeFailed;
  if (!challengeFailed) return;
  const heading = document.createElement("p");
  heading.textContent = "這次答錯的單字答案：";
  const list = document.createElement("ul");
  const fatalWord = wrongWords.at(-1);
  [...new Set([fatalWord, ...wrongWords])].forEach((word, index) => {
    const vocab = words.find((item) => item.word === word);
    if (!vocab) return;
    const answer = document.createElement("li");
    answer.textContent = `${vocab.emoji} ${vocab.word} — ${vocab.meaning}${index === 0 ? "（最後答錯）" : ""}`;
    list.append(answer);
  });
  answers.append(heading, list);
}

function renderStageMap() {
  const map = document.querySelector("#stage-map");
  map.replaceChildren();
  spellingStages.forEach((stage, index) => {
    const locked = index > spellingState.unlockedStage;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "stage-button";
    button.disabled = locked || battleInProgress;
    button.setAttribute("aria-current", index === spellingState.selectedStage ? "step" : "false");
    button.setAttribute("aria-label", locked ? `第 ${index + 1} 關，已鎖定` : `第 ${index + 1} 關${spellingState.prizes.includes(index) ? "，已通過" : ""}`);
    button.textContent = `${locked ? "🔒" : spellingState.prizes.includes(index) ? "✅" : stage.monster} 第 ${index + 1} 關`;
    button.addEventListener("click", () => {
      if (battleInProgress) return;
      spellingState.selectedStage = index;
      activeSpellWord = null;
      activeSpellStage = -1;
      clearBattleEffects();
      clearVictoryCelebration();
      saveSpellingState();
      prepareSpellingWord();
      renderSpelling();
      document.querySelector(".letter-tile:not(:disabled)")?.focus();
    });
    map.append(button);
  });
}

function renderPrizeShelf() {
  const shelf = document.querySelector("#prize-list");
  shelf.replaceChildren();
  spellingStages.forEach((stage, index) => {
    const item = document.createElement("div");
    const earned = spellingState.prizes.includes(index);
    item.className = `prize-item${earned ? " earned" : ""}`;
    item.setAttribute("aria-label", earned ? `已得到${stage.prizeName}` : `${stage.prizeName}，尚未得到`);
    const emoji = document.createElement("span");
    emoji.setAttribute("aria-hidden", "true");
    emoji.textContent = earned ? stage.prize : "🔒";
    const name = document.createElement("span");
    name.textContent = earned ? stage.prizeName : "未解鎖";
    item.append(emoji, name);
    shelf.append(item);
  });
}

function selectSpellingTile(id) {
  if (battleInProgress || selectedTileIds.includes(id) || !activeSpellWord || spellingState.heroHp[spellingState.selectedStage] === 0) return;
  const emptyIndex = selectedTileIds.indexOf(null);
  if (emptyIndex < 0) return;
  selectedTileIds[emptyIndex] = id;
  renderSpelling();
  if (answerIsComplete(selectedTileIds)) {
    checkSpelling();
    if (battleInProgress) {
      document.querySelector("#battle-move").focus();
    } else if (answerIsComplete(selectedTileIds)) {
      document.querySelector("#next-spelling-word:not([hidden]), #next-spelling-stage:not([hidden]), #replay-spelling-stage:not([hidden])")?.focus();
    } else {
      document.querySelector(".letter-tile:not(:disabled), #replay-spelling-stage:not([hidden])")?.focus();
    }
  } else {
    document.querySelector(".letter-tile:not(:disabled)")?.focus();
  }
}

function removeSpellingTile(slotIndex) {
  if (battleInProgress) return;
  const id = selectedTileIds[slotIndex];
  if (id === null || id === undefined) return;
  selectedTileIds[slotIndex] = null;
  renderSpelling();
  document.querySelector(`[data-tile-id="${id}"]`)?.focus();
}

function checkSpelling() {
  if (battleInProgress || !activeSpellWord) return;
  const activeWord = activeSpellWord;
  if (!answerIsComplete(selectedTileIds)) return;
  const attempt = selectedTileIds.map((id) => letterTiles.find((tile) => tile.id === id)?.letter || "").join("");
  const stageIndex = spellingState.selectedStage;
  const stage = spellingStages[stageIndex];
  if (attempt === activeWord.word.replace(/\s/g, "")) {
    const move = chooseSpellingMove();
    const isVictory = stage.words.every((word) =>
      word === activeWord.word || spellingState.completedWords[stageIndex].includes(word)
    );
    spellingFeedbackText = `${move.name}！答對了！`;
    spellingFeedbackKind = "good";
    startBattleAction({
      move,
      isVictory,
      message: isVictory
        ? `${move.name}！必殺終結！`
        : `${move.name}！`,
      duration: prefersReducedBattleMotion() ? 250 : isVictory ? 1100 : 900,
      finish: () => {
        if (!spellingState.completedWords[stageIndex].includes(activeWord.word)) {
          spellingState.completedWords[stageIndex].push(activeWord.word);
        }
        if (stage.words.every((word) => spellingState.completedWords[stageIndex].includes(word))) {
          spellingState.prizes = [...new Set([...spellingState.prizes, stageIndex])];
          spellingState.unlockedStage = Math.max(
            spellingState.unlockedStage,
            Math.min(stageIndex + 1, spellingStages.length - 1)
          );
        }
        saveSpellingState();
        if (spellingState.selectedStage === stageIndex && activeSpellWord?.word === activeWord.word) {
          activeSpellWord = null;
          activeSpellStage = -1;
          prepareSpellingWord();
        }
        renderSpelling();
        if (stage.words.every((word) => spellingState.completedWords[stageIndex].includes(word))) {
          playVictoryCelebration();
          playVictoryFanfare();
          speakPraise("victory");
        } else {
          speakPraise("spelling");
        }
        focusSpellingNextStep();
      }
    });
    renderSpelling();
  } else {
    const failed = spellingState.heroHp[stageIndex] === 1;
    recordMistake(activeWord.word);
    spellingState.wrongWords[stageIndex].push(activeWord.word);
    spellingState.heroHp[stageIndex] = Math.max(0, spellingState.heroHp[stageIndex] - 1);
    if (spellingState.heroHp[stageIndex] > 0) makeSpellingTiles();
    spellingFeedbackText = spellingState.heroHp[stageIndex] === 0
      ? "愛心用完了！可以重新挑戰本關。"
      : "沒關係，再試一次！";
    spellingFeedbackKind = "try-again";
    saveSpellingState();
    renderSpelling();
    playCounterattackAnimation();
    playIncorrectSound(failed);
    if (failed) speakPraise("failure");
  }
}

function chooseSpellingMove() {
  const choices = spellingMoves
    .map((move, index) => ({ move, index }))
    .filter(({ index }) => index !== lastSpellingMoveIndex);
  const choice = choices[Math.floor(Math.random() * choices.length)];
  lastSpellingMoveIndex = choice.index;
  return choice.move;
}

function prefersReducedBattleMotion() {
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

function startBattleAction({ move, isVictory = false, message, duration, finish }) {
  battleInProgress = true;
  const actionId = ++battleActionId;
  const scene = document.querySelector(".monster-scene");
  clearBattleEffects();
  clearVictoryCelebration();
  const moveLabel = document.querySelector("#battle-move");
  moveLabel.textContent = message;
  moveLabel.className = `battle-move move-${move.id}${isVictory ? " is-finisher" : ""}`;
  moveLabel.hidden = false;
  scene.classList.add("is-attacking", `move-${move.id}`);
  playAttackSound(move.id, isVictory, prefersReducedBattleMotion());
  document.querySelector("#battle-damage").textContent = "-1";
  document.querySelector("#battle-damage").className = "battle-damage on-monster";
  if (isVictory) {
    scene.classList.add("is-finisher");
    document.querySelector(".monster-card").classList.add("is-finisher");
  }
  battleTimeoutId = window.setTimeout(() => {
    if (actionId !== battleActionId) return;
    battleTimeoutId = null;
    battleInProgress = false;
    clearBattleEffects();
    finish();
  }, duration);
}

function playCounterattackAnimation() {
  const scene = document.querySelector(".monster-scene");
  clearBattleEffects();
  clearVictoryCelebration();
  scene.classList.add("is-counterattacking");
  const moveLabel = document.querySelector("#battle-move");
  moveLabel.textContent = "怪獸反擊！-1 ❤️";
  moveLabel.className = "battle-move is-counterattack";
  moveLabel.hidden = false;
  document.querySelector("#battle-damage").textContent = "-1 ❤️";
  document.querySelector("#battle-damage").className = "battle-damage on-hero";
  battleVisualTimeoutId = window.setTimeout(clearBattleEffects, 700);
}

function playVictoryCelebration() {
  clearVictoryCelebration();
  const monsterCard = document.querySelector(".monster-card");
  monsterCard.classList.add("is-celebrating");
  victoryCelebrationTimeoutId = window.setTimeout(() => {
    monsterCard.classList.remove("is-celebrating");
    victoryCelebrationTimeoutId = null;
  }, 1600);
}

function clearVictoryCelebration() {
  if (victoryCelebrationTimeoutId !== null) {
    window.clearTimeout(victoryCelebrationTimeoutId);
    victoryCelebrationTimeoutId = null;
  }
  document.querySelector(".monster-card")?.classList.remove("is-celebrating");
}

function clearBattleEffects() {
  if (battleVisualTimeoutId !== null) {
    window.clearTimeout(battleVisualTimeoutId);
    battleVisualTimeoutId = null;
  }
  const scene = document.querySelector(".monster-scene");
  if (scene) {
    scene.classList.remove("is-attacking", "is-counterattacking", "is-finisher",
      ...spellingMoves.map((move) => `move-${move.id}`));
  }
  document.querySelector(".monster-card")?.classList.remove("is-finisher");
  document.querySelector("#battle-projectile").className = "battle-projectile";
  document.querySelector("#battle-finisher-projectile").className = "battle-finisher-projectile";
  document.querySelector("#battle-impact").className = "battle-impact";
  document.querySelector("#battle-lightning").className = "battle-lightning";
  document.querySelector("#battle-whirlwind").className = "battle-whirlwind";
  document.querySelector("#battle-smoke").className = "battle-smoke";
  document.querySelector("#battle-damage").className = "battle-damage";
  const moveLabel = document.querySelector("#battle-move");
  if (moveLabel) {
    moveLabel.hidden = true;
    moveLabel.textContent = "";
    moveLabel.className = "battle-move";
  }
}

function focusSpellingNextStep() {
  if (spellingPanel.hidden) return;
  document.querySelector(
    "#next-spelling-word:not([hidden]), #next-spelling-stage:not([hidden]), #replay-spelling-stage:not([hidden]), .letter-tile:not(:disabled)"
  )?.focus();
}

function clearSpelling() {
  if (battleInProgress) return;
  selectedTileIds = emptyAnswerSlots(activeSpellWord?.word || "");
  renderSpelling();
  document.querySelector(".letter-tile:not(:disabled)")?.focus();
}

function selectStrengtheningTile(id) {
  if (!strengtheningActive || strengtheningAnswered || strengtheningSelectedIds.includes(id)) return;
  const emptyIndex = strengtheningSelectedIds.indexOf(null);
  if (emptyIndex < 0) return;
  strengtheningSelectedIds[emptyIndex] = id;
  renderStrengthening();
  const word = strengtheningRound[strengtheningIndex];
  if (answerIsComplete(strengtheningSelectedIds)) {
    checkStrengtheningAnswer();
    if (strengtheningAnswered) {
      document.querySelector("#next-strengthening-question:not([hidden])")?.focus();
    } else {
      document.querySelector("#strengthening-tiles .letter-tile:not(:disabled)")?.focus();
    }
  } else {
    document.querySelector("#strengthening-tiles .letter-tile:not(:disabled)")?.focus();
  }
}

function checkStrengtheningAnswer() {
  const word = strengtheningRound[strengtheningIndex];
  if (!answerIsComplete(strengtheningSelectedIds)) return;
  const attempt = strengtheningSelectedIds
    .map((id) => strengtheningTiles.find((tile) => tile.id === id)?.letter || "")
    .join("");
  if (attempt === word.word.replace(/\s/g, "")) {
    strengtheningAnswered = true;
    const record = mistakeRecords[word.word];
    if (record && Number.isInteger(record.count)) {
      record.count = Math.max(0, record.count - 1);
      saveMistakeRecords();
    }
    strengtheningFeedbackText = "答對了！錯題次數少一次！🎉";
    strengtheningFeedbackKind = "good";
    playCorrectChime();
    speakPraise("reinforcement");
  } else {
    recordMistake(word.word);
    prepareStrengtheningQuestion();
    strengtheningFeedbackText = "沒關係，再試一次這個單字！";
    strengtheningFeedbackKind = "try-again";
    playIncorrectSound();
  }
  if (strengtheningAnswered) {
    document.querySelector("#next-strengthening-question").textContent =
      strengtheningIndex + 1 < strengtheningRound.length ? "下一題 →" : "完成本輪";
  }
  renderStrengthening();
}

function clearStrengtheningAnswer() {
  if (!strengtheningActive || strengtheningAnswered) return;
  strengtheningSelectedIds = emptyAnswerSlots(strengtheningRound[strengtheningIndex].word);
  renderStrengthening();
  document.querySelector("#strengthening-tiles .letter-tile:not(:disabled)")?.focus();
}

function removeStrengtheningSlot(slotIndex) {
  if (!strengtheningActive || strengtheningAnswered) return;
  const id = strengtheningSelectedIds[slotIndex];
  if (id === null || id === undefined) return;
  strengtheningSelectedIds[slotIndex] = null;
  renderStrengthening();
  document.querySelector(`#strengthening-tiles [data-tile-id="${id}"]`)?.focus();
}

function advanceStrengtheningRound() {
  if (!strengtheningAnswered) return;
  if (strengtheningIndex + 1 < strengtheningRound.length) {
    strengtheningIndex += 1;
    strengtheningFeedbackText = "";
    strengtheningFeedbackKind = "";
    prepareStrengtheningQuestion();
    renderStrengthening();
    document.querySelector("#strengthening-tiles .letter-tile:not(:disabled)")?.focus();
    return;
  }
  strengtheningActive = false;
  strengtheningRoundCompleted = true;
  strengtheningTiles = [];
  strengtheningSelectedIds = [];
  renderStrengthening();
  document.querySelector("#start-strengthening").focus();
}

function speakSpellingWord() {
  if (!activeSpellWord) return;
  if (!speakWordPronunciation(activeSpellWord.word)) {
    spellingFeedbackText = "這個瀏覽器暫時不能播放發音，試著自己念念看！";
    spellingFeedbackKind = "try-again";
    renderSpelling();
  }
}

function renderCard() {
  const word = words[cardIndex];
  if (!word) return;
  document.querySelector("#card-progress").textContent = `第 ${cardIndex + 1} 個 / 共 ${words.length} 個`;
  document.querySelector("#card-word").textContent = word.word;
  document.querySelector("#card-emoji").textContent = word.emoji;
  document.querySelector("#card-meaning").textContent = word.meaning;
  document.querySelector("#card-sentence").textContent = word.sentence;
  document.querySelector("#card-meaning").hidden = !cardIsFlipped;
  document.querySelector("#card-sentence").hidden = !cardIsFlipped;
  document.querySelector("#card-hint").textContent = cardIsFlipped ? "英文例句：" : "點一下，看看中文意思";
  document.querySelector("#word-card").setAttribute("aria-label", cardIsFlipped ? `${word.word}，${word.meaning}。再點一下收起` : `${word.word}，點一下看中文意思`);
}

function moveCard(amount) {
  cardIndex = (cardIndex + amount + words.length) % words.length;
  cardIsFlipped = false;
  renderCard();
}

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function makeQuestion() {
  if (words.length < 4) return;
  currentQuestion = words[Math.floor(Math.random() * words.length)];
  questionAnswered = false;
  document.querySelector("#quiz-word").textContent = currentQuestion.word;
  const choices = shuffle([
    currentQuestion,
    ...shuffle(words.filter((word) => word.word !== currentQuestion.word)).slice(0, 3)
  ]);
  const answers = document.querySelector("#answers");
  answers.replaceChildren();
  choices.forEach((choice) => {
    const button = document.createElement("button");
    button.className = "answer-button";
    button.type = "button";
    button.textContent = choice.meaning;
    button.addEventListener("click", () => checkAnswer(button, choice));
    answers.append(button);
  });
  const feedback = document.querySelector("#feedback");
  feedback.textContent = "想一想，再選一個答案！";
  feedback.className = "feedback";
  document.querySelector("#next-question").disabled = true;
}

function checkAnswer(button, choice) {
  if (questionAnswered) return;
  questionAnswered = true;
  const isCorrect = choice.word === currentQuestion.word;
  document.querySelectorAll(".answer-button").forEach((answer) => {
    answer.disabled = true;
    if (answer.textContent === currentQuestion.meaning) answer.classList.add("correct");
  });
  const feedback = document.querySelector("#feedback");
  if (isCorrect) {
    correctCount += 1;
    streakCount += 1;
    feedback.textContent = "答對了！你好棒！🎉";
    feedback.classList.add("good");
    playCorrectChime();
    speakPraise("quiz");
  } else {
    recordMistake(currentQuestion.word);
    streakCount = 0;
    button.classList.add("incorrect");
    feedback.textContent = `再記一次：${currentQuestion.word} 是「${currentQuestion.meaning}」。`;
    feedback.classList.add("try-again");
    playIncorrectSound();
  }
  document.querySelector("#correct-count").textContent = correctCount;
  document.querySelector("#streak-count").textContent = streakCount;
  document.querySelector("#next-question").disabled = false;
}

function speakCurrentWord() {
  if (!words[cardIndex] || !speakWordPronunciation(words[cardIndex].word)) {
    document.querySelector("#card-hint").textContent = "這個瀏覽器暫時不能播放發音，試著自己念念看！";
  }
}

learnTab.addEventListener("click", () => showMode("learn"));
quizTab.addEventListener("click", () => showMode("quiz"));
strengtheningTab.addEventListener("click", () => showMode("strengthening"));
spellingTab.addEventListener("click", () => showMode("spelling"));
document.querySelector(".mode-tabs").addEventListener("keydown", (event) => {
  const tabs = [learnTab, quizTab, strengtheningTab, spellingTab];
  const current = tabs.indexOf(document.activeElement);
  let next = current;
  if (event.key === "ArrowRight") next = (current + 1) % tabs.length;
  if (event.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
  if (event.key === "Home") next = 0;
  if (event.key === "End") next = tabs.length - 1;
  if (next === current || current < 0) return;
  event.preventDefault();
  tabs[next].focus();
  tabs[next].click();
});
document.querySelector("#word-card").addEventListener("click", () => {
  cardIsFlipped = !cardIsFlipped;
  renderCard();
});
document.querySelector("#previous-card").addEventListener("click", () => moveCard(-1));
document.querySelector("#next-card").addEventListener("click", () => moveCard(1));
document.querySelector("#speak-word").addEventListener("click", speakCurrentWord);
document.querySelector("#next-question").addEventListener("click", makeQuestion);
document.querySelector("#start-strengthening").addEventListener("click", startStrengtheningRound);
document.querySelector("#clear-strengthening-answer").addEventListener("click", clearStrengtheningAnswer);
document.querySelector("#next-strengthening-question").addEventListener("click", advanceStrengtheningRound);
document.querySelector("#speak-spelling-word").addEventListener("click", speakSpellingWord);
document.querySelector("#clear-spelling").addEventListener("click", clearSpelling);
document.querySelector("#next-spelling-word").addEventListener("click", () => {
  prepareSpellingWord();
  renderSpelling();
});
document.querySelector("#next-spelling-stage").addEventListener("click", () => {
  clearBattleEffects();
  clearVictoryCelebration();
  spellingState.selectedStage = Math.min(spellingState.selectedStage + 1, spellingState.unlockedStage);
  activeSpellWord = null;
  activeSpellStage = -1;
  saveSpellingState();
  prepareSpellingWord();
  renderSpelling();
});
document.querySelector("#replay-spelling-stage").addEventListener("click", () => {
  if (battleInProgress) return;
  clearBattleEffects();
  clearVictoryCelebration();
  const stageIndex = spellingState.selectedStage;
  spellingState.completedWords[stageIndex] = [];
  spellingState.wrongWords[stageIndex] = [];
  spellingState.heroHp[stageIndex] = startingHeroHp;
  activeSpellWord = null;
  activeSpellStage = -1;
  selectedTileIds = [];
  saveSpellingState();
  prepareSpellingWord();
  renderSpelling();
});
document.querySelector("#reset-spelling").addEventListener("click", () => {
  if (battleInProgress) return;
  if (!window.confirm("要清除所有闖關進度和獎品，重新開始嗎？")) return;
  clearBattleEffects();
  clearVictoryCelebration();
  spellingState = makeFreshSpellingState();
  activeSpellWord = null;
  activeSpellStage = -1;
  selectedTileIds = [];
  saveSpellingState();
  prepareSpellingWord();
  renderSpelling();
});
document.querySelector("#clear-mistakes").addEventListener("click", () => {
  if (!window.confirm("要清除所有錯題紀錄嗎？")) return;
  mistakeRecords = {};
  mistakeSequence = 0;
  saveMistakeRecords();
  renderStrengthening();
});

const vocabularyPromise = window.location.protocol === "file:"
  ? Promise.resolve().then(() => JSON.parse(document.querySelector("#embedded-words").textContent))
  : fetch("data/words.json").then((response) => {
    if (!response.ok) throw new Error("Could not load vocabulary.");
    return response.json();
  });

vocabularyPromise
  .then((response) => {
    if (!Array.isArray(response) || response.length < 4) throw new Error("Vocabulary data is incomplete.");
    words = response;
    mistakeRecords = Object.fromEntries(Object.entries(mistakeRecords)
      .filter(([word, record]) => words.some((item) => item.word === word)
        && record && Number.isInteger(record.count) && record.count > 0)
      .map(([word, record]) => [word, {
        count: record.count,
        lastWrongAt: Number(record.lastWrongAt) || 0,
        sequence: Number(record.sequence) || 0
      }]));
    mistakeSequence = Math.max(0, ...Object.values(mistakeRecords).map((record) => record.sequence));
    renderCard();
    renderSpelling();
    renderMistakeReview();
    loadingMessage.hidden = true;
    if (!quizPanel.hidden) makeQuestion();
  })
  .catch(() => {
    loadingMessage.textContent = "單字載入不到，請確認單字資料完整後再試一次。";
  });
