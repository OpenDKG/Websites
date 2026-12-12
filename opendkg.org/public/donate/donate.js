const address = document.querySelector("#eth-address");
const button = document.querySelector("#copy-address");
const status = document.querySelector("#copy-status");

if (button && address && status) {
  button.hidden = false;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(address.value);
      status.textContent = "Address copied.";
    } catch {
      address.focus();
      address.select();
      status.textContent = "Address selected. Copy it with your keyboard or device menu.";
    }
  });
}

const stripeConsent = document.querySelector("#stripe-consent");
const stripeButtons = document.querySelectorAll(".stripe-pay-btn");
const stripeStatus = document.querySelector("#stripe-status");
const recurringChoices = document.querySelectorAll(".stripe-tier-choice");
const recurringCta = document.querySelector("#stripe-recurring-cta");
const oneTimeToggle = document.querySelector("#stripe-onetime-toggle");
const oneTimePanel = document.querySelector("#stripe-onetime-panel");

if (recurringChoices.length > 0 && recurringCta) {
  recurringChoices.forEach((choice) => {
    choice.addEventListener("click", () => {
      recurringChoices.forEach((c) => {
        c.classList.remove("is-selected");
        c.setAttribute("aria-pressed", "false");
      });
      choice.classList.add("is-selected");
      choice.setAttribute("aria-pressed", "true");
      const url = choice.getAttribute("data-stripe-url") || "";
      const label = choice.getAttribute("data-label") || "$10/mo";
      recurringCta.setAttribute("data-stripe-url", url);
      recurringCta.textContent = `Support ${label} via Stripe ↗`;
    });
  });
}

if (oneTimeToggle && oneTimePanel) {
  oneTimeToggle.addEventListener("click", () => {
    const opening = oneTimePanel.hidden;
    oneTimePanel.hidden = !opening;
    oneTimeToggle.setAttribute("aria-expanded", opening ? "true" : "false");
    oneTimeToggle.textContent = opening
      ? "Hide one-time payment options ▴"
      : "Or give a one-time payment ▾";
  });
}

if (stripeConsent && stripeButtons.length > 0) {
  const syncStripe = () => {
    const ok = stripeConsent.checked;
    stripeButtons.forEach((btn) => {
      btn.disabled = !ok;
    });
    if (stripeStatus) {
      stripeStatus.textContent = ok
        ? "Ready — click the button above to open secure Stripe Checkout in a new tab (USD)."
        : "Check the consent box above to unlock Stripe Checkout.";
    }
  };

  stripeConsent.addEventListener("change", syncStripe);
  stripeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!stripeConsent.checked) return;
      const url = (btn.getAttribute("data-stripe-url") || "").trim();
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    });
  });
  syncStripe();
}
