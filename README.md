# Groundwork Solutions website

Static site, served by Vercel (team groundwork-solutions, project lander). Push to main = live.

After any change to the words or the design:

    node site.js

That writes index.html, recruiting/, consulting/, sales/ and privacy/ from one design.

    site/template.html   the page: header, sections, pricing, questions, forms, footer
    site/privacy.html    the privacy policy text
    site.js              headlines, buttons and form question per page (they match the ads that land there)
    site.css, app.js     looks and behaviour
    assets/              pictures, icons, fonts
    v.js                 visits, shown on /stats       mp.js   Meta pixel
    q.js                 asks the firm size before any Book a call link
    vercel.json          old links (/pricing/, /contact/ ...) go to the matching section; /stats, /crm/ ... go to their own apps

To look at it locally: `python3 -m http.server 8899`.

## Forms

Both forms post to /api/enquiry, which is the gw-site Worker (../site-stats). It emails azi@.

- "See who we'd reach" (recruiting, consulting, sales): name, work email, firm size, who to look for. We owe them
  a list of 20 real people, with why each one fits, within one business day. /recruiting/#sample opens it.
- A message (home page, pricing, one-off projects): name, work email, what they need. /#ask opens it.

A sent form is a Meta Lead, and so is a firm size answered before Book a call.

## The old site

_old-site/ (not served), and git tag old-site-2026-12-19. To go back: `git revert` the redesign commit and push.
