"use strict";

const $ = selector => document.querySelector(selector);

document.querySelectorAll("[data-photo], [data-art], [data-bg]").forEach(slot => {
  const {photo, art, bg} = slot.dataset;
  const path = (photo || art || bg).split(".").reduce((item, key) => item[key], images);
  if (!path) return;
  const image = new Image();
  image.alt = slot.getAttribute("aria-label") || "";
  image.onload = () => {
    if (bg) slot.style.backgroundImage = 'url("' + image.src + '")';
    else if (photo === "map") {
      const link = document.createElement("a");
      link.href = image.src;
      link.target = "_blank";
      link.rel = "noopener";
      link.setAttribute("aria-label", "약도 크게 보기 (새 창)");
      link.append(image);
      slot.replaceChildren(link);
    }
    else slot.replaceChildren(image);
  };
  image.src = path;
});

let timeout;
function notify(text) {
  clearTimeout(timeout);
  $("#status").textContent = text;
  timeout = setTimeout(() => $("#status").textContent = "", 2500);
}

async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    notify("복사했습니다.");
  } catch {
    window.prompt("아래 내용을 선택해 복사해 주세요.", value);
  }
}

$("#address").onclick = () => copy($("address").textContent);
document.querySelectorAll("details[data-side]").forEach(detail => {
  const entries = accounts[detail.dataset.side];
  if (!entries.length) {
    const message = document.createElement("p");
    message.textContent = "등록된 계좌가 없습니다.";
    detail.append(message);
  }
  entries.forEach(({bank, number, holder}) => {
    const row = document.createElement("p");
    const button = document.createElement("button");
    button.className = "copy";
    button.textContent = "복사";
    button.onclick = () => copy(number);
    row.append(bank + " " + number + " · " + holder, button);
    detail.append(row);
  });
});

const reply = $("#reply");
const guest = $("#guest");
const guestToggle = $("#guest-toggle");
function setGuestOpen(open) {
  guest.hidden = !open;
  guestToggle.setAttribute("aria-expanded", String(open));
  guestToggle.querySelector("span").textContent = open ? "작성란 접기" : "축하 메시지 남기기";
  if (open) {
    $("#guest-confirmation").textContent = "";
    if (guest.getBoundingClientRect().bottom > window.innerHeight) {
      guestToggle.scrollIntoView({block:"start"});
    }
  }
}
guestToggle.onclick = () => setGuestOpen(guest.hidden);

const guestMessage = guest.elements.message;
function updateGuestCount() {
  $("#guest-count").textContent = guestMessage.value.length + " / " + guestMessage.maxLength;
}
guestMessage.addEventListener("input", updateGuestCount);
updateGuestCount();

const count = reply.elements.count;
function updateCounter() {
  $("#less").disabled = count.valueAsNumber <= Number(count.min);
  $("#plus").disabled = count.valueAsNumber >= Number(count.max);
}
$("#less").onclick = () => { count.stepDown(); updateCounter(); };
$("#plus").onclick = () => { count.stepUp(); updateCounter(); };
count.oninput = updateCounter;

function toggleAttendance() {
  const attend = reply.elements.attend.value;
  $("#reply-fields").hidden = !attend;
  for (const part of [$("#additional"), $("#companions"), $("#companion-title")]) {
    part.hidden = attend !== "yes";
    part.querySelectorAll("input").forEach(input => input.disabled = part.hidden);
  }
  updateCounter();
}
reply.onchange = event => {
  if (event.target.name !== "attend") return;
  $("#reply-status").textContent = "";
  toggleAttendance();
  const choices = $("#reply > .choices");
  if (choices.getBoundingClientRect().bottom > window.innerHeight - 180) {
    choices.scrollIntoView({block:"start"});
  }
};

toggleAttendance();

const endpoint = sheetsUrl.trim();
const live = Boolean(endpoint);
const storageKey = "nj-20270515:" + endpoint;
function readLocal(key) {
  try { return localStorage.getItem(storageKey + key); } catch { return null; }
}
function saveLocal(key, value) {
  try { localStorage.setItem(storageKey + key, value); return true; } catch { return false; }
}
function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,"0")).join("");
}

async function requestSheet(data) {
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)) {
    throw new Error("청첩장 연결 주소를 확인해 주세요.");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    // text/plain으로 보내서 Apps Script가 지원하지 않는 OPTIONS 요청을 피합니다.
    const options = { signal:controller.signal, credentials:"omit", referrerPolicy:"no-referrer" };
    if (data) Object.assign(options, {method:"POST", body:JSON.stringify(data)});
    const response = await fetch(data ? endpoint : endpoint + "?t=" + Date.now(), options);
    if (!response.ok) throw new Error();
    const result = await response.json();
    if (result.ok !== true) {
      if (result.error === "invalid") throw new Error("이름과 입력 내용을 확인해 주세요.");
      if (result.error === "conflict") throw new Error("이미 접수된 글입니다. 다시 작성해 주세요.");
      throw new Error();
    }
    return result;
  } finally { clearTimeout(timer); }
}

