"use strict";

function normalizeGrammarSearch(value) {
  return value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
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

function createGrammarItem(entry, showLibrary = false) {
  const item = document.createElement("li");
  item.className = "grammar-item";
  item.dataset.grammarId = entry.id;
  const title = document.createElement("strong");
  title.textContent = `${entry.number}. ${entry.ko}`;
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
    link.setAttribute("aria-label", `${entry.number}. ${entry.ko} 영상 보기 (새 탭)`);
    item.append(link);
  } else {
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
    heading.textContent = `Anna AI Grammar Library ${groupNumber}`;
    const description = document.createElement("span");
    description.className = "grammar-group-meta";
    description.lang = "en";
    description.textContent = `${numbers[0]}–${numbers.at(-1)} · ${numbers.length} Grammar Points`;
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
    const matches = searchable.filter(({ fields }) => fields.some((field) => field.includes(query)));
    grammarStatus.textContent = matches.length
      ? `검색 결과 ${matches.length}개`
      : "검색 결과가 없습니다. 다른 문법 용어를 입력해 주세요.";
    grammarResults.replaceChildren(...matches.map(({ entry }) => createGrammarItem(entry, true)));
    grammarResults.hidden = matches.length === 0;
  }

  grammarQuery.addEventListener("input", updateResults);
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
