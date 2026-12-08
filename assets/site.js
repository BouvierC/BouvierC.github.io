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
  const jump = { title: "Only Jump Twice", url: "games/only-jump-twice/" };
  const lingdo = { title: "灵躲", url: "https://lingdo.pnng.fun/" };
  const scenes = [
    { game: jump, name: "主菜单美术", src: "frosted-forest.webp", alt: sceneImage.alt, srcset: sceneImage.srcset },
    { game: lingdo, name: "微光之森 · 实机", src: "lingdo-play.webp", alt: "《灵躲》的白色长尾角色在微光之森蓄力，虚线显示起跳轨迹" },
    { game: jump, name: "森林 · 第 16 关", src: "forest.webp", alt: "森林第 16 关实机画面，月光下的平台之间有钥匙、星星与出口" }
  ];
  const sceneProject = document.querySelector("#scene-project");
  const playLink = document.querySelector("#hero-play");
  const sceneName = document.querySelector("#scene-name");
  const sceneCount = document.querySelector("#scene-count");
  let currentScene = 0;

  document.querySelectorAll("[data-scene-step]").forEach((button) => {
    button.addEventListener("click", () => {
      currentScene = (currentScene + Number(button.dataset.sceneStep) + scenes.length) % scenes.length;
      const scene = scenes[currentScene];
      sceneImage.srcset = scene.srcset || "";
      sceneImage.src = "assets/images/" + scene.src;
      sceneImage.alt = scene.alt;
      sceneImage.parentElement.dataset.scene = currentScene === 0 ? "art" : "play";
      sceneProject.textContent = scene.game.title;
      playLink.href = scene.game.url;
      playLink.querySelector("span").textContent = "试玩 " + scene.game.title;
      sceneName.textContent = scene.name;
      sceneCount.firstChild.textContent = String(currentScene + 1).padStart(2, "0");
    });
  });
}
