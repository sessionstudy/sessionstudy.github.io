// Keeps Session working offline. It always tries the network first, so updates
// show up straight away, and falls back to the saved copy when there's no signal.
const CACHE = "session-web-v59";
// the reader for photos: big, and the same in every version, so it's kept apart (ocr.js puts it there)
const READER = "session-ocr-1";
const FILES = [
  "./", "./index.html", "./app.css", "./main.js", "./app.js", "./tabs.js", "./data.js", "./engine.js", "./install.js", "./ui.js", "./review.js", "./deck.js", "./courses.js", "./words.js", "./buddy.js", "./notes.js", "./look.js", "./planner.js", "./subjects.js", "./recap.js", "./streak.js", "./tabbar.js", "./autopilot.js", "./assess.js", "./a11y.js", "./lab.js", "./pages.js", "./coachtext.js", "./facts.js", "./maths.js", "./brain.js", "./coachkit.js", "./cardmaker.js", "./timeline.js", "./outline.js", "./request.js", "./study.js", "./coach.js", "./wordlist.js", "./office.js", "./files.js", "./ownwords.js", "./testdate.js", "./pdf.js", "./pagetext.js", "./ocr.js", "./paper.js", "./ink.js", "./inkpage.js", "./inkshapes.js", "./pictures.js", "./filepages.js", "./notefind.js", "./calculator.js", "./voice.js", "./translate.js", "./manifest.webmanifest",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== READER).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  if (new URL(request.url).pathname.includes("/ocr/")) {
    event.respondWith(caches.open(READER).then((cache) => cache.match(request.url)).then((hit) => hit || fetch(request)));
    return;
  }
  event.respondWith(
    fetch(request.url, { cache: "no-cache", credentials: "same-origin" })
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(request, { ignoreSearch: true }).then((hit) => hit || caches.match("./index.html"))
      )
  );
});
