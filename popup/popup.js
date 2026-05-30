import { parseResume } from '../services/aiService.js';

const STORAGE_KEY = 'resumeProfile';

const resumeInput = document.getElementById('resumeFile');
const autofillBtn = document.getElementById('autofillBtn');
const navigateBtn = document.getElementById('navigateBtn');
const statusEl = document.getElementById('status');
const previewEl = document.getElementById('profilePreview');

let currentProfile = null;

init();

async function init() {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  if (stored[STORAGE_KEY]) {
    setProfile(stored[STORAGE_KEY]);
  }

  resumeInput.addEventListener('change', onResumeUpload);
  autofillBtn.addEventListener('click', () => sendToActiveTab('autofill'));
  navigateBtn.addEventListener('click', () => sendToActiveTab('navigate'));
}

async function onResumeUpload() {
  if (!resumeInput.files?.[0]) return;

  setStatus('Loading profile...', 'info');

  const profile = await parseResume();
  await chrome.storage.local.set({ [STORAGE_KEY]: profile });
  setProfile(profile);
  setStatus('Profile ready.', 'success');
}

function setProfile(profile) {
  currentProfile = profile;
  autofillBtn.disabled = false;
  navigateBtn.disabled = false;
  previewEl.hidden = false;
  previewEl.innerHTML = renderProfileCard(profile);
}

function renderProfileCard(profile) {
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(' ') || '—';
  const rows = [
    ['Name', name],
    ['Email', profile.email],
    ['Phone', profile.phone],
    ['LinkedIn', profile.linkedin],
    ['GitHub', profile.github],
    ['Summary', profile.experienceSummary]
  ];

  const rowsHtml = rows
    .filter(([, value]) => value)
    .map(([label, value]) => `<div class="profile-row"><span>${label}</span><span>${escapeHtml(value)}</span></div>`)
    .join('');

  const skillsHtml = profile.skills?.length
    ? `<div class="skills-label">Skills</div><div class="skills">${profile.skills.map((s) => `<span class="skill-tag">${escapeHtml(s)}</span>`).join('')}</div>`
    : '';

  return `<h3 class="profile-title">Your Profile</h3>${rowsHtml}${skillsHtml}`;
}

function setStatus(message, type = 'info') {
  statusEl.hidden = false;
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
}

async function sendToActiveTab(action) {
  if (!currentProfile) {
    setStatus('Upload a resume first.', 'error');
    return;
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.id) {
    setStatus('No active tab found.', 'error');
    return;
  }

  if (!/myworkdayjobs\.com|myworkday\.com/i.test(tab.url || '')) {
    setStatus('Open a Workday application page first.', 'error');
    return;
  }

  setStatus(action === 'navigate' ? 'Navigating steps...' : 'Autofilling...', 'info');

  try {
    const response = await chrome.tabs.sendMessage(tab.id, { action, profile: currentProfile });

    if (!response?.ok) {
      throw new Error(response?.error || 'Could not reach the page. Try refreshing the Workday tab.');
    }

    if (action === 'autofill') {
      const n = response.filled || 0;
      setStatus(n ? `Filled ${n} field${n === 1 ? '' : 's'}.` : 'No matching fields found on this page.', n ? 'success' : 'info');
    } else {
      setStatus('Step navigation complete.', 'success');
    }
  } catch (err) {
    const msg = err.message.includes('Receiving end')
      ? 'Extension not active on this tab. Refresh the Workday page.'
      : err.message;
    setStatus(msg, 'error');
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
