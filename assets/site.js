"use strict";

const page = document.documentElement;
page.classList.add("js");

function setTheme(theme) {
  page.dataset.theme = theme;
  const toggle = document.querySelector("#theme-toggle");
  if (toggle) {
    const label = theme === "light" ? "切换到深色模式" : "切换到浅色模式";
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }
}

let initialTheme = "dark";
try {
  if (localStorage.getItem("theme") === "light") initialTheme = "light";
} catch {
  // The current page still supports switching themes if storage is disabled.
}
setTheme(initialTheme);
document.querySelector("#theme-toggle")?.addEventListener("click", () => {
  const theme = page.dataset.theme === "dark" ? "light" : "dark";
  setTheme(theme);
  try { localStorage.setItem("theme", theme); } catch { /* Storage is optional. */ }
});

const navigation = document.querySelector("#main-nav");
if (navigation) {
  // Keep the section marker in sync when a visitor lands on a deep link.
  const links = [...navigation.querySelectorAll("a")];
  const sections = links.map(link => document.querySelector(link.hash));
  const header = document.querySelector(".site-head");
  let current = -2;
  function markSection() {
    const offset = header.offsetHeight + Math.min(innerHeight * .23, 180);
    let active = -1;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= offset) active = index;
    });
    if (active === current) return;
    links.forEach((link, index) => {
      if (index === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    current = active;
  }
  window.addEventListener("scroll", markSection, { passive: true });
  window.addEventListener("resize", markSection);
  window.addEventListener("pageshow", markSection);
  markSection();
}

const film = document.querySelector(".game-film");
const players = document.querySelectorAll("button[data-bvid]");

function closePlayer(toggle) {
  const frame = document.getElementById(toggle.getAttribute("aria-controls"));
  frame.hidden = true;
  frame.replaceChildren();
  toggle.setAttribute("aria-expanded", "false");
  toggle.querySelector("span").textContent = toggle.dataset.label;
}

function stopEmbeds() {
  players.forEach(toggle => {
    if (toggle.getAttribute("aria-expanded") === "true") closePlayer(toggle);
  });
}

film?.addEventListener("play", stopEmbeds);
document.getElementById("hero-play")?.addEventListener("click", (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  // The native link still brings the controls into view if playback is blocked.
  film.play().catch(() => film.focus({ preventScroll: true }));
});

players.forEach(toggle => {
  const frame = document.getElementById(toggle.getAttribute("aria-controls"));
  const label = toggle.querySelector("span");
  toggle.dataset.label = label.textContent;
  toggle.addEventListener("click", () => {
    if (!frame.hidden) {
      closePlayer(toggle);
      return;
    }
    film?.pause();
    stopEmbeds();
    const player = document.createElement("iframe");
    player.title = toggle.dataset.videoTitle;
    player.src = "https://player.bilibili.com/player.html?bvid=" + toggle.dataset.bvid + "&autoplay=1&danmaku=0";
    player.allow = "autoplay; fullscreen; picture-in-picture";
    player.allowFullscreen = true;
    frame.append(player);
    frame.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    label.textContent = "收起播放器";
    if (frame.getBoundingClientRect().bottom > innerHeight) {
      frame.scrollIntoView({ block: "nearest" });
    }
  });
});
