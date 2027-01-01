// Getting Session onto the Home Screen.
// iPhone and iPad don't let a website install itself, so this walks you through
// the three taps instead, and moves anything you already made in Safari along.
// Android has a real one-tap install, so it uses that when it can.

import * as D from "./data.js";
const standalone = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;

const $ = (s) => document.querySelector(s);
const ua = navigator.userAgent;
// ?device=iphone|ipad|inapp|chrome|android shows that guide on any device (for testing)
const forced = new URLSearchParams(location.search).get("device");

const isIPad = /iPad/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isIPhone = /iPhone|iPod/.test(ua);
const inApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|LinkedInApp|Snapchat|TikTok|musical_ly|Line\/|GSA\/|Twitter|MicroMessenger|Pinterest/i.test(ua);
const otherIOSBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
const isAndroid = /Android/i.test(ua);

export const device = forced || (
  (isIPhone || isIPad) && inApp ? "inapp"
    : (isIPhone || isIPad) && otherIOSBrowser ? "chrome"
    : isIPad ? "ipad"
    : isIPhone ? "iphone"
    : isAndroid ? (inApp ? "inapp" : "android")
    : "desktop");

export const canInstall = !standalone && device !== "desktop";

let androidPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  androidPrompt = e;
  if (!$("#install-gate").hidden) renderGate();
});

const ICON = {
  share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4M6 11v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-8"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="1.7" class="f"/><circle cx="12" cy="12" r="1.7" class="f"/><circle cx="18.5" cy="12" r="1.7" class="f"/></svg>',
  add: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
  toggle: '<svg viewBox="0 0 24 24"><rect x="2" y="6.5" width="20" height="11" rx="5.5" class="f"/><circle cx="16.5" cy="12" r="4" class="cut-f"/></svg>',
  safari: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path class="f" d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5.5" r="1.7" class="f"/><circle cx="12" cy="12" r="1.7" class="f"/><circle cx="12" cy="18.5" r="1.7" class="f"/></svg>',
};

// a Hungarian iPhone shows Hungarian button names, so the steps use them too
const hu = (forced ? new URLSearchParams(location.search).get("lang") === "hu" : false) || /^hu\b/i.test(navigator.language || "");
const T = (en, hun) => (hu ? hun : en);

const step = (icon, title, note) => `<li><span class="g-step-ico">${icon}</span><span><b>${title}</b>${note ? `<small>${note}</small>` : ""}</span></li>`;
const appIcon = '<img src="icons/icon-192.png" alt="" width="26" height="26" class="g-mini-icon">';

// something made in this browser that would otherwise stay behind in it
function hasOwnWork() {
  const mine = (key) => D.store.get(key, []).some((i) => !i.sample);
  return ["session.cards", "session.log", "session.library", "session.tasks", "session.tests", "session.wins"].some(mine);
}

let doneView = false;

