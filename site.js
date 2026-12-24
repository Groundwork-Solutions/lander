/* Builds every page of the site from one design (2026-12-20, the mountain redesign Azi picked).

   Run after any change to the words or the design:   node site.js
   Writes index.html, recruiting/, consulting/, sales/, ai-consulting/ and privacy/ (committed; Vercel serves them as they are).

     site/template.html   the page: header, sections, pricing, questions, forms, footer
     PAGES below          what differs per page: headline, buttons, the form's question
     site.css, app.js     looks and behaviour      assets/   pictures, icons, fonts
     v.js  visits (/stats)   mp.js  Meta pixel   q.js  the firm-size question before any Book a call link

   The headlines match the ads that land on them (marketing/ads/): change one, change the other.
   /pricing/, /about/, /custom-crm/, /custom-build/ and /contact/ are sections now; vercel.json sends the old links there.
   The old site is in _old-site/ (not served) and at git tag old-site-2026-12-19. */
const fs = require('fs');
const SITE = 'https://www.trygroundworksolutions.com';
const CAL = 'https://calendar.app.google/Ekydx6XUnrUcvtT69';
const cal = (cls) => `<a class="btn ${cls}" href="${CAL}" target="_blank" rel="noopener"><svg><use href="#cal"/></svg>Book a call</a>`;
const PRICE = '<a href="#pricing" class="hero-price">No build fee · From $350 per seat / month</a>';
const FREE = '<span class="hero-price note">20 real people · Free, no call needed</span>';
const LIST = {
  ASK: 'list', CTA: 'See who we’d reach', TRY: 'Try a reply', NOTE: FREE, EYEBROW: 'What we do',
  H2: 'Calls first.<br><em>Then everything around them.</em>',
  CLOSE: 'See who we’d reach <em>for your firm.</em>',
  CLOSEBTNS: `<button class="btn blue" data-request="list">See who we’d reach</button>${cal('glass')}`,
};

const PAGES = {
  home: {
    TEAM: 0, H1: 'Your custom CRM,<br><em>built and run for you.</em>',
    SUB: 'Our AI engineers connect your tools and automate the busywork for recruiting, consulting, and sales teams.',
    ASK: 'hero', CTA: 'Tell us what to build', TRY: 'Try a workflow', NOTE: PRICE, EYEBROW: 'Solutions',
    H2: 'One CRM.<br><em>Your way of working.</em>',
    CLOSE: 'What should we <em>build for you?</em>',
    CLOSEBTNS: `${cal('blue')}<button class="btn glass" data-request="footer"><svg><use href="#mail"/></svg>Tell us about it</button>`,
    TITLE: 'Groundwork Solutions · Your custom CRM, built and run for you',
    DESC: 'The AI engineering team for recruiting, consulting and sales firms. A custom CRM and the workflows around it, built, connected and run for you.',
    SIZEQ: '', NOTFIRM: '',
  },
  recruiting: {
    ...LIST, TEAM: 0, H1: 'More calls,<br><em>fewer cold messages.</em>',
    SUB: 'We find the right people, write every message in your voice, answer the replies, and put the calls on your calendar.',
    TITLE: 'For recruiting and executive search firms · Groundwork Solutions',
    DESC: 'We find the right people, write to them in your voice, answer the replies and put the calls on your calendar. Then we build and run the CRM around it.',
    SIZEQ: 'How big is your recruiting firm?', NOTFIRM: 'Not at a recruiting firm?',
  },
  consulting: {
    ...LIST, TEAM: 1, H1: 'Steady clients,<br><em>not just referrals.</em>',
    SUB: 'We find the decision makers who fit your work, write to them in your voice, answer the replies, and book the calls.',
    TITLE: 'For consulting and advisory firms · Groundwork Solutions',
    DESC: 'We find the decision makers who fit your work, write to them in your voice, answer the replies and book the calls. Then we build and run the CRM around it.',
    SIZEQ: 'How big is your consulting firm?', NOTFIRM: 'Not at a consulting firm?',
  },
  sales: {
    ...LIST, TEAM: 2, H1: 'From first reply<br><em>to booked meeting.</em>',
    SUB: 'We find your prospects, write to them in your voice, answer the replies, and keep your CRM up to date.',
    TITLE: 'For sales teams · Groundwork Solutions',
    DESC: 'Lead lists, LinkedIn and email outreach in your own voice, replies answered and meetings booked, with your CRM kept up to date. Built and run for you.',
    SIZEQ: 'How big is your firm?', NOTFIRM: 'Not at a firm?',
  },
};

