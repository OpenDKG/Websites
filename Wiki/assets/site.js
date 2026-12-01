(function () {
  const commands = {
    unix: {
      cmd: "curl -fsSL https://raw.githubusercontent.com/OpenDKG/DKG-Wiki/main/scripts/install.sh | bash",
      note: "Clones OpenDKG/DKG-Wiki, installs dependencies, builds API + Web UI, creates ./opendkg.db, prints your one-time opd_... token, and serves http://127.0.0.1:3929.",
    },
    win: {
      cmd: "irm https://raw.githubusercontent.com/OpenDKG/DKG-Wiki/main/scripts/install.ps1 | iex",
      note: "PowerShell one-shot installer for Windows 10/11 (Node.js >= 22.13). Initializes ./opendkg.db, prints your opd_... token, and starts http://127.0.0.1:3929.",
    },
    docker: {
      cmd: "git clone https://github.com/OpenDKG/DKG-Wiki.git && cd DKG-Wiki && POSTGRES_PASSWORD=change-me docker compose up -d postgres && docker compose run --rm api tsx apps/cli/src/main.ts init && docker compose up -d",
      note: "Self-hosted team stack with PostgreSQL + optional OriginTrail DKG V10 Edge Node (--profile dkg). Serves API + Web UI on http://127.0.0.1:3929.",
    },
  };

  const tabs = document.querySelectorAll(".install-tab");
  const codeEl = document.getElementById("install-cmd");
  const noteEl = document.getElementById("install-note");
  const copyBtn = document.getElementById("copy-install-btn");

  function selectTab(key) {
    const entry = commands[key] || commands.unix;
    if (codeEl) codeEl.textContent = entry.cmd;
    if (noteEl) noteEl.textContent = entry.note;
    tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.install === key)));
    if (copyBtn) copyBtn.textContent = "Copy";
  }

  tabs.forEach((t) => t.addEventListener("click", () => selectTab(t.dataset.install)));

  if (copyBtn && codeEl) {
    copyBtn.addEventListener("click", () => {
      const text = codeEl.textContent || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          copyBtn.textContent = "Copied";
          setTimeout(() => { copyBtn.textContent = "Copy"; }, 1800);
        }).catch(() => {});
      }
    });
  }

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
