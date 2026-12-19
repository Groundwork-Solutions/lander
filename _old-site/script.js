(function(){
  var sleep = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); };

  // header hairline on scroll
  var h = document.querySelector('header');
  function onScroll(){ h.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, {passive:true}); onScroll();

  // only animate what's on screen
  // Each piece runs in its own guard so one failure can't take the rest down.
  function safe(fn){ try { var p = fn(); if (p && p.catch) p.catch(function(e){ if (window.console) console.warn(e); }); } catch(e){ if (window.console) console.warn(e); } }

  // Only animate what's on screen, and pause while the tab is hidden.
  function watch(el){
    var s = {v:true};
    if (el && 'IntersectionObserver' in window){
      s.v = false;
      new IntersectionObserver(function(es){ s.v = es[es.length - 1].isIntersecting; }, {threshold:0, rootMargin:'0px 0px -10% 0px'}).observe(el);
    }
    return s;
  }
  async function until(s){ while(!s.v || document.hidden) await sleep(250); }

  // ── conversation scripts: [speaker, text]. them = person, ai = agent, sys = status line
  var SCRIPTS = {
    crm: [
      ['them','Who on the VP Finance search haven’t we spoken to this week?'],
      ['sys','Checked CRM · Gmail · calendar · call notes'],
      ['ai','3 of 8. Priya Shah hasn’t replied since Monday, Tom Walsh missed Tuesday’s call, and Ana Ruiz is waiting on the salary range.'],
      ['them','Draft a nudge for all three.'],
      ['ai','Done. Three drafts in your outbox, each picking up where you left off.'],
      ['ok','✓ Logged on each record']
    ],
    screen: [
      ['sys','New applicant · Senior Accountant · Boston'],
      ['ai','Hi Maya, thanks for applying. Three quick questions: are you a CPA, how many years in audit, and are you open to hybrid in Boston?'],
      ['them','Yes CPA, 6 years at a Big 4 firm, and hybrid is great.'],
      ['sys','Scored 88 against the brief'],
      ['ai','Great fit. Jess on our team can speak Thursday at 11 or 3. Which suits you?'],
      ['them','11 works'],
      ['cal',{day:'Thu, Dec 17',rows:[['10am','Client call · Hartwell','Jess'],['11am','Screen · Maya Chen, CPA','Jess',1],['12pm']]}],
      ['ok','✓ Booked · CV and answers on her record']
    ],
    book: [
      ['them','Can we see Daniel again next week? Tuesday or Wednesday afternoon.'],
      ['sys','Checked Daniel’s availability · your calendar'],
      ['ai','Daniel is free Tuesday 2:00 or Wednesday 3:30. Shall I lock in Tuesday?'],
      ['them','Tuesday please'],
      ['cal',{day:'Tue, Dec 22',rows:[['1pm','Intake · Corbin Legal','You'],['2pm','2nd interview · Daniel Park','Client',1],['3pm']]}],
      ['ai','Booked. Invites with the video link are with you and Daniel.'],
      ['ok','✓ Stage moved to second interview']
    ],
    lead: [
      ['them','Find firms like our three best clients that are hiring right now.'],
      ['sys','Checked job posts, news and funding · verifying contacts'],
      ['leads',{title:'14 matches',meta:'top 3 shown',rows:[
        ['Harbor Logistics','600 staff · Dana Kim, VP People','Posted 4 finance roles','#2d6a73'],
        ['Summit Health Partners','3 clinics · Raj Patel, COO','Opened a new site','#7a4bb0'],
        ['Blue Oak Capital','80 staff · Lisa Moreno, CFO','Raised a new fund','#2f6fd6']]}],
      ['ai','Top pick is Harbor. They posted four finance roles this month, so the opener mentions it.'],
      ['mail',{label:'Draft opener',count:'1 of 14',to:'dana@harborlogistics.com',subject:'Your finance hiring',body:'Hi Dana, saw Harbor has <mark>four finance roles open</mark> right now. We place senior finance people in logistics, and have two candidates you might want to meet…'}],
      ['ai','Send all 14 tomorrow at 9am?'],
      ['them','Yes, queue them.'],
      ['ok','✓ 14 openers scheduled · logged in your CRM']
    ],
    prospect: [
      ['them','Find VPs of Sales at logistics companies, 50 to 500 staff, in the Northeast.'],
      ['sys','Checked LinkedIn · company sites · your CRM'],
      ['leads',{title:'38 matches',meta:'top 3 shown',rows:[
        ['Harbor Logistics','420 staff · Dana Kim, VP Sales','Hired 3 reps this month','#2d6a73'],
        ['Northpoint Freight','210 staff · Mark Ellis, VP Sales','Opened a site in Newark','#7a4bb0'],
        ['Bluewater Shipping','140 staff · Sara Quinn, Head of Sales','New regional territory','#2f6fd6']]}],
      ['ai','None of the 38 are in your CRM yet. Openers are written in your voice, from your past messages.'],
      ['mail',{label:'LinkedIn opener',count:'1 of 38',to:'Dana Kim · Harbor Logistics',subject:'Connection request',body:'Hi Dana, saw Harbor <mark>brought on three new reps</mark> this month. We help logistics sales teams get new reps selling sooner. Worth a quick chat?'}],
      ['ai','Send 20 a day from your account, spread through the day?'],
      ['them','Yes, start tomorrow.'],
      ['ok','✓ 38 queued · logged in your CRM']
    ],
    reply: [
      ['sys','New LinkedIn reply · Mark Ellis, Northpoint Freight'],
      ['them','Thanks for reaching out. Good timing, we’re growing the team. What does next week look like?'],
      ['ai','Glad to hear it, Mark. I have Tuesday at 10 or Wednesday at 2 Eastern. Which suits you?'],
      ['them','Wednesday at 2'],
      ['cal',{day:'Wed, Dec 23',rows:[['1pm','Demo · Bluewater','You'],['2pm','Intro call · Mark Ellis, Northpoint','You',1],['3pm']]}],
      ['ai','Booked. The invite and video link are with you and Mark.'],
      ['ok','✓ Deal moved to Meeting set · reminder the day before']
    ],
    inv: [
      ['sys','Week ending Dec 11 · 4 timesheets in'],
      ['doc',{name:'Timesheets · Week 50',po:'SOW limits',cols:['Hours','Limit'],more:'12 more consultants match',rows:[
        ['MK','M. Kaplan · Acme rollout','40','40'],
        ['JL','J. Lee · Acme rollout','38','38'],
        ['RN','R. Nair · Delta audit','46','40'],
        ['SO','S. Ortiz · Delta audit','32','32']]}],
      ['ai','15 of 16 match. Raj Nair billed 46 hours on Delta, but the SOW caps him at 40.'],
      ['them','Invoice the rest. I’ll ask Delta to approve the extra 6.'],
      ['ai','Invoices sent. Raj’s week is held with a note.'],
      ['ok','✓ 15 invoiced · 1 held']
    ],
    notes: [
      ['sys','Call ended · Corbin Legal intake · 32 min'],
      ['ai','Notes saved to Corbin Legal: two associate roles, litigation, start by March, fee agreed at 22%.'],
      ['sys','Created 2 roles · set next steps'],
      ['ai','Follow-up email drafted with the role summary and fee terms for your OK.'],
      ['them','Looks good, send it.'],
      ['ok','✓ Sent · reminder set for Friday']
    ],
    sup: [
      ['sys','Sat 11:42pm · message to your engineers'],
      ['them','Interview invites just went out with last week’s video link.'],
      ['ai','On it. Checking the logs now.'],
      ['sys','Cause found · Zoom changed how it returns links today'],
      ['ai','Fixed. 2 invites were affected. Both candidates and the client have the right link now.'],
      ['them','That was quick, thank you.'],
      ['ok','✓ Ticket closed in 18 min · in your monthly report']
    ]
  };

  function bubble(kind, text, label){
    var d = document.createElement('div');
    if (kind === 'cal'){
      d.className = 'calcard';
      var html = '<div class="cal-h"><svg><use href="#i-cal"/></svg>Google Calendar<span>' + text.day + '</span></div>';
      text.rows.forEach(function(r){
        html += '<div class="cal-row"><time>' + r[0] + '</time><div>' +
          (r[1] ? '<div class="ev ' + (r[3] ? 'new' : 'busy') + '">' + r[1] + (r[2] ? '<small>' + r[2] + '</small>' : '') + '</div>' : '') +
          '</div></div>';
      });
      d.innerHTML = html; return d;
    }
    if (kind === 'leads'){
      d.className = 'xcard';
      var h = '<div class="x-h"><svg><use href="#i-target"/></svg>' + text.title + '<span>' + text.meta + '</span></div>';
      text.rows.forEach(function(r, i){
        h += '<div class="lrow" style="--k:' + i + '"><span class="logo-sq" style="--lc:' + r[3] + '">' + r[0].split(' ').map(function(w){return w[0];}).slice(0,2).join('') + '</span>' +
          '<div><b>' + r[0] + '</b><small>' + r[1] + '</small><span class="sig">' + r[2] + '</span></div>' +
          '<span class="vstat" style="--k:' + i + '"><i class="chk">checking…</i><i class="ok">✓ verified</i></span></div>';
      });
      d.innerHTML = h; return d;
    }
    if (kind === 'mail'){
      d.className = 'xcard mail';
      d.innerHTML = '<div class="x-h"><svg><use href="#i-inbox"/></svg>' + (text.label || 'Draft opener') + '<span>' + (text.count || '1 of 12') + '</span></div>' +
        '<div class="to"><span>To</span><b>' + text.to + '</b><span>Subject</span><b>' + text.subject + '</b></div><p>' + text.body + '</p>';
      return d;
    }
    if (kind === 'doc'){
      d.className = 'xcard doc';
      var g = '<span class="scan"></span><div class="x-h"><svg><use href="#i-doc"/></svg>' + text.name + '<span>vs ' + text.po + '</span></div>' +
        '<div class="drow head"><span>#</span><span>Item</span><span class="n">' + ((text.cols||[])[0] || 'Billed') + '</span><span class="n">' + ((text.cols||[])[1] || 'PO') + '</span><span></span></div>';
      text.rows.forEach(function(r, i){
        var bad = r[3] !== r[2];
        g += '<div class="drow' + (bad ? ' flag' : '') + '" style="--k:' + i + '"><code>' + r[0] + '</code><span>' + r[1] + '</span>' +
          '<span class="n billed">' + r[2] + '</span><span class="n">' + r[3] + '</span>' +
          '<span class="st ' + (bad ? 'bad">!' : 'good">✓') + '</span></div>';
      });
      d.innerHTML = g + '<div class="more">✓ ' + text.more + '</div>';
      return d;
    }
    if (kind === 'sys' || kind === 'ok' || kind === 'warn'){
      d.className = 'sys' + (kind === 'sys' ? '' : ' ' + kind);
      d.textContent = text; return d;
    }
    d.className = 'msg ' + (kind === 'photo' ? 'them' : kind);
    if (label){ var b = document.createElement('span'); b.className = 'by'; b.textContent = label; d.appendChild(b); }
    if (kind === 'photo'){ var t = document.createElement('span'); t.className = 'thumb'; d.appendChild(t); }
    d.appendChild(document.createTextNode(text));
    return d;
  }
  function typing(){
    var d = document.createElement('div');
    d.className = 'msg ai typing';
    d.innerHTML = '<i></i><i></i><i></i>';
    return d;
  }
  function trim(box){ while (box.children.length > 14) box.removeChild(box.firstChild); }

  async function play(box, steps, vis, labels){
    for (var i = 0; i < steps.length; i++){
      var k = steps[i][0], t = steps[i][1];
      await until(vis);
      if (i === 0 && k !== 'ai'){
        // open each loop immediately so the chat never sits empty
      } else if (k === 'ai'){
        await sleep(450);
        var ty = typing(); box.appendChild(ty);
        await sleep(Math.min(1900, 700 + t.length * 13));
        if (ty.parentNode) ty.parentNode.removeChild(ty);
      } else if (k === 'them' || k === 'photo'){
        await sleep(1000 + Math.min(900, t.length * 12));
      } else {
        await sleep(700);
      }
      box.appendChild(bubble(k, t, labels && labels[k === 'photo' ? 'them' : k]));
      trim(box);
      var hold = {cal:1400, leads:2600, mail:2200, doc:3000}[k];
      if (hold) await sleep(hold);
    }
  }
  function renderStatic(box, steps, labels){
    box.innerHTML = '';
    steps.forEach(function(s){ box.appendChild(bubble(s[0], s[1], labels && labels[s[0] === 'photo' ? 'them' : s[0]])); });
  }

  // agent cards: each loops its own conversation
  Array.prototype.forEach.call(document.querySelectorAll('.thread[data-s]'), function(box, idx){ safe(function(){
    var steps = SCRIPTS[box.getAttribute('data-s')];
    if (!steps) return;
    renderStatic(box, steps);
    var vis = watch(box);
    return (async function loop(){
      await until(vis);
      await sleep(idx * 700);
      for(;;){
        box.innerHTML = '';
        await play(box, steps, vis);
        await sleep(4200);
        box.classList.add('fading'); await sleep(450);
        box.classList.remove('fading');
      }
    })();
  }); });

  // ── hero dashboard: a week of work from the client's Groundwork team
  // [colour, icon, what happened, detail, pill class, pill text, kpi to bump, by how much]
  var POOL = [
    ['brand','i-check','Went live','Applicant screening for the Boston roles','p-done','Live','wf',1],
    ['jade','i-shield','Fixed','Calendar app changed its API, scheduling updated','p-done','Fixed',null,0],
    ['flame','i-inbox','Your ticket','Add a "client feedback" field to candidates','p-done','Done','hrs',2],
    ['blue','i-chat','Weekly call','New idea: weekly pipeline email to each client','p-hand','Priced','hrs',3],
    ['teal','i-doc','Report','Monday pipeline summary sent to the partners','p-done','Sent','hrs',1],
    ['brand','i-check','Went live','Timesheets checked against every SOW','p-done','Live','wf',1],
    ['jade','i-shield','Monitoring','All workflows healthy, 0 open issues','p-done','OK','hrs',2],
    ['amber','i-target','Spec ready','Client acquisition workflow, waiting for your yes','p-you','Your call',null,0]
  ];
  var feed = document.getElementById('feed');
  var K = {wf: document.getElementById('k-wf'), hrs: document.getElementById('k-hrs')};
  function bump(key, n){
    var el = K[key]; if (!el || !n) return;
    el.textContent = String(parseInt(el.textContent, 10) + n);
    el.classList.add('bump'); setTimeout(function(){ el.classList.remove('bump'); }, 900);
  }
  var DAYS = ['Mon','Tue','Wed','Thu','Fri'];
  if (feed) safe(function(){
    var fvis = watch(document.getElementById('app'));
    return (async function(){
      var i = 0;
      await sleep(2200);
      for(;;){
        await until(fvis);
        var e = POOL[i++ % POOL.length];
        var row = document.createElement('div');
        row.className = 'row new';
        var ink = e[0] === 'amber' ? ';color:#171310' : '';
        row.innerHTML = '<span class="av" style="background:var(--' + e[0] + ')' + ink + '"><svg><use href="#' + e[1] + '"/></svg></span>' +
          '<span class="what"><span class="who">' + e[2] + '</span> · ' + e[3] + '</span>' +
          '<span class="pill ' + e[4] + '">' + e[5] + '</span><time>' + DAYS[i % 5] + '</time>';
        feed.insertBefore(row, feed.firstChild);
        setTimeout(function(r){ r.classList.remove('new'); }.bind(null, row), 1600);
        while (feed.children.length > 6) feed.removeChild(feed.lastChild);
        bump(e[6], e[7]);
        // keep the example believable if someone leaves the page open for hours
        if (i % 40 === 0){ K.wf.textContent = '7'; K.hrs.textContent = '38'; }
        await sleep(3400);
      }
    })();
  });

  // ── brief → plan: the owner's brief types itself, then the plan fills in
  var q = document.getElementById('brief-q');
  var full = q ? q.textContent : '';
  var steps = Array.prototype.slice.call(document.querySelectorAll('#brief .step'));
  var live = document.getElementById('brief-live');
  if (q && live) safe(function(){
    var bvis = watch(document.getElementById('brief'));
    return (async function(){
      for(;;){
        await until(bvis);
        live.classList.add('off');
        steps.forEach(function(s){ s.classList.add('pending'); s.classList.remove('hot'); });
        var caret = document.createElement('span'); caret.className = 'caret';
        q.textContent = ''; q.appendChild(caret);
        for (var c = 0; c < full.length; c++){
          q.insertBefore(document.createTextNode(full[c]), caret);
          await sleep(full[c] === ' ' ? 20 : 32);
        }
        caret.remove();
        await sleep(600);
        for (var s = 0; s < steps.length; s++){
          steps[s].classList.remove('pending'); steps[s].classList.add('hot');
          await sleep(750);
          steps[s].classList.remove('hot');
        }
        live.classList.remove('off');
        await sleep(6000);
      }
    })();
  });
})();

