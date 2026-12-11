const learnTab = document.querySelector("#learn-tab");
const quizTab = document.querySelector("#quiz-tab");
const spellingTab = document.querySelector("#spelling-tab");
const learnPanel = document.querySelector("#learn-panel");
const quizPanel = document.querySelector("#quiz-panel");
const spellingPanel = document.querySelector("#spelling-panel");
const loadingMessage = document.querySelector("#loading-message");
const spellingStorageKey = "grade1VocabularySpellingProgress";
const spellingStages = [
  { words: ["cat", "dog", "sun", "fish", "book"], monster: "👾", name: "字母小怪獸", prize: "⭐", prizeName: "金色星星" },
  { words: ["apple", "bird", "tree", "ball", "milk"], monster: "🐉", name: "蘋果小火龍", prize: "🍎", prizeName: "金蘋果" },
  { words: ["moon", "cake", "house", "car", "blue"], monster: "🦖", name: "單字小恐龍", prize: "📚", prizeName: "魔法書" },
  { words: ["garden", "happy", "jump", "friend", "school"], monster: "👻", name: "拼字小幽靈", prize: "👑", prizeName: "單字小冠軍皇冠" }
];

let words = [];
let cardIndex = 0;
let cardIsFlipped = false;
let currentQuestion = null;
let correctCount = 0;
let streakCount = 0;
let questionAnswered = false;
let spellingState = loadSpellingState();
let activeSpellWord = null;
let activeSpellStage = -1;
let letterTiles = [];
let selectedTileIds = [];
let spellingFeedbackText = "";
let spellingFeedbackKind = "";

function loadSpellingState() {
  const freshState = { unlockedStage: 0, selectedStage: 0, completedWords: spellingStages.map(() => []), prizes: [], heroHp: spellingStages.map(() => 3) };
  try {
    const saved = JSON.parse(window.localStorage.getItem(spellingStorageKey));
    if (!saved || typeof saved !== "object") return freshState;
    freshState.completedWords = spellingStages.map((stage, index) => {
      const savedWords = Array.isArray(saved.completedWords?.[index]) ? saved.completedWords[index] : [];
      return [...new Set(savedWords.filter((word) => stage.words.includes(word)))];
    });
    freshState.unlockedStage = Math.max(0, Math.min(spellingStages.length - 1, Number(saved.unlockedStage) || 0));
    freshState.selectedStage = Math.max(0, Math.min(freshState.unlockedStage, Number(saved.selectedStage) || 0));
    freshState.prizes = spellingStages
      .filter((stage, index) => Array.isArray(saved.prizes) && saved.prizes.includes(index))
      .map((stage) => spellingStages.indexOf(stage));
    freshState.heroHp = spellingStages.map((stage, index) => {
      const hp = Number(saved.heroHp?.[index]);
      return Number.isInteger(hp) ? Math.max(0, Math.min(3, hp)) : 3;
    });
  } catch {
    // Private browsing or a file opened with restricted storage can still play.
  }
  return freshState;
}

function saveSpellingState() {
  try {
    window.localStorage.setItem(spellingStorageKey, JSON.stringify(spellingState));
  } catch {
    spellingFeedbackText = "進度暫時無法儲存；關閉頁面後可能不會保留喔。";
    spellingFeedbackKind = "try-again";
  }
}

