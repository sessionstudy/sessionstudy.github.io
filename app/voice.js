// Voice notes: what's said is recorded and kept with the note, in this
// browser. Like VoiceNotes.swift in the app.
import { dropVoices, keepVoice, voiceOf } from "./pictures.js";
import { haptic } from "./ui.js";

export const voiceTime = (seconds) => {
  const all = Math.max(0, Math.floor(seconds)), hours = Math.floor(all / 3600), two = (n) => String(n).padStart(2, "0");
  const minutes = Math.floor(all / 60) % 60;
  return hours ? `${hours}:${two(minutes)}:${two(all % 60)}` : `${minutes}:${two(all % 60)}`;
};
export const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.6" y="2.8" width="6.8" height="12" rx="3.4"/><path d="M5.4 11.6a6.6 6.6 0 0 0 13.2 0M12 18.2v3M8.6 21.2h6.8"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M6.5 4.6v14.8c0 1.2 1.3 1.9 2.3 1.3l11.6-7.4c.9-.6.9-2 0-2.6L8.8 3.3c-1-.6-2.3.1-2.3 1.3z"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="6" y="4.5" width="4.4" height="15" rx="1.4"/><rect class="f" x="13.6" y="4.5" width="4.4" height="15" rx="1.4"/></svg>';
const TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7M6.5 7l.8 11.5A1.6 1.6 0 0 0 8.9 20h6.2a1.6 1.6 0 0 0 1.6-1.5L17.5 7M10.3 10.5v6M13.7 10.5v6"/></svg>';
const sound = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* only Safari has it */ } };

/** `onDone` gets { id, seconds, createdAt } once it's kept, also when something else stopped it. */
export function voiceRecorder(onDone) {
  const quiet = () => Array(40).fill(0);
  const listeners = new Set();
  const say = (what) => listeners.forEach((fn) => fn(what));
  let machine = null, stream = null, hears = null, awake = null, ticking = 0, starting = false;
  const api = { isRecording: false, seconds: 0, levels: quiet(), problem: "", listen(fn) { listeners.add(fn); return () => listeners.delete(fn); }, start, stop };

  async function start() {
    if (api.isRecording || starting) return;
    starting = true; api.problem = "";
    // made while the finger is still on the button: Safari asks for that
    const Context = window.AudioContext || window.webkitAudioContext, context = Context && new Context();
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error("none");
      sound("play-and-record");
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
      const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find((t) => MediaRecorder.isTypeSupported(t));
      machine = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48000 });
    } catch (error) {
      context?.close(); stream?.getTracks().forEach((t) => t.stop()); sound("auto");
      starting = false;
      api.problem = ["NotAllowedError", "SecurityError"].includes(error.name) ? "SESSION can’t use the microphone. Allow it for this page in your browser’s settings." : "Recording couldn’t start. Another app may be using the microphone.";
      say("problem");
      return;
    }
    const parts = [], began = performance.now(), from = new Date().toISOString(), own = machine;
    own.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    own.onstop = async () => {
      const seconds = (performance.now() - began) / 1000, blob = new Blob(parts, { type: own.mimeType.split(";")[0] || "audio/mp4" });
      stream.getTracks().forEach((t) => t.stop());
      clearInterval(ticking); context?.close(); awake?.release?.().catch(() => {});
      machine = hears = awake = null;
      api.isRecording = false; sound("auto");
      // a tap by mistake isn't a note
      if (seconds >= 0.5 && blob.size) {
        const id = crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
        try { await keepVoice(id, blob); onDone({ id, seconds: Math.round(seconds * 10) / 10, createdAt: from }); } catch { api.problem = "There’s no room left in this browser for the recording. Delete a note you no longer need, then try again."; say("problem"); }
      }
      say("state");
    };
    // a call or another app took the microphone: what there is, is kept
    stream.getAudioTracks()[0].onended = stop;
    if (context) { hears = context.createAnalyser(); hears.fftSize = 1024; context.createMediaStreamSource(stream).connect(hears); context.resume?.().catch(() => {}); }
    own.start(1000);
    api.seconds = 0; api.levels = quiet(); api.isRecording = true; starting = false;
    navigator.wakeLock?.request("screen").then((lock) => { if (api.isRecording) awake = lock; else lock.release(); }, () => {});
    const wave = new Float32Array(1024);
    ticking = setInterval(() => {
      api.seconds = (performance.now() - began) / 1000;
      let power = -120;
      if (hears) { hears.getFloatTimeDomainData(wave); power = 20 * Math.log10(Math.sqrt(wave.reduce((all, v) => all + v * v, 0) / wave.length) || 1e-6); }
      api.levels = [...api.levels.slice(1), Math.min(1, Math.max(0, (power + 50) / 42))];
      say("tick");
    }, 100);
    say("state");
  }
  function stop() { if (machine && machine.state !== "inactive") machine.stop(); }
  return api;
}

