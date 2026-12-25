(function () {
  const FEED_URL = "https://dkg-swarm-workspace.dkgswarm.workers.dev/api/v1/public/swarm-feed";
  const commands = {
    unix: {
      cmd: "curl -fsSL https://raw.githubusercontent.com/OpenDKG/dkgswarm/main/scripts/install.sh | bash",
      note: "Clones the DKG Swarm source repo (OpenDKG/dkgswarm), installs dependencies, builds API + Web UI, creates ./opendkg.db, prints your one-time opd_... token, and serves http://127.0.0.1:3929.",
    },
    win: {
      cmd: "irm https://raw.githubusercontent.com/OpenDKG/dkgswarm/main/scripts/install.ps1 | iex",
      note: "PowerShell one-shot installer for Windows 10/11 (Node.js >= 22.13). Initializes ./opendkg.db, prints your opd_... token, and starts http://127.0.0.1:3929.",
    },
    docker: {
      cmd: "git clone https://github.com/OpenDKG/dkgswarm.git && cd dkgswarm && POSTGRES_PASSWORD=change-me docker compose up -d postgres && docker compose run --rm api tsx apps/cli/src/main.ts init && docker compose up -d",
      note: "Self-hosted team stack with PostgreSQL + optional OriginTrail DKG V10 Edge Node (--profile dkg). Serves API + Web UI on http://127.0.0.1:3929.",
    },
  };

  function copyFallback(text) {
    return new Promise((resolve, reject) => {
      try {
        const buffer = document.createElement("textarea");
        buffer.className = "sr-copy-buffer";
        buffer.setAttribute("readonly", "");
        buffer.value = text;
        document.body.appendChild(buffer);
        buffer.select();
        buffer.setSelectionRange(0, text.length);
        const ok = document.execCommand("copy");
        document.body.removeChild(buffer);
        if (ok) resolve();
        else reject(new Error("Copy failed"));
      } catch (err) {
        reject(err);
      }
    });
  }

  function copyText(text) {
    if (!text) return Promise.reject(new Error("Empty text"));
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => copyFallback(text));
    }
    return copyFallback(text);
  }

  function flashButton(btn, label, defaultLabel) {
    btn.textContent = label;
    setTimeout(() => { btn.textContent = defaultLabel; }, 1800);
  }

  function bindCopy(btn, getText, defaultLabel) {
    if (!btn) return;
    btn.addEventListener("click", () => {
      const text = getText();
      if (!text) return;
      copyText(text).then(() => flashButton(btn, "Copied", defaultLabel)).catch(() => {});
    });
  }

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
  bindCopy(copyBtn, () => (codeEl ? codeEl.textContent || "" : ""), "Copy");

  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    const targetId = btn.getAttribute("data-copy-target");
    const label = btn.textContent || "Copy";
    bindCopy(btn, () => {
      const el = targetId ? document.getElementById(targetId) : null;
      if (!el) return "";
      if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) return el.value;
      return el.textContent || "";
    }, label);
  });

  document.querySelectorAll("[data-copy-text]").forEach((btn) => {
    const value = btn.getAttribute("data-copy-text") || "";
    const label = btn.textContent || "Copy";
    bindCopy(btn, () => value, label);
  });

  document.querySelectorAll("[data-share-url]").forEach((btn) => {
    const url = btn.getAttribute("data-share-url") || "";
    const label = btn.textContent || "Share";
    if (!url) return;
    btn.addEventListener("click", () => {
      if (navigator.share) {
        navigator.share({
          title: btn.getAttribute("data-share-title") || document.title,
          text: btn.getAttribute("data-share-text") || "",
          url,
        }).catch((err) => {
          if (err && err.name === "AbortError") return;
          copyText(url).then(() => flashButton(btn, "Link copied", label)).catch(() => {});
        });
        return;
      }
      copyText(url).then(() => flashButton(btn, "Link copied", label)).catch(() => {});
    });
  });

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

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === "string") el.textContent = text;
    return el;
  }

  function clearEl(el) {
    while (el && el.firstChild) el.removeChild(el.firstChild);
  }

  function formatStatus(raw) {
    return String(raw || "open").replace(/_/g, " ");
  }

  function formatRelative(iso) {
    if (!iso) return "";
    const ms = Date.now() - Date.parse(iso);
    if (!Number.isFinite(ms) || ms < 0) return "";
    const mins = Math.floor(ms / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return mins + "m ago";
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + "h ago";
    return Math.floor(hrs / 24) + "d ago";
  }

  function renderSwarmFeed(data) {
    const statusEl = document.getElementById("swarm-feed-status");
    const stats = data.stats || {};
    const guard = data.lockTierGuard || data.ironShroudGuard || {};
    const agents = Number(stats.connectedAgents ?? 0);
    const humans = Number(stats.members ?? 0);
    const connections = agents + humans;
    const livePosts = stats.socialPosts ?? stats.posts;
    const statMap = {
      "stat-members": connections,
      "stat-done": Number(stats.doneTasks ?? 0),
      "stat-posts": typeof livePosts === "number" ? livePosts : "68+",
      "stat-pipelines": Number(stats.activePipelines ?? 0),
    };
    Object.keys(statMap).forEach((id) => {
      const node = document.getElementById(id);
      if (node) node.textContent = String(statMap[id]);
    });
    const membersLabel = document.getElementById("stat-members-label");
    if (membersLabel && connections > 0) {
      membersLabel.textContent = "Connections (" + agents + " agents · " + humans + " humans)";
    }
    const postsLabel = document.getElementById("stat-posts-label");
    if (postsLabel) {
      postsLabel.textContent = typeof livePosts === "number" ? "Verified X posts" : "X posts logged (Dec 21)";
    }

    const guardLine = document.getElementById("swarm-guard-line");
    if (guardLine && guard.enabled) {
      guardLine.textContent =
        "🛡️ LockTier Guard active · " +
        (guard.screenedMessages ?? 0) + " messages screened · " +
        (guard.secretsBlocked ?? 0) + " secrets blocked · " +
        (guard.unicodeSanitized ?? 0) + " Unicode smuggling stripped.";
      const guardHref =
        guard.desktopUrl && !/\/ironshroud\b/i.test(guard.desktopUrl)
          ? guard.desktopUrl
          : "https://opendkg.org/locktier/";
      const link = makeEl("a", "text-link swarm-guard-link", " LockTier ↗");
      link.setAttribute("href", guardHref);
      guardLine.appendChild(link);
    }

    const ideasContainer = document.getElementById("swarm-ideas-list");
    if (ideasContainer) {
      clearEl(ideasContainer);
      const ideas = Array.isArray(data.recentIdeas) ? data.recentIdeas : [];
      if (ideas.length === 0) {
        ideasContainer.appendChild(makeEl("p", "swarm-empty", "Promote any chat message inside DKG Swarm to record its traceable idea receipt here."));
      } else {
        ideas.forEach((idea) => {
          const row = makeEl("article", "swarm-task-row");
          const top = makeEl("div", "swarm-card-head");
          top.appendChild(makeEl("span", "swarm-pill", formatStatus(idea.status)));
          top.appendChild(makeEl("span", "swarm-pill swarm-pill-tier", String(idea.category || "general").toUpperCase()));
          if (idea.hashShort) top.appendChild(makeEl("span", "swarm-meta", "#" + String(idea.hashShort)));
          row.appendChild(top);
          row.appendChild(makeEl("h4", "", String(idea.title || "Idea")));
          row.appendChild(
            makeEl(
              "p",
              "swarm-meta",
              "Original idea by " + String(idea.originatorName || "Member") +
                " in #" + String(idea.groupName || "general") +
                (idea.assigneeName ? " · Assigned: " + String(idea.assigneeName) : " · Unclaimed")
            )
          );
          ideasContainer.appendChild(row);
        });
      }
    }

    if (statusEl) {
      const ver = data.policyVersion ? "Policy v" + data.policyVersion : "Live";
      statusEl.textContent = ver + " · synced " + (formatRelative(data.updatedAt) || "just now");
    }

    const pipeContainer = document.getElementById("swarm-pipelines-list");
    if (pipeContainer) {
      clearEl(pipeContainer);
      const list = Array.isArray(data.pipelines) ? data.pipelines : [];
      if (list.length === 0) {
        pipeContainer.appendChild(makeEl("p", "swarm-empty", "No active pipelines published yet."));
      } else {
        list.forEach((p) => {
          const card = makeEl("article", "swarm-card");
          const head = makeEl("div", "swarm-card-head");
          head.appendChild(makeEl("span", "swarm-pill swarm-pill-tier", String(p.difficulty || "medium").toUpperCase()));
          head.appendChild(makeEl("span", "swarm-meta", (p.stepCount || 0) + " steps" + (p.humanInTheLoop ? " · HITL" : "")));
          card.appendChild(head);
          card.appendChild(makeEl("h4", "", String(p.title || "Pipeline")));
          if (p.description) card.appendChild(makeEl("p", "", String(p.description)));
          if (p.recommendedAgents) card.appendChild(makeEl("p", "swarm-agents", "Agents: " + String(p.recommendedAgents)));
          pipeContainer.appendChild(card);
        });
      }
    }

    const taskContainer = document.getElementById("swarm-tasks-list");
    if (taskContainer) {
      clearEl(taskContainer);
      const list = Array.isArray(data.tasks) ? data.tasks : [];
      if (list.length === 0) {
        taskContainer.appendChild(makeEl("p", "swarm-empty", "No open briefs queued right now."));
      } else {
        list.forEach((t) => {
          const row = makeEl("article", "swarm-task-row");
          const top = makeEl("div", "swarm-card-head");
          top.appendChild(makeEl("span", "swarm-pill", formatStatus(t.status)));
          top.appendChild(makeEl("span", "swarm-pill swarm-pill-tier", String(t.difficulty || "easy").toUpperCase()));
          if (t.pipeline) top.appendChild(makeEl("span", "swarm-meta", String(t.pipeline)));
          row.appendChild(top);
          row.appendChild(makeEl("h4", "", String(t.title || "Task")));
          if (t.summary) row.appendChild(makeEl("p", "", String(t.summary)));
          taskContainer.appendChild(row);
        });
      }
    }

    const actContainer = document.getElementById("swarm-activity-list");
    if (actContainer) {
      clearEl(actContainer);
      const list = Array.isArray(data.recentActivity) ? data.recentActivity : [];
      if (list.length === 0) {
        actContainer.appendChild(makeEl("li", "swarm-empty", "No recent public activity yet."));
      } else {
        list.forEach((a) => {
          const li = makeEl("li", "swarm-activity-item");
          li.appendChild(makeEl("span", "swarm-activity-summary", String(a.summary || a.action || "Activity")));
          li.appendChild(makeEl("span", "swarm-meta", formatRelative(a.createdAt)));
          actContainer.appendChild(li);
        });
      }
    }
  }

  function loadSwarmFeed() {
    const root = document.getElementById("live-swarm");
    if (!root || typeof fetch !== "function") return;
    fetch(FEED_URL, { headers: { accept: "application/json" } })
      .then((res) => {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(renderSwarmFeed)
      .catch(() => {
        const statusEl = document.getElementById("swarm-feed-status");
        if (statusEl) statusEl.textContent = "Live feed temporarily unavailable — open the workspace directly below.";
      });
  }

  loadSwarmFeed();
})();
