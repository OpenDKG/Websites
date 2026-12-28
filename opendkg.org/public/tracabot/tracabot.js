(function () {
  "use strict";

  var FALLBACK_VERSION = "2.3.0";
  var COPY_RESET_MS = 2000;
  var SOURCES = {
    manifest: "tracabot.opendkg.org manifest",
    receipts: "tracabot.opendkg.org RepNet receipts",
    advisories: "guard.opendkg.org advisories"
  };

  function legacyCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.setAttribute("aria-hidden", "true");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.focus();
    area.select();
    var copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (_) {
      copied = false;
    }
    document.body.removeChild(area);
    if (!copied) throw new Error("copy command rejected");
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (_) {
        // Clipboard permission or insecure context: fall back to execCommand.
      }
    }
    legacyCopy(text);
  }

  function initCopyButtons() {
    var buttons = document.querySelectorAll("[data-copy-target]");
    buttons.forEach(function (btn) {
      var defaultLabel = btn.textContent || "Copy";
      var timer = null;

      function flash(label) {
        btn.textContent = label;
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () {
          btn.textContent = defaultLabel;
          timer = null;
        }, COPY_RESET_MS);
      }

      btn.addEventListener("click", function () {
        var targetId = btn.getAttribute("data-copy-target");
        var el = targetId ? document.getElementById(targetId) : null;
        var text = el ? el.textContent || "" : "";
        if (!text.trim()) return;
        copyText(text.trim()).then(function () {
          flash("Copied");
        }).catch(function () {
          flash("Copy failed");
        });
      });
    });
  }

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el && value !== undefined && value !== null && String(value).trim() !== "") {
      el.textContent = String(value);
    }
  }

  function setStatus(id, text, state) {
    var el = document.getElementById(id);
    if (!el) return;
    if (text !== undefined && text !== null && String(text).trim() !== "") {
      el.textContent = String(text);
    }
    if (state) el.setAttribute("data-state", state);
  }

  async function fetchJson(url) {
    var response;
    try {
      response = await fetch(url, { mode: "cors", cache: "no-store" });
    } catch (_) {
      return { ok: false, reason: "network error" };
    }
    if (!response.ok) {
      return { ok: false, reason: "HTTP " + response.status };
    }
    try {
      var data = await response.json();
      return { ok: true, data: data };
    } catch (_) {
      return { ok: false, reason: "invalid JSON" };
    }
  }

  function reasonFor(result, fallback) {
    return result.ok ? fallback : result.reason;
  }

  async function hydrateLiveTelemetry() {
    var statusEl = document.getElementById("tb-live-status");
    var targetIds = [
      "tb-kpi-version",
      "tb-telemetry-manifest",
      "tb-telemetry-receipts",
      "tb-telemetry-advisories",
      "tb-audit-party",
      "tb-audit-policy-hash",
      "tb-audit-digest"
    ];
    var hasTarget = targetIds.some(function (id) {
      return Boolean(document.getElementById(id));
    });
    if (!statusEl && !hasTarget) return;

    var results = await Promise.all([
      fetchJson("https://tracabot.opendkg.org/.well-known/tracabot-agent.json"),
      fetchJson("https://tracabot.opendkg.org/api/public/repnet/receipts"),
      fetchJson("https://guard.opendkg.org/v1/tracabot/advisories")
    ]);
    var manifestResult = results[0];
    var receiptsResult = results[1];
    var advisoriesResult = results[2];

    // Source 1: agent manifest on tracabot.opendkg.org.
    var manifestOk = false;
    var manifestReason = reasonFor(manifestResult, "missing agent manifest");
    if (manifestResult.ok && manifestResult.data && manifestResult.data.agent) {
      var agent = manifestResult.data.agent;
      manifestOk = true;
      manifestReason = "";
      var version = agent.version || FALLBACK_VERSION;
      setText("tb-kpi-version", "v" + version);
      setStatus("tb-telemetry-manifest", "Live: v" + version, "live");
      if (agent.repnetPartyId) {
        setText("tb-audit-party", agent.repnetPartyId);
      } else {
        setText("tb-audit-party", "Not published in live manifest");
      }
      if (agent.policyHash) {
        setText("tb-audit-policy-hash", agent.policyHash);
      } else {
        setText("tb-audit-policy-hash", "Not published in live manifest");
      }
    } else {
      setStatus("tb-telemetry-manifest", "Unavailable: " + manifestReason, "unavailable");
      setText("tb-audit-party", "Unavailable (" + manifestReason + ")");
      setText("tb-audit-policy-hash", "Unavailable (" + manifestReason + ")");
    }

    // Source 2: RepNet SLA receipts on tracabot.opendkg.org.
    var receiptsOk = false;
    var receiptsReason = reasonFor(receiptsResult, "no receipt bundle");
    var latest = receiptsResult.ok && receiptsResult.data ? receiptsResult.data.latest : null;
    if (receiptsResult.ok && latest && latest.deliverable) {
      var bans = Number(latest.deliverable.confirmedBans || 0);
      var overturns = Number(latest.deliverable.adminOverturns || 0);
      receiptsOk = true;
      receiptsReason = "";
      setStatus(
        "tb-telemetry-receipts",
        "Live: " + bans.toLocaleString("en-US") + " bans / " + overturns.toLocaleString("en-US") + " overturns",
        "live"
      );
      if (latest.deliveryClaimDigest) {
        setText("tb-audit-digest", latest.deliveryClaimDigest);
      } else {
        setText("tb-audit-digest", "Not published in latest receipt");
      }
    } else {
      setStatus("tb-telemetry-receipts", "Unavailable: " + receiptsReason, "unavailable");
      setText("tb-audit-digest", "Unavailable (" + receiptsReason + ")");
    }

    // Source 3: sanitized advisories on guard.opendkg.org.
    var advisoriesOk = false;
    var advisoriesReason = reasonFor(advisoriesResult, "unexpected payload");
    var adv = advisoriesResult.ok ? advisoriesResult.data : null;
    if (adv && typeof adv === "object") {
      var total = Number(adv.total_detected || adv.count || 0);
      advisoriesOk = true;
      advisoriesReason = "";
      setStatus(
        "tb-telemetry-advisories",
        "Live: " + total.toLocaleString("en-US") + " advisories",
        "live"
      );
    } else {
      setStatus("tb-telemetry-advisories", "Unavailable: " + advisoriesReason, "unavailable");
    }

    // Truthful per-source summary: never claim a failing host verified.
    if (statusEl) {
      var checks = [
        { ok: manifestOk, name: SOURCES.manifest, reason: manifestReason },
        { ok: receiptsOk, name: SOURCES.receipts, reason: receiptsReason },
        { ok: advisoriesOk, name: SOURCES.advisories, reason: advisoriesReason }
      ];
      var live = checks.filter(function (c) { return c.ok; });
      var down = checks.filter(function (c) { return !c.ok; });
      if (!down.length) {
        statusEl.textContent = "Live telemetry verified: tracabot.opendkg.org manifest, tracabot.opendkg.org RepNet receipts, and guard.opendkg.org advisories all responded.";
        statusEl.setAttribute("data-state", "live");
      } else if (live.length) {
        statusEl.textContent = "Degraded telemetry: " + live.map(function (c) {
          return c.name;
        }).join(", ") + " live; " + down.map(function (c) {
          return c.name + " unavailable (" + c.reason + ")";
        }).join(", ") + ".";
        statusEl.setAttribute("data-state", "degraded");
      } else {
        statusEl.textContent = "Live telemetry unavailable: " + down.map(function (c) {
          return c.name + " (" + c.reason + ")";
        }).join(", ") + ". Showing documented v" + FALLBACK_VERSION + " defaults.";
        statusEl.setAttribute("data-state", "unavailable");
      }
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initCopyButtons();
    hydrateLiveTelemetry();
  });
})();
