
const cards = [...document.querySelectorAll(".question-card")];

console.log("Funny Riddles JS loaded");
console.log("عدد الأسئلة الموجودة:", cards.length);

const scoreElement = document.getElementById("score");
const numberElement = document.getElementById("question-number");
const progressElement = document.getElementById("progress");
const nextButton = document.getElementById("next-question");
const resultElement = document.getElementById("result");
const restartButton = document.getElementById("restart");

let current = 0;
let score = 0;
let answered = false;

// خلط ترتيب الأسئلة عشوائيًا
function shuffleCards() {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
}

function showQuestion() {
  cards.forEach((card, index) => {
    card.hidden = index !== current;
  });

  answered = false;
  nextButton.hidden = true;

  numberElement.textContent = `${current + 1} / ${cards.length}`;
  numberElement.style.direction = "ltr";
  numberElement.style.display = "inline-block";

  progressElement.style.width = `${(current / cards.length) * 100}%`;
}

function finishGame() {
  cards.forEach((card) => {
    card.hidden = true;
  });

  nextButton.hidden = true;
  resultElement.hidden = false;

  document.getElementById("final-score").textContent = score;
  progressElement.style.width = "100%";

  const percentage = score / cards.length;

  let emoji = "😂";
  let message = "ضحكتنا معاك، بس محتاج تركز شوية يا نجم!";

  if (percentage >= 0.8) {
    emoji = "🏆";
    message = "عبقري الألغاز! محدش يقدر يضحك عليك بسهولة.";
  } else if (percentage >= 0.5) {
    emoji = "😎";
    message = "نتيجة حلوة! واضح إن دماغك شغالة.";
  }

  document.getElementById("result-emoji").textContent = emoji;
  document.getElementById("result-message").textContent = message;
}

cards.forEach((card, index) => {
  const options = card.querySelectorAll(".option");

  options.forEach((button) => {
    button.addEventListener("click", () => {
      if (answered || cards[current] !== card) return;

      answered = true;

      const selected = Number(button.dataset.option);
      const answerIndex = Number(card.dataset.answer);

      const isCorrect = selected === answerIndex;

      if (isCorrect) {
        score++;
        scoreElement.textContent = score;
      }

      options.forEach((option, optionIndex) => {
        option.disabled = true;

        if (optionIndex === answerIndex) {
          option.classList.add("correct");
        } else if (optionIndex === selected) {
          option.classList.add("wrong");
        }
      });

      const feedback = card.querySelector(".feedback");
      feedback.hidden = false;

      feedback.textContent =
        (isCorrect ? "🎉 إجابة صحيحة! " : "😅 مش الإجابة دي! ") +
        card.dataset.explanation;

      nextButton.textContent =
        current === cards.length - 1
          ? "شوف نتيجتك 🏆"
          : "اللغز اللي بعده ←";

      nextButton.hidden = false;
    });
  });
});

nextButton.addEventListener("click", () => {
  if (current === cards.length - 1) {
    finishGame();
  } else {
    current++;
    showQuestion();
  }
});

restartButton.addEventListener("click", () => {
  current = 0;
  score = 0;

  scoreElement.textContent = "0";
  resultElement.hidden = true;

  cards.forEach((card) => {
    card.querySelectorAll(".option").forEach((option) => {
      option.disabled = false;
      option.classList.remove("correct", "wrong");
    });

    card.querySelector(".feedback").hidden = true;
  });

  // ترتيب جديد عند إعادة اللعب
  shuffleCards();

  showQuestion();
});

// فحص بيانات الأسئلة قبل بدء اللعبة
if (cards.length === 0) {
  console.error("لم يتم العثور على أي أسئلة!");
} else {
  const invalidCard = cards.find((card) => {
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
    console.error("يوجد سؤال ناقص الإجابة أو الشرح:", invalidCard);
  } else {
    // خلط الأسئلة عند أول تشغيل
    shuffleCards();

    showQuestion();
    console.log("تم تشغيل اللعبة بترتيب عشوائي:", cards.length, "لغز");
  }
}
