(function () {
  "use strict";

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    document.body.removeChild(area);
  }

  function initCopyButtons() {
    var buttons = document.querySelectorAll("[data-copy-target]");
    buttons.forEach(function (btn) {
      var defaultLabel = btn.textContent || "Copy";
      var timer = null;
      btn.addEventListener("click", function () {
        var targetId = btn.getAttribute("data-copy-target");
        var el = targetId ? document.getElementById(targetId) : null;
        var text = el ? el.textContent || "" : "";
        if (!text.trim()) return;
        copyText(text.trim()).then(function () {
          btn.textContent = "Copied!";
          if (timer) clearTimeout(timer);
          timer = setTimeout(function () {
            btn.textContent = defaultLabel;
          }, 1800);
        }).catch(function () {
          btn.textContent = "Copy failed";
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

  async function hydrateLiveTelemetry() {
    var statusEl = document.getElementById("tb-live-status");
    try {
      var results = await Promise.allSettled([
        fetch("https://tracabot.opendkg.org/.well-known/tracabot-agent.json", { mode: "cors", cache: "no-store" }),
        fetch("https://tracabot.opendkg.org/api/public/repnet/receipts", { mode: "cors", cache: "no-store" }),
        fetch("https://guard.opendkg.org/v1/tracabot/advisories", { mode: "cors", cache: "no-store" })
      ]);

      var updated = false;

      if (results[0].status === "fulfilled" && results[0].value.ok) {
        var manifest = await results[0].value.json();
        if (manifest && manifest.agent) {
          setText("tb-kpi-version", "v" + (manifest.agent.version || "2.1.0"));
          if (manifest.agent.repnetPartyId) {
            setText("tb-kpi-party", manifest.agent.repnetPartyId.slice(0, 22) + "…");
            setText("tb-audit-party", manifest.agent.repnetPartyId);
          }
          if (manifest.agent.policyHash) {
            setText("tb-audit-policy-hash", manifest.agent.policyHash);
          }
          updated = true;
        }
      }

      if (results[1].status === "fulfilled" && results[1].value.ok) {
        var receipts = await results[1].value.json();
        var latest = receipts && receipts.latest;
        if (latest && latest.deliverable) {
          var bans = Number(latest.deliverable.confirmedBans || 0);
          var overturns = Number(latest.deliverable.adminOverturns || 0);
          setText("tb-kpi-sla", bans.toLocaleString("en-US") + " / " + overturns.toLocaleString("en-US"));
          setText("tb-kpi-digest", (latest.deliveryClaimDigest || "").slice(0, 22) + "…");
          setText("tb-audit-digest", latest.deliveryClaimDigest || "");
          updated = true;
        }
      }

      if (results[2].status === "fulfilled" && results[2].value.ok) {
        var adv = await results[2].value.json();
        var total = Number(adv.total_detected || adv.count || 0);
        if (total > 0) {
          setText("tb-kpi-advisories", total.toLocaleString("en-US"));
          updated = true;
        }
      }

      if (statusEl && updated) {
        statusEl.textContent = "Live telemetry verified from tracabot.opendkg.org & guard.opendkg.org (read-only, zero cookies).";
      }
    } catch (_) {
      // Keep clean static fallback figures on network errors.
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initCopyButtons();
    hydrateLiveTelemetry();
  });
})();