function renderGate() {
  const steps = $("#gate-steps");
  const title = $("#gate-title");
  const sub = $("#gate-sub");
  $("#gate-done").hidden = false;
  $("#gate-install").hidden = true;
  $("#gate-copy-link").hidden = true;

  if (doneView) {
    title.textContent = T("Now open it from your Home Screen", "Most nyisd meg a főképernyőről");
    sub.textContent = T("Look for the Session icon. From now on, everything you make is kept in the app, even without internet.", "Keresd a Session ikont. Mostantól minden, amit csinálsz, az appban marad, internet nélkül is.");
    steps.innerHTML = step(appIcon, T("Tap Session on your Home Screen", "Koppints a Session ikonra a főképernyőn"), T("You can close this browser tab.", "Ezt a böngészőlapot bezárhatod."));
    $("#gate-carry").hidden = true;
    $("#gate-done").hidden = true;
    $("#gate-back").hidden = false;
    return;
  }
  $("#gate-back").hidden = true;
  title.textContent = device === "inapp" ? T("Open Session in Safari", "Nyisd meg Safariban") : T("Get Session", "Tedd fel a Session-t");
  sub.textContent = device === "inapp"
    ? T("This app’s built-in browser can’t add Session to your Home Screen. Safari can, in a few taps.", "Ennek az appnak a beépített böngészője nem tudja a főképernyőre tenni. A Safari igen, pár koppintással.")
    : T("Add it to your Home Screen. It opens like an app, works offline, and keeps everything you make.", "Tedd ki a főképernyőre. Úgy nyílik meg, mint egy app, internet nélkül is működik, és minden megmarad, amit csinálsz.");

  const moreIcon = ICON.more.replace("<svg", '<svg class="inline"');
  if (device === "iphone" || device === "ipad") {
    const where = device === "iphone"
      ? T(`It’s at the bottom of Safari. On iOS 26 and later, tap ${moreIcon} first, then Share.`, `A Safari alján van. iOS 26-tól előbb a ${moreIcon} gombra koppints, aztán a Megosztásra.`)
      : T(`It’s at the top right of Safari. If you don’t see it, tap ${moreIcon} first.`, `A Safari jobb felső sarkában van. Ha nem látod, előbb koppints a ${moreIcon} gombra.`);
    steps.innerHTML =
      step(ICON.share, T("Tap the Share button", "Koppints a Megosztás gombra"), where)
      + step(ICON.add, T("Tap Add to Home Screen", "Koppints a „Hozzáadás a főképernyőhöz” sorra"), T("Scroll down a little if you don’t see it.", "Ha nem látod, görgess lejjebb egy kicsit."))
      + step(ICON.toggle, T("Keep “Open as Web App” on, then tap Add", "Hagyd bekapcsolva a „Megnyitás webappként” kapcsolót, és koppints a Hozzáadás gombra"), "")
      + step(appIcon, T("Open Session from your Home Screen", "Nyisd meg a Session-t a főképernyőről"), T("That’s where your work is kept from now on.", "Mostantól ott marad meg minden, amit csinálsz."));
  } else if (device === "chrome") {
    steps.innerHTML =
      step(ICON.share, T("Tap Share in the address bar", "Koppints a Megosztás gombra a címsorban"), T("Safari works best, but Chrome can do it too.", "Safariban a legjobb, de Chrome-ban is megy."))
      + step(ICON.add, T("Tap Add to Home Screen", "Koppints a „Hozzáadás a főképernyőhöz” sorra"), "")
      + step(appIcon, T("Open Session from your Home Screen", "Nyisd meg a Session-t a főképernyőről"), "");
  } else if (device === "inapp") {
    $("#gate-copy-link").hidden = false;
    steps.innerHTML =
      step(ICON.dots, T("Tap ••• or ⋮ at the top", "Koppints a ••• vagy ⋮ gombra fent"), T("In Messenger, Instagram and the like, the menu is at the top right.", "Messengerben, Instagramon és hasonlókban jobb felül van."))
      + step(ICON.safari, T("Choose Open in Safari", "Válaszd a „Megnyitás Safariban” lehetőséget"), T("Or “Open in browser”. No such option? Copy the link below and paste it into Safari.", "Vagy „Megnyitás böngészőben”. Ha nincs ilyen, másold ki lent a linket, és illeszd be a Safariba."))
      + step(ICON.add, T("Then add it to your Home Screen", "Utána tedd ki a főképernyőre"), T("Safari shows you how.", "A Safariban megmutatja, hogyan."));
    $("#gate-done").hidden = true;
  } else if (device === "android") {
    if (androidPrompt) {
      $("#gate-install").hidden = false;
      $("#gate-done").hidden = true;
      steps.innerHTML = step(ICON.add, T("Tap Install Session", "Koppints a Session telepítése gombra"), T("It goes onto your Home Screen like any app.", "Felkerül a kezdőképernyőre, mint bármelyik app."));
    } else {
      steps.innerHTML =
        step(ICON.dots, T("Tap ⋮ at the top right of Chrome", "Koppints a ⋮ gombra a Chrome jobb felső sarkában"), "")
        + step(ICON.add, T("Tap Install app (or Add to Home screen)", "Koppints az „Alkalmazás telepítése” (vagy „Hozzáadás a kezdőképernyőhöz”) sorra"), "")
        + step(appIcon, T("Open Session from your Home Screen", "Nyisd meg a Session-t a kezdőképernyőről"), "");
    }
  }
  // anything already made here can come along
  $("#gate-carry").hidden = !hasOwnWork() || device === "inapp";
}

