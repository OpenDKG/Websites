(function () {
  const slides = [
    {
      src: "assets/screenshots/sidekick-expanded.png",
      alt: "DKG Sidekick expanded desktop workspace with notes, capture rail, mascot, and composer",
      label: "DKG SIDEKICK — EXPANDED WORKSPACE",
      badge: "WORKING MEMORY",
      eyebrow: "MODE 01 · FULL PANEL",
      heading: "Notes, Stickies, Reminders & Plans in one keyboard-first feed.",
      desc: "Capture thoughts, clipboard snippets, screenshots, and AI replies without switching windows. Every item is saved immediately to your local SQLite vault and can be promoted to OriginTrail DKG V10 Working Memory.",
      points: [
        ["Left Capture Rail:", " One-click region screenshot, window capture, and timed screen/video capture."],
        ["Slash Commands:", " Type /note, /sticky, /remind, /plan, or /ask directly in the composer."],
        ["Themeable Glass UI:", " Axiom-inspired dark canvas with mode-tinted accents and zero visual clutter."],
      ],
    },
    {
      src: "assets/screenshots/sidekick-pill.png",
      alt: "DKG Sidekick collapsed into a compact floating pill docked to the right edge of the desktop",
      label: "DKG SIDEKICK — FLOATING EDGE PILL",
      badge: "ALWAYS READY",
      eyebrow: "MODE 02 · COLLAPSED DOCK",
      heading: "Docks cleanly to the edge of your screen until you need it.",
      desc: "Keep your full desktop unobstructed while coding, browsing, or presenting. DKG Sidekick remembers your vertical anchor position and snaps open smoothly when clicked or summoned via global shortcut.",
      points: [
        ["Edge-Docked Pill:", " Minimal transparent Tauri v2 window that stays on top without stealing focus."],
        ["Live Status Halo:", " Subtle indicator shows active sync, reminders, or incoming group handoffs."],
        ["Left or Right Side:", " Dock to either monitor edge and toggle sign-in autostart from Settings."],
      ],
    },
    {
      src: "assets/screenshots/sidekick-settings.png",
      alt: "DKG Sidekick Connections and Settings panel showing sidecar daemon, OriginTrail DKG V10 WM/SWM, and AI MCP harnesses",
      label: "DKG SIDEKICK — CONNECTIONS & DKG V10",
      badge: "MCP · DKG · PWA",
      eyebrow: "MODE 03 · CONNECTIONS",
      heading: "One dashboard for your local DKG node, AI harnesses, and phone.",
      desc: "Configure your local sidecar daemon, bootstrap an OriginTrail DKG V10 node in one click, register DKG Sidekick with Claude Code / Cursor / OpenCode via official MCP, and pair your mobile phone as a local PWA.",
      points: [
        ["Zero-Setup DKG V10:", " Bundled npm runtime installs and starts a local DKG node without manual CLI work."],
        ["ToS-Safe MCP:", " Register or remove official MCP configs for supported coding agents in one click."],
        ["Phone Pairing:", " Generate a 6-digit pairing code to access your workspace from Android or iOS over Wi-Fi."],
      ],
    },
  ];

  const tabs = document.querySelectorAll(".gallery-tab");
  const thumbs = document.querySelectorAll(".thumb-card");
  const img = document.getElementById("stage-image");
  const label = document.getElementById("stage-label");
  const badge = document.getElementById("stage-badge");
  const eyebrow = document.getElementById("stage-eyebrow");
  const heading = document.getElementById("stage-heading");
  const desc = document.getElementById("stage-desc");
  const points = document.getElementById("stage-points");

  function setSlide(idx) {
    const s = slides[idx] || slides[0];
    if (!img || !label || !badge || !eyebrow || !heading || !desc || !points) return;
    img.src = s.src;
    img.alt = s.alt;
    label.textContent = s.label;
    badge.textContent = s.badge;
    eyebrow.textContent = s.eyebrow;
    heading.textContent = s.heading;
    desc.textContent = s.desc;
    points.textContent = "";
    for (const [lead, body] of s.points) {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = lead;
      li.appendChild(strong);
      li.appendChild(document.createTextNode(body));
      points.appendChild(li);
    }
    tabs.forEach((t, i) => t.setAttribute("aria-selected", String(i === idx)));
    thumbs.forEach((t, i) => t.classList.toggle("is-active", i === idx));
  }

  tabs.forEach((t) => t.addEventListener("click", () => setSlide(Number(t.dataset.slide))));
  thumbs.forEach((t) => t.addEventListener("click", () => setSlide(Number(t.dataset.slide))));

  const toggle = document.querySelector(".menu-toggle");
  const mobileNav = document.getElementById("mobile-menu");
  if (toggle && mobileNav) {
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      mobileNav.hidden = open;
    });
    mobileNav.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        toggle.setAttribute("aria-expanded", "false");
        mobileNav.hidden = true;
      });
    });
  }
})();
