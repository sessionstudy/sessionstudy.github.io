// Starts Session: the first visit opens The First Two Minutes, like the app's
// first launch; after that it opens straight on Home, with everything kept.
import { setExitHandler, startIntro } from "./app.js";
import { showTabs, applyPrefs } from "./tabs.js";
import * as D from "./data.js";
import { startInstallGuide, pasteWork } from "./install.js";
import "./tabbar.js";

applyPrefs();

setExitHandler(showTabs);

// ask the browser to keep this site's data, so nothing she makes gets cleared
D.askToKeepData();

const wanted = new URLSearchParams(location.search).get("tab");
if (D.settings.onboarded()) showTabs(["home", "focus", "schedule", "coach", "progress"].includes(wanted) ? wanted : "home");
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
