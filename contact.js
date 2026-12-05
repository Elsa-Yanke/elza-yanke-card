// Contact form: validation with limits from site.json, honeypot, sending with timeout.
// Call initContact() once per page load. getDict() returns the dictionary of the
// language that is active at the moment of the event, so the messages follow
// language switches without attaching new listeners (defect DEF-02: one click
// used to send one request per earlier language switch).
export function initContact(getDict, site) {
  const form = document.querySelector('[data-contact-form]');
  if (!form || form.dataset.ready === 'true') return;
  form.dataset.ready = 'true';

  const limits = site.contactForm.limits;
  const texts = () => getDict().contact.form;
  const fields = {
    name: form.querySelector('#name'),
    email: form.querySelector('#email'),
    message: form.querySelector('#message')
  };
  const errors = {
    name: form.querySelector('#name-error'),
    email: form.querySelector('#email-error'),
    message: form.querySelector('#message-error')
  };
  const summary = form.querySelector('[data-form-summary]');
  const statusOk = form.querySelector('[data-form-status]');
  const statusError = form.querySelector('[data-form-alert]');
  const submit = form.querySelector('button[type="submit"]');
  const honeypot = form.querySelector('[data-honeypot]');
  const submitLabel = submit?.querySelector('[data-submit-label]');

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function setError(field, message) {
    errors[field].textContent = message || '';
    const input = fields[field];
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      if (!input.dataset.describedBy) input.dataset.describedBy = input.getAttribute('aria-describedby') || '';
      const described = new Set(input.dataset.describedBy.split(' ').filter(Boolean));
      described.add(`${field}-error`);
      input.setAttribute('aria-describedby', [...described].join(' '));
    } else {
      input.removeAttribute('aria-invalid');
      const described = new Set((input.dataset.describedBy || '').split(' ').filter(Boolean));
      described.delete(`${field}-error`);
      if (described.size > 0) input.setAttribute('aria-describedby', [...described].join(' '));
      else input.removeAttribute('aria-describedby');
    }
  }

  function validate() {
    const problems = [];
    const name = fields.name.value.trim();
    if (name.length === 0) {
      setError('name', texts().errors.nameRequired);
      problems.push('name');
    } else if (name.length < limits.nameMin || name.length > limits.nameMax) {
      setError('name', texts().errors.nameLength);
      problems.push('name');
    } else {
      setError('name', '');
    }

    const email = fields.email.value.trim();
    if (!EMAIL_RE.test(email)) {
      setError('email', texts().errors.emailInvalid);
      problems.push('email');
    } else {
      setError('email', '');
    }

    const messageLength = fields.message.value.trim().length;
    if (messageLength < limits.messageMin || messageLength > limits.messageMax) {
      setError('message', texts().errors.messageLength);
      problems.push('message');
    } else {
      setError('message', '');
    }
    return problems;
  }

  // Two permanent live regions: role=status for success, role=alert for failure (R-7)
  function showStatus(kind, message) {
    statusOk.textContent = kind === 'status' ? message : '';
    statusError.textContent = kind === 'alert' ? message : '';
  }
  const clearStatus = () => showStatus('status', '');

  for (const [field, input] of Object.entries(fields)) {
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true' && validate().length === 0) summary.hidden = true;
    });
  }

  // After a language switch: show visible field errors in the new language
  form.addEventListener('languagechange', () => {
    if (form.querySelector('[aria-invalid="true"]')) validate();
    clearStatus();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearStatus();
    const problems = validate();
    if (problems.length > 0) {
      summary.hidden = false; // role=alert in the HTML announces it
      fields[problems[0]].focus();
      return;
    }
    summary.hidden = true;

    if (honeypot && honeypot.value !== '') return; // bot trap: silently stop
    if (!/^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/.test(site.contactForm.endpoint)) {
      showStatus('alert', texts().failure);
      return;
    }

    submit.disabled = true;
    submitLabel.textContent = texts().sending;

    const payload = {
      name: fields.name.value.trim(),
      email: fields.email.value.trim(),
      message: fields.message.value.trim()
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(site.contactForm.endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      showStatus('status', texts().success);
      form.reset();
    } catch {
      showStatus('alert', texts().failure);
    } finally {
      clearTimeout(timer); // also when fetch fails (R-16)
      submit.disabled = false;
      submitLabel.textContent = texts().submit;
    }
  });
}
