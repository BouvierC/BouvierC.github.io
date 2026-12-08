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

const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#main-nav");
if (menuToggle && navigation) {
  function setMenu(open) {
    navigation.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "收起导航" : "打开导航");
  }
  menuToggle.addEventListener("click", () => {
    const open = !navigation.classList.contains("is-open");
    setMenu(open);
    if (open) navigation.querySelector("a").focus();
  });
  navigation.addEventListener("click", () => setMenu(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navigation.classList.contains("is-open")) {
      setMenu(false);
      menuToggle.focus();
    }
  });
}

const filters = document.querySelectorAll("[data-filter]");
const cards = document.querySelectorAll(".project-card");
filters.forEach((filter) => {
  filter.addEventListener("click", () => {
    let count = 0;
    filters.forEach((button) => button.setAttribute("aria-pressed", String(button === filter)));
    cards.forEach((card) => {
      card.hidden = filter.dataset.filter !== "all" && card.dataset.kind !== filter.dataset.filter;
      if (!card.hidden) count += 1;
    });
    document.querySelector("#filter-status").textContent = "显示 " + count + " 个作品";
  });
});

const sceneImage = document.querySelector("#hero-image");
if (sceneImage) {
  const scenes = [
    {
      title: "Only Jump Twice", name: "主菜单美术", layout: "art",
      src: "frosted-forest.webp", mobile: "frosted-forest-small.webp", srcset: sceneImage.srcset, alt: sceneImage.alt,
      url: "games/only-jump-twice/", action: "试玩 Only Jump Twice", icon: "play"
    },
    {
      title: "灵躲", name: "微光之森 · 实机", layout: "play",
      src: "lingdo-play.webp", alt: "《灵躲》的白色长尾角色在微光之森蓄力，虚线显示起跳轨迹",
      url: "https://lingdo.pnng.fun/", action: "试玩 灵躲", icon: "play"
    },
    {
      title: "普通话口音识别", name: "录音与识别结果", layout: "tool",
      src: "accent-recognition.webp", mobile: "accent-recognition-mobile.webp",
      alt: "普通话口音识别工具的一次录音结果，模型给出普通话标准倾向",
      url: "projects/accent-lens.html", action: "查看识别项目", icon: "arrow-up-right"
    }
  ];
  const sceneProject = document.querySelector("#scene-project");
  const sceneLink = document.querySelector("#hero-play");
  const mobileSource = sceneImage.parentElement.querySelector("source");
  const sceneName = document.querySelector("#scene-name");
  const sceneCount = document.querySelector("#scene-count");
  let currentScene = 0;

  document.querySelectorAll("[data-scene-step]").forEach((button) => {
    button.addEventListener("click", () => {
      currentScene = (currentScene + Number(button.dataset.sceneStep) + scenes.length) % scenes.length;
      const scene = scenes[currentScene];
      if (mobileSource) mobileSource.srcset = "assets/images/" + (scene.mobile || scene.src);
      sceneImage.srcset = scene.srcset || "";
      sceneImage.src = "assets/images/" + scene.src;
      sceneImage.alt = scene.alt;
      sceneImage.parentElement.dataset.scene = scene.layout;
      sceneProject.textContent = scene.title;
      sceneLink.href = scene.url;
      sceneLink.querySelector("span").textContent = scene.action;
      sceneLink.querySelector("use").setAttribute("href", "assets/icons.svg#" + scene.icon);
      sceneName.textContent = scene.name;
      sceneCount.firstChild.textContent = String(currentScene + 1).padStart(2, "0");
    });
  });
}