function showMode(mode) {
  const activeTab = { learn: learnTab, quiz: quizTab, spelling: spellingTab }[mode];
  const activePanel = { learn: learnPanel, quiz: quizPanel, spelling: spellingPanel }[mode];
  [learnTab, quizTab, spellingTab].forEach((tab) => {
    const selected = tab === activeTab;
    tab.classList.toggle("is-active", selected);
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  [learnPanel, quizPanel, spellingPanel].forEach((panel) => { panel.hidden = panel !== activePanel; });
  if (mode === "quiz" && !currentQuestion) makeQuestion();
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
  }
  selectedTileIds = [];
  spellingFeedbackText = "";
  spellingFeedbackKind = "";
}

function makeSpellingTiles() {
  if (!activeSpellWord) {
    letterTiles = [];
    return;
  }
  const previousLetters = letterTiles.map((tile) => tile.letter).join("");
  const targetLetters = activeSpellWord.word.split("");
  const trapLetters = shuffleLetters(
    [..."abcdefghijklmnopqrstuvwxyz"].filter((letter) => !targetLetters.includes(letter))
  ).slice(0, 2 + Math.floor(Math.random() * 2));
  let shuffledLetters = shuffleLetters([...targetLetters, ...trapLetters]);
  if (shuffledLetters.join("") === previousLetters && shuffledLetters.length > 1) {
    shuffledLetters = [...shuffledLetters.slice(1), shuffledLetters[0]];
  }
  letterTiles = shuffledLetters.map((letter, id) => ({ id, letter }));
  selectedTileIds = [];
}

function renderSpelling() {
  if (!words.length) return;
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
  const monsterCard = document.querySelector(".monster-card");
  monsterCard.classList.toggle("is-victory", stageDone);
  if (!stageDone) monsterCard.classList.remove("is-celebrating");
  document.querySelector("#monster-health-text").textContent = `怪獸血量：${health} / 5`;
  document.querySelector("#health-track").setAttribute("aria-valuenow", health);
  document.querySelector("#health-fill").style.width = `${health * 20}%`;
  const heroHp = spellingState.heroHp[stageIndex];
  const heroHealth = document.querySelector("#hero-health");
  heroHealth.textContent = `${"❤️".repeat(heroHp)}${"🤍".repeat(3 - heroHp)}`;
  heroHealth.setAttribute("aria-label", `英雄還有 ${heroHp} 顆愛心`);
  document.querySelector("#spelling-progress").textContent = stageDone
    ? "本關 5 個單字都完成了！"
    : `第 ${progressIndex} 個 / 共 5 個`;
  document.querySelector("#spelling-emoji").textContent = current?.emoji || stage.prize;
  document.querySelector("#spelling-meaning").textContent = current?.meaning || "本關完成！";
  document.querySelector("#answer-label").hidden = !current || wordIsDone;

  const answer = document.querySelector("#spelling-answer");
  answer.replaceChildren();
  selectedTileIds.forEach((id) => {
    const tile = letterTiles.find((item) => item.id === id);
    if (!tile) return;
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "answer-letter";
    removeButton.textContent = tile.letter;
    removeButton.setAttribute("aria-label", `移除字母 ${tile.letter}`);
    removeButton.addEventListener("click", () => removeSpellingTile(id));
    answer.append(removeButton);
  });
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
    button.disabled = !current || wordIsDone || challengeFailed || selectedTileIds.includes(tile.id);
    button.addEventListener("click", () => selectSpellingTile(tile.id));
    tiles.append(button);
  });
  tiles.hidden = !current || wordIsDone || challengeFailed;
  document.querySelector("#speak-spelling-word").disabled = !current || wordIsDone || challengeFailed;
  document.querySelector("#clear-spelling").hidden = !current || wordIsDone || challengeFailed;
  document.querySelector("#clear-spelling").disabled = selectedTileIds.length === 0 || challengeFailed;
  document.querySelector("#next-spelling-word").hidden = !current || !wordIsDone || stageDone;
  document.querySelector("#next-spelling-stage").hidden = !stageDone || stageIndex >= spellingStages.length - 1;
  const replayButton = document.querySelector("#replay-spelling-stage");
  replayButton.hidden = !stageDone && !challengeFailed;
  replayButton.textContent = challengeFailed ? "重新挑戰本關" : "再玩一次";
  document.querySelector("#spelling-feedback").textContent = challengeFailed
    ? "你可以重新挑戰，這次再試試看！"
    : stageDone
    ? `太棒了！你打敗了怪獸，得到${stage.prizeName}！`
    : spellingFeedbackText || (wordIsDone ? "答對了！怪獸少一格血！🎉" : "慢慢選字母，你可以的！");
  document.querySelector("#spelling-feedback").className = `spelling-feedback ${spellingFeedbackKind}`;
  renderStageMap();
  renderPrizeShelf();
}

