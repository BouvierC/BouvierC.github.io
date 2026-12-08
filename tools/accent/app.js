"use strict";

const byId = (id) => document.getElementById(id);
const mainButton = byId("primary");
const discard = byId("discard");
const retry = byId("retry");
const slider = byId("sensitivity");
const message = byId("message");
const connection = byId("connection-state");
const elapsed = byId("elapsed");
const AudioEngine = window.AudioContext || window.webkitAudioContext;
const supported = Boolean(window.isSecureContext && navigator.mediaDevices?.getUserMedia && AudioEngine);
const maxSeconds = 12;
let phase = "checking";
let online = false;
let capture = null;
let recordedWav = null;
let verifiedOrigin = null;

function render() {
  mainButton.textContent = {
    checking: "开始录音", idle: "开始录音", permission: "等待麦克风",
    recording: "停止录音", review: "发送并识别", sending: "正在识别…"
  }[phase];
  mainButton.disabled = !supported || !(phase === "recording" || (online && (phase === "idle" || phase === "review")));
  discard.hidden = !["permission", "recording", "review"].includes(phase);
  slider.disabled = phase === "sending";
  elapsed.hidden = phase !== "recording";
  retry.hidden = online || phase === "checking" || phase === "sending";
}

async function fetchJson(url, timeout, options = {}) {
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      cache: "no-store", credentials: "omit", redirect: "error", ...options, signal: controller.signal
    });
    if (!response.ok) {
      const error = new Error("HTTP " + response.status);
      error.status = response.status;
      throw error;
    }
    return await response.json();
  } finally {
    clearTimeout(deadline);
  }
}

async function serviceOrigin() {
  const config = await fetchJson("endpoint.json?t=" + Date.now(), 8000);
  const endpoint = new URL(config.origin);
  if (endpoint.protocol !== "https:" || !/^[a-z0-9-]+\.(?:app\.)?lhr\.life$/.test(endpoint.hostname)
      || endpoint.port || endpoint.username || endpoint.password || endpoint.pathname !== "/" || endpoint.search || endpoint.hash) {
    throw new Error("Invalid service origin");
  }
  return endpoint.origin;
}

async function verifyService(origin) {
  const health = await fetchJson(origin + "/health", 15000, {headers: {Accept: "application/json"}});
  if (health.status !== "ok" || health.service !== "putonghua-accent-ai") throw new Error("Unavailable");
  verifiedOrigin = origin;
}

function setConnection(up) {
  online = up;
  connection.dataset.status = up ? "online" : "offline";
  connection.textContent = up ? "识别服务在线" : "暂时无法连接识别服务";
}

async function checkConnection() {
  phase = "checking";
  online = false;
  delete connection.dataset.status;
  connection.textContent = "正在连接识别服务…";
  render();
  try {
    const origin = await serviceOrigin();
    await verifyService(origin);
    setConnection(true);
    message.textContent = recordedWav ? "连接已恢复，可以发送刚才的录音。" : "准备好后点击「开始录音」。";
  } catch {
    setConnection(false);
    message.textContent = "识别服务依赖 BouvierC 的电脑保持在线，请稍后重新连接。";
  }
  if (!supported) message.textContent = "请使用支持麦克风的浏览器，通过 HTTPS 打开本页。";
  phase = recordedWav ? "review" : "idle";
  render();
}

function releaseCapture() {
  const session = capture;
  if (!session) return;
  capture = null;
  clearTimeout(session.deadline);
  clearInterval(session.clock);
  if (session.processor) {
    session.processor.onaudioprocess = null;
    session.processor.disconnect();
  }
  session.source?.disconnect();
  session.stream?.getTracks().forEach(track => track.stop());
  if (session.context && session.context.state !== "closed") session.context.close().catch(() => {});
}

function abandon(text) {
  releaseCapture();
  recordedWav = null;
  phase = "idle";
  message.textContent = text;
  render();
}

