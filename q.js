/* One question before the calendar (Azi 2026-12-17: "The whole point is to maximize quality leads").
   Any "Book a call" link (calendar.app.google) first asks "How big is your recruiting agency or consulting firm?".
   - A team size  -> fires the 'gw:qualified' event (mp.js turns it into the Meta Lead the ads optimize for) and
                     opens the calendar as the link would have.
   - "I don't run or work at an agency or firm" -> a polite "not a fit" note, no calendar, no Lead.
   So Meta only learns from people who said they run or work at a firm, not job seekers.
   The answer buttons are plain <button>s, so v.js records which one was tapped like any other click. */
(() => {
  const FIT = ['Just me', '2 to 5', '6 to 20', '21 or more'];
  const NO = "I don't run or work at an agency or firm";
  let box = null, pending = null;

  const css = `
.gwq{position:fixed;inset:0;z-index:9999;background:rgba(15,16,18,.55);display:flex;align-items:center;justify-content:center;padding:16px}
.gwq-card{background:#fff;color:#0f1012;border-radius:18px;max-width:420px;width:100%;padding:24px;font-family:DM,"Hanken Grotesk",system-ui,sans-serif;position:relative}
.gwq-card h2{font-family:DM,"Bricolage Grotesque",system-ui,sans-serif;font-weight:650;letter-spacing:-.04em;font-size:1.35rem;line-height:1.25;margin:0 28px 6px 0}
.gwq-card p{color:#3d3d40;margin:0 0 16px;line-height:1.5}
.gwq-opt{display:block;width:100%;text-align:left;font:inherit;font-size:1rem;color:#0f1012;background:#fff;border:1px solid #c9cbd3;border-radius:12px;padding:12px 14px;margin:0 0 8px;cursor:pointer}
.gwq-opt:hover,.gwq-opt:focus-visible{border-color:#1b44e0;outline:none;background:#f4f5f8}
.gwq-opt.no{color:#6c6c71}
.gwq-x{position:absolute;top:12px;right:12px;width:36px;height:36px;border:0;background:none;font-size:22px;line-height:1;color:#6c6c71;cursor:pointer;border-radius:8px}
.gwq-go{display:block;width:100%;text-align:center;background:#1b44e0;color:#fff;border:0;border-radius:12px;padding:13px;font:inherit;font-weight:600;cursor:pointer;margin-top:4px}`;

  const close = () => { if (box) { box.remove(); box = null; } document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') close(); };

  const go = (a) => {
    try { window.dispatchEvent(new CustomEvent('gw:qualified', { detail: { size: a } })); } catch { /* old browser */ }
    const { href, blank } = pending;
    close();
    // Give the pixel a moment to send before leaving the page.
    setTimeout(() => { if (blank) window.open(href, '_blank', 'noopener'); else location.href = href; }, blank ? 0 : 250);
  };

  const notFit = (card) => {
    card.innerHTML = `<button class="gwq-x" aria-label="Close">×</button><h2>Thanks for checking</h2>
<p>This is built for firms that sell recruiting or consulting work, so it isn't a fit right now.</p>
<button class="gwq-go" data-close>Back to the site</button>`;
    card.querySelectorAll('.gwq-x,[data-close]').forEach((b) => b.addEventListener('click', close));
  };

  const open = (href, blank) => {
    pending = { href, blank };
    if (!document.getElementById('gwq-css')) {
      const s = document.createElement('style'); s.id = 'gwq-css'; s.textContent = css; document.head.appendChild(s);
    }
    box = document.createElement('div');
    box.className = 'gwq'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'One quick question');
    box.innerHTML = `<div class="gwq-card"><button class="gwq-x" aria-label="Close">×</button>
<h2>How big is your recruiting agency or consulting firm?</h2><p>One question, then pick a time.</p>
${FIT.map((t) => `<button class="gwq-opt" data-fit="${t}">${t}</button>`).join('')}
<button class="gwq-opt no" data-no>${NO}</button></div>`;
    const card = box.firstElementChild;
    box.addEventListener('click', (e) => {
      if (e.target === box || e.target.closest('.gwq-x')) return close();
      const b = e.target.closest('.gwq-opt');
      if (!b) return;
      if (b.hasAttribute('data-no')) notFit(card); else go(b.dataset.fit);
    });
    document.addEventListener('keydown', esc);
    document.body.appendChild(box);
    card.querySelector('.gwq-opt').focus();
  };

  addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href*="calendar.app.google"]');
    if (!a || window.gwSize) return; // gwSize: they gave their firm size in the free list form (app.js), already a Lead
    e.preventDefault();
    open(a.href, a.target === '_blank');
  });
})();
