// Guards page transitions against rapid double taps and surfaces a
// pending indicator only when navigation exceeds 200ms.

export function createActionFeedback({ onPendingChange, delayMs = 200 } = {}) {
  let activeId = '';
  let timer = null;

  function setPending(id) {
    if (onPendingChange) onPendingChange(id);
  }

  function run(id, fn) {
    if (activeId) return false;
    activeId = id;
    timer = setTimeout(() => {
      if (activeId === id) setPending(id);
    }, delayMs);
    try {
      fn();
    } catch (_) {
      unlockAll();
    }
    return true;
  }

  function unlockAll() {
    activeId = '';
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    setPending('');
  }

  return { run, unlockAll };
}