function renderStageMap() {
  const map = document.querySelector("#stage-map");
  map.replaceChildren();
  spellingStages.forEach((stage, index) => {
    const locked = index > spellingState.unlockedStage;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "stage-button";
    button.disabled = locked;
    button.setAttribute("aria-current", index === spellingState.selectedStage ? "step" : "false");
    button.setAttribute("aria-label", locked ? `第 ${index + 1} 關，已鎖定` : `第 ${index + 1} 關${spellingState.prizes.includes(index) ? "，已通過" : ""}`);
    button.textContent = `${locked ? "🔒" : spellingState.prizes.includes(index) ? "✅" : stage.monster} 第 ${index + 1} 關`;
    button.addEventListener("click", () => {
      spellingState.selectedStage = index;
      activeSpellWord = null;
      activeSpellStage = -1;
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
  if (selectedTileIds.includes(id) || !activeSpellWord || spellingState.heroHp[spellingState.selectedStage] === 0) return;
  selectedTileIds.push(id);
  renderSpelling();
  if (selectedTileIds.length === activeSpellWord.word.length) {
    checkSpelling();
    if (selectedTileIds.length === activeSpellWord?.word.length) {
      document.querySelector("#next-spelling-word:not([hidden]), #next-spelling-stage:not([hidden]), #replay-spelling-stage:not([hidden])")?.focus();
    } else {
      document.querySelector(".letter-tile:not(:disabled), #replay-spelling-stage:not([hidden])")?.focus();
    }
  } else {
    document.querySelector(".letter-tile:not(:disabled)")?.focus();
  }
}

function removeSpellingTile(id) {
  selectedTileIds = selectedTileIds.filter((tileId) => tileId !== id);
  renderSpelling();
  document.querySelector(`[data-tile-id="${id}"]`)?.focus();
}

function checkSpelling() {
  if (!activeSpellWord) return;
  const activeWord = activeSpellWord;
  const attempt = selectedTileIds.map((id) => letterTiles.find((tile) => tile.id === id)?.letter || "").join("");
  if (attempt === activeWord.word) {
    const stageIndex = spellingState.selectedStage;
    const stage = spellingStages[stageIndex];
    spellingState.completedWords[stageIndex].push(activeWord.word);
    selectedTileIds = letterTiles.map((tile) => tile.id);
    spellingFeedbackText = "答對了！怪獸少一格血！🎉";
    spellingFeedbackKind = "good";
    if (stage.words.every((word) => spellingState.completedWords[stageIndex].includes(word))) {
      spellingState.prizes = [...new Set([...spellingState.prizes, stageIndex])];
      spellingState.unlockedStage = Math.max(spellingState.unlockedStage, Math.min(stageIndex + 1, spellingStages.length - 1));
      spellingFeedbackText = `太棒了！你打敗了怪獸，得到${stage.prizeName}！`;
    }
    saveSpellingState();
    renderSpelling();
    playBattleAnimation(stage.words.every((word) => spellingState.completedWords[stageIndex].includes(word)));
  } else {
    const stageIndex = spellingState.selectedStage;
    spellingState.heroHp[stageIndex] = Math.max(0, spellingState.heroHp[stageIndex] - 1);
    makeSpellingTiles();
    spellingFeedbackText = spellingState.heroHp[stageIndex] === 0
      ? "愛心用完了！可以重新挑戰本關。"
      : "沒關係，再試一次！";
    spellingFeedbackKind = "try-again";
    saveSpellingState();
    renderSpelling();
    playCounterattackAnimation();
  }
}

function playBattleAnimation(isVictory) {
  const scene = document.querySelector(".monster-scene");
  scene.classList.remove("is-counterattacking");
  scene.classList.remove("is-attacking");
  void scene.offsetWidth;
  scene.classList.add("is-attacking");
  if (isVictory) {
    const monsterCard = document.querySelector(".monster-card");
    monsterCard.classList.add("is-celebrating");
    window.setTimeout(() => monsterCard.classList.remove("is-celebrating"), 1600);
  }
}

function playCounterattackAnimation() {
  const scene = document.querySelector(".monster-scene");
  scene.classList.remove("is-attacking");
  scene.classList.remove("is-counterattacking");
  void scene.offsetWidth;
  scene.classList.add("is-counterattacking");
}

function clearSpelling() {
  selectedTileIds = [];
  renderSpelling();
  document.querySelector(".letter-tile:not(:disabled)")?.focus();
}

function speakSpellingWord() {
  if (!activeSpellWord) return;
  if (!("speechSynthesis" in window)) {
    spellingFeedbackText = "這個瀏覽器暫時不能播放發音，試著自己念念看！";
    spellingFeedbackKind = "try-again";
    renderSpelling();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(activeSpellWord.word);
  utterance.lang = "en-US";
  window.speechSynthesis.speak(utterance);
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
  document.querySelector("#quiz-emoji").textContent = currentQuestion.emoji;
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
  } else {
    streakCount = 0;
    button.classList.add("incorrect");
    feedback.textContent = `再記一次：${currentQuestion.word} 是「${currentQuestion.meaning}」。`;
    feedback.classList.add("try-again");
  }
  document.querySelector("#correct-count").textContent = correctCount;
  document.querySelector("#streak-count").textContent = streakCount;
  document.querySelector("#next-question").disabled = false;
}

function speakCurrentWord() {
  if (!("speechSynthesis" in window) || !words[cardIndex]) {
    document.querySelector("#card-hint").textContent = "這個瀏覽器暫時不能播放發音，試著自己念念看！";
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(words[cardIndex].word);
  utterance.lang = "en-US";
  window.speechSynthesis.speak(utterance);
}

learnTab.addEventListener("click", () => showMode("learn"));
quizTab.addEventListener("click", () => showMode("quiz"));
spellingTab.addEventListener("click", () => showMode("spelling"));
document.querySelector(".mode-tabs").addEventListener("keydown", (event) => {
  const tabs = [learnTab, quizTab, spellingTab];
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
document.querySelector("#speak-spelling-word").addEventListener("click", speakSpellingWord);
document.querySelector("#clear-spelling").addEventListener("click", clearSpelling);
document.querySelector("#next-spelling-word").addEventListener("click", () => {
  prepareSpellingWord();
  renderSpelling();
});
document.querySelector("#next-spelling-stage").addEventListener("click", () => {
  spellingState.selectedStage = Math.min(spellingState.selectedStage + 1, spellingState.unlockedStage);
  activeSpellWord = null;
  activeSpellStage = -1;
  saveSpellingState();
  prepareSpellingWord();
  renderSpelling();
});
document.querySelector("#replay-spelling-stage").addEventListener("click", () => {
  const stageIndex = spellingState.selectedStage;
  spellingState.completedWords[stageIndex] = [];
  spellingState.heroHp[stageIndex] = 3;
  activeSpellWord = null;
  activeSpellStage = -1;
  selectedTileIds = [];
  saveSpellingState();
  prepareSpellingWord();
  renderSpelling();
});
document.querySelector("#reset-spelling").addEventListener("click", () => {
  if (!window.confirm("要清除所有闖關進度和獎品，重新開始嗎？")) return;
  spellingState = { unlockedStage: 0, selectedStage: 0, completedWords: spellingStages.map(() => []), prizes: [], heroHp: spellingStages.map(() => 3) };
  activeSpellWord = null;
  activeSpellStage = -1;
  selectedTileIds = [];
  saveSpellingState();
  prepareSpellingWord();
  renderSpelling();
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
    renderCard();
    renderSpelling();
    loadingMessage.hidden = true;
    if (!quizPanel.hidden) makeQuestion();
  })
  .catch(() => {
    loadingMessage.textContent = "單字載入不到，請確認單字資料完整後再試一次。";
  });
