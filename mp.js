/* Meta (Facebook/Instagram) pixel for trygroundworksolutions.com. Free; tells Meta's ads which
   visits came from an ad and who sent the contact form, so it can find more people like them.
   Dataset "Groundwork Solutions Website" (id 1877333820135611) in the Groundwork Solutions
   business portfolio, connected to the "Groundwork Solutions Ads" ad account.
   Sends: PageView on every page, Lead when the contact form goes through (script.js) and Lead when someone answers the firm-size question with a team size (q.js).
   Skipped on localhost and for anyone who opted out of the site's own tracker (?notrack=1). */
(() => {
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  try { if (localStorage.getItem('gw_nt')) return; } catch { /* storage blocked: still load */ }
  if (window.fbq) return;
  const n = (window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); });
  if (!window._fbq) window._fbq = n;
  n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
  const s = document.createElement('script');
  s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(s);
  fbq('init', '1877333820135611');
  fbq('track', 'PageView');
  // Azi 2026-12-17: "I want the goal to be clients and leads not page visits", then "The whole point is to maximize
  // quality leads". A Book a call click now first asks the firm's size (q.js). Only someone who answers with a team
  // size counts as a Lead (once per page view), so the ads learn to find firms, not job seekers.
  let booked = false;
  addEventListener('gw:qualified', (e) => {
    if (booked) return;
    booked = true;
    fbq('track', 'Lead', { content_name: 'Book a call (qualified)', content_category: location.pathname, team_size: (e.detail && e.detail.size) || '' });
  });
})();