function labelButtons() {
  $("#gate-done").textContent = T("I’ve added it", "Hozzáadtam");
  $("#gate-back").textContent = T("Show the steps again", "Mutasd újra a lépéseket");
  $("#gate-skip").textContent = T("Try it in the browser first", "Előbb kipróbálom a böngészőben");
  $("#gate-install").textContent = T("Install Session", "Session telepítése");
  $("#gate-copy-link").textContent = T("Copy the link", "Link másolása");
  $("#gate-copy-work").textContent = T("Copy my work", "Munkám másolása");
  $("#gate-carry-title").textContent = T("Already tried it here?", "Itt már kipróbáltad?");
  $("#gate-carry-note").textContent = T("Safari and the Home Screen app keep separate copies. Copy your work now, then paste it in the app on its first screen.",
    "A Safari és a főképernyős app külön tárol. Másold ki most a munkádat, és az app első képernyőjén illeszd be.");
}

export function openGate() {
  labelButtons();
  doneView = false;
  renderGate();
  $("#install-gate").hidden = false;
  $("#install-gate").scrollTop = 0;
}

function closeGate() { $("#install-gate").hidden = true; }

$("#gate-done").addEventListener("click", () => { doneView = true; renderGate(); });
$("#gate-back").addEventListener("click", () => { doneView = false; renderGate(); });
$("#gate-skip").addEventListener("click", () => {
  D.store.set("session.gateSkipped", true);
  closeGate();
});
$("#gate-install").addEventListener("click", async () => {
  if (!androidPrompt) return;
  androidPrompt.prompt();
  const choice = await androidPrompt.userChoice.catch(() => null);
  androidPrompt = null;
  if (choice?.outcome === "accepted") { doneView = true; renderGate(); }
});
$("#gate-copy-link").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText("https://sessionstudy.github.io/app/");
    $("#gate-copy-link").textContent = T("✓ Link copied. Paste it into Safari", "✓ Link kimásolva. Illeszd be a Safariba");
  } catch {
    $("#gate-copy-link").textContent = "sessionstudy.github.io/app";
  }
});
$("#gate-copy-work").addEventListener("click", async () => {
  const button = $("#gate-copy-work");
  try {
    // Safari only lets a page copy straight after a tap, so the work may come a moment later
    const work = D.makeBackup().then((backup) => JSON.stringify(backup));
    try { await navigator.clipboard.write([new ClipboardItem({ "text/plain": work.then((text) => new Blob([text], { type: "text/plain" })) })]); }
    catch { await navigator.clipboard.writeText(await work); }
    button.textContent = T("✓ Copied. Paste it in the app", "✓ Kimásolva. Illeszd be az appban");
    $("#gate-carry-note").textContent = T("In the Home Screen app, tap “Bring my work from Safari” on the first screen.", "A főképernyős appban az első képernyőn koppints a „Bring my work from Safari” linkre.");
  } catch {
    button.textContent = "Couldn’t copy. Use Back up in Progress instead";
  }
});

// ---------- in the Home Screen app: take what was made in Safari ----------
export async function pasteWork() {
  let text = "";
  try {
    text = await navigator.clipboard.readText();
  } catch {
    text = prompt("Paste your work here (touch and hold, then Paste):") || "";
  }
  if (!text.trim()) return;
  let backup;
  try { backup = JSON.parse(text); } catch { backup = null; }
  if (!backup || backup.app !== "Session web") {
    alert("That isn’t your Session work. In Safari, tap “Copy my work” first, then try again here.");
    return;
  }
  const count = Object.keys(backup.data || {}).length;
  if (!count) return;
  const hasHere = hasOwnWork();
  if (hasHere && !confirm("Replace what’s in the app now with your work from Safari?")) return;
  await D.restoreBackup(backup);
  location.reload();
}

// first open in a browser on a phone or tablet: show the guide before anything else
export function startInstallGuide() {
  if (!canInstall) return;
  if (D.store.get("session.gateSkipped", false) && !forced) return;
  openGate();
}
