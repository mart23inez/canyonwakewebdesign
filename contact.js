/*
  Canyon Wake Web Design contact form handler.
  Sends form#mockup-form to Web3Forms and shows the result inline.
  Works with any frontend as long as the form keeps:
    - id="mockup-form"
    - a hidden input name="access_key"
    - an element with id="form-status" for messages
  Without JavaScript the form still posts to Web3Forms and shows their thank-you page.
*/
{
  const form = document.getElementById("mockup-form");
  const status = document.getElementById("form-status");
  if (form && status) {
    const button = form.querySelector('button[type="submit"]');
    const label = button ? button.textContent : "";

    const show = (text, kind) => {
      status.textContent = text;
      status.dataset.kind = kind;
      status.hidden = false;
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const data = new FormData(form);
      if (data.get("botcheck")) return;

      if (button) { button.disabled = true; button.textContent = "Sending..."; }
      show("Sending your request...", "pending");

      try {
        const response = await fetch(form.action, {
          method: "POST",
          headers: { "Accept": "application/json" },
          body: data
        });
        const result = await response.json().catch(() => ({}));
        if (response.ok && result.success) {
          form.reset();
          show("Got it. I'll reply within a day or two. If it's urgent, email hello@canyonwakewebdesign.com.", "ok");
        } else {
          show("That didn't go through" + (result.message ? " (" + result.message + ")" : "") + ". Please try again, or email hello@canyonwakewebdesign.com.", "error");
        }
      } catch (err) {
        show("Couldn't reach the server. Check your connection and try again, or email hello@canyonwakewebdesign.com.", "error");
      } finally {
        if (button) { button.disabled = false; button.textContent = label; }
      }
    });
  }
}
