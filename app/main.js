// Starts Session: the first visit opens The First Two Minutes, like the app's
// first launch; after that it opens straight on Home, with everything kept.
import { setExitHandler, startIntro } from "./app.js";
import { showTabs, toast, applyPrefs } from "./tabs.js";
import * as D from "./data.js";
import { startInstallGuide, pasteWork } from "./install.js";
import "./tabbar.js";

applyPrefs();

// Like the app's sample week, but already loaded: made-up notes, cards, tests
// and a timetable, so there's something to try on every tab. It's labelled as
// a sample on Home, and one tap removes it without touching her own work.
function openTabs(tab) {
  if (!D.store.get("session.sampleOffered", false)) {
    D.store.set("session.sampleOffered", true);
    D.loadSampleWeek();
    setTimeout(() => toast("A sample week is loaded so you can try everything. Remove it anytime on Home or in Settings."), 500);
  }
  showTabs(tab);
}

setExitHandler(openTabs);

// ask the browser to keep this site's data, so nothing she makes gets cleared
D.askToKeepData();

const wanted = new URLSearchParams(location.search).get("tab");
if (D.settings.onboarded()) openTabs(["home", "focus", "schedule", "coach", "progress"].includes(wanted) ? wanted : "home");
else startIntro();

// on a phone or tablet in a browser: show how to put Session on the Home Screen
startInstallGuide();

// in the Home Screen app: bring along what was made in Safari
const standaloneApp = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
const pasteLink = document.querySelector("#paste-work");
if (standaloneApp) {
  pasteLink.hidden = false;
  pasteLink.addEventListener("click", pasteWork);
}