/* Turns the "What we build" grid into a slowly turning ring of cards.
   The conversation loop above already plays each card's thread; this part only
   moves the cards.

   Motion model: `pos` is where the ring is pointing, in cards (0 = first card
   front and centre, 2.5 = halfway between the third and fourth). Every DWELL ms
   `target` steps forward by one and `pos` eases toward it, so the ring glides to
   the next card and then holds still long enough to read it. Dragging moves
   `pos` directly; letting go snaps to the nearest card. */
(function(){
  var ring = document.getElementById('ring');
  var stage = document.getElementById('ring-stage');
  var tabsBox = document.getElementById('ring-tabs');
  if (!ring || !stage) return;
  // reduced motion: leave the original grid in place
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var cards = Array.prototype.slice.call(ring.querySelectorAll('.field'));
  var N = cards.length;
  if (N < 3) return;

  var DWELL = 5200;          // ms a card sits at the front before the ring turns
  var EASE_TAU = 260;        // ms; bigger = lazier glide between cards
  var STEP = 360 / N;        // degrees between neighbouring cards

  var pos = 0, target = 0, held = 0;
  var radius = 340, cardW = 340;
  var paused = false, onScreen = true, dragging = null;
  var lastFront = -1;

  // Side notes, keyed by each card's conversation id (data-s). Every line restates
  // or narrows something the card copy already says.
  var NOTES = {
    crm:    {does:['Candidates, clients, roles and engagements','Kept current from email, calendar and calls','Answers questions about your own pipeline'],
             back:'You decide what it sends. Drafts wait for your OK.',
             tools:'Gmail · Outlook · your ATS · Slack'},
    screen: {does:['Asks your screening questions','Scores each answer against the brief','Books the good ones with a recruiter'],
             back:'Borderline applicants come to a person with the answers attached.',
             tools:'Text · email · job boards · your CRM'},
    book:   {does:['Matches candidate and client calendars','Sends invites with the video link','Handles every reschedule'],
             back:'Anything that clashes with a rule you set comes to you.',
             tools:'Google · Outlook · Zoom · Teams'},
    lead:   {does:['Spots companies hiring, growing or changing','Verifies the right contact','Drafts an opener you approve'],
             back:'You see the list and the drafts. You decide who hears from you.',
             tools:'Slack · your CRM · email'},
    inv:    {does:['Reads every timesheet','Checks it against the contract or SOW','Invoices the ones that match'],
             back:'Only what doesn’t match, flagged line by line.',
             tools:'Billing inbox · QuickBooks · Xero'},
    notes:  {does:['Writes notes on the right record','Creates roles and next steps','Drafts the follow-up email'],
             back:'Nothing goes to a client or candidate without your OK.',
             tools:'Zoom · Teams · your CRM'}
  };

  function mod(n, m){ return ((n % m) + m) % m; }
  function front(){ return mod(Math.round(pos), N); }

  ring.classList.add('ring-on');

  // ── tabs, one per card, coloured with that card's accent
  var tabs = cards.map(function(card, i){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'ring-tab'; b.setAttribute('role', 'tab');
    b.style.setProperty('--acc', getComputedStyle(card).getPropertyValue('--acc'));
    b.innerHTML = '<i></i>' + card.querySelector('.h3').textContent + '<span class="bar"></span>';
    b.addEventListener('click', function(){ goTo(i); });
    tabsBox.appendChild(b);
    card.setAttribute('aria-roledescription', 'slide');
    card.setAttribute('aria-label', (i + 1) + ' of ' + N);
    return b;
  });
  var notes = ['left', 'right'].map(function(side){
    var el = document.createElement('div');
    el.className = 'ring-note ' + side;
    stage.appendChild(el);
    return el;
  });
  var noteTimer = null;
  function fillNotes(i){
    var card = cards[i], thread = card.querySelector('.thread[data-s]');
    var n = thread && NOTES[thread.getAttribute('data-s')];
    if (!n) return;
    var acc = getComputedStyle(card).getPropertyValue('--acc');
    var name = card.querySelector('.h3').textContent;
    notes[0].style.setProperty('--acc', acc);
    notes[1].style.setProperty('--acc', acc);
    notes[0].innerHTML = '<div class="eyebrow-n">Handles on its own<i></i></div><ul>' +
      n.does.map(function(d){ return '<li>' + d + '</li>'; }).join('') + '</ul>';
    notes[1].innerHTML = '<div class="eyebrow-n"><i></i>' + name + ' · hands back</div><p>' + n.back +
      '</p><div class="rule"></div><div class="eyebrow-n">Works inside</div><div class="tools">' + n.tools + '</div>';
  }
  // fade out, swap the words while invisible, fade back in
  function swapNotes(i){
    clearTimeout(noteTimer);
    notes.forEach(function(el){ el.classList.add('swap'); });
    noteTimer = setTimeout(function(){
      fillNotes(i);
      notes.forEach(function(el){ el.classList.remove('swap'); });
    }, 300);
  }

  var count = document.createElement('span');
  count.className = 'ring-count';
  tabsBox.parentNode.insertBefore(count, tabsBox.nextSibling);

  // shortest way round to card i
  function goTo(i){
    var d = mod(i - target, N);
    if (d > N / 2) d -= N;
    target += d; held = 0;
  }
  function step(n){ target = Math.round(target) + n; held = 0; }
  document.getElementById('ring-prev').addEventListener('click', function(){ step(-1); });
  document.getElementById('ring-next').addEventListener('click', function(){ step(1); });
  ring.addEventListener('keydown', function(e){
    if (e.key === 'ArrowRight'){ step(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft'){ step(-1); e.preventDefault(); }
  });

  // ── size: card width follows the viewport, radius follows the card width
  function layout(){
    var vw = document.documentElement.clientWidth;
    cardW = Math.min(340, Math.round(vw * 0.8));
    // the distance at which N cards of this width just touch, plus breathing room
    radius = Math.round((cardW / 2) / Math.tan(Math.PI / N) + (vw < 640 ? 24 : 70));
    ring.style.setProperty('--card-w', cardW + 'px');
    var tallest = 0;
    cards.forEach(function(c){ tallest = Math.max(tallest, c.offsetHeight); });
    ring.style.setProperty('--stage-h', (tallest + 70) + 'px');

    // How far the side cards (one step round the ring) reach from the centre on
    // screen: their outer edge, projected through the stage's perspective.
    var th = 2 * Math.PI / N;
    var ex = (cardW / 2) * Math.cos(th) + radius * Math.sin(th);
    var ez = -(cardW / 2) * Math.sin(th) + radius * Math.cos(th) - radius;
    var edge = Math.round(ex * 1600 / (1600 - ez));
    // notes only when each side has room for a readable column
    var room = vw / 2 - edge - 40 - 32;
    var noteW = Math.min(250, room);
    ring.style.setProperty('--edge', edge + 'px');
    ring.style.setProperty('--note-w', noteW + 'px');
    ring.classList.toggle('has-notes', noteW >= 180);
  }
  layout();
  window.addEventListener('resize', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);

  // ── render one frame: place every card on the circle
  function render(t){
    var sway = Math.sin(t / 2600) * 1.6;   // a slow idle drift so the ring never looks frozen
    cards.forEach(function(card, i){
      var off = i - pos;
      off = mod(off + N / 2, N) - N / 2;   // wrap so every card takes the short way round
      var deg = off * STEP + sway;
      var c = Math.cos(deg * Math.PI / 180);
      var near = (c + 1) / 2;              // 1 at the front, 0 directly behind
      card.style.transform = 'translateZ(' + (-radius) + 'px) rotateY(' + deg.toFixed(2) + 'deg) translateZ(' + radius + 'px)';
      // front half of the ring is solid so nothing ghosts through it; the back half fades out
      card.style.opacity = (c >= 0 ? 1 : Math.max(0, 1 + c / 0.6) * 0.55).toFixed(3);
      card.style.zIndex = Math.round(near * 100);
      // side cards go slightly grey and soft so the front one reads first
      card.style.filter = c > 0.95 ? '' : 'saturate(' + (0.55 + 0.45 * c).toFixed(2) + ') brightness(' + (0.9 + 0.1 * c).toFixed(3) + ')' + (c < 0.2 ? ' blur(' + ((0.2 - c) * 2.2).toFixed(1) + 'px)' : '');
    });
    var f = front();
    if (f !== lastFront){
      lastFront = f;
      cards.forEach(function(c, i){
        var on = i === f;
        c.classList.toggle('is-front', on);
        c.setAttribute('aria-hidden', on ? 'false' : 'true');
        tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      });
      count.textContent = (f + 1) + ' / ' + N;
      swapNotes(f);
    }
    tabs.forEach(function(tb, i){
      tb.querySelector('.bar').style.transform = 'scaleX(' + (i === f ? Math.min(held / DWELL, 1) : 0) + ')';
    });
  }

  var last = performance.now();
  function frame(t){
    var dt = Math.min(t - last, 250); last = t;   // capped so a long stall (tab switch) doesn't jump the ring
    if (!dragging){
      pos += (target - pos) * (1 - Math.exp(-dt / EASE_TAU));
      if (Math.abs(target - pos) < 0.001) pos = target;
      var settled = Math.abs(target - pos) < 0.02;
      if (settled && !paused && onScreen && !document.hidden){
        held += dt;
        if (held >= DWELL){ target += 1; held = 0; }
      }
    }
    if (onScreen) render(t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if ('IntersectionObserver' in window){
    new IntersectionObserver(function(es){ onScreen = es[es.length - 1].isIntersecting; }, {threshold:0.15}).observe(stage);
  }

  // hovering the ring (mouse only) or focusing inside it holds the current card
  stage.addEventListener('mouseenter', function(){ paused = true; });
  stage.addEventListener('mouseleave', function(){ paused = false; });
  ring.addEventListener('focusin', function(){ paused = true; });
  ring.addEventListener('focusout', function(){ paused = false; });

  // ── drag / swipe to spin; a short tap on a side card brings it to the front
  stage.addEventListener('pointerdown', function(e){
    if (e.button !== undefined && e.button !== 0) return;
    dragging = {x: e.clientX, y: e.clientY, pos0: pos, moved: false, id: e.pointerId, card: e.target.closest('.field')};
  });
  window.addEventListener('pointermove', function(e){
    if (!dragging || e.pointerId !== dragging.id) return;
    var dx = e.clientX - dragging.x;
    if (!dragging.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - dragging.y)){
      dragging.moved = true; stage.classList.add('dragging');
      try { stage.setPointerCapture(e.pointerId); } catch(_){}
    }
    if (dragging.moved) pos = dragging.pos0 - dx / (cardW * 0.85);
  });
  function release(e){
    if (!dragging || e.pointerId !== dragging.id) return;
    if (dragging.moved){
      target = Math.round(pos); held = 0;
    } else if (dragging.card){
      var i = cards.indexOf(dragging.card);
      if (i !== front()) goTo(i);
    }
    dragging = null; stage.classList.remove('dragging');
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
})();

/* Contact form: posts to /api/contact, which emails it to us. Without JS the
   form still posts, but the visitor would land on raw JSON, so JS is the path. */
(function(){
  var form = document.getElementById('contact');
  if (!form) return;
  var status = document.getElementById('contact-status');
  var btn = form.querySelector('button[type="submit"]');
  function say(text, cls){ status.textContent = text; status.className = 'f-status' + (cls ? ' ' + cls : ''); }

  form.addEventListener('submit', function(e){
    e.preventDefault();
    var data = {};
    Array.prototype.forEach.call(form.elements, function(el){ if (el.name) data[el.name] = el.value; });
    var bad = null;
    [['name', data.name.trim()], ['email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())], ['message', data.message.trim().length >= 5]]
      .forEach(function(c){
        var el = form.elements[c[0]];
        el.setAttribute('aria-invalid', c[1] ? 'false' : 'true');
        if (!c[1] && !bad) bad = el;
      });
    if (bad){ say('Please add your name, a valid email and what you want built.', 'err'); bad.focus(); return; }

    btn.disabled = true; say('Sending…');
    fetch(form.action, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data)})
      .then(function(r){ return r.json().catch(function(){ return {ok:false}; }); })
      .then(function(res){
        if (res.ok){ if (window.fbq) fbq('track', 'Lead'); form.reset(); say('Thanks. It’s with us, and we’ll reply within one business day.', 'ok'); }
        else say(res.error || 'That didn’t send. Please email azi@trygroundworksolutions.com.', 'err');
      })
      .catch(function(){ say('That didn’t send. Please email azi@trygroundworksolutions.com.', 'err'); })
      .then(function(){ btn.disabled = false; });
  });
})();

/* Hero email box: carries the email down to the contact form and opens it there,
   so one form still sends everything. */
(function(){
  var cap = document.getElementById('capture');
  var form = document.getElementById('contact');
  if (!cap || !form) return;
  cap.addEventListener('submit', function(e){
    e.preventDefault();
    var v = cap.querySelector('input').value.trim();
    if (v && form.elements.email) form.elements.email.value = v;
    form.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center'});
    var next = v ? form.elements.name : form.elements.email;
    if (next) setTimeout(function(){ next.focus({preventScroll: true}); }, 450);
  });
})();

/* Hero headline: "Your ___, built and run for you." The middle line cycles
   through what we build, ending on "next big idea". It sits on
   its own line so changing its width never pushes the other words around.
   Reduced motion: stays on the first phrase. */
(function(){
  var box = document.getElementById('rot');
  if (!box) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var WORDS = ['custom CRM','candidate sourcing','client acquisition','interview scheduling','CV screening',
               'lead prospecting','ATS sync','client reports','proposal drafts','timesheet checks',
               'placement billing','call notes','next big idea'];
  var i = 0;
  // Azi 2026-12-15 "these dont fit": a long phrase shrinks until it fits its line instead of being cut off.
  function fit(w){
    w.style.fontSize = '';
    var room = box.clientWidth, need = w.scrollWidth;
    if (room && need > room) w.style.fontSize = (Math.floor(room / need * 100) / 100 - 0.01) + 'em';
  }
  var first = box.querySelector('.rot-w'); if (first) fit(first);
  window.addEventListener('resize', function(){ var w = box.querySelector('.rot-w:not(.out)'); if (w) fit(w); });
  setInterval(function(){
    if (document.hidden) return;
    i = (i + 1) % WORDS.length;
    var old = box.querySelector('.rot-w');
    var next = document.createElement('span');
    next.className = 'rot-w in';
    next.textContent = WORDS[i] + ',';
    box.appendChild(next);
    fit(next);
    if (old){ old.classList.add('out'); setTimeout(function(){ old.remove(); }, 520); }
    setTimeout(function(){ next.classList.remove('in'); }, 30);
  }, 2300);
})();

/* ── Page polish: sections rise in gently as they scroll into view. Skipped under reduced motion. */
(function(){
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var sel = '.s-head, .pipe li, .feat, .firm, .col, .stepcard, .plan-card, .build-fee, .included, .split-copy, .split > .card, .teaser, .per-job, .faq details, .term, .stat, .side-card, .ptable-wrap, .closer';
  var items = Array.prototype.filter.call(document.querySelectorAll(sel), function(n){ return !n.closest('#ring, .hero, .page-hero'); });
  if ('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add('on'); io.unobserve(e.target); } });
    }, {rootMargin:'0px 0px -8% 0px'});
    items.forEach(function(n){
      var sib = n.parentElement ? Array.prototype.indexOf.call(n.parentElement.children, n) : 0;
      n.style.setProperty('--rd', Math.min(sib, 6) * 70 + 'ms');
      n.classList.add('rv'); io.observe(n);
    });
  }
})();

/* ── "Your week": the centrepiece (glass version, 2026-12-17). One person's working week
   as 40 hour tiles. Grey dashed tiles are admin, white tiles are client and candidate
   time. Drag across the grey hours (or press "Hand it all off") and they flip to
   Groundwork blue: a dot flies from each hour into the counter, a live log says what
   got done, and a ring shows how much of the week is now spent with people. Two
   sliders turn it into hours and dollars back per month, from the visitor's own
   numbers. On the home page (data-set="home") a switch picks Recruiting, Consulting
   or Sales. Until someone touches it, a pointer demos it by itself.
   Any element with class "wk" gets one; data-set picks the role. */
(function(){
  var boxes = document.querySelectorAll('.wk');
  if (!boxes.length) return;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(pointer:fine)').matches;
  var sleep = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); };
  var SETS = {
    recruiting: {who:'A recruiter’s week', admin:['ATS updates','Scheduling','Chasing replies','Call notes','CV formatting','Reference checks','Client updates','Timesheets','Invoicing','Job posts','Data entry','Follow-ups'],
                 people:['Candidate call','Client call','Interview','Sourcing call','Offer chat','Pitch meeting','Briefing']},
    consulting: {who:'A consultant’s week', admin:['Meeting notes','Timesheets','Proposal draft','Desk research','CRM updates','Status report','Invoicing','Scheduling','Slide formatting','Follow-ups','Expense reports','Data pulls'],
                 people:['Client workshop','Client call','Analysis','Partner review','Pitch','Site visit','Strategy session']},
    sales:      {who:'A sales rep’s week', admin:['CRM updates','Lead research','List building','Chasing replies','Call notes','Follow-ups','Scheduling','Pipeline report','Data entry','Proposal draft','Quote prep','Writing openers'],
                 people:['Discovery call','Demo','Prospect call','Negotiation','Client meeting','Pitch','Renewal call']}
  };
  // what "handled" looks like for each kind of hour (the live log)
  var DONE = {
    'ATS updates':'ATS updated after every call','Scheduling':'Interview booked for Tue 2:00','Chasing replies':'3 replies chased in your voice',
    'Call notes':'Call notes written and filed','CV formatting':'CV formatted to your template','Reference checks':'Reference requests sent',
    'Client updates':'Client update sent','Timesheets':'Timesheets collected','Invoicing':'Invoices sent','Job posts':'Role posted to 4 job boards',
    'Data entry':'CRM records cleaned up','Follow-ups':'Follow ups sent to every lead','Meeting notes':'Meeting notes sent to the client',
    'Proposal draft':'Proposal drafted from past work','Desk research':'Research brief ready','CRM updates':'CRM updated from your inbox',
    'Status report':'Status report sent','Slide formatting':'Deck formatted','Expense reports':'Expenses filed','Data pulls':'Data pulled into the model',
    'Lead research':'40 new leads researched','List building':'List built from your best clients','Pipeline report':'Pipeline report sent',
    'Quote prep':'Quote prepared','Writing openers':'Openers written in your voice'
  };
  // which of the 40 hours are admin (1), fixed so the picture is the same every visit
  var MAP = '1101001101100110100110011011001101011001';
  var DAYS = ['Mon','Tue','Wed','Thu','Fri'], HOURS = ['9','10','11','12','1','2','3','4'];
  var PEOPLE = MAP.split('').filter(function(x){ return x === '0'; }).length;

  Array.prototype.forEach.call(boxes, function(box){
    var asked = box.getAttribute('data-set');
    var tabs = !SETS[asked];                       // "home" (or anything else) gets the role switch
    var setKey = tabs ? 'recruiting' : asked;
    box.innerHTML =
      '<div class="wk-sheen"></div>' +
      '<div class="wk-cur"><svg viewBox="0 0 24 24"><path d="M5 3l14 8-6.2 1.6L10 19z"/></svg></div>' +
      '<div class="wk-top"><span class="wk-who"></span>' +
      (tabs ? '<div class="wk-seg"><span class="pill"></span><button type="button" data-set="recruiting" class="on">Recruiting</button><button type="button" data-set="consulting">Consulting</button><button type="button" data-set="sales">Sales</button></div>' : '') +
      '</div>' +
      '<div class="wk-grid" role="group" aria-label="One working week, by the hour. Grey hours are admin; click or drag across them to hand them to Groundwork."></div>' +
      '<div class="wk-log" aria-live="polite"></div>' +
      '<div class="wk-out">' +
        '<div class="wk-ringwrap"><div class="wk-ring"><svg viewBox="0 0 44 44"><circle class="bg" cx="22" cy="22" r="18"/><circle class="fg" cx="22" cy="22" r="18" stroke-dasharray="113.1" stroke-dashoffset="113.1"/></svg><b class="wk-pct">0%</b></div><span>of the week with people</span></div>' +
        '<div class="k"><b class="wk-hrs">0</b><span>hours back a month</span></div>' +
        '<div class="k"><b class="wk-val">$0</b><span>of time back a month</span></div>' +
      '</div>' +
      '<div class="wk-ctl"><label>People on your team <output class="o-n">10</output><input type="range" class="wk-n" min="1" max="50" value="10"></label>' +
      '<label>Their hour is worth <output class="o-r">$120</output><input type="range" class="wk-r" min="40" max="300" step="10" value="120"></label>' +
      '<button type="button" class="wk-all">Hand it all off</button></div>' +
      '<p class="wk-hint">Drag across the grey hours to hand them off</p>';

    var grid = box.querySelector('.wk-grid'), log = box.querySelector('.wk-log'), who = box.querySelector('.wk-who');
    var hrsEl = box.querySelector('.wk-hrs'), valEl = box.querySelector('.wk-val'), pctEl = box.querySelector('.wk-pct'), ringFg = box.querySelector('.wk-ring .fg');
    var nEl = box.querySelector('.wk-n'), rEl = box.querySelector('.wk-r'), allBtn = box.querySelector('.wk-all'), cur = box.querySelector('.wk-cur');
    var tiles = [], touched = false, painting = null;

    function build(){
      var set = SETS[setKey], html = '<span></span>' + DAYS.map(function(d){ return '<span class="wk-d">' + d + '</span>'; }).join('');
      var ai = 0, pi = 0;
      for (var r = 0; r < 8; r++){
        html += '<span class="wk-h">' + HOURS[r] + '</span>';
        for (var c = 0; c < 5; c++){
          var admin = MAP.charAt(c * 8 + r) === '1';
          var label = admin ? set.admin[ai++ % set.admin.length] : set.people[pi++ % set.people.length];
          html += admin
            ? '<button type="button" class="wk-t" data-r="' + r + '" data-c="' + c + '" data-l="' + label + '" aria-pressed="false" aria-label="' + DAYS[c] + ' ' + HOURS[r] + ': ' + label + '"><span class="f">' + label + '</span><span class="b">' + label + '</span></button>'
            : '<span class="wk-t p"><span class="f">' + label + '</span></span>';
        }
      }
      grid.innerHTML = html;
      tiles = Array.prototype.slice.call(grid.querySelectorAll('button.wk-t'));
      who.textContent = set.who;
    }
    function on(t){ return t.classList.contains('on'); }
    function setTile(t, v, delay, spark){
      if (on(t) === v) return;
      delay = delay || 0;
      t.style.setProperty('--dl', delay + 'ms');
      t.classList.toggle('on', v); t.setAttribute('aria-pressed', v ? 'true' : 'false');
      if (v) setTimeout(function(){ if (on(t)){ if (spark !== false) fly(t); say(DONE[t.getAttribute('data-l')] || t.getAttribute('data-l') + ' handled'); } }, delay + 250);
    }

    // a dot flies from the hour into the counter, which bumps when it lands
    var flying = 0;
    function fly(t){
      if (calm || flying > 14 || !document.body.animate) return;
      var a = t.getBoundingClientRect(), b = hrsEl.getBoundingClientRect();
      var s = document.createElement('i'); s.className = 'wk-spark'; document.body.appendChild(s); flying++;
      var x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + 14, y1 = b.top + b.height / 2;
      var mx = (x0 + x1) / 2 + (Math.random() * 80 - 40), my = Math.min(y0, y1) - 60 - Math.random() * 40;
      s.animate([
        {transform:'translate(' + x0 + 'px,' + y0 + 'px) scale(1)', opacity:1},
        {transform:'translate(' + mx + 'px,' + my + 'px) scale(1.3)', opacity:1, offset:.5},
        {transform:'translate(' + x1 + 'px,' + y1 + 'px) scale(.4)', opacity:.2}
      ], {duration:700, easing:'cubic-bezier(.5,0,.3,1)'}).onfinish = function(){
        s.remove(); flying--; hrsEl.classList.add('pop'); setTimeout(function(){ hrsEl.classList.remove('pop'); }, 180);
      };
    }

    // live log: newest line slides in at the bottom, older ones drift up and fade
    var lines = [], lastSay = 0;
    function say(text){
      var now = Date.now(); if (now - lastSay < 160) return; lastSay = now;
      var d = document.createElement('div'); d.innerHTML = '<i></i><span></span><time>just now</time>'; d.querySelector('span').textContent = text;
      d.style.transform = 'translateY(22px)'; d.style.opacity = '0'; log.appendChild(d); lines.unshift(d);
      lines.slice(3).forEach(function(l){ l.style.opacity = '0'; l.style.transform = 'translateY(-66px)'; setTimeout(function(){ l.remove(); }, 500); });
      lines = lines.slice(0, 3);
      var keep = lines.slice();
      requestAnimationFrame(function(){ requestAnimationFrame(function(){
        keep.forEach(function(l, i){ if (lines.indexOf(l) > -1){ l.style.transform = 'translateY(' + (-i * 22) + 'px)'; l.style.opacity = String(1 - i * .36); } });
      }); });
    }

    // hours and dollars back a month (visitor's own team size and hourly value); ring = share of the week with people
    var shown = {h:0, v:0, p:PEOPLE / 40}, raf = 0;
    function update(){
      var handed = tiles.filter(on).length, n = +nEl.value, rate = +rEl.value;
      box.querySelector('.o-n').textContent = n; box.querySelector('.o-r').textContent = '$' + rate;
      [nEl, rEl].forEach(function(el){ el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min)) * 100 + '%'); });
      allBtn.textContent = handed === tiles.length ? 'Put it back' : 'Hand it all off';
      var h = handed * n * 4.33, v = h * rate, p = PEOPLE / (40 - handed);
      cancelAnimationFrame(raf);
      var s0 = {h:shown.h, v:shown.v, p:shown.p}, t0 = performance.now();
      function paint(e){
        shown.h = s0.h + (h - s0.h) * e; shown.v = s0.v + (v - s0.v) * e; shown.p = s0.p + (p - s0.p) * e;
        hrsEl.textContent = Math.round(shown.h).toLocaleString('en-US');
        valEl.textContent = '$' + Math.round(shown.v).toLocaleString('en-US');
        pctEl.textContent = Math.round(shown.p * 100) + '%';
        ringFg.style.strokeDashoffset = String(113.1 * (1 - shown.p));
      }
      if (calm) return paint(1);
      (function step(now){
        var k = Math.min(1, (now - t0) / 700); paint(1 - Math.pow(1 - k, 3));
        if (k < 1) raf = requestAnimationFrame(step);
      })(t0);
    }
    function wave(v){
      tiles.forEach(function(t, i){ setTile(t, v, calm ? 0 : (+t.getAttribute('data-c') * 90 + +t.getAttribute('data-r') * 45), v && i % 2 === 0); });
      setTimeout(update, calm ? 0 : 450);
    }
    function touch(){ if (!touched){ touched = true; box.classList.add('used'); cur.style.opacity = '0'; } }

    allBtn.addEventListener('click', function(e){ if (e.isTrusted) touch(); wave(!tiles.every(on)); });
    [nEl, rEl].forEach(function(el){ el.addEventListener('input', function(){ touch(); update(); }); });

    // paint: press on a tile, drag across others; they all take the first tile's new state
    grid.addEventListener('pointerdown', function(e){
      var t = e.target.closest('button.wk-t'); if (!t) return;
      e.preventDefault(); touch();
      painting = !on(t); setTile(t, painting); update();
      try { grid.setPointerCapture(e.pointerId); } catch(_){}
    });
    grid.addEventListener('pointermove', function(e){
      if (painting === null) return;
      var el = document.elementFromPoint(e.clientX, e.clientY), t = el && el.closest && el.closest('button.wk-t');
      if (t && grid.contains(t) && on(t) !== painting){ setTile(t, painting); update(); }
    });
    ['pointerup', 'pointercancel'].forEach(function(ev){ grid.addEventListener(ev, function(){ painting = null; }); });
    grid.addEventListener('keydown', function(e){
      var t = e.target.closest('button.wk-t'); if (!t || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault(); touch(); setTile(t, !on(t)); update();
    });

    // role switch: sliding pill, tiles fade out, re-label, fade back in with the same hours still handed off
    var seg = box.querySelector('.wk-seg');
    function placePill(){ if (!seg) return; var b = seg.querySelector('button.on'), pill = seg.querySelector('.pill'); pill.style.left = b.offsetLeft + 'px'; pill.style.width = b.offsetWidth + 'px'; }
    if (seg) seg.addEventListener('click', function(e){
      var b = e.target.closest('button'); if (!b || b.classList.contains('on')) return;
      if (e.isTrusted) touch();
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function(x){ x.classList.toggle('on', x === b); }); placePill();
      var keep = tiles.map(on);
      Array.prototype.forEach.call(grid.querySelectorAll('.wk-t'), function(t, i){ setTimeout(function(){ t.classList.add('swap'); }, i * 6); });
      who.style.opacity = '0';
      setTimeout(function(){
        setKey = b.getAttribute('data-set'); build();
        tiles.forEach(function(t, i){ if (keep[i]){ t.style.setProperty('--dl', '0ms'); t.classList.add('on'); t.setAttribute('aria-pressed', 'true'); } });
        Array.prototype.forEach.call(grid.querySelectorAll('.wk-t'), function(t, i){ t.classList.add('swap'); setTimeout(function(){ t.classList.remove('swap'); }, 30 + i * 8); });
        who.style.opacity = '1'; update();
      }, 300);
    });

    // 3D tilt + a light that follows the mouse (mouse only, never while dragging)
    if (!calm && fine){
      box.addEventListener('pointermove', function(e){
        if (painting !== null) return;
        var r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        box.classList.add('tilting');
        box.style.setProperty('--ry', (x - .5) * 7 + 'deg'); box.style.setProperty('--rx', (.5 - y) * 6 + 'deg');
        box.style.setProperty('--mx', x * 100 + '%'); box.style.setProperty('--my', y * 100 + '%'); box.style.setProperty('--so', '1');
      });
      box.addEventListener('pointerleave', function(){ box.classList.remove('tilting'); box.style.setProperty('--rx', '0deg'); box.style.setProperty('--ry', '0deg'); box.style.setProperty('--so', '0'); });
    }

    // a pointer demos the drag by itself until someone touches the week
    var cx = 0, cy = 0;
    function center(el){ var a = el.getBoundingClientRect(), w = box.getBoundingClientRect(); return [a.left - w.left + a.width / 2 - 4, a.top - w.top + a.height / 2 - 2]; }
    function moveCur(p, ms){
      var a = cur.animate([{transform:'translate(' + cx + 'px,' + cy + 'px)'}, {transform:'translate(' + p[0] + 'px,' + p[1] + 'px)'}], {duration:ms, easing:'cubic-bezier(.45,0,.25,1)', fill:'forwards'});
      cx = p[0]; cy = p[1];
      return new Promise(function(r){ a.onfinish = r; });
    }
    var visible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ visible = es[0].isIntersecting; }).observe(box);
    async function demo(){
      await sleep(1700);
      var p0 = center(tiles[0]); cx = p0[0]; cy = p0[1] + 60;
      while (!touched){
        if (!visible || document.hidden){ await sleep(800); continue; }
        cur.style.opacity = '1';
        for (var k = 0, cols = [0, 2, 4]; k < cols.length; k++){
          var col = tiles.filter(function(t){ return +t.getAttribute('data-c') === cols[k]; });
          if (touched) return;
          await moveCur(center(col[0]), 650); cur.classList.add('down');
          for (var j = 0; j < col.length; j++){ if (touched) return; await moveCur(center(col[j]), 190); setTile(col[j], true); update(); }
          cur.classList.remove('down'); await sleep(250);
        }
        if (touched) return;
        await moveCur(center(allBtn), 700); cur.classList.add('down'); await sleep(140); cur.classList.remove('down');
        allBtn.click(); await sleep(3600);
        if (touched) return;
        cur.style.opacity = '0'; wave(false); await sleep(2400);
      }
    }

    build(); update(); requestAnimationFrame(placePill); window.addEventListener('resize', placePill);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placePill);
    if (!calm && cur.animate) demo().catch(function(){});
  });
})();