const template = fs.readFileSync('site/template.html', 'utf8');
const write = (slug, html) => {
  const left = html.match(/\{\{[A-Z0-9]+\}\}/);
  if (left) throw new Error(`site.js: ${slug} still has ${left[0]}`);
  const file = slug === 'home' ? 'index.html' : `${slug}/index.html`;
  if (slug !== 'home') fs.mkdirSync(slug, { recursive: true });
  fs.writeFileSync(file, html);
  console.log(file);
};
const fill = (slug, p) => {
  const all = { PAGE: slug, URL: slug === 'home' ? `${SITE}/` : `${SITE}/${slug}/`, ...p };
  return template.replace(/\{\{([A-Z0-9]+)\}\}/g, (m, k) => (k in all ? all[k] : m));
};
for (const [slug, p] of Object.entries(PAGES)) write(slug, fill(slug, p));

// Privacy: the same head, header and footer around site/privacy.html, without the sections, forms or app.js's demo.
const inner = fill('privacy', { ...PAGES.home, TITLE: 'Privacy policy · Groundwork Solutions', DESC: 'What Groundwork Solutions collects, why, and how to have it removed.' })
  .replace(/<main>[\s\S]*<\/main>/, `<main class="legal">\n${fs.readFileSync('site/privacy.html', 'utf8').trim()}\n</main>`)
  .replace(/<dialog[\s\S]*<\/dialog>\n/, '')
  .replace('<script src="/app.js" defer></script>\n', '')
  .replace(/<nav id="nav"[\s\S]*?<\/nav>/, '').replace(/\s*<button class="menu"[\s\S]*?<\/button>/, '')
  .replace('<a class="skip" href="#solutions">Skip to solutions</a>\n', '')
  .replace('<header id="topbar">', '<header id="topbar" class="scrolled">')
  .replace(/href="#(about|pricing|faq|ask)"/g, 'href="/#$1"');
write('privacy', inner);

// AI consulting (2026-12-24, Azi: "add consulting to the website and a quote for it"): its own design and quote builder.
//   site/ai-consulting.html  what goes inside <main>     ai-consulting.css / ai-consulting.js  its looks and the quote builder
// Same head, header and footer; no home demo (app.js) and no form windows. The quote form sends to /api/enquiry like the rest.
const aic = fill('ai-consulting', { ...PAGES.home, TEAM: 1,
  TITLE: 'AI consulting at $120 an hour · Groundwork Solutions',
  DESC: 'We map how your firm works, show where the hours and money go, and build the fix. $120 an hour with an estimate up front: consulting from 10 hours ($1,200), audit and roadmap $5,000, builds billed by the hour.' })
  .replace(/<main>[\s\S]*<\/main>/, () => `<main>\n${fs.readFileSync('site/ai-consulting.html', 'utf8').trim()}\n</main>`)
  .replace(/<dialog[\s\S]*<\/dialog>\n/, '')
  .replace('<script src="/app.js" defer></script>\n', '<script src="/ai-consulting.js" defer></script>\n')
  .replace('<link rel="stylesheet" href="/site.css">', '<link rel="stylesheet" href="/site.css">\n<link rel="stylesheet" href="/ai-consulting.css">')
  .replace('<a class="skip" href="#solutions">Skip to solutions</a>', '<a class="skip" href="#main-content">Skip to content</a>')
  .replace(/href="#(about|pricing|faq|ask|process|projects)"/g, 'href="/#$1"');
write('ai-consulting', aic);
