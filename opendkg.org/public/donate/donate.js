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

if (stripeConsent && stripeButtons.length > 0) {
  const syncStripe = () => {
    const ok = stripeConsent.checked;
    stripeButtons.forEach((btn) => {
      btn.disabled = !ok;
    });
    if (stripeStatus) {
      stripeStatus.textContent = ok
        ? "Select an amount above to open secure Stripe Checkout in a new tab (USD)."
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
