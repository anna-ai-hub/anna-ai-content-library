"use strict";

function normalizeGrammarSearch(value) {
  return value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
}

function formatGrammarNumber(number) {
  return `G${Number(number.slice(1))}`;
}

function grammarVideoUrl(value) {
  if (!value) return null;
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;

  let videoId;
  if (url.hostname === "youtu.be") {
    videoId = url.pathname.slice(1);
  } else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) {
    videoId = url.pathname === "/watch"
      ? url.searchParams.get("v")
      : url.pathname.match(/^\/(?:shorts|live)\/([^/]+)$/)?.[1];
  }
  return /^[\w-]{11}$/.test(videoId ?? "") ? url.href : null;
}

const grammarLesson = document.getElementById("grammar-lesson");
const grammarLessonTitle = document.getElementById("grammar-lesson-title");
const grammarLessonExplanation = document.getElementById("grammar-lesson-explanation");
const grammarLessonExamples = document.getElementById("grammar-lesson-examples");
const grammarLessonPoints = document.getElementById("grammar-lesson-points");
const grammarLessonSlides = document.getElementById("grammar-lesson-slides");
const grammarSlideDialog = document.getElementById("grammar-slide-dialog");
const grammarSlideViewport = grammarSlideDialog.querySelector(".grammar-slide-viewport");
const grammarZoomedSlide = grammarSlideViewport.querySelector("img");
const grammarQuestionIntro = document.getElementById("grammar-question-intro");
const grammarQuestionExamples = document.querySelectorAll("#grammar-question-examples li");
const defaultGrammarQuestionIntro = grammarQuestionIntro.textContent;
const defaultGrammarQuestions = Array.from(grammarQuestionExamples, (item) => item.textContent);

function updateGrammarQuestions(entry) {
  const questions = entry && grammarStep2Questions[entry.number];
  grammarQuestionIntro.textContent = questions
    ? `궁금한 점을 자기 말로 질문해 보세요. 아래는 ‘${entry.ko}’ 질문 예시입니다.`
    : defaultGrammarQuestionIntro;
  grammarQuestionExamples.forEach((item, index) => {
    item.textContent = (questions ?? defaultGrammarQuestions)[index];
  });
}

function showGrammarLesson(entry, lesson) {
  const title = `${formatGrammarNumber(entry.number)}. ${entry.ko}`;
  grammarLessonTitle.textContent = title;
  grammarLessonExplanation.textContent = lesson.explanation;
  grammarLessonPoints.textContent = lesson.points;
  grammarLessonExamples.replaceChildren(...lesson.examples.map((example) => {
    const item = document.createElement("li");
    item.textContent = example;
    return item;
  }));

  const firstSlide = Number(entry.number.slice(1)) * 2 - 1;
  const slidePath = (number) => `./images/grammar-slides/${String(number).padStart(3, "0")}.png`;
  const slides = [
    { label: "문법 개념 및 구조", src: slidePath(firstSlide) },
    { label: "문법 적용 및 예문", src: slidePath(firstSlide + 1) },
    { label: "질문과 답변", src: `./images/grammar-slides/slide-3/${entry.number}.png` },
  ];
  grammarLessonSlides.replaceChildren(...slides.map(({ label, src }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-haspopup", "dialog");

    const image = document.createElement("img");
    image.alt = `${title} — ${label}`;
    image.width = 1600;
    image.height = 900;
    image.src = src;

    const caption = document.createElement("span");
    caption.textContent = "원본 크기로 확대";
    button.append(image, caption);
    button.addEventListener("click", () => {
      grammarZoomedSlide.src = image.src;
      grammarZoomedSlide.alt = image.alt;
      grammarSlideDialog.showModal();
      grammarSlideViewport.scrollTo(0, 0);
    });
    return button;
  }));

  updateGrammarQuestions(entry);
  grammarLesson.hidden = false;
  grammarLessonTitle.focus({ preventScroll: true });
  grammarLessonTitle.scrollIntoView({ block: "start" });
}

function createGrammarItem(entry, showLibrary = false) {
  const item = document.createElement("li");
  item.className = "grammar-item";
  item.dataset.grammarId = entry.id;
  const lesson = typeof grammarLessons === "undefined" ? null : grammarLessons[entry.number];
  const title = document.createElement(lesson ? "button" : "strong");
  title.textContent = `${formatGrammarNumber(entry.number)}. ${entry.ko}`;
  if (lesson) {
    title.type = "button";
    title.className = "grammar-lesson-trigger";
    title.setAttribute("aria-controls", "grammar-lesson");
    title.addEventListener("click", () => showGrammarLesson(entry, lesson));
  }
  item.append(title);

  if (showLibrary) {
    const library = document.createElement("span");
    library.className = "grammar-item-meta";
    library.textContent = `Anna AI Grammar Library ${entry.libraryGroup}`;
    item.append(library);
  }

  const url = grammarVideoUrl(entry.youtubeUrl);
  if (url) {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "영상 보기 ↗";
    link.setAttribute("aria-label", `${title.textContent} 영상 보기 (새 탭)`);
    item.append(link);
  } else if (!lesson) {
    const status = document.createElement("span");
    status.className = "grammar-item-meta";
    status.lang = "en";
    status.textContent = "Coming Soon";
    item.append(status);
  }
  return item;
}

