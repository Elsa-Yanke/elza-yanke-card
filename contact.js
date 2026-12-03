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
  const status = form.querySelector('[data-form-status]');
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

  function showStatus(kind, message) {
    status.textContent = message;
    status.setAttribute('role', kind);
  }

  for (const [field, input] of Object.entries(fields)) {
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') validate();
    });
  }

  // After a language switch: show visible field errors in the new language
  form.addEventListener('languagechange', () => {
    if (form.querySelector('[aria-invalid="true"]')) validate();
    if (status.textContent) showStatus('status', '');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (status.textContent) showStatus('status', '');
    const problems = validate();
    if (problems.length > 0) {
      summary.hidden = false;
      summary.setAttribute('role', 'alert');
      summary.focus();
      fields[problems[0]].focus();
      return;
    }
    summary.hidden = true;

    if (honeypot && honeypot.value !== '') return; // bot trap: silently stop
    if (site.contactForm.endpoint.includes('FORM_ID_TO_BE_SET')) {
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

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const response = await fetch(site.contactForm.endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      clearTimeout(timer);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      showStatus('status', texts().success);
      form.reset();
    } catch {
      showStatus('alert', texts().failure);
    } finally {
      submit.disabled = false;
      submitLabel.textContent = texts().submit;
    }
  });
}