// Resample the mono microphone channel and write a PCM16 WAV, as in the original recorder.
function wavFromRecording(session) {
  const samples = new Float32Array(session.count);
  let offset = 0;
  for (const chunk of session.chunks) {
    samples.set(chunk, offset);
    offset += chunk.length;
  }
  const sampleRate = 16000;
  const step = session.context.sampleRate / sampleRate;
  const count = Math.round(samples.length / step);
  const buffer = new ArrayBuffer(44 + count * 2);
  const view = new DataView(buffer);
  function ascii(at, value) {
    for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i));
  }
  ascii(0, "RIFF");
  view.setUint32(4, 36 + count * 2, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, count * 2, true);
  for (let i = 0; i < count; i++) {
    const position = Math.min(i * step, samples.length - 1);
    const left = Math.floor(position);
    const next = Math.min(left + 1, samples.length - 1);
    const value = samples[left] + (samples[next] - samples[left]) * (position - left);
    const clipped = Math.max(-1, Math.min(1, value));
    view.setInt16(44 + i * 2, clipped * (clipped < 0 ? 32768 : 32767), true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

function stopRecording() {
  const session = capture;
  if (phase !== "recording" || !session) return;
  releaseCapture();
  if (session.count < session.context.sampleRate) {
    abandon("录音不足 1 秒，请重新录制。");
    return;
  }
  recordedWav = wavFromRecording(session);
  phase = "review";
  const duration = (session.count / session.context.sampleRate).toFixed(1);
  message.textContent = "已停止录音，共 " + duration + " 秒。确认后可发送到 BouvierC 的电脑识别。";
  render();
}

async function startRecording() {
  const session = { chunks: [], count: 0 };
  capture = session;
  phase = "permission";
  message.textContent = "请允许浏览器使用麦克风。";
  render();
  session.deadline = setTimeout(() => {
    if (capture === session) abandon("麦克风未就绪，请检查浏览器权限后重试。");
  }, 30000);
  try {
    session.context = new AudioEngine();
    const gettingStream = navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } }).then(stream => {
      if (capture !== session) stream.getTracks().forEach(track => track.stop());
      else session.stream = stream;
    });
    await Promise.all([gettingStream, session.context.resume()]);
    if (capture !== session) return;
    clearTimeout(session.deadline);
    const limit = Math.round(session.context.sampleRate * maxSeconds);
    session.source = session.context.createMediaStreamSource(session.stream);
    session.processor = session.context.createScriptProcessor(2048, 1, 1);
    session.processor.onaudioprocess = event => {
      if (phase !== "recording" || capture !== session) return;
      const data = event.inputBuffer.getChannelData(0);
      const chunk = data.slice(0, Math.min(data.length, limit - session.count));
      session.chunks.push(chunk);
      session.count += chunk.length;
      event.outputBuffer.getChannelData(0).fill(0);
      if (session.count === limit) stopRecording();
    };
    session.source.connect(session.processor);
    session.processor.connect(session.context.destination);
    session.stream.getAudioTracks()[0].addEventListener("ended", () => {
      if (capture === session) stopRecording();
    });
    const started = performance.now();
    elapsed.textContent = "0 / 12 秒";
    session.clock = setInterval(() => {
      elapsed.textContent = Math.min(maxSeconds, Math.floor((performance.now() - started) / 1000)) + " / 12 秒";
    }, 200);
    session.deadline = setTimeout(stopRecording, maxSeconds * 1000);
    byId("result").hidden = true;
    phase = "recording";
    message.textContent = "正在录音，请朗读上方文字。";
    render();
  } catch (error) {
    if (capture !== session) return;
    const reason = {
      NotAllowedError: "浏览器未取得麦克风权限。请在网站权限中允许麦克风后，再开始录音。",
      NotFoundError: "没有检测到麦克风。请连接麦克风后重试。",
      NotReadableError: "无法读取麦克风。请检查设备是否被其他程序占用。"
    };
    abandon(reason[error.name] || "麦克风启动失败，请检查输入设备后重试。");
  }
}

function showResult(data) {
  const prediction = data.prediction_display || data.prediction;
  if (!prediction || !Array.isArray(data.probabilities) || !data.probabilities.length) throw new Error("Invalid result");
  const list = byId("probabilities");
  const rows = data.probabilities.slice(0, 9).map(item => {
    if (!Number.isFinite(item.probability) || item.probability < 0 || item.probability > 1) throw new Error("Invalid probability");
    const row = document.createElement("li");
    const label = document.createElement("strong");
    const share = document.createElement("span");
    label.textContent = item.display_label || item.label;
    share.textContent = Math.round(item.probability * 100) + "%";
    row.style.setProperty("--share", share.textContent);
    row.append(label, share);
    return row;
  });
  list.replaceChildren(...rows);
  byId("result-title").textContent = prediction;
  const facts = [];
  if (Number.isFinite(data.segment_count)) facts.push(data.segment_count + " 个语音片段");
  if (Number.isFinite(data.audio_quality?.trimmed_duration_seconds)) facts.push("有效语音 " + data.audio_quality.trimmed_duration_seconds + " 秒");
  byId("result-info").textContent = facts.join(" · ");
  byId("quality-warning").textContent = data.audio_quality?.warning || "";
  byId("quality-warning").hidden = !data.audio_quality?.warning;
  byId("result").hidden = false;
}

async function sendRecording() {
  phase = "sending";
  render();
  message.textContent = "正在将录音发送到 BouvierC 的电脑并等待识别结果…";
  try {
    const origin = await serviceOrigin();
    if (origin !== verifiedOrigin) await verifyService(origin);
    const data = await fetchJson(origin + "/api/infer/audio?sensitivity=" + encodeURIComponent(slider.value), 190000, {
      method: "POST", headers: { "Content-Type": "audio/wav", Accept: "application/json" }, body: recordedWav
    });
    showResult(data);
    recordedWav = null;
    phase = "idle";
    message.textContent = "识别完成。可以在下方查看结果，或重新录制一段进行比较。";
  } catch (error) {
    phase = "review";
    if (error.status === 429 || error.status === 503) {
      message.textContent = "识别服务正忙，可以稍后再次发送这段录音。";
    } else if ([400, 413, 422].includes(error.status)) {
      message.textContent = "模型未能处理这段录音。请放弃这段录音，在安静的环境中重新朗读。";
    } else {
      setConnection(false);
      message.textContent = "未能取得识别结果。可以重新连接，再次发送这段录音。";
    }
  }
  render();
}

mainButton.addEventListener("click", () => {
  if (phase === "idle") startRecording();
  else if (phase === "recording") stopRecording();
  else if (phase === "review") sendRecording();
});
discard.addEventListener("click", () => abandon("录音已放弃，可以重新开始。"));
retry.addEventListener("click", checkConnection);
slider.addEventListener("input", () => { byId("sensitivity-value").value = Math.round(slider.value * 100) + "%"; });
window.addEventListener("pagehide", () => { releaseCapture(); recordedWav = null; });
window.addEventListener("pageshow", event => { if (event.persisted) checkConnection(); });
checkConnection();
