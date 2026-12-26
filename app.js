"use strict";

const $ = selector => document.querySelector(selector);

function showCountdown(dateTime) {
  const target = Date.parse(dateTime);
  if (!Number.isFinite(target)) return;
  const [year, month, day] = dateTime.slice(0,10).split("-").map(Number);
  const first = new Date(Date.UTC(year,month-1,1));
  const lastDay = new Date(Date.UTC(year,month,0)).getUTCDate();
  const calendar = $("#countdown table");
  calendar.caption.textContent = first.toLocaleDateString("en-US", {month:"long", year:"numeric", timeZone:"UTC"});
  const body = calendar.tBodies[0];
  // 예식장 현지 날짜를 사용해 해외에서도 같은 요일과 날짜를 표시합니다.
  for (let start = 1 - first.getUTCDay(); start <= lastDay; start += 7) {
    const row = body.insertRow();
    for (let n = start; n < start + 7; n++) {
      const cell = row.insertCell();
      if (n < 1 || n > lastDay) continue;
      if (n === day) {
        const mark = document.createElement("time");
        mark.dateTime = dateTime;
        mark.textContent = n;
        mark.setAttribute("aria-label", n + "일 결혼식");
        cell.append(mark);
      } else cell.textContent = n;
    }
  }

  const timer = $("#countdown .remaining");
  const digits = timer.querySelectorAll("b");
  const message = $("#countdown p");
  const midnight = Date.parse(dateTime.slice(0,10) + "T00:00:00+09:00");
  let nextTick;
  function tick() {
    clearTimeout(nextTick);
    if (document.hidden) return;
    const now = Date.now();
    const left = Math.max(0,Math.ceil((target-now)/1000));
    const parts = [Math.floor(left/86400),Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60];
    parts.forEach((value,i) => {
      const text = String(value).padStart(2,"0");
      if (digits[i].textContent !== text) digits[i].textContent = text;
    });
    const [days,hours,minutes,seconds] = parts;
    timer.setAttribute("aria-label", `예식까지 ${days}일 ${hours}시간 ${minutes}분 ${seconds}초`);
    const dDay = Math.ceil((midnight-now)/86400000);
    const line = left === 0 ? "함께해 주셔서 감사합니다." :
      dDay > 0 ? `결혼식까지 ${dDay}일 남았습니다.` : "오늘은 저희의 결혼식 날입니다.";
    if (message.textContent !== line) message.textContent = line;
    if (left) nextTick = setTimeout(tick, 1000 - now % 1000);
  }
  document.addEventListener("visibilitychange",tick);
  window.addEventListener("pageshow",tick);
  tick();
  $("#countdown").hidden = false;
}
showCountdown($("#date time").dateTime);

