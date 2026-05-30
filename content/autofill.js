function showToast(message, type = 'info') {
  const existing = document.querySelector('.wdaf-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `wdaf-toast wdaf-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('wdaf-toast-visible'));

  setTimeout(() => {
    toast.classList.remove('wdaf-toast-visible');
    setTimeout(() => toast.remove(), 250);
  }, 3000);
}

function hasExistingValue(element) {
  const tag = element.tagName.toLowerCase();
  const type = (element.type || '').toLowerCase();

  if (type === 'checkbox' || type === 'radio') {
    return element.checked;
  }

  if (tag === 'select') {
    const val = element.value;
    if (!val || val === 'null') return false;
    const selected = element.options[element.selectedIndex];
    if (selected && /select|choose|--/i.test(selected.text)) return false;
    return true;
  }

  return (element.value || '').trim().length > 0;
}

function dispatchFieldEvents(element) {
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
  element.dispatchEvent(new Event('blur', { bubbles: true }));
}

function setNativeValue(element, value) {
  const proto = element.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (setter) {
    setter.call(element, value);
  } else {
    element.value = value;
  }
}

function fillTextInput(element, value) {
  if (!value || hasExistingValue(element)) return false;

  element.focus();
  setNativeValue(element, value);
  dispatchFieldEvents(element);
  return true;
}

function fillSelect(element, value) {
  if (!value || hasExistingValue(element)) return false;

  const normalizedValue = FieldMapper.normalize(value);
  const options = Array.from(element.options);

  let match = options.find((opt) => FieldMapper.normalize(opt.text) === normalizedValue);
  if (!match) match = options.find((opt) => FieldMapper.normalize(opt.text).includes(normalizedValue));
  if (!match) match = options.find((opt) => normalizedValue.includes(FieldMapper.normalize(opt.text)));

  if (!match?.value) return false;

  element.value = match.value;
  dispatchFieldEvents(element);
  return true;
}

function fillRadioGroup(element, value) {
  if (!value || !element.name) return false;

  const radios = document.querySelectorAll(`input[type="radio"][name="${CSS.escape(element.name)}"]`);
  if (Array.from(radios).some((r) => r.checked)) return false;

  const normalizedValue = FieldMapper.normalize(value);

  for (const radio of radios) {
    const label = FieldMapper.collectFieldContext(radio);
    const radioVal = FieldMapper.normalize(radio.value);

    if (label.includes(normalizedValue) || radioVal.includes(normalizedValue) || normalizedValue.includes(radioVal)) {
      radio.click();
      dispatchFieldEvents(radio);
      return true;
    }
  }

  return false;
}

function fillCheckbox(element, value) {
  if (element.checked) return false;

  const shouldCheck = value === true || value === 'true' || value === 'yes' || value === '1';
  if (!shouldCheck) return false;

  element.click();
  dispatchFieldEvents(element);
  return true;
}

function fillElement(element, profile) {
  if (element.disabled || element.readOnly) return false;
  if (element.type === 'hidden' || element.type === 'file' || element.type === 'submit') return false;

  const match = FieldMapper.matchFieldToProfile(element, profile);
  if (!match) return false;

  const tag = element.tagName.toLowerCase();
  const type = (element.type || '').toLowerCase();

  if (tag === 'select') return fillSelect(element, match.value);
  if (type === 'radio') return fillRadioGroup(element, match.value);
  if (type === 'checkbox') return fillCheckbox(element, match.value);
  if (tag === 'textarea') return fillTextInput(element, match.value);
  if (['text', 'email', 'tel', 'url', '', 'search'].includes(type)) {
    return fillTextInput(element, match.value);
  }

  return false;
}

function getFillableElements() {
  const selector = [
    'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="file"])',
    'select',
    'textarea'
  ].join(', ');

  return Array.from(document.querySelectorAll(selector)).filter((el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

function autofillPage(profile) {
  let filled = 0;

  for (const el of getFillableElements()) {
    try {
      if (fillElement(el, profile)) filled++;
    } catch {
      // skip fields that throw on fill
    }
  }

  return filled;
}

const SUBMIT_PATTERNS = /\b(submit|apply now|complete application|send application|finish)\b/i;
const NEXT_PATTERNS = /\b(next|continue|save and continue|proceed)\b/i;

function isVisible(el) {
  if (!el || el.disabled) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function findActionButtons() {
  const candidates = Array.from(
    document.querySelectorAll('button, input[type="submit"], a[role="button"], [data-automation-id*="bottomBar"] button')
  ).filter(isVisible);

  const next = [];
  const submit = [];

  for (const btn of candidates) {
    const text = (btn.textContent || btn.value || btn.getAttribute('aria-label') || '').trim();
    if (!text) continue;

    if (SUBMIT_PATTERNS.test(text)) submit.push(btn);
    else if (NEXT_PATTERNS.test(text)) next.push(btn);
  }

  return { next, submit };
}

function waitForDomChange(timeoutMs = 4000) {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        observer.disconnect();
        resolve();
      }
    }, timeoutMs);

    const observer = new MutationObserver(() => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      observer.disconnect();
      setTimeout(resolve, 500);
    });

    observer.observe(document.body, { childList: true, subtree: true });
  });
}

function showSubmitConfirmation() {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'wdaf-confirm-overlay';
    overlay.innerHTML = `
      <div class="wdaf-confirm-box">
        <h3>Submit application?</h3>
        <p>Review your answers before submitting. Nothing is sent unless you confirm.</p>
        <div class="wdaf-confirm-actions">
          <button type="button" data-action="cancel">Go Back</button>
          <button type="button" class="wdaf-primary" data-action="submit">Submit</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    overlay.addEventListener('click', (e) => {
      const action = e.target.getAttribute('data-action');
      if (!action) return;
      overlay.remove();
      resolve(action === 'submit');
    });
  });
}

async function navigateSteps(profile, maxSteps = 8) {
  let step = 0;

  while (step < maxSteps) {
    const filled = autofillPage(profile);
    if (filled > 0) {
      showToast(`Step ${step + 1}: filled ${filled} field${filled === 1 ? '' : 's'}`, 'success');
    }

    const { next, submit } = findActionButtons();

    if (submit.length > 0) {
      const confirmed = await showSubmitConfirmation();
      if (confirmed && submit[0]) {
        submit[0].click();
        showToast('Application submitted', 'success');
      }
      return { done: true, submitted: confirmed };
    }

    if (next.length === 0) {
      showToast('No continue button found', 'info');
      return { done: true, submitted: false };
    }

    next[0].click();
    await waitForDomChange();
    step++;
  }

  showToast('Reached step limit', 'info');
  return { done: true, submitted: false };
}

let observer = null;

function startMutationObserver(profile, onFill) {
  if (observer) observer.disconnect();

  let debounceTimer = null;

  observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const count = autofillPage(profile);
      if (count > 0 && onFill) onFill(count);
    }, 400);
  });

  observer.observe(document.body, { childList: true, subtree: true });
}

window.WorkdayAutofill = {
  autofillPage,
  navigateSteps,
  startMutationObserver,
  showToast
};
