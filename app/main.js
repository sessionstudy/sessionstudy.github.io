// Starts Session: the first visit opens The First Two Minutes, like the app's
// first launch; after that it opens straight on Home.
import { setExitHandler, startIntro } from "./app.js";
import { showTabs } from "./tabs.js";
import * as D from "./data.js";

setExitHandler((tab) => showTabs(tab));

const wanted = new URLSearchParams(location.search).get("tab");
if (D.settings.onboarded()) showTabs(["home", "focus", "schedule", "coach", "progress"].includes(wanted) ? wanted : "home");
else startIntro();
