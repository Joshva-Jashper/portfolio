const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector("#site-nav");

function closeMenu() {
  menuToggle.setAttribute("aria-expanded", "false");
}

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
});

siteNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) closeMenu();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    closeMenu();
    menuToggle.focus();
  }
});

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const motionToggle = document.querySelector(".motion-toggle");
const finePointer = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
const pointerHalo = document.querySelector(".pointer-halo");
const portraitStage = document.querySelector(".portrait-stage");
const portraitCard = document.querySelector(".portrait-card");
const diagnostics = document.querySelector(".diagnostics-gif");
const stillImage = diagnostics.getAttribute("src");
let userPaused = false;

function motionIsOff() {
  return userPaused || motionPreference.matches;
}

function updateDiagnostics() {
  const src = diagnostics.closest(".motion-active") && !motionIsOff()
    ? diagnostics.dataset.animatedSrc
    : stillImage;
  if (diagnostics.getAttribute("src") !== src) diagnostics.setAttribute("src", src);
}

function updateMotionSettings() {
  document.documentElement.dataset.motion = motionIsOff() ? "off" : "on";
  motionToggle.hidden = motionPreference.matches;
  motionToggle.querySelector(".motion-label").textContent = userPaused ? "Play motion" : "Pause motion";
  updateDiagnostics();
  if (motionIsOff()) {
    hidePointerHalo();
    resetPortrait();
  }
}

motionToggle.addEventListener("click", () => {
  document.documentElement.classList.add("has-toggled-motion");
  userPaused = !userPaused;
  updateMotionSettings();
});
motionPreference.addEventListener("change", updateMotionSettings);

if ("IntersectionObserver" in window) {
  const motionZones = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      entry.target.classList.toggle("motion-active", entry.isIntersecting);
    }
    updateDiagnostics();
  }, { threshold: 0.05 });

  document.querySelectorAll("[data-motion-zone]").forEach((zone) => motionZones.observe(zone));
}

function hidePointerHalo() {
  pointerHalo.classList.remove("is-visible", "is-interactive", "is-pressed");
}

function resetPortrait() {
  portraitCard.style.removeProperty("--tilt-x");
  portraitCard.style.removeProperty("--tilt-y");
}

window.addEventListener("pointermove", (event) => {
  if (motionIsOff() || !finePointer.matches || event.pointerType !== "mouse") {
    hidePointerHalo();
    return;
  }

  pointerHalo.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
  pointerHalo.classList.toggle("is-interactive", Boolean(event.target.closest("a, button, summary")));
  pointerHalo.classList.toggle("is-pressed", Boolean(event.buttons & 1));
  pointerHalo.classList.add("is-visible");
}, { passive: true });

window.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "mouse" && event.button === 0) pointerHalo.classList.add("is-pressed");
});
window.addEventListener("pointerup", () => pointerHalo.classList.remove("is-pressed"));
document.documentElement.addEventListener("pointerleave", hidePointerHalo);
window.addEventListener("blur", () => {
  hidePointerHalo();
  resetPortrait();
});

portraitStage.addEventListener("pointermove", (event) => {
  if (motionIsOff() || !finePointer.matches || event.pointerType !== "mouse") return;

  const { left, top, width, height } = portraitStage.getBoundingClientRect();
  const x = (event.clientX - left) / width - 0.5;
  const y = (event.clientY - top) / height - 0.5;
  portraitCard.style.setProperty("--tilt-x", `${(-y * 19).toFixed(2)}deg`);
  portraitCard.style.setProperty("--tilt-y", `${(x * 23).toFixed(2)}deg`);
}, { passive: true });

portraitStage.addEventListener("pointerleave", resetPortrait);
updateMotionSettings();

function countUp(counter) {
  const target = Number(counter.textContent);
  const duration = 750;
  let start;

  function tick(time) {
    start ??= time;
    const progress = Math.min((time - start) / duration, 1);
    if (motionIsOff() || progress === 1) {
      counter.textContent = target;
      return;
    }

    counter.textContent = Math.round(target * (1 - (1 - progress) ** 3));
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (motionIsOff()) continue;

      entry.target.classList.add("is-revealed");
      const counter = entry.target.querySelector("[data-count]");
      if (counter) countUp(counter);
    }
  }, { threshold: 0.13 });

  document.querySelectorAll("[data-reveal]").forEach((section) => observer.observe(section));
}

const chapterNav = document.querySelector(".case-nav");
const chapterLinks = [...chapterNav.querySelectorAll("a")];

function selectChapter(id) {
  const next = chapterLinks.find((link) => link.hash === id);
  if (!next) return;

  chapterNav.querySelector("[aria-current]")?.removeAttribute("aria-current");
  next.setAttribute("aria-current", "location");
}

chapterNav.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (link) selectChapter(link.hash);
});

window.addEventListener("hashchange", () => selectChapter(location.hash));
selectChapter(location.hash);

if ("IntersectionObserver" in window) {
  const chaptersInView = new IntersectionObserver((entries) => {
    const current = entries.find((entry) => entry.isIntersecting);
    if (current) selectChapter("#" + current.target.id);
  }, { rootMargin: "-28% 0px -68% 0px" });

  chapterLinks.forEach((link) => chaptersInView.observe(document.querySelector(link.hash)));
}
