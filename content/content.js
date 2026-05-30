chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message?.action) return;

  handleMessage(message)
    .then(sendResponse)
    .catch((err) => sendResponse({ ok: false, error: err.message }));

  return true;
});

async function handleMessage(message) {
  const { action, profile } = message;

  if (!profile) {
    return { ok: false, error: 'No profile loaded. Upload a resume first.' };
  }

  if (action === 'autofill') {
    const filled = WorkdayAutofill.autofillPage(profile);

    WorkdayAutofill.startMutationObserver(profile, (count) => {
      WorkdayAutofill.showToast(`Filled ${count} additional field${count === 1 ? '' : 's'}`, 'success');
    });

    if (filled > 0) {
      WorkdayAutofill.showToast(`Filled ${filled} field${filled === 1 ? '' : 's'}`, 'success');
    }

    return { ok: true, filled };
  }

  if (action === 'navigate') {
    WorkdayAutofill.startMutationObserver(profile);
    const result = await WorkdayAutofill.navigateSteps(profile);
    return { ok: true, ...result };
  }

  return { ok: false, error: 'Unknown action' };
}
