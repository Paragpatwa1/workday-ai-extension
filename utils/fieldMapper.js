const FIELD_RULES = {
  firstName: {
    keywords: ['first name', 'given name', 'legal first name', 'forename', 'fname', 'first_name'],
    valueKey: 'firstName'
  },
  lastName: {
    keywords: ['last name', 'family name', 'surname', 'legal last name', 'lname', 'last_name'],
    valueKey: 'lastName'
  },
  fullName: {
    keywords: ['full name', 'legal name', 'name (as', 'your name'],
    valueKey: '__fullName'
  },
  email: {
    keywords: ['email', 'e-mail', 'email address', 'contact email'],
    valueKey: 'email'
  },
  phone: {
    keywords: ['phone', 'mobile', 'telephone', 'cell', 'contact number', 'phone number'],
    valueKey: 'phone'
  },
  linkedin: {
    keywords: ['linkedin', 'linked in'],
    valueKey: 'linkedin'
  },
  github: {
    keywords: ['github', 'git hub'],
    valueKey: 'github'
  },
  skills: {
    keywords: ['skills', 'technical skills', 'key skills', 'competencies'],
    valueKey: 'skills'
  },
  experience: {
    keywords: ['experience', 'work history', 'employment', 'professional summary', 'about you', 'summary'],
    valueKey: 'experienceSummary'
  }
};

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreMatch(normalizedHaystack, keywords) {
  let best = 0;
  for (const keyword of keywords) {
    if (normalizedHaystack === keyword) {
      best = Math.max(best, 1);
    } else if (normalizedHaystack.includes(keyword)) {
      best = Math.max(best, 0.75 + keyword.length / normalizedHaystack.length * 0.2);
    }
  }
  return best;
}

function getLabelText(element) {
  const id = element.id;
  if (id) {
    const label = document.querySelector(`label[for="${CSS.escape(id)}"]`);
    if (label) return label.textContent;
  }

  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel) return ariaLabel;

  const labelledBy = element.getAttribute('aria-labelledby');
  if (labelledBy) {
    const parts = labelledBy.split(/\s+/).map((idPart) => {
      const node = document.getElementById(idPart);
      return node ? node.textContent : '';
    });
    return parts.join(' ');
  }

  const parentLabel = element.closest('label');
  if (parentLabel) return parentLabel.textContent;

  return '';
}

function getNearbyText(element) {
  const container = element.closest('[data-automation-id], fieldset, .form-group, div, li') || element.parentElement;
  if (!container) return '';

  const clone = container.cloneNode(true);
  clone.querySelectorAll('input, select, textarea, button, script, style').forEach((n) => n.remove());
  return clone.textContent || '';
}

function collectFieldContext(element) {
  const parts = [
    getLabelText(element),
    element.getAttribute('placeholder') || '',
    element.getAttribute('name') || '',
    element.getAttribute('id') || '',
    element.getAttribute('data-automation-id') || '',
    getNearbyText(element)
  ];

  return normalize(parts.join(' '));
}

function resolveValue(profile, valueKey) {
  if (valueKey === '__fullName') {
    return [profile.firstName, profile.lastName].filter(Boolean).join(' ');
  }

  const val = profile[valueKey];
  if (Array.isArray(val)) return val.join(', ');
  return val || '';
}

function matchFieldToProfile(element, profile) {
  const context = collectFieldContext(element);
  if (!context) return null;

  let bestRule = null;
  let bestScore = 0;

  for (const rule of Object.values(FIELD_RULES)) {
    const score = scoreMatch(context, rule.keywords);
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  }

  if (!bestRule || bestScore < 0.6) return null;

  const value = resolveValue(profile, bestRule.valueKey);
  if (!value) return null;

  return { valueKey: bestRule.valueKey, value, score: bestScore, context };
}

window.FieldMapper = {
  matchFieldToProfile,
  collectFieldContext,
  normalize
};