document.querySelectorAll("[data-photo], [data-art], [data-bg]").forEach(slot => {
  const {photo, art, bg} = slot.dataset;
  const path = (photo || art || bg).split(".").reduce((item, key) => item[key], images);
  if (!path) return;
  const image = new Image();
  image.alt = slot.getAttribute("aria-label") || "";
  if (photo === "venue" || photo === "weddingCar" || photo === "guestbookFilm" || photo?.startsWith("gallery.")) {
    image.loading = "lazy";
    image.src = path;
    slot.replaceChildren(image);
    return;
  }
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
  const additional = $("#additional");
  additional.hidden = attend !== "yes";
  additional.querySelectorAll("input").forEach(input => input.disabled = additional.hidden);
  updateCounter();
}
reply.onchange = event => {
  if (event.target.name !== "attend") return;
  $("#reply-status").textContent = "";
  toggleAttendance();
  const choices = $("#attendance");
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
const notesPerPage = 6;
let notePage = 1;
let notesRevision = 0;
let instantGuestbook = !live;
const guestKeys = new Map();
const guestKey = id => ":guest-owner:" + id;
const guestStatus = $("#guest-state");
const guestConfirmation = $("#guest-confirmation");
const guestButton = $("#guest .action");

function setGuestMode(instant) {
  instantGuestbook = instant;
  $("#guest-guide").textContent = instant
    ? "이름과 메시지가 청첩장에 등록 즉시 공개됩니다.\n작성한 브라우저에서 내 글을 삭제할 수 있어요.\n연락처 등 개인정보는 적지 말아 주세요."
    : "두 사람이 확인한 뒤 이름과 메시지가 공개됩니다.\n연락처 등 개인정보는 적지 말아 주세요.";
  guestButton.textContent = "이름과 메시지 저장·공개에 동의하고 " + (instant ? "등록하기" : "보내기");
  guestButton.disabled = false;
}

// 서버가 저장한 뒤 응답이 끊겨도 새로고침으로 삭제 권한을 찾을 수 있게 합니다.
async function rememberGuestKey(secret) {
  if (!crypto.subtle) return;
  const bytes = new TextEncoder().encode("guest:" + secret);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  const id = "g2:" + btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/, "");
  guestKeys.set(id, secret);
  saveLocal(guestKey(id), secret);
}

function updateNotes(next, page = 1) {
  notesRevision++;
  notes = next;
  renderNotes(page);
  guestStatus.textContent = notes.length ? "" : "아직 공개된 메시지가 없습니다.";
}

function addDeleteButton(card, id, secret) {
  const controls = document.createElement("div");
  controls.className = "note-actions";
  const question = document.createElement("span");
  question.textContent = "삭제할까요?";
  question.hidden = true;
  const cancel = document.createElement("button");
  const remove = document.createElement("button");
  cancel.type = remove.type = "button";
  cancel.textContent = "취소";
  cancel.hidden = true;
  remove.textContent = "내 글 삭제";
  controls.append(question, cancel, remove);
  card.append(controls);
  cancel.onclick = () => {
    question.hidden = cancel.hidden = true;
    remove.textContent = "내 글 삭제";
    remove.focus();
  };
  remove.onclick = async () => {
    if (cancel.hidden) {
      question.hidden = cancel.hidden = false;
      remove.textContent = "삭제";
      cancel.focus({preventScroll:true});
      return;
    }
    cancel.disabled = remove.disabled = true;
    remove.textContent = "삭제 중";
    try {
      if (live) {
        const result = await requestSheet({action:"deleteGuest", id:secret, noteId:id});
        if (!result.deleted) throw new Error();
      }
      const next = notes.filter(note => note.id !== id);
      if (!live && !saveLocal(":notes", JSON.stringify(next)) && readLocal(":notes")) throw new Error();
      guestKeys.delete(id);
      removeLocal(guestKey(id));
      updateNotes(next, notePage);
      guestConfirmation.textContent = "축하 메시지를 삭제했습니다.";
    } catch {
      cancel.disabled = remove.disabled = false;
      remove.textContent = "다시 삭제";
      guestConfirmation.textContent = "삭제를 확인하지 못했어요. 다시 시도해 주세요.";
    }
  };
}

function renderNotes(page = 1) {
  const total = Math.ceil(notes.length / notesPerPage);
  notePage = Math.max(1, Math.min(page, total));
  const start = (notePage - 1) * notesPerPage;
  const list = $("#notes");
  window.noteBorders?.disconnect();
  list.replaceChildren();
  notes.slice(start, start + notesPerPage).forEach(({name, message, id}, index) => {
    const card = document.createElement("div");
    card.className = message.length > 70 ? "note note-wide" : "note";
    const path = images.cards[(start + index) % images.cards.length];
    if (path) card.style.backgroundImage = 'url("' + path + '")';
    const text = document.createElement("p");
    text.textContent = message;
    const signature = document.createElement("span");
    signature.className = "note-signature";
    signature.textContent = "— " + name;
    card.append(text, signature);
    window.noteBorders?.decorate(card, id || JSON.stringify([name, message]));
    const secret = id && (guestKeys.get(id) || readLocal(guestKey(id)));
    if (id && (!live || secret)) addDeleteButton(card, id, secret);
    list.append(card);
  });
  const pages = $("#note-pages");
  pages.replaceChildren();
  pages.hidden = total <= 1;
  if (pages.hidden) return;

  function addPage(target, text, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-controls", "notes");
    button.disabled = target < 1 || target > total;
    if (target === notePage) button.setAttribute("aria-current", "page");
    button.onclick = () => {
      if (target === notePage) return;
      renderNotes(target);
      list.focus({preventScroll:true});
      if (list.getBoundingClientRect().top < 0) list.scrollIntoView({block:"start"});
    };
    pages.append(button);
  }
  // 모바일에서도 한 줄에 들어가도록 현재 페이지 주변 번호를 최대 5개 표시합니다.
  const first = Math.max(1, Math.min(notePage - 2, total - 4));
  addPage(notePage - 1, "‹", "이전 페이지");
  for (let i = first; i <= Math.min(first + 4, total); i++) {
    addPage(i, String(i), i + "페이지");
  }
  addPage(notePage + 1, "›", "다음 페이지");
}
async function loadNotes() {
  const revision = notesRevision;
  $("#refresh").disabled = true;
  guestStatus.textContent = "축하 메시지를 불러오는 중입니다.";
  try {
    const result = await requestSheet();
    if (revision !== notesRevision) return;
    if (!Array.isArray(result.notes)) throw new Error();
    if (!guestToggle.disabled) setGuestMode(result.guestbookVersion === 2);
    updateNotes(result.notes, notePage);
  } catch {
    if (revision !== notesRevision) return;
    guestStatus.textContent = "메시지를 불러오지 못했습니다. 다시 시도해 주세요.";
    if (guestButton.disabled && !guestToggle.disabled)
      $("#guest-guide").textContent = "아래 새로고침을 눌러 방명록에 다시 연결해 주세요.";
  } finally { $("#refresh").disabled = false; }
}

// 참석 명단 초기화 전 발급된 수정 키와 임시 사본만 폐기합니다.
const replyVersion = 4;
const replyIdKey = ":reply:v" + replyVersion;
const replyDataKey = ":reply-values:v" + replyVersion;
const previewReplyKey = "invitation.reply.v" + replyVersion;
for (let version = 1; version < replyVersion; version++) {
  const suffix = version === 1 ? "" : ":v" + version;
  removeLocal(":reply" + suffix);
  removeLocal(":reply-values" + suffix);
  try {
    sessionStorage.removeItem("invitation.reply" + (version === 1 ? "" : ".v" + version));
  } catch {}
}
const revise = $("#revise");
const replyExpiry = Date.parse("2027-06-14T00:00:00+09:00");
const replyKeys = ["attend","side","name","count","meal","phone"];
const editState = $("#edit-state");
let lastReply = readLocal(replyIdKey);
let lastValues = null;
let editVersion = 0;

function removeLocal(key) {
  try { localStorage.removeItem(storageKey + key); } catch {}
}

function saveReply(data, serverLookup) {
  lastReply = data.id;
  lastValues = Object.fromEntries(replyKeys.filter(k => k in data).map(k => [k,data[k]]));
  removeLocal(replyDataKey);
  if (Date.now() >= replyExpiry || !saveLocal(replyIdKey,lastReply)) return false;
  // 조회를 지원하는 웹 앱은 기기에 응답 본문을 남길 필요가 없습니다.
  return serverLookup || saveLocal(replyDataKey, JSON.stringify({id:lastReply,values:lastValues}));
}

function resetReply(message) {
  editVersion++;
  reply.reset();
  $("#reply .feedback").textContent = "";
  $("#reply-status").textContent = message;
  editState.textContent = "";
  $("#reply-storage").open = false;
  revise.textContent = "이전 회신 수정";
  revise.setAttribute("aria-expanded","false");
  revise.hidden = $("#reply-storage").hidden = !lastReply;
  $("#attendance").hidden = Boolean(lastReply);
  toggleAttendance();
}

function clearReply(message) {
  lastReply = lastValues = null;
  removeLocal(replyIdKey);
  removeLocal(replyDataKey);
  resetReply(message);
}

$("#forget-reply").onclick = () => {
  clearReply("이 브라우저의 수정 정보를 지웠습니다. 보낸 회신은 유지됩니다.");
};

function fillReply(values) {
  if (!values || !["yes","no"].includes(values.attend) || !values.name) throw new Error();
  for (const key of replyKeys) {
    if (values[key] != null) reply.elements.namedItem(key).value = values[key];
  }
  toggleAttendance();
}

revise.onclick = async () => {
  if (Date.now() >= replyExpiry) return clearReply("이전 회신의 수정 기간이 지났습니다.");
  if (revise.getAttribute("aria-expanded") === "true") {
    return resetReply("이 브라우저에서 보낸 회신이 있어요.");
  }
  resetReply("");
  const version = editVersion;
  revise.textContent = "수정 취소";
  revise.setAttribute("aria-expanded","true");
  editState.textContent = "이전 회신을 불러오고 있어요.";
  try {
    // ID는 URL에 넣지 않고, 수정 요청이 있을 때만 전송합니다.
    const values = lastValues || (await requestSheet({action:"readReply",id:lastReply})).reply;
    if (version !== editVersion) return;
    fillReply(values);
    lastValues = values;
    editState.textContent = "이전 회신을 불러왔어요. 변경할 항목만 수정해 주세요.";
  } catch {
    if (version !== editVersion) return;
    editState.textContent = "이전 내용을 불러오지 못했습니다. 다시 입력해 보내면 기존 회신이 새 내용으로 바뀝니다.";
  }
  $("#attendance").hidden = false;
};

if (live) {
  $("#preview-note").hidden = true;
  $("#guest-guide").textContent = "방명록에 연결하고 있습니다.";
  guestButton.textContent = "연결 중…";
  guestButton.disabled = true;
  $("#device-notice").hidden = false;
  if (Date.now() >= replyExpiry) clearReply("");
  if (lastReply) {
    try {
      const cached = JSON.parse(readLocal(replyDataKey));
      if (cached?.id === lastReply) lastValues = cached.values;
    } catch {}
    resetReply("이 브라우저에서 보낸 회신이 있어요.");
  }
  $("#rsvp-notice").hidden = false;
  $("#reply .action").textContent = "정보 수집·이용에 동의하고 회신하기";
  $("#refresh").hidden = false;
  $("#refresh").onclick = loadNotes;
  loadNotes();
} else {
  try {
    const saved = JSON.parse(sessionStorage.getItem(previewReplyKey) || "{}");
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
    sessionStorage.setItem(previewReplyKey, JSON.stringify(data));
    return "이 탭에만 회신을 저장했습니다.";
  }
  updateNotes([{id:randomId(),name:data.name,message:data.message}, ...notes]);
  return saveLocal(":notes",JSON.stringify(notes)) ? "이 브라우저에만 저장했습니다." : "새로고침하면 메시지가 사라집니다.";
}

for (const form of [guest,reply]) {
  const isReply = form === reply;
  const button = form.querySelector(".action");
  const feedback = form.querySelector(".feedback");
  let pendingId;
  // 한 줄 입력란에서 엔터로 동의 및 제출되는 것을 막고, 메시지 줄바꿈은 허용합니다.
  if (live) form.addEventListener("keydown", event => {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement && !event.isComposing) {
      event.preventDefault();
    }
  });
  if (!isReply) form.addEventListener("input", () => {
    pendingId = null;
    feedback.textContent = "";
  });
  form.onsubmit = async event => {
    event.preventDefault();
    if (button.disabled) return;
    const fields = new FormData(form);
    if (live) {
      if (event.submitter !== button) {
        feedback.textContent = isReply ? "안내를 확인한 뒤 회신 버튼을 눌러 주세요." : "안내를 확인한 뒤 아래 동의 버튼을 눌러 주세요.";
        return;
      }
      // 구형 모바일 브라우저에서도 실제로 선택한 제출 버튼의 값만 포함합니다.
      fields.append(event.submitter.name, event.submitter.value);
    }
    const data = Object.fromEntries(fields);
    data.action = isReply ? "rsvp" : "guest";
    data.name = data.name.trim();
    if (!isReply) data.message = data.message.trim();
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
        if (isReply && lastReply) data.id = lastReply;
        else {
          if (!pendingId) pendingId = randomId();
          data.id = pendingId;
        }
        if (!isReply && instantGuestbook) {
          data.publish = true;
          await rememberGuestKey(data.id);
        }
        const result = await requestSheet(data);
        pendingId = null;
        if (isReply) {
          const stored = saveReply(data, result.canReadReply === true);
          confirmation = stored ? "참석 여부를 전달했습니다. 감사합니다." : "회신 완료. 페이지를 닫으면 이전 내용을 불러오지 못할 수 있습니다.";
        } else if (result.published === true && result.noteId) {
          const id = result.noteId;
          guestKeys.set(id, data.id);
          const stored = saveLocal(guestKey(id), data.id);
          updateNotes([{id,name:data.name,message:data.message}, ...notes.filter(note => note.id !== id)]);
          confirmation = stored ? "축하 메시지를 공개했습니다." : "공개했습니다. 이 창을 닫으면 내 글을 삭제할 수 없어요.";
        } else if (result.published === false) {
          confirmation = "이미 접수된 메시지입니다. 현재 비공개 상태입니다.";
        } else {
          confirmation = "메시지를 전달했습니다. 확인 후 공개됩니다.";
        }
      } else confirmation = preview(data);
      feedback.textContent = "";
      if (isReply) {
        $("#rsvp-reminder").hidden = true;
        if (live) resetReply(confirmation);
        else $("#reply-status").textContent = confirmation;
        $("#reply-status").focus({preventScroll:true});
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

// 회신 정보와 별개로 안내를 닫은 탭만 기억합니다.
function setupReplyReminder() {
  const card = $("#rsvp-reminder");
  const dismissKey = previewReplyKey + ".dismissed";
  const wedding = Date.parse($("#date time").dateTime);
  const names = $("header h1");
  const section = $("#rsvp");
  const thanks = $("#thanks");
  let dismissed = false;
  try {
    dismissed = !!sessionStorage.getItem(dismissKey) || (!live && !!sessionStorage.getItem(previewReplyKey));
  } catch {}

  function inView(element) {
    const bounds = element.getBoundingClientRect();
    return bounds.top < window.innerHeight && bounds.bottom > 0;
  }

  function update() {
    if (dismissed || lastReply || Date.now() >= wedding) {
      card.hidden = true;
      return;
    }
    // 표지의 이름과 회신·방명록 입력란, 마지막 감사 인사를 가리지 않습니다.
    card.hidden = names.getBoundingClientRect().bottom > window.innerHeight - 150 ||
      inView(section) || inView(guest) || inView(thanks);
  }

  function dismiss() {
    dismissed = true;
    card.hidden = true;
    try { sessionStorage.setItem(dismissKey, "1"); } catch {}
  }
  $("#reminder-close").onclick = dismiss;
  card.querySelector("a").onclick = event => {
    event.preventDefault();
    const choices = $("#attendance");
    dismissed = true;
    card.hidden = true;
    choices.focus({preventScroll:true});
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    choices.scrollIntoView({block:"center", behavior:reduceMotion ? "auto" : "smooth"});
  };
  window.addEventListener("scroll", update, {passive:true});
  window.addEventListener("resize", update);
  window.addEventListener("pageshow", update);
  window.addEventListener("storage", event => {
    if (event.key === storageKey + replyIdKey && event.newValue) dismiss();
  });
  guestToggle.addEventListener("click", update);
  update();
}
setupReplyReminder();
