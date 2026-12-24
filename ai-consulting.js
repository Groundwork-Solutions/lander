'use strict';
(() => {
  function init() {
    const root = document.querySelector('.aic');
    if (!root || root.dataset.aicReady) return;
    root.dataset.aicReady = 'true';
    const find = selector => root.querySelector(selector);
    const all = selector => Array.from(root.querySelectorAll(selector));

    const steps = all('.aic-step');
    const stages = all('.aic-stage');
    const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scrollToItem = item => item.scrollIntoView({block:'start', behavior:reduced() ? 'instant' : 'smooth'});
    all('a[href="#quote"], a[href="#aic-result"]').forEach(link => {
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const dest = find(link.hash);
        dest.tabIndex = -1;
        dest.focus({preventScroll:true});
        scrollToItem(dest);
      });
    });
    const compact = window.matchMedia('(max-width: 740px)');
    const keepPanelVisible = () => {
      if (!compact.matches && stages.every(stage => stage.hidden)) {
        steps[0].setAttribute('aria-expanded', 'true');
        stages[0].hidden = false;
      }
    };
    if (compact.addEventListener) compact.addEventListener('change', keepPanelVisible);
    else if (compact.addListener) compact.addListener(keepPanelVisible);
    steps.forEach((button, index) => {
      button.addEventListener('click', () => {
        if (button.getAttribute('aria-expanded') === 'true' && compact.matches) {
          button.setAttribute('aria-expanded', 'false');
          stages[index].hidden = true;
          return;
        }
        steps.forEach((step, i) => {
          step.setAttribute('aria-expanded', String(i === index));
          stages[i].hidden = i !== index;
        });
        const top = button.getBoundingClientRect().top;
        if (top < 86 || (compact.matches && top > innerHeight * 0.5)) scrollToItem(button);
      });
    });

    const people = find('#aic-people');
    const hours = find('#aic-hours');
    const stepButtons = all('[data-change]');
    const money = n => '$' + n.toLocaleString('en-US');
    const round = n => Math.round(n / 1000) * 1000;
    const count = () => Math.max(1, Math.min(200, Math.round(people.valueAsNumber || 1)));
    function recalculate() {
      const team = count();
      const weekly = Number(hours.value);
      const rate = Number(find('input[name="aic-rate"]:checked').value);
      const cost = round(team * weekly * rate * 48);
      const back = round(cost * 0.6);
      const audit = cost >= 50000; // a $5,000 audit only pays off on bigger problems
      const first = audit ? 'AI audit and roadmap' : 'Consulting, 10 hours';
      const price = audit ? 5000 : 1200; // consulting: $120 an hour, 10-hour minimum (Azi 2026-12-24)
      const range = find('#aic-range');
      let build = '';
      range.hidden = !audit;
      // Builds are hours at $120 (Azi 2026-12-24): roughly 15-35% of what it saves a year, 40 to 200 hours.
      const RATE = 120, five = n => Math.round(n / 5) * 5;
      if (audit && 0.15 * back / RATE > 200) {
        build = 'Larger builds are estimated after the audit';
        range.textContent = build + '.';
      } else if (audit) {
        const lowH = Math.max(40, five(0.15 * back / RATE));
        const highH = Math.min(200, Math.max(lowH + 25, five(0.35 * back / RATE)));
        build = lowH + ' to ' + highH + ' hours (' + money(lowH * RATE) + ' to ' + money(highH * RATE) + ')';
        range.textContent = 'Builds for work this size usually take ' + build + '. We set the real estimate after the audit.';
      } else {
        range.textContent = '';
      }
      stepButtons[0].disabled = team === 1;
      stepButtons[1].disabled = team === 200;
      find('.aic-hours').textContent = weekly + (weekly === 1 ? ' hr' : ' hrs');
      hours.setAttribute('aria-valuetext', weekly + (weekly === 1 ? ' hour' : ' hours'));
      hours.style.setProperty('--aic-fill', ((weekly - 1) / 39 * 100) + '%');
      find('#aic-cost').textContent = money(cost);
      all('[data-back]').forEach(el => { el.textContent = money(back); });
      find('#aic-first').textContent = first + ' · ' + money(price);
      return {team, weekly, rate, cost, back, first, price, build};
    }
    people.addEventListener('input', () => {
      if (people.value !== '') people.value = count();
      recalculate();
    });
    people.addEventListener('blur', () => {
      people.value = count();
      recalculate();
    });
    stepButtons.forEach(button => button.addEventListener('click', () => {
      people.value = count() + Number(button.dataset.change);
      people.value = count();
      recalculate();
    }));
    hours.addEventListener('input', recalculate);
    all('[name="aic-rate"]').forEach(input => input.addEventListener('change', recalculate));
    recalculate();

    const form = find('.aic-form');
    const submit = form.querySelector('[type="submit"]');
    const error = form.querySelector('[role="alert"]');
    const thanks = find('.aic-thanks');
    const originalButton = submit.innerHTML;
    const showError = (text, field) => {
      error.hidden = false;
      error.textContent = text;
      if (field) {
        field.setAttribute('aria-invalid','true');
        field.focus();
      }
    };
    form.addEventListener('input', e => {
      e.target.removeAttribute('aria-invalid');
      error.hidden = true;
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled || form.hidden) return;
      error.hidden = true;
      const data = new FormData(form);
      const name = data.get('name').trim();
      const email = data.get('email').trim();
      if (!name) return showError('Please enter your name.', form.elements.namedItem('name'));
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return showError('Please enter a valid work email.', form.elements.namedItem('email'));
      }
      const areas = all('[name="aic-work"]:checked').map(el => el.value);
      const q = recalculate();
      const lines = [
        'AI consulting quote request',
        'Look at: ' + (areas.join(', ') || 'Not specified'),
        'People: ' + q.team + ' · Hours/week each: ' + q.weekly + ' · Hour cost: ' + money(q.rate),
        'Estimated cost a year: ' + money(q.cost) + ' · Back a year at 60%: ' + money(q.back),
        'Suggested first step: ' + q.first + ' (' + money(q.price) + ')'
      ];
      if (q.build) lines.push('Rough build range: ' + q.build);
      lines.push('Keep it running: monthly price to quote with the build');
      lines.push('Notes: ' + (data.get('notes').trim() || 'None'));
      const body = {name, email, company:data.get('company').trim(), website:data.get('website'), message:lines.join('\n')};
      submit.disabled = true;
      submit.textContent = 'Sending…';
      try {
        const response = await fetch('/api/enquiry', {
          method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
        });
        if (!response.ok || (await response.json()).ok !== true) throw new Error('Request failed');
      } catch {
        submit.disabled = false;
        submit.innerHTML = originalButton;
        showError("That didn't send. Please email azi@trygroundworksolutions.com.");
        return;
      }
      form.hidden = true;
      thanks.hidden = false;
      thanks.focus({preventScroll:true});
      thanks.scrollIntoView({block:'nearest', behavior:reduced() ? 'instant' : 'smooth'});
      try {
        if (window.fbq) fbq('track','Lead',{content_name:'AI consulting quote',content_category:location.pathname,value:q.price,currency:'USD'});
      } catch { /* Analytics must never interrupt confirmation. */ }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