/** Plays one voice note at a time. */
export function voicePlayer() {
  const listeners = new Set(), say = () => listeners.forEach((fn) => fn());
  const audio = new Audio();
  let url = "";
  const api = {
    playing: null, get isPaused() { return audio.paused; }, get at() { return api.playing ? audio.currentTime : 0; },
    listen(fn) { listeners.add(fn); },
    async toggle(voice) {
      if (api.playing === voice.id) { if (audio.paused) await audio.play().catch(() => {}); else audio.pause(); return say(); }
      await load(voice);
      if (api.playing) await audio.play().catch(() => {});
      say();
    },
    async move(share, voice) {
      if (api.playing !== voice.id) await load(voice);
      audio.currentTime = Math.min(voice.seconds, Math.max(0, share * voice.seconds));
      say();
    },
    stop() { audio.pause(); audio.removeAttribute("src"); if (url) URL.revokeObjectURL(url); url = ""; if (api.playing) sound("auto"); api.playing = null; say(); },
  };
  async function load(voice) {
    api.stop();
    const blob = await voiceOf(voice.id);
    if (!blob) return;
    sound("playback");
    url = URL.createObjectURL(blob);
    audio.src = url;
    api.playing = voice.id;
    await new Promise((done) => { audio.onloadedmetadata = audio.onerror = done; setTimeout(done, 1500); });
    // Chrome writes recordings without their length: going to the end once finds it
    if (audio.duration === Infinity) { await new Promise((done) => { audio.ondurationchange = done; audio.currentTime = 1e7; setTimeout(done, 800); }); audio.ondurationchange = null; audio.currentTime = 0; }
  }
  audio.addEventListener("ended", api.stop);
  for (const name of ["timeupdate", "play", "pause"]) audio.addEventListener(name, say);
  return api;
}

// ---------- on the page ----------
/** The voice notes of a note in one card, with the one being recorded on top. */
export function voicesCard({ host, voices, recorder, player, onDelete }) {
  const draw = () => {
    const all = voices();
    host.hidden = !all.length && !recorder.isRecording;
    host.innerHTML = host.hidden ? "" : `<div class="vn">${recorder.isRecording ? `<div class="vn-row rec"><button type="button" class="vn-stop" data-vn="stop" aria-label="Stop recording"><i></i></button><canvas aria-hidden="true"></canvas><b></b></div>` : ""}
      ${all.map((v, n) => `<div class="vn-row" data-voice="${v.id}"><button type="button" class="vn-play" data-vn="play" aria-label="Play voice note ${n + 1}">${PLAY}</button>
        <div><p><b>Voice note ${n + 1}</b><span></span></p><input type="range" min="0" max="1" step="any" value="0" aria-label="Place in voice note ${n + 1}"></div>
        <button type="button" class="vn-del" data-vn="del" aria-label="Delete voice note ${n + 1}">${TRASH}</button></div>`).join("")}</div>`;
    tick(); place();
  };
  // how loud it was in the last seconds
  function tick() {
    const row = host.querySelector(".rec");
    if (!row) return;
    row.lastElementChild.textContent = voiceTime(recorder.seconds);
    const canvas = row.querySelector("canvas"), w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w) return;
    if (canvas.width !== w * 2) { canvas.width = w * 2; canvas.height = h * 2; }
    const g = canvas.getContext("2d"), { levels } = recorder, step = w / levels.length, wide = Math.min(4, step * 0.6);
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, w, h);
    levels.forEach((level, n) => {
      const high = Math.max(wide, level * h);
      g.fillStyle = `rgba(255, 255, 255, ${0.35 + (0.6 * n) / levels.length})`;
      g.beginPath(); g.roundRect(n * step + (step - wide) / 2, (h - high) / 2, wide, high, wide / 2); g.fill();
    });
  }
  function place() {
    for (const [n, v] of voices().entries()) {
      const row = host.querySelector(`[data-voice="${v.id}"]`);
      if (!row) continue;
      const isOn = player.playing === v.id, plays = isOn && !player.isPaused, button = row.querySelector(".vn-play"), range = row.querySelector("input");
      if (button.plays !== plays) { button.plays = plays; button.innerHTML = plays ? PAUSE : PLAY; button.setAttribute("aria-label", `${plays ? "Pause" : "Play"} voice note ${n + 1}`); }
      button.classList.toggle("on", isOn);
      button.disabled = range.disabled = recorder.isRecording;
      row.querySelector("span").textContent = isOn ? `${voiceTime(player.at)} / ${voiceTime(v.seconds)}` : voiceTime(v.seconds);
      const share = isOn ? Math.min(1, player.at / Math.max(0.1, v.seconds)) : 0;
      if (!range.held) range.value = share;
      range.style.setProperty("--at", `${(range.held ? range.value : share) * 100}%`);
      range.setAttribute("aria-valuetext", voiceTime(isOn ? player.at : 0));
    }
  }
  const of = (el) => voices().find((v) => v.id === el.closest("[data-voice]")?.dataset.voice);
  host.addEventListener("click", (e) => {
    const b = e.target.closest("[data-vn]");
    if (!b) return;
    const voice = of(b);
    if (b.dataset.vn === "stop") { haptic(20); recorder.stop(); }
    if (b.dataset.vn === "play") { haptic(); player.toggle(voice); }
    if (b.dataset.vn === "del") { haptic(); if (player.playing === voice.id) player.stop(); dropVoices([voice.id]); onDelete(voice); draw(); }
  });
  host.addEventListener("input", (e) => { e.stopPropagation(); e.target.held = true; e.target.style.setProperty("--at", `${e.target.value * 100}%`); });
  host.addEventListener("change", async (e) => { e.stopPropagation(); await player.move(Number(e.target.value), of(e.target)); e.target.held = false; place(); });
  const quiet = recorder.listen((what) => (what === "tick" ? tick() : draw()));
  player.listen(place);
  draw();
  return { draw, close: quiet };
}