/* ── header: dark glass over the dark top of the page, light glass over the light middle */
(function(){
  var top = document.querySelector('.hero, .page-hero'), end = document.querySelector('.closing') || document.querySelector('footer');
  function tone(){
    var y = window.scrollY;
    var heroEnd = top ? top.offsetTop + top.offsetHeight - 140 : 0;
    var lightEnd = end ? end.getBoundingClientRect().top + y + (end.classList.contains('closing') ? 260 : 0) - 40 : Infinity;
    var dark = false;
    Array.prototype.forEach.call(document.querySelectorAll('.acq'), function(a){
      var r = a.getBoundingClientRect(); if (r.top < 60 && r.bottom > 60 && r.top + r.height * .1 < 60 && r.bottom - r.height * .1 > 60) dark = true;
    });
    document.body.classList.toggle('gw-light', y > heroEnd && y < lightEnd && !dark);
  }
  window.addEventListener('scroll', tone, {passive:true}); window.addEventListener('resize', tone); tone();
})();

/* "Who it's for" dropdown: opens on hover (CSS) and on click or tap; closes on a click outside or Escape. */
(function(){
  Array.prototype.forEach.call(document.querySelectorAll('.navdrop'), function(d){
    var b = d.querySelector('.navdrop-btn');
    function set(open){ d.classList.toggle('open', open); b.setAttribute('aria-expanded', open ? 'true' : 'false'); }
    b.addEventListener('click', function(e){ e.stopPropagation(); set(!d.classList.contains('open')); });
    document.addEventListener('click', function(e){ if (!d.contains(e.target)) set(false); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape') set(false); });
  });
})();

/* Free list offer on /recruiting/ (Azi 2026-12-18): name, work email and firm size are needed; "who do you place"
   is optional. Posts to /api/enquiry with kind 'sample' (the gw-site Worker emails it to azi@). A sent request is a
   Meta Lead (only firms reach the button: "This isn't for you yet" ends it for everyone else). */
(function(){
  var form = document.getElementById('sample-form');
  if (!form) return;
  var status = document.getElementById('sample-status');
  var btn = form.querySelector('button[type="submit"]');
  var chips = form.querySelector('.chips');
  var size = '';
  function say(text, cls){ status.textContent = text; status.className = 'fine' + (cls ? ' ' + cls : ''); }
  chips.addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b) return;
    size = b.textContent.trim();
    chips.classList.remove('err');
    Array.prototype.forEach.call(chips.children, function(c){ c.setAttribute('aria-checked', c === b ? 'true' : 'false'); });
  });
  form.querySelector('[data-notfirm]').addEventListener('click', function(){
    form.innerHTML = '<p class="q" style="font-size:1.15rem">Thanks for checking</p><p class="notfirm" style="margin:0;font-size:15px">This is built for ' + (form.dataset.firm || 'recruiting') + ' firms, so it isn\u2019t a fit right now.</p>';
  });
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var name = form.elements.name.value.trim(), email = form.elements.email.value.trim(), desk = form.elements.desk.value.trim();
    var okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    form.elements.name.setAttribute('aria-invalid', name ? 'false' : 'true');
    form.elements.email.setAttribute('aria-invalid', okEmail ? 'false' : 'true');
    form.elements.desk.setAttribute('aria-invalid', desk.length >= 3 ? 'false' : 'true');
    if (!size) chips.classList.add('err');
    var who = form.dataset.firm === 'consulting' ? 'who you sell to' : 'the roles you fill';
    if (!name || !okEmail || !size || desk.length < 3){ say('Please add your name, a valid work email, your firm size and ' + who + '.', 'err'); (!name ? form.elements.name : !okEmail ? form.elements.email : !size ? chips.firstElementChild : form.elements.desk).focus(); return; }
    btn.disabled = true; say('Sending\u2026');
    var data = {kind:'sample', name:name, email:email, size:size, desk:desk, website:form.elements.website.value, page:location.pathname};
    fetch(form.action, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data)})
      .then(function(r){ return r.json().catch(function(){ return {ok:false}; }); })
      .then(function(res){
        if (res.ok){
          if (window.fbq) fbq('track', 'Lead', {content_name:'Free list (20 people)', content_category:location.pathname, team_size:size});
          form.reset(); size = '';
          Array.prototype.forEach.call(chips.children, function(c){ c.setAttribute('aria-checked', 'false'); });
          say('Got it. Your list is on its way within one business day.', 'ok');
        } else say(res.error || 'That didn\u2019t send. Please email azi@trygroundworksolutions.com.', 'err');
      })
      .catch(function(){ say('That didn\u2019t send. Please email azi@trygroundworksolutions.com.', 'err'); })
      .then(function(){ btn.disabled = false; });
  });
})();