const grammarGroups = document.getElementById("grammar-groups");
const grammarResults = document.getElementById("grammar-results");
const grammarQuery = document.getElementById("grammar-query");
const grammarStatus = document.getElementById("grammar-status");
const compareGrammarNumber = (left, right) => left.number.localeCompare(right.number);

function initializeGrammarSearch(entries) {
  const searchable = [...entries].sort(compareGrammarNumber).map((entry) => ({
    entry,
    fields: [entry.number, entry.ko, entry.en, entry.structure, ...entry.keywords]
      .map(normalizeGrammarSearch),
  }));

  for (const groupNumber of [1, 2, 3]) {
    const groupEntries = entries.filter((entry) => entry.libraryGroup === groupNumber);
    const numbers = groupEntries.map((entry) => entry.number).sort();
    const group = document.createElement("details");
    group.className = "grammar-group";
    const heading = document.createElement("summary");
    heading.id = `grammar-library-${groupNumber}`;
    heading.textContent = `Anna AI Grammar Library ${groupNumber}`;
    const description = document.createElement("span");
    description.className = "grammar-group-meta";
    description.lang = "en";
    description.textContent = `${formatGrammarNumber(numbers[0])}–${formatGrammarNumber(numbers.at(-1))} · ${numbers.length} Grammar Points`;
    heading.append(description);
    const list = document.createElement("ul");
    list.className = "grammar-items";
    list.setAttribute("role", "list");
    const ordered = groupEntries.sort((left, right) => left.displayOrder - right.displayOrder || compareGrammarNumber(left, right));
    list.append(...ordered.map((entry) => createGrammarItem(entry)));
    group.append(heading, list);
    grammarGroups.append(group);
  }

  function updateResults() {
    const query = normalizeGrammarSearch(grammarQuery.value);
    grammarGroups.hidden = Boolean(query);
    if (!query) {
      grammarResults.hidden = true;
      grammarResults.replaceChildren();
      grammarStatus.textContent = "";
      return;
    }
    const numberMatch = query.match(/^g?([0-9]+)$/);
    const matches = numberMatch
      ? searchable.filter(({ entry }) => Number(entry.number.slice(1)) === Number(numberMatch[1]))
      : searchable.filter(({ fields }) => fields.some((field) => field.includes(query)));
    grammarStatus.textContent = matches.length
      ? `검색 결과 ${matches.length}개`
      : "검색 결과가 없습니다. 다른 문법 용어를 입력해 주세요.";
    grammarResults.replaceChildren(...matches.map(({ entry }) => createGrammarItem(entry, true)));
    grammarResults.hidden = matches.length === 0;
  }

  grammarQuery.addEventListener("input", updateResults);
  grammarQuery.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing) {
      updateResults();
    }
  });
  document.getElementById("grammar-lesson-return").addEventListener("click", () => {
    grammarQuery.value = "";
    updateResults();
    document.getElementById("grammar-library-1").parentElement.open = true;
    grammarLesson.hidden = true;
    updateGrammarQuestions();
  });
  window.addEventListener("pageshow", updateResults);
  document.getElementById("grammar-search").hidden = false;
  updateResults();
}

if (typeof grammarData !== "undefined") {
  initializeGrammarSearch(grammarData);
} else {
  grammarStatus.textContent = "문법 목차를 불러오지 못했습니다. 페이지를 새로고침해 주세요.";
}

for (const button of document.querySelectorAll("[data-prompt]")) {
  const prompt = document.getElementById(button.dataset.prompt);
  const status = button.parentElement.querySelector(".grammar-copy-status");
  const announcement = button.parentElement.querySelector(".grammar-copy-announcement");
  let copyAttempt = 0;
  let resetTimer;

  button.hidden = false;
  button.addEventListener("click", async () => {
    const attempt = ++copyAttempt;
    clearTimeout(resetTimer);
    button.classList.remove("is-copied");
    status.textContent = "";
    announcement.textContent = "";

    try {
      await navigator.clipboard.writeText(prompt.textContent);
    } catch {
      if (attempt === copyAttempt) {
        status.textContent = "자동으로 복사하지 못했어요. 위 문장을 선택해 직접 복사하세요.";
      }
      return;
    }
    if (attempt !== copyAttempt) return;

    announcement.textContent = "프롬프트를 복사했어요.";
    button.classList.add("is-copied");
    resetTimer = setTimeout(() => button.classList.remove("is-copied"), 800);
  });
}
