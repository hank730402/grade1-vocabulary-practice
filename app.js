const learnTab = document.querySelector("#learn-tab");
const quizTab = document.querySelector("#quiz-tab");
const learnPanel = document.querySelector("#learn-panel");
const quizPanel = document.querySelector("#quiz-panel");
const loadingMessage = document.querySelector("#loading-message");

let words = [];
let cardIndex = 0;
let cardIsFlipped = false;
let currentQuestion = null;
let correctCount = 0;
let streakCount = 0;
let questionAnswered = false;

function showMode(mode) {
  const isLearning = mode === "learn";
  learnPanel.hidden = !isLearning;
  quizPanel.hidden = isLearning;
  learnTab.classList.toggle("is-active", isLearning);
  quizTab.classList.toggle("is-active", !isLearning);
  learnTab.setAttribute("aria-selected", String(isLearning));
  quizTab.setAttribute("aria-selected", String(!isLearning));
  if (!isLearning && !currentQuestion) makeQuestion();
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
document.querySelector("#word-card").addEventListener("click", () => {
  cardIsFlipped = !cardIsFlipped;
  renderCard();
});
document.querySelector("#previous-card").addEventListener("click", () => moveCard(-1));
document.querySelector("#next-card").addEventListener("click", () => moveCard(1));
document.querySelector("#speak-word").addEventListener("click", speakCurrentWord);
document.querySelector("#next-question").addEventListener("click", makeQuestion);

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
    loadingMessage.hidden = true;
    if (!quizPanel.hidden) makeQuestion();
  })
  .catch(() => {
    loadingMessage.textContent = "單字載入不到，請確認單字資料完整後再試一次。";
  });
