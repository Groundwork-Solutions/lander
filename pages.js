/* Builds the site's inner pages and keeps every page's header and footer the same.

   Run order after any change to a page, the nav or the footer:
     1. node pages.js   — writes <slug>/index.html for each page in PAGES, and
                          copies the shared header + footer into index.html
     2. node build.js   — rebuilds dist/ from index.html (unchanged)

   Each page's own content lives in pages/<slug>.html (just the sections, no
   <head>, header or footer). The icon sprite is read from index.html, so a new
   icon only has to be added there.

   Vercel serves the repo as static files, so the generated folders are committed. */
const fs = require('fs');

const SITE = 'https://www.trygroundworksolutions.com';
const CAL = 'https://calendar.app.google/Ekydx6XUnrUcvtT69';

const PAGES = {
  recruiting: {
    title: 'For recruiting and executive search firms',
    desc: 'Custom CRMs and AI workflows for recruiting and executive search firms: sourcing, screening, interview scheduling, ATS sync, client updates and placement billing. Built, connected and run for you.',
  },
  consulting: {
    title: 'For consulting and advisory firms',
    desc: 'Custom CRMs and AI workflows for consulting and advisory firms: proposals, research briefs, meeting notes, timesheets against the SOW, and answers from your past work. Built, connected and run for you.',
  },
  sales: {
    title: 'For sales teams',
    desc: 'Custom CRMs and AI workflows for sales teams: lead lists, LinkedIn and email outreach in your own voice, replies answered, meetings booked and pipeline reports. Built, connected and run for you.',
  },
  'custom-crm': {
    title: 'Custom CRM, connected to everything you use',
    desc: 'A CRM built around how your firm works, connected to your email, calendar, calls, ATS, job boards, e-sign and accounting. We build it, move your data over and run it.',
  },
  pricing: {
    title: 'Pricing',
    desc: 'No build fee. A monthly retainer per seat: $500 for 1 to 4 seats, $400 for 5 to 15, $350 for 16 or more. Building, support, changes and maintenance included.',
  },
  about: {
    title: 'About us',
    desc: 'Groundwork is a team of engineers that works as the AI department for consulting and recruiting firms. How we work, what we need from you, and how we look after your data.',
  },
  'custom-build': {
    title: 'Custom build',
    desc: 'Need something more specific? We consult and take on one-off builds for consulting and recruiting firms: knowledge bases, integrations, data moves, reports, internal tools and AI workflows, quoted per job before any work starts.',
  },
  contact: {
    title: 'Contact',
    desc: 'Tell us how your firm works and what slows the team down. We reply within one business day.',
  },
  // 2026-12-17: Meta lead forms need a privacy policy link (Azi approved the qualifying form).
  privacy: {
    title: 'Privacy policy',
    desc: 'What Groundwork Solutions collects, why, and how to have it removed.',
  },
};

// Azi 2026-12-15: "feel like there's a bit much going": the three team pages sit under one menu item.
const FOR_TEAMS = [
  ['recruiting', 'Recruiting &amp; search', 'Sourcing, screening, scheduling, billing'],
  ['consulting', 'Consulting &amp; advisory', 'Proposals, notes, timesheets, research'],
  ['sales', 'Sales outreach', 'Lead lists, LinkedIn and email, booked calls'],
];

const NAV = [
  ['custom-crm', 'Custom CRM'],
  ['custom-build', 'Custom build'],
  ['pricing', 'Pricing'],
  ['about', 'About'],
];

const arrow = '<svg><use href="#i-arrow"/></svg>';

function header(active) {
  const inGroup = FOR_TEAMS.some(([slug]) => slug === active);
  const drop = `<div class="navdrop">
        <button type="button" class="navdrop-btn" aria-haspopup="true" aria-expanded="false"${inGroup ? ' aria-current="page"' : ''}>Who it's for<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div class="navdrop-menu">${FOR_TEAMS.map(([slug, label, sub]) =>
          `<a href="/${slug}/"${slug === active ? ' aria-current="page"' : ''}><b>${label}</b><span>${sub}</span></a>`).join('')}</div>
      </div>`;
  const links = [drop].concat(NAV.map(([slug, label]) =>
    `<a href="/${slug}/"${slug === active ? ' aria-current="page"' : ''}>${label}</a>`)).join('\n      ');
  const menu = FOR_TEAMS.map(([slug, label]) => [slug, label]).concat(NAV, [['contact', 'Contact']]).map(([slug, label]) =>
    `<a href="/${slug}/">${label}</a>`).join('');
  return `<header id="top">
  <div class="wrap nav">
    <a class="logo" href="/"><span class="logo-mark"><svg><use href="#i-root"/></svg></span>groundwork</a>
    <nav class="navlinks" aria-label="Main">
      ${links}
    </nav>
    <div class="navcta">
      <a class="btn btn-ink" href="${CAL}">Book a call${arrow}</a>
      <details class="menu"><summary aria-label="Menu"><span></span><span></span></summary><nav aria-label="Menu">${menu}</nav></details>
    </div>
  </div>
</header>`;
}

