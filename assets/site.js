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

const sceneImage = document.querySelector("#hero-image");
if (sceneImage) {
  const scenes = [
    {
      title: "Only Jump Twice", name: "主菜单美术", layout: "art",
      src: "frosted-forest.webp", mobile: "frosted-forest-small.webp", srcset: sceneImage.srcset, alt: sceneImage.alt,
      url: "#game-demo", action: "观看实机演示", icon: "play"
    },
    {
      title: "灵躲", name: "微光之森 · 实机", layout: "play",
      src: "lingdo-play.webp", alt: "《灵躲》的白色长尾角色在微光之森蓄力，虚线显示起跳轨迹",
      url: "https://lingdo.pnng.fun/", action: "试玩 灵躲", icon: "play"
    },
    {
      title: "EGO GAMIFICATION", name: "四键谱面 · 8.47★", layout: "chart",
      src: "ego-gamification.webp", alt: "EGO GAMIFICATION 的 8.47 星四键谱面 To help us fade",
      url: "#ego-gamification", action: "查看谱面预览", icon: "arrow-down"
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

document.querySelectorAll("button[data-bvid]").forEach((toggle) => {
  const frame = document.getElementById(toggle.getAttribute("aria-controls"));
  const poster = toggle.dataset.poster && document.getElementById(toggle.dataset.poster);
  const closedLabel = toggle.textContent;
  toggle.addEventListener("click", () => {
    if (frame.hidden) {
      const player = document.createElement("iframe");
      player.title = "哔哩哔哩播放器：" + toggle.dataset.videoTitle;
      player.src = "https://player.bilibili.com/player.html?bvid=" + toggle.dataset.bvid + "&autoplay=0";
      player.allow = "fullscreen; picture-in-picture";
      player.allowFullscreen = true;
      frame.append(player);
      frame.hidden = false;
    } else {
      frame.hidden = true;
      frame.replaceChildren();
    }
    if (poster) poster.hidden = !frame.hidden;
    toggle.setAttribute("aria-expanded", String(!frame.hidden));
    toggle.textContent = frame.hidden ? closedLabel : "收起播放器";
  });
});
