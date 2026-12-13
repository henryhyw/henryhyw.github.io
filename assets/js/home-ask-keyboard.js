(() => {
  const viewport = window.visualViewport;
  if (!viewport) return;

  const touchInput = window.matchMedia('(any-pointer: coarse)');

  const inputSelector = 'textarea#concept-ask-input, .mono-home .mono-ask input';
  const keyboardHeight = 140;
  const settleDelay = 120;
  let session;
  let restoreTimer;

  function clearSession() {
    window.clearTimeout(restoreTimer);
    session = undefined;
  }

  function startSession(event) {
    const input = event.target;
    if (!touchInput.matches || !input.matches?.(inputSelector) || Math.abs(viewport.scale - 1) > 0.01) return;
    if (session?.input === input && session.url === location.href) return;

    clearSession();
    session = {
      input,
      url: location.href,
      width: window.innerWidth,
      height: viewport.height,
      scrollY: window.scrollY,
      keyboardOpened: false,
    };
  }

  function stillOnHome() {
    return session.input.isConnected && session.url === location.href &&
      session.width === window.innerWidth && Math.abs(viewport.scale - 1) <= 0.01;
  }

  function handleViewportResize() {
    if (!session) return;
    if (!stillOnHome()) {
      clearSession();
      return;
    }

    window.clearTimeout(restoreTimer);
    if (session.height - viewport.height > keyboardHeight) {
      if (document.activeElement === session.input) session.keyboardOpened = true;
      return;
    }
    if (!session.keyboardOpened) return;

    // The browser may still be scrolling the focused textarea after the
    // keyboard starts closing, including when dismissal leaves it focused.
    restoreTimer = window.setTimeout(() => {
      const scrollY = session.scrollY;
      const shouldRestore = stillOnHome() && session.height - viewport.height <= keyboardHeight;
      clearSession();
      if (shouldRestore && Math.abs(window.scrollY - scrollY) > 1) {
        window.scrollTo({ top: scrollY, behavior: 'instant' });
      }
    }, settleDelay);
  }

  document.addEventListener('pointerdown', startSession, { capture: true, passive: true });
  document.addEventListener('focusin', event => {
    if (event.target.matches?.(inputSelector)) startSession(event);
    else if (event.target.matches?.('input, textarea, [contenteditable]')) clearSession();
  }, true);
  document.addEventListener('focusout', event => {
    if (session?.input === event.target && !session.keyboardOpened) clearSession();
  }, true);
  document.addEventListener('submit', event => {
    if (event.target.matches('.concept-ask, .mono-home .mono-ask')) clearSession();
  }, true);
  // A deliberate scroll or navigation supersedes keyboard restoration.
  window.addEventListener('touchmove', clearSession, { capture: true, passive: true });
  window.addEventListener('wheel', clearSession, { capture: true, passive: true });
  window.addEventListener('pagehide', clearSession);
  window.addEventListener('hashchange', clearSession);
  viewport.addEventListener('resize', handleViewportResize);
})();
