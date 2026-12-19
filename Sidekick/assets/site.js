(function () {
  const slides = [
    {
      src: "assets/screenshots/sidekick-expanded.png",
      alt: "DKG Sidekick expanded desktop workspace with calm dark themes, color-coded left tools rail, Pocket Bot mascot, and auto-expanding composer",
      label: "DKG SIDEKICK — CALM THEMES & FULL SIDEBAR",
      badge: "7 THEMES · v1.5.4",
      eyebrow: "MODE 01 · FULL PANEL & EDGE SIDEBAR",
      heading: "Notes, Stickies, Plans, Groups & AI Handoffs in 7 tactile themes.",
      desc: "Switch effortlessly between Warm Paper, Mineral Marble, Brushed Platinum, Frosted Fluid Glass, Quiet Obsidian, Smoked Titanium, and Warm Espresso. Expand to a full-height top-to-taskbar sidebar with zero visual glare.",
      points: [
        ["7 Tactile Light & Calm Dark Themes:", " Zero loud neon borders, frosted glass diffusion, and crisp emerald unread badges."],
        ["12 Color-Coded Left-Rail Tools:", " Screenshots, screen video, Pomodoro timer, calculator, world clock, key generator, and 1-click DKG Swarm auto-launch."],
        ["Collaborative Plans & Auto-Expanding Inputs:", " Invite teammates or agents to Plans with collapsed per-step Work Logs and smooth auto-growing composers."],
      ],
    },
    {
      src: "assets/screenshots/sidekick-pill.png",
      alt: "DKG Sidekick collapsed into a theme-matched EdgePill with 1-click Micro-Dot toggle docked to the screen edge",
      label: "DKG SIDEKICK — EDGEPILL & 1-CLICK MICRO-DOT",
      badge: "ALWAYS READY",
      eyebrow: "MODE 02 · HARMONIZED DOCK",
      heading: "Docks cleanly to your screen edge — or shrinks to a Micro-Dot in one click.",
      desc: "Keep your desktop unobstructed while coding, browsing, or presenting. The harmonized EdgePill matches your active theme, preserves full-height sidebar state on expand, and includes a direct 1-click Micro-Dot trigger.",
      points: [
        ["Harmonized EdgePill & Micro-Dot:", " Matches Frosted Glass, Obsidian, Titanium, Espresso, and light themes seamlessly."],
        ["1-Click Micro-Dot Switch:", " Tap the subtle dot trigger on the pill to shrink even further without opening the panel."],
        ["Persistent Sidebar Mode:", " Remembers your Full-Height vs Compact preference every time you collapse and return."],
      ],
    },
    {
      src: "assets/screenshots/sidekick-settings.png",
      alt: "DKG Sidekick Connections panel showing OpenDKG Cloud Relay, Self-Host Relay guide, MCP harnesses, and Phone PWA pairing",
      label: "DKG SIDEKICK — CLOUD RELAY, SELF-HOST & MCP",
      badge: "RELAY · MCP · PWA",
      eyebrow: "MODE 03 · THIN LAYER CONNECTIONS",
      heading: "Zero-setup E2EE Cloud Relay — or self-host your own in 3 commands.",
      desc: "Connect instantly via relay.opendkg.org with zero local node or Python setup, register official MCP configs for Claude Code / Cursor / OpenCode, pair your phone over Wi-Fi, or point Settings to your own Cloudflare Worker relay.",
      points: [
        ["OpenDKG Cloud Relay (Default):", " Zero-knowledge E2EE sync and verified Safety Shield rules out of the box."],
        ["3-Step Self-Host Relay:", " Deploy your own private Cloudflare Worker relay and paste the URL in Settings."],
        ["ToS-Safe MCP & Phone PWA:", " 1-click official MCP registration plus 6-digit Wi-Fi pairing for Android & iOS."],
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
