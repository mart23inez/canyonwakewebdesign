export async function sendRequest(form, fetcher = fetch, signal) {
  const fields = new FormData(form);
  if (fields.has('botcheck')) return false;
  const response = await fetcher(form.getAttribute('action'), {
    method: 'POST',
    body: fields,
    headers: {'Accept':'application/json'},
    signal
  });
  const result = await response.json();
  return response.ok && result?.success === true;
}
const form = typeof document === 'undefined' ? null : document.querySelector('[data-live-contact]');
if (form) {
  const submit = form.querySelector('button[type=submit]');
  const status = form.querySelector('[role=status]');
  let sending = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || !form.reportValidity()) return;
    sending = true;
    submit.disabled = true;
    status.textContent = 'Sending your request…';
    try {
      if (!await sendRequest(form, fetch, AbortSignal.timeout(15000))) throw Error('Request not accepted');
      form.reset();
      status.textContent = 'Request sent. Thanks for reaching out!';
    } catch {
      status.textContent = 'I couldn’t confirm delivery. Your details are still here. You can try again or email hello@canyonwakewebdesign.com directly.';
    } finally {
      submit.disabled = false;
      sending = false;
    }
  });
  form.querySelector('[data-form-ready]').hidden = false;
  form.querySelector('[data-form-fallback]').hidden = true;
  submit.disabled = false;
}
