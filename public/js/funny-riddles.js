
const originalCards = [...document.querySelectorAll(".question-card")];
let cards = [...originalCards];

const STORAGE_KEY = "lolme_funny_riddles_progress_v1";

console.log("Funny Riddles JS loaded:", cards.length);

const scoreElement = document.getElementById("score");
const numberElement = document.getElementById("question-number");
const progressElement = document.getElementById("progress");
const nextButton = document.getElementById("next-question");
const resultElement = document.getElementById("result");
const restartButton = document.getElementById("restart");

const resultEmoji = document.getElementById("result-emoji");
const resultMessage = document.getElementById("result-message");
const finalScore = document.getElementById("final-score");

let current = 0;
let score = 0;
let answered = false;
let finished = false;
const winSound = new Audio("/sounds/winn.mp3");
const loseSound = new Audio("/sounds/lose.mp3");

winSound.volume = 0.6;
loseSound.volume = 0.6;

let soundEnabled = true;

const soundToggle = document.getElementById("sound-toggle");

soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggle.textContent = soundEnabled
    ? "🔊 كتم الصوت"
    : "🔇 تشغيل الصوت";
});

function playAnswerSound(isCorrect) {
  if (!soundEnabled) return;

  const sound = isCorrect ? winSound : loseSound;
  sound.currentTime = 0;
  sound.play().catch(() => {});

  if (!isCorrect) return;

  // 💥 انفجار في النص
  confetti({
    particleCount: 100,
    spread: 70,
    origin: { y: 0.6 },
  });

  // 👉 من اليمين
  confetti({
    particleCount: 60,
    angle: 120,
    spread: 55,
    origin: { x: 1 },
  });

  // 👈 من الشمال
  confetti({
    particleCount: 60,
    angle: 60,
    spread: 55,
    origin: { x: 0 },
  });

  // 🎯 من فوق
  confetti({
    particleCount: 80,
    spread: 100,
    origin: { y: 0 },
  });

  // 🌸 ألوان وردية
  confetti({
    particleCount: 50,
    spread: 80,
    colors: ["#ff69b4", "#ffc0cb", "#ff1493"],
  });

  // رش مستمر لمدة ثانية ونصف
  const end = Date.now() + 1500;

  (function frame() {
    confetti({
      particleCount: 4,
      angle: 60,
      spread: 55,
      origin: { x: 0 },
    });

    confetti({
      particleCount: 4,
      angle: 120,
      spread: 55,
      origin: { x: 1 },
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  })();
}
const happyEmojis = ["🥳", "🎉", "🤩", "🏆", "🚀", "😂"];
const funnyEmojis = ["😂", "🙈", "🤪", "😅", "🤣", "🤦"];

// الإجابات محفوظة حسب رقم السؤال الأصلي
let answers = {};

function randomEmoji(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// حفظ التقدم
function saveProgress() {
  try {
    const state = {
      version: 1,
      order: cards.map(card => Number(card.dataset.question)),
      current,
      answers,
      score,
      finished
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("تعذر حفظ تقدم اللعبة:", error);
  }
}

// استعادة التقدم
function restoreProgress() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) return false;

    const state = JSON.parse(saved);

    if (
      state.version !== 1 ||
      !Array.isArray(state.order) ||
      state.order.length !== originalCards.length ||
      !state.answers ||
      typeof state.answers !== "object"
    ) {
      return false;
    }

    const originalMap = new Map(
      originalCards.map(card => [
        Number(card.dataset.question),
        card
      ])
    );

    // التأكد من صحة ترتيب الأسئلة
    if (
      new Set(state.order).size !== originalCards.length ||
      !state.order.every(id => originalMap.has(id))
    ) {
      return false;
    }

    cards = state.order.map(id => originalMap.get(id));

    current = Math.max(
      0,
      Math.min(Number(state.current) || 0, cards.length - 1)
    );

    answers = state.answers;

    // إعادة حساب النقاط من الإجابات المحفوظة
    score = 0;

    for (const card of cards) {
      const id = Number(card.dataset.question);

      if (
        Object.prototype.hasOwnProperty.call(answers, id) &&
        Number(answers[id]) === Number(card.dataset.answer)
      ) {
        score++;
      }
    }

    finished = state.finished === true;

    return true;

  } catch (error) {
    console.error("تعذر استعادة التقدم:", error);
    return false;
  }
}

// خلط الأسئلة
function shuffleCards() {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
}

// عرض التفاعل مع الإجابة
function showReaction(feedback, isCorrect, explanation) {
  feedback.replaceChildren();

  const emoji = document.createElement("span");
  emoji.className = "reaction-emoji";
  emoji.textContent = isCorrect
    ? randomEmoji(happyEmojis)
    : randomEmoji(funnyEmojis);

  const message = document.createElement("span");
  message.textContent =
    (isCorrect ? " إجابة صحيحة! " : " مش الإجابة دي! ") +
    explanation;

  feedback.append(emoji, message);

  feedback.hidden = false;

  feedback.classList.toggle("feedback-correct", isCorrect);
  feedback.classList.toggle("feedback-wrong", !isCorrect);
}

// استعادة إجابة سؤال سابق
function restoreAnswer(card, selected) {
  const options = card.querySelectorAll(".option");
  const answerIndex = Number(card.dataset.answer);

  options.forEach((option, index) => {
    option.disabled = true;

    if (index === answerIndex) {
      option.classList.add("correct");
    } else if (index === selected) {
      option.classList.add("wrong");
    }
  });

  const feedback = card.querySelector(".feedback");

  showReaction(
    feedback,
    selected === answerIndex,
    card.dataset.explanation
  );
}

// عرض السؤال الحالي
function showQuestion() {
  cards.forEach((card, index) => {
    card.hidden = index !== current;
  });

  const card = cards[current];
  const questionId = Number(card.dataset.question);

  answered = Object.prototype.hasOwnProperty.call(
    answers,
    questionId
  );

  nextButton.hidden = !answered;

  numberElement.textContent = `${current + 1} / ${cards.length}`;
  numberElement.style.direction = "ltr";
  numberElement.style.display = "inline-block";

  progressElement.style.width =
    `${(current / cards.length) * 100}%`;

  scoreElement.textContent = score;

  // لو السؤال كان متجاوب عليه قبل الريفريش
  if (answered) {
    restoreAnswer(card, Number(answers[questionId]));
  }

  nextButton.textContent =
    current === cards.length - 1
      ? "اعرف نتيجتك 🏆"
      : "اللغز اللي بعده ←";
}

// النتيجة النهائية
function finishGame() {
  finished = true;

  cards.forEach(card => {
    card.hidden = true;
  });

  nextButton.hidden = true;
  resultElement.hidden = false;

  finalScore.textContent = score;
  progressElement.style.width = "100%";

  const percentage = Math.round((score / cards.length) * 100);

  let emoji;
  let message;
  let title;

  if (percentage >= 90) {
    emoji = "🏆";
    title = "أسطورة الألغاز!";
    message = "يا نهار أبيض! دماغك خارقة، محدش يقدر يضحك عليك بسهولة! 🔥";
  } else if (percentage >= 80) {
    emoji = "🥳";
    title = "عبقري الألغاز!";
    message = "أداء جامد جدًا! واضح إنك مركز وبتفهمها وهي طايرة.";
  } else if (percentage >= 60) {
    emoji = "😎";
    title = "دماغك حلوة يا نجم!";
    message = "نتيجة ممتازة! شوية تركيز كمان وتبقى من المحترفين.";
  } else if (percentage >= 40) {
    emoji = "😂";
    title = "ضحكنا عليك شوية!";
    message = "مش بطال! بس واضح إن الألغاز لعبت معاك شوية.";
  } else {
    emoji = "🤪";
    title = "إنت كنت بتحل ولا بتخمن؟";
    message = "ولا يهمك يا نجم، المهم إننا اتبسطنا! جرب تاني.";
  }

  resultEmoji.textContent = emoji;

  const resultTitle = resultElement.querySelector("h2");
  if (resultTitle) resultTitle.textContent = title;

  resultMessage.textContent =
    `${message} نسبة إجاباتك الصحيحة: ${percentage}%.`;

  resultEmoji.classList.remove("result-animate");
  void resultEmoji.offsetWidth;
  resultEmoji.classList.add("result-animate");

  saveProgress();
}

// استقبال الإجابات
cards.forEach(card => {
  const options = card.querySelectorAll(".option");

  options.forEach(button => {
    button.addEventListener("click", () => {
      if (answered || cards[current] !== card) return;

      answered = true;

      const selected = Number(button.dataset.option);
      const answerIndex = Number(card.dataset.answer);
      const isCorrect = selected === answerIndex;
      playAnswerSound(isCorrect);  
      const questionId = Number(card.dataset.question);

      // حفظ الإجابة
      answers[questionId] = selected;

      if (isCorrect) {
        score++;
        scoreElement.textContent = score;
      }

      options.forEach((option, index) => {
        option.disabled = true;

        if (index === answerIndex) {
          option.classList.add("correct");
        } else if (index === selected) {
          option.classList.add("wrong");
        }
      });

      const feedback = card.querySelector(".feedback");

      showReaction(
        feedback,
        isCorrect,
        card.dataset.explanation
      );

      progressElement.style.width =
        `${((current + 1) / cards.length) * 100}%`;

      nextButton.textContent =
        current === cards.length - 1
          ? "اعرف نتيجتك 🏆"
          : "اللغز اللي بعده ←";

      nextButton.hidden = false;

      // حفظ فوري بعد الإجابة
      saveProgress();
    });
  });
});

// الانتقال للسؤال التالي
nextButton.addEventListener("click", () => {
  if (!answered || finished) return;

  if (current === cards.length - 1) {
    finishGame();
  } else {
    current++;
    showQuestion();
    saveProgress();
  }
});

// بدء تحدٍ جديد
restartButton.addEventListener("click", () => {
  // حذف التقدم السابق
  localStorage.removeItem(STORAGE_KEY);

  current = 0;
  score = 0;
  answers = {};
  answered = false;
  finished = false;

  cards = [...originalCards];

  cards.forEach(card => {
    card.querySelectorAll(".option").forEach(option => {
      option.disabled = false;
      option.classList.remove("correct", "wrong");
    });

    const feedback = card.querySelector(".feedback");

    feedback.replaceChildren();
    feedback.hidden = true;

    feedback.classList.remove(
      "feedback-correct",
      "feedback-wrong"
    );
  });

  resultElement.hidden = true;
  scoreElement.textContent = "0";

  shuffleCards();
  showQuestion();
  saveProgress();
});

// فحص بيانات الأسئلة
if (cards.length === 0) {
  console.error("لم يتم العثور على الأسئلة!");

} else {
  const invalidCard = cards.find(card => {
    const answer = Number(card.dataset.answer);
    const options = card.querySelectorAll(".option");

    return (
      !Number.isInteger(answer) ||
      answer < 0 ||
      answer >= options.length ||
      !card.dataset.explanation
    );
  });

  if (invalidCard) {
    console.error("يوجد سؤال به بيانات غير صحيحة:", invalidCard);

  } else {
    const restored = restoreProgress();

    if (!restored) {
      shuffleCards();
      saveProgress();
    }

    scoreElement.textContent = score;

    if (finished) {
      finishGame();
    } else {
      showQuestion();
    }

    console.log(
      restored
        ? "تم استعادة تقدم اللاعب"
        : "بدأ تحدٍ جديد"
    );
  }
}