let notes = [];
let shown = 6;
function renderNotes() {
  const list = $("#notes");
  list.replaceChildren();
  notes.slice(0,shown).forEach(({name, message}, index) => {
    const card = document.createElement("p");
    card.className = "note";
    const path = images.cards[index % images.cards.length];
    if (path) card.style.backgroundImage = 'url("' + path + '")';
    card.textContent = message + "\n\n— " + name;
    list.append(card);
  });
  $("#more").hidden = notes.length <= shown;
}
$("#more").onclick = () => { shown += 6; renderNotes(); };
async function loadNotes() {
  const status = $("#guest-state");
  $("#refresh").disabled = true;
  status.textContent = "축하 메시지를 불러오는 중입니다.";
  try {
    const result = await requestSheet();
    if (!Array.isArray(result.notes)) throw new Error();
    notes = result.notes;
    renderNotes();
    status.textContent = notes.length ? "" : "아직 공개된 메시지가 없습니다.";
  } catch {
    status.textContent = "메시지를 불러오지 못했습니다. 다시 시도해 주세요.";
  } finally { $("#refresh").disabled = false; }
}

let lastReply = readLocal(":reply");
if (live) {
  $("#preview-note").hidden = true;
  $("#guest-guide").textContent = "두 사람이 확인한 뒤 이름과 메시지가 공개됩니다.\n연락처 등 개인정보는 적지 말아 주세요.";
  $("#revise").hidden = !lastReply;
  $("#rsvp-notice").hidden = false;
  $("#reply .action").textContent = "정보 수집·이용에 동의하고 회신하기";
  // 입력 중 엔터 키로 의도치 않게 동의 및 회신하는 것을 방지합니다.
  reply.addEventListener("keydown", event => {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement && !event.isComposing) {
      event.preventDefault();
    }
  });
  if (lastReply) $("#reply-status").textContent = "이미 회신하셨어요. 아래에서 수정할 수 있습니다.";
  $("#guest .consent").hidden = false;
  guest.elements.consent.required = true;
  $("#refresh").hidden = false;
  $("#refresh").onclick = loadNotes;
  loadNotes();
} else {
  try {
    const saved = JSON.parse(sessionStorage.getItem("invitation.reply") || "{}");
    for (const [key, value] of Object.entries(saved)) {
      const field = reply.elements.namedItem(key);
      if (field) field.value = value;
    }
    toggleAttendance();
    const list = JSON.parse(readLocal(":notes") || "[]");
    if (Array.isArray(list)) notes = list;
  } catch {}
  renderNotes();
}

function preview(data) {
  if (data.action === "rsvp") {
    sessionStorage.setItem("invitation.reply", JSON.stringify(data));
    return "이 탭에만 회신을 저장했습니다.";
  }
  notes.unshift({name:data.name,message:data.message});
  renderNotes();
  return saveLocal(":notes",JSON.stringify(notes)) ? "이 브라우저에만 저장했습니다." : "새로고침하면 메시지가 사라집니다.";
}

for (const form of [guest,reply]) {
  const isReply = form === reply;
  const button = form.querySelector(".action");
  const feedback = form.querySelector(".feedback");
  let pendingId;
  let pendingMode;
  if (!isReply) form.addEventListener("input", () => {
    pendingId = null;
    feedback.textContent = "";
  });
  form.onsubmit = async event => {
    event.preventDefault();
    if (button.disabled) return;
    const fields = new FormData(form);
    if (live && isReply) {
      if (event.submitter !== button) {
        feedback.textContent = "안내를 확인한 뒤 회신 버튼을 눌러 주세요.";
        return;
      }
      // 구형 모바일 브라우저에서도 실제로 선택한 제출 버튼의 값만 포함합니다.
      fields.append(event.submitter.name, event.submitter.value);
    }
    const data = Object.fromEntries(fields);
    data.action = isReply ? "rsvp" : "guest";
    data.name = data.name.trim();
    data.message = data.message.trim();
    if (!data.name || (!isReply && !data.message)) {
      feedback.textContent = "빈칸을 채워 주세요.";
      return;
    }
    const original = button.textContent;
    const enabled = Array.from(form.elements).filter(el => !el.disabled);
    enabled.forEach(el => el.disabled = true);
    if (!isReply) guestToggle.disabled = true;
    button.textContent = "저장 중…";
    feedback.textContent = "";
    let confirmation;
    try {
      if (live) {
        if (!pendingId || pendingMode !== data.mode) {
          pendingId = isReply && lastReply && data.mode === "edit" ? lastReply : randomId();
          pendingMode = data.mode;
        }
        data.id = pendingId;
        await requestSheet(data);
        pendingId = null;
        if (isReply) {
          lastReply = data.id;
          const stored = saveLocal(":reply",lastReply);
          $("#revise").hidden = false;
          confirmation = stored ? "참석 여부를 전달했습니다. 감사합니다." : "회신 완료. 페이지를 닫으면 수정할 수 없습니다.";
        } else {
          confirmation = "메시지를 전달했습니다. 확인 후 공개됩니다.";
        }
      } else confirmation = preview(data);
      feedback.textContent = "";
      if (isReply) {
        if (live) form.reset();
        $("#reply details").open = false;
        toggleAttendance();
        const status = $("#reply-status");
        status.textContent = confirmation;
        status.focus({preventScroll:true});
        reply.scrollIntoView({block:"center"});
      } else {
        form.reset();
        updateGuestCount();
        setGuestOpen(false);
        $("#guest-confirmation").textContent = confirmation;
      }
    } catch (error) {
      feedback.textContent = !live ? "기기 저장소를 확인해 주세요." :
        /^(이름과|청첩장 연결|이미 접수)/.test(error.message) ? error.message :
        "저장을 확인하지 못했습니다. 잠시 후 다시 눌러 주세요.";
    } finally {
      enabled.forEach(el => el.disabled = false);
      button.textContent = original;
      if (isReply) toggleAttendance();
      else {
        guestToggle.disabled = false;
        if (guest.hidden) guestToggle.focus();
      }
    }
  };
}
