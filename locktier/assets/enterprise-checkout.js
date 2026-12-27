// SPDX-License-Identifier: GPL-3.0-or-later
(() => {
  "use strict";

  const CHECKOUT_ENDPOINT = "https://license.opendkg.org/checkout";
  const PLANS = {
    pro: {
      name: "LockTier Pro",
      monthlyUsd: 8,
      annualUsd: 80,
      fixedSeats: 1,
      subtitle: "1 human seat · unlimited local AI · 1,000 cloud checks/hr · 2-Way PII DLP & Vault",
    },
    team: {
      name: "LockTier Team",
      monthlyUsd: 15,
      annualUsd: 150,
      fixedSeats: null,
      subtitle: "Per human seat · unlimited local AI agents & MCP servers · DLP, SIEM & Fleet",
    },
  };

  function init() {
    const root = document.getElementById("lt-checkout-configurator");
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const banner = document.getElementById("lt-checkout-banner");
    const checkoutState = params.get("checkout");
    if (banner && (checkoutState === "success" || checkoutState === "cancelled")) {
      banner.hidden = false;
      if (checkoutState === "success") {
        banner.classList.add("is-success");
        banner.innerHTML =
          "<strong>Payment received!</strong> Your signed offline license key is on its way to your checkout email from <code>licenses@auth.opendkg.org</code> (usually under 60 seconds). Paste it into <strong>LockTier → License &amp; Fleet → Activate License</strong>. Need help? <a href=\"mailto:corporate@m3vc.org\">corporate@m3vc.org</a>.";
      } else {
        banner.classList.add("is-cancelled");
        banner.innerHTML =
          "Checkout was cancelled — no card was charged. Adjust your seats or billing period below whenever you are ready.";
      }
    }

    const state = {
      plan: params.get("plan") === "pro" ? "pro" : "team",
      billing:
        params.get("billing") === "annual" || params.get("billing") === "prepaid"
          ? params.get("billing")
          : "monthly",
      seats: clampInt(params.get("seats"), 1, 500, params.get("plan") === "pro" ? 1 : 5),
      months: clampInt(params.get("months"), 1, 24, 6),
    };
    if (state.plan === "pro") state.seats = 1;

    const planBtns = root.querySelectorAll("[data-cfg-plan]");
    const billingBtns = root.querySelectorAll("[data-cfg-billing]");
    const seatRow = document.getElementById("cfg-seats-row");
    const seatInput = document.getElementById("cfg-seats-input");
    const seatDec = document.getElementById("cfg-seats-dec");
    const seatInc = document.getElementById("cfg-seats-inc");
    const seatPresets = root.querySelectorAll("[data-seat-preset]");
    const monthsRow = document.getElementById("cfg-months-row");
    const monthsInput = document.getElementById("cfg-months-input");
    const monthsDec = document.getElementById("cfg-months-dec");
    const monthsInc = document.getElementById("cfg-months-inc");
    const monthPresets = root.querySelectorAll("[data-month-preset]");
    const orgInput = document.getElementById("cfg-org-input");

    const sumPlan = document.getElementById("cfg-summary-plan");
    const sumDetail = document.getElementById("cfg-summary-detail");
    const sumTotal = document.getElementById("cfg-summary-total");
    const sumPeriod = document.getElementById("cfg-summary-period");
    const sumNote = document.getElementById("cfg-summary-note");
    const errEl = document.getElementById("cfg-error");
    const termsCheckbox = document.getElementById("cfg-terms-checkbox");
    const submitBtn = document.getElementById("cfg-submit-btn");

    function clampInt(val, min, max, fallback) {
      const n = Number.parseInt(String(val ?? ""), 10);
      if (!Number.isFinite(n)) return fallback;
      return Math.min(Math.max(n, min), max);
    }

    function calculate() {
      const spec = PLANS[state.plan];
      const seats = spec.fixedSeats ?? clampInt(state.seats, 1, 500, 1);
      if (state.billing === "monthly") {
        return {
          seats,
          months: 1,
          totalUsd: spec.monthlyUsd * seats,
          periodLabel: "/ month (auto-renews · cancel anytime)",
          detail: `${spec.name} · ${seats} ${seats === 1 ? "human seat" : "human seats"} · $${spec.monthlyUsd}/seat/mo`,
          note:
            seats > 1
              ? `Delivers 1 signed offline license key valid for all ${seats} workstations (unlimited local AI agents). Auto-renews monthly with a fresh key emailed each cycle.`
              : "Delivers 1 signed offline license key emailed instantly after Stripe checkout. Cancel anytime from your Stripe receipt.",
        };
      }
      if (state.billing === "annual") {
        const regular = spec.monthlyUsd * 12 * seats;
        const totalUsd = spec.annualUsd * seats;
        const saved = regular - totalUsd;
        return {
          seats,
          months: 12,
          totalUsd,
          periodLabel: `/ year (save $${saved} — 2 months free)`,
          detail: `${spec.name} · ${seats} ${seats === 1 ? "human seat" : "human seats"} · $${spec.annualUsd}/seat/yr`,
          note: `Delivers 1 signed offline license key valid for 1 full year across ${seats} ${seats === 1 ? "workstation" : "workstations"} (unlimited local AI agents).`,
        };
      }
      const months = clampInt(state.months, 1, 24, 6);
      const fullYears = Math.floor(months / 12);
      const remMonths = months % 12;
      const perSeat = fullYears * spec.annualUsd + remMonths * spec.monthlyUsd;
      const totalUsd = perSeat * seats;
      const regular = spec.monthlyUsd * months * seats;
      const saved = regular - totalUsd;
      return {
        seats,
        months,
        totalUsd,
        periodLabel:
          saved > 0
            ? `one-time for ${months} ${months === 1 ? "month" : "months"} (save $${saved}, no auto-renewal)`
            : `one-time for ${months} ${months === 1 ? "month" : "months"} (no auto-renewal)`,
        detail: `${spec.name} · ${seats} ${seats === 1 ? "human seat" : "human seats"} × ${months} ${months === 1 ? "month" : "months"} prepaid`,
        note: `One-time payment — zero recurring charges. Delivers 1 signed offline license key valid for ${months} ${months === 1 ? "month" : "months"} across ${seats} ${seats === 1 ? "workstation" : "workstations"}.`,
      };
    }

    function render() {
      planBtns.forEach((btn) => {
        const active = btn.getAttribute("data-cfg-plan") === state.plan;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      billingBtns.forEach((btn) => {
        const active = btn.getAttribute("data-cfg-billing") === state.billing;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });

      const isPro = state.plan === "pro";
      if (seatRow) seatRow.classList.toggle("is-locked", isPro);
      if (seatInput) {
        seatInput.value = String(isPro ? 1 : state.seats);
        seatInput.disabled = isPro;
      }
      if (seatDec) seatDec.disabled = isPro || state.seats <= 1;
      if (seatInc) seatInc.disabled = isPro || state.seats >= 500;
      seatPresets.forEach((p) => {
        p.disabled = isPro;
        const val = Number.parseInt(p.getAttribute("data-seat-preset") || "0", 10);
        p.classList.toggle("is-active", !isPro && state.seats === val);
      });

      const isPrepaid = state.billing === "prepaid";
      if (monthsRow) monthsRow.hidden = !isPrepaid;
      if (monthsInput) monthsInput.value = String(state.months);
      if (monthsDec) monthsDec.disabled = state.months <= 1;
      if (monthsInc) monthsInc.disabled = state.months >= 24;
      monthPresets.forEach((p) => {
        const val = Number.parseInt(p.getAttribute("data-month-preset") || "0", 10);
        p.classList.toggle("is-active", state.months === val);
      });

      const q = calculate();
      if (sumPlan) sumPlan.textContent = PLANS[state.plan].name;
      if (sumDetail) sumDetail.textContent = q.detail;
      if (sumTotal) sumTotal.textContent = `$${q.totalUsd.toLocaleString("en-US")} USD`;
      if (sumPeriod) sumPeriod.textContent = q.periodLabel;
      if (sumNote) {
        sumNote.textContent = "";
        sumNote.append(
          document.createTextNode(q.note + " Emailed automatically from "),
        );
        const addr = document.createElement("code");
        addr.textContent = "licenses@auth.opendkg.org";
        sumNote.append(addr, document.createTextNode("."));
      }
    }

    planBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = btn.getAttribute("data-cfg-plan");
        if (next === "pro" || next === "team") {
          state.plan = next;
          if (next === "pro") {
            state.seats = 1;
          } else if (state.seats < 1) {
            state.seats = 5;
          }
          render();
        }
      });
    });

    billingBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = btn.getAttribute("data-cfg-billing");
        if (next === "monthly" || next === "annual" || next === "prepaid") {
          state.billing = next;
          render();
        }
      });
    });

    if (seatDec) {
      seatDec.addEventListener("click", () => {
        state.seats = clampInt(state.seats - 1, 1, 500, 1);
        render();
      });
    }
    if (seatInc) {
      seatInc.addEventListener("click", () => {
        state.seats = clampInt(state.seats + 1, 1, 500, 1);
        render();
      });
    }
    if (seatInput) {
      seatInput.addEventListener("input", () => {
        state.seats = clampInt(seatInput.value, 1, 500, 1);
        render();
      });
    }
    seatPresets.forEach((p) => {
      p.addEventListener("click", () => {
        state.plan = "team";
        state.seats = clampInt(p.getAttribute("data-seat-preset"), 1, 500, 5);
        render();
      });
    });

    if (monthsDec) {
      monthsDec.addEventListener("click", () => {
        state.months = clampInt(state.months - 1, 1, 24, 6);
        render();
      });
    }
    if (monthsInc) {
      monthsInc.addEventListener("click", () => {
        state.months = clampInt(state.months + 1, 1, 24, 6);
        render();
      });
    }
    if (monthsInput) {
      monthsInput.addEventListener("input", () => {
        state.months = clampInt(monthsInput.value, 1, 24, 6);
        render();
      });
    }
    monthPresets.forEach((p) => {
      p.addEventListener("click", () => {
        state.months = clampInt(p.getAttribute("data-month-preset"), 1, 24, 6);
        render();
      });
    });

    // Plan card shortcuts scroll smoothly to the configurator with plan pre-selected
    document.querySelectorAll("[data-select-plan]").forEach((trigger) => {
      trigger.addEventListener("click", (e) => {
        const plan = trigger.getAttribute("data-select-plan");
        if (plan === "pro" || plan === "team") {
          e.preventDefault();
          state.plan = plan;
          if (plan === "pro") {
            state.seats = 1;
          } else if (state.seats <= 1) {
            state.seats = 5;
          }
          render();
          root.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    });

    if (termsCheckbox) {
      termsCheckbox.addEventListener("change", () => {
        if (termsCheckbox.checked && errEl) {
          errEl.hidden = true;
          errEl.textContent = "";
        }
      });
    }

    if (submitBtn) {
      submitBtn.addEventListener("click", async () => {
        if (errEl) {
          errEl.hidden = true;
          errEl.textContent = "";
        }
        if (termsCheckbox && !termsCheckbox.checked) {
          if (errEl) {
            errEl.hidden = false;
            errEl.textContent =
              "Please review and accept the Terms of Service & Commercial EULA and Privacy Policy before continuing to checkout.";
          }
          termsCheckbox.focus();
          return;
        }
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = "Creating secure Stripe Checkout…";
        try {
          const res = await fetch(CHECKOUT_ENDPOINT, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              plan: state.plan,
              billing: state.billing,
              seats: state.plan === "pro" ? 1 : state.seats,
              months: state.billing === "prepaid" ? state.months : undefined,
              org: orgInput ? orgInput.value.trim() : "",
              termsAccepted: true,
              termsVersion: "2026-12-27",
            }),
          });
          const data = await res.json();
          if (!res.ok || !data || typeof data.url !== "string") {
            throw new Error(data?.error || "Could not start Stripe Checkout. Please try again.");
          }
          window.location.href = data.url;
        } catch (err) {
          if (errEl) {
            errEl.hidden = false;
            errEl.textContent =
              err instanceof Error
                ? err.message
                : "Could not reach Stripe Checkout. Please try again or email corporate@m3vc.org.";
          }
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
        }
      });
    }

    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