const FOOTER = `<footer>
  <div class="wrap">
    <div class="foot">
      <div class="foot-brand">
        <a class="logo" href="/"><span class="logo-mark"><svg><use href="#i-root"/></svg></span>groundwork</a>
        <p>The AI engineering team for consulting and recruiting firms. Custom CRMs and workflows, built, connected and run 24/7.</p>
      </div>
      <div class="foot-cols">
        <nav aria-label="For firms"><b>For firms</b><a href="/recruiting/">Recruiting &amp; search</a><a href="/consulting/">Consulting &amp; advisory</a><a href="/sales/">Sales outreach</a></nav>
        <nav aria-label="Product"><b>What we build</b><a href="/custom-crm/">Custom CRM</a><a href="/custom-build/">Workflows</a><a href="/pricing/">Pricing</a></nav>
        <nav aria-label="Company"><b>Company</b><a href="/about/">About</a><a href="/contact/">Contact</a><a href="${CAL}">Book a call</a></nav>
      </div>
    </div>
    <p class="copy">© 2026 Groundwork Solutions LLC</p>
  </div>
</footer>`;

const CLOSER = `<section class="closing">
  <div class="wrap">
    <div class="closer">
      <h2 class="h2">Tell us how your firm works. <span class="accent">We'll show you what to build first.</span></h2>
      <p>One call. We map where the hours go and price each idea in dollars and hours.</p>
      <div class="closer-btns"><a class="btn btn-ink btn-lg" href="/contact/">Tell us what to build${arrow}</a><a class="btn btn-line btn-lg" href="${CAL}">Book a call</a></div>
    </div>
  </div>
</section>`;

const index = fs.readFileSync('index.html', 'utf8');
const sprite = index.match(/<svg width="0" height="0"[\s\S]*?<\/svg>/)[0];

function page(slug, meta, body) {
  const title = `${meta.title} · Groundwork Solutions`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${meta.desc}">
<meta name="theme-color" content="#1b44e0">
<meta name="color-scheme" content="light">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${meta.desc}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}/${slug}/">
<link rel="canonical" href="${SITE}/${slug}/">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..700&family=Hanken+Grotesk:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500&family=Instrument+Serif:ital@1&display=swap">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/glass.css">
<script src="/v.js" defer></script>
<script src="/mp.js" defer></script>
<script src="/q.js" defer></script>
</head>
<body class="inner page-${slug}">
<!-- generated by pages.js from pages/${slug}.html — edit that file, then run: node pages.js -->
<a class="skip" href="#main">Skip to content</a>
${sprite}

${header(slug)}

<main id="main">
${body.trim()}
${slug === 'contact' ? '' : '\n' + CLOSER}
</main>

${FOOTER}

<script src="/script.js"></script>
</body>
</html>
`;
}

for (const [slug, meta] of Object.entries(PAGES)) {
  const body = fs.readFileSync(`pages/${slug}.html`, 'utf8');
  fs.mkdirSync(slug, { recursive: true });
  fs.writeFileSync(`${slug}/index.html`, page(slug, meta, body));
  console.log(`${slug}/index.html`);
}

// keep the homepage's header and footer identical to the inner pages'
let home = index
  .replace(/<header id="top">[\s\S]*?<\/header>/, header(''))
  .replace(/<footer>[\s\S]*?<\/footer>/, FOOTER);
if (!home.includes('aria-label="Main"') || !home.includes('foot-cols')) throw new Error('pages.js: homepage header/footer not replaced');
fs.writeFileSync('index.html', home);
console.log('index.html header + footer synced');
