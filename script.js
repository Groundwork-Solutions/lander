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
        if (res.ok){ form.reset(); say('Thanks. It’s with us, and we’ll reply within one business day.', 'ok'); }
        else say(res.error || 'That didn’t send. Please email dothan@trygroundworksolutions.com.', 'err');
      })
      .catch(function(){ say('That didn’t send. Please email dothan@trygroundworksolutions.com.', 'err'); })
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

/* Hero headline: "We build ___ for consulting and recruiting firms." The middle
   line cycles through what we build, ending on "whatever you need". It sits on
   its own line so changing its width never pushes the other words around.
   Reduced motion: stays on the first phrase. */
(function(){
  var box = document.getElementById('rot');
  if (!box) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var WORDS = ['custom CRMs','candidate sourcing','CV screening','interview scheduling','ATS integrations',
               'client reports','call notes','proposal drafts','research briefs','timesheet checks',
               'placement billing','knowledge search','lead prospecting','client acquisition','whatever you need'];
  var i = 0;
  setInterval(function(){
    if (document.hidden) return;
    i = (i + 1) % WORDS.length;
    var old = box.querySelector('.rot-w');
    var next = document.createElement('span');
    next.className = 'rot-w in';
    next.textContent = WORDS[i];
    box.appendChild(next);
    if (old){ old.classList.add('out'); setTimeout(function(){ old.remove(); }, 520); }
    setTimeout(function(){ next.classList.remove('in'); }, 30);
  }, 2300);
})();

/* ── Connection map: the firm's CRM in the middle, its tools floating around it.
   Data pulses flow from each tool into the CRM. Visitors can drag a tool (it
   springs back when let go, with whatever fling they gave it), click a tool to
   send a burst and see what that connection does, or click the centre to sync
   everything at once. Any element with class "net" gets one; data-set picks
   the tool list. Reduced motion: no floating or automatic pulses, still clickable. */
(function(){
  var nets = document.querySelectorAll('.net');
  if (!nets.length) return;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var T = {
    gmail:['Gmail','#ea4335','Emails land on the right record by themselves','Email from Priya Shah logged on her record'],
    outlook:['Outlook','#0a64d6','Every email logged, nobody types it twice','Reply from Dana Kim logged on Harbor Logistics'],
    cal:['Calendar','#1a73e8','Meetings booked and synced both ways','Second interview booked, Tue 2:00'],
    zoom:['Zoom','#2d8cff','Notes saved to the record after every call','Call notes saved to Corbin Legal'],
    slack:['Slack','#7a3e8f','Ask your CRM anything, right in Slack','Pipeline question answered in #search-team'],
    ats:['Your ATS','#2b4fe0','Candidates synced both ways, no double entry','Maya Chen moved to Screened'],
    boards:['Job boards','#0e9f6e','Applicants pulled in and screened','14 new applicants pulled in'],
    sign:['DocuSign','#d4a017','Offers and SOWs out for signature','Offer letter signed by Daniel Park'],
    qb:['QuickBooks','#2ca01c','Invoices raised when the work is done','Placement fee invoiced to Blue Oak'],
    xero:['Xero','#13b5ea','Invoices and payments matched','Payment matched to invoice 1042'],
    drive:['Drive','#0f9d58','Files attached to the right client','Proposal v3 filed under Delta audit'],
    teams:['Teams','#5059c9','Meetings and notes synced','Kickoff notes saved to Acme rollout'],
    hub:['HubSpot','#ff7a59','Your existing CRM, kept in sync','12 contacts synced from HubSpot'],
    time:['Harvest','#f36c00','Timesheets checked against the SOW','Week 50 timesheets checked, 1 held']
  };
  var SETS = {
    home:['gmail','cal','ats','zoom','slack','boards','qb','sign','drive','outlook'],
    recruiting:['ats','boards','gmail','cal','zoom','sign','qb','slack','outlook'],
    consulting:['hub','gmail','cal','zoom','drive','time','qb','sign','slack','teams']
  };

  Array.prototype.forEach.call(nets, function(el){
    var keys = SETS[el.getAttribute('data-set')] || SETS.home;
    var NS = 'http://www.w3.org/2000/svg';
    var gid = 'ng' + Math.random().toString(36).slice(2, 7);
    el.innerHTML = '<svg class="net-lines" aria-hidden="true"><defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9db4ff"/><stop offset="1" stop-color="#c7a8ff"/></linearGradient><radialGradient id="' + gid + 'p"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#c7d4ff"/><stop offset="1" stop-color="#7a4fe3" stop-opacity="0"/></radialGradient></defs></svg>' +
      '<button type="button" class="net-core" aria-label="Sync every tool"><span class="core-ring"></span><span class="core-ring r2"></span><svg class="core-mark"><use href="#i-root"/></svg><b>Your CRM</b><small>Click to sync</small></button>' +
      '<div class="net-cap" aria-live="polite"><i></i><span>Drag a tool. Click one to see what it does.</span></div>';
    var svg = el.querySelector('svg'), core = el.querySelector('.net-core'), cap = el.querySelector('.net-cap span'), capDot = el.querySelector('.net-cap i');
    var W = 0, H = 0, cx = 0, cy = 0, mx = 0, my = 0, active = null, visible = true, hold = 0;
    var nodes = keys.map(function(k, i){
      var t = T[k];
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'net-node';
      b.innerHTML = '<i style="background:' + t[1] + '">' + t[0].replace('Your ', '').charAt(0) + '</i><span>' + t[0] + '</span>';
      b.setAttribute('aria-label', t[0] + ': ' + t[2]);
      el.appendChild(b);
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('stroke', 'url(#' + gid + ')');
      svg.appendChild(path);
      return {t:t, el:b, path:path, i:i, x:0, y:0, vx:0, vy:0, hx:0, hy:0, ph:Math.random()*6.28, depth:.5 + Math.random(), drag:null, w:0, h:0};
    });
    var pulses = [];

    function layout(){
      var r = el.getBoundingClientRect();
      var first = !W;
      W = r.width; H = r.height; cx = W/2; cy = H/2;
      var small = W < 520, rx = W * (small ? .36 : .39), ry = H * (small ? .41 : .37), n = nodes.length;
      nodes.forEach(function(o, i){
        var a = -Math.PI/2 + i * 2*Math.PI/n + (i % 2 ? .12 : -.12);
        var rr = i % 2 ? 1 : (small ? .8 : .86);
        o.hx = cx + Math.cos(a) * rx * rr; o.hy = cy + Math.sin(a) * ry * rr;
        o.w = o.el.offsetWidth; o.h = o.el.offsetHeight;
        if (first){ o.x = cx; o.y = cy; }   // they burst out from the centre on load
      });
    }
    layout();
    window.addEventListener('resize', layout);
    if (window.ResizeObserver) new ResizeObserver(layout).observe(el);

    function bez(o, t){
      var qx = (o.x + cx)/2 + (cy - o.y)*.18, qy = (o.y + cy)/2 + (o.x - cx)*.18;
      var u = 1 - t;
      return [u*u*o.x + 2*u*t*qx + t*t*cx, u*u*o.y + 2*u*t*qy + t*t*cy, qx, qy];
    }
    function pulse(o, delay){
      var g = document.createElementNS(NS, 'circle');
      g.setAttribute('r', '9'); g.setAttribute('fill', 'url(#' + gid + 'p)'); g.setAttribute('class', 'net-pulse');
      svg.appendChild(g);
      pulses.push({o:o, t:-(delay || 0), sp:.011 + Math.random()*.006, g:g});
    }
    function say(o, text, keep){
      if (keep) hold = performance.now() + 4000;
      cap.textContent = o.t[0] + ' · ' + text;
      capDot.style.background = o.t[1];
    }
    function pick(o){
      if (active && active !== o){ active.el.classList.remove('on'); active.path.classList.remove('on'); }
      active = o; o.el.classList.add('on'); o.path.classList.add('on');
      say(o, o.t[2], true);
      for (var k = 0; k < 4; k++) pulse(o, k * .18);
    }
    core.addEventListener('click', function(){
      nodes.forEach(function(o, i){ pulse(o, i * .05); o.vx += (o.x - cx) * .08; o.vy += (o.y - cy) * .08; });
      hold = performance.now() + 3000; cap.textContent = 'Everything synced'; capDot.style.background = '#9db4ff';
    });

    // dragging: follow the pointer, spring home on release with the fling velocity
    nodes.forEach(function(o){
      o.el.addEventListener('pointerdown', function(e){
        if (e.button) return;
        o.el.setPointerCapture(e.pointerId);
        var r = el.getBoundingClientRect();
        o.drag = {id:e.pointerId, dx:e.clientX - r.left - o.x, dy:e.clientY - r.top - o.y, moved:0, lx:o.x, ly:o.y};
        o.el.classList.add('drag');
      });
      o.el.addEventListener('pointermove', function(e){
        if (!o.drag || e.pointerId !== o.drag.id) return;
        var r = el.getBoundingClientRect();
        var nx = Math.max(0, Math.min(W, e.clientX - r.left - o.drag.dx));
        var ny = Math.max(0, Math.min(H, e.clientY - r.top - o.drag.dy));
        o.vx = nx - o.x; o.vy = ny - o.y;
        o.drag.moved += Math.abs(o.vx) + Math.abs(o.vy);
        o.x = nx; o.y = ny;
      });
      function end(e){
        if (!o.drag) return;
        var moved = o.drag.moved; o.drag = null; o.el.classList.remove('drag');
        if (moved < 6) pick(o);
        else { say(o, 'stretched and still connected', true); pulse(o, 0); }
      }
      o.el.addEventListener('pointerup', end);
      o.el.addEventListener('pointercancel', end);
      o.el.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); pick(o); } });
    });
    el.addEventListener('pointermove', function(e){
      var r = el.getBoundingClientRect();
      mx = ((e.clientX - r.left)/r.width - .5) * 2; my = ((e.clientY - r.top)/r.height - .5) * 2;
    });
    el.addEventListener('pointerleave', function(){ mx = 0; my = 0; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ visible = es[0].isIntersecting; }).observe(el);

    var last = 0, nextAuto = 900, t0 = performance.now();
    function frame(now){
      requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      var dt = Math.min(now - last, 50); last = now;
      var s = (now - t0) / 1000;
      nodes.forEach(function(o){
        if (!o.drag){
          var fx = calm ? 0 : Math.sin(s*.7 + o.ph) * 7, fy = calm ? 0 : Math.cos(s*.55 + o.ph) * 7;
          var tx = o.hx + fx - mx * 12 * o.depth, ty = o.hy + fy - my * 12 * o.depth;
          o.vx = (o.vx + (tx - o.x) * .05) * .86; o.vy = (o.vy + (ty - o.y) * .05) * .86;
          o.x += o.vx; o.y += o.vy;
        }
        o.el.style.transform = 'translate(' + (o.x - o.w/2).toFixed(1) + 'px,' + (o.y - o.h/2).toFixed(1) + 'px)';
        var b = bez(o, 0);
        o.path.setAttribute('d', 'M' + o.x.toFixed(1) + ' ' + o.y.toFixed(1) + 'Q' + b[2].toFixed(1) + ' ' + b[3].toFixed(1) + ' ' + cx + ' ' + cy);
      });
      for (var i = pulses.length - 1; i >= 0; i--){
        var p = pulses[i];
        p.t += p.sp * dt / 16;
        if (p.t < 0){ p.g.setAttribute('opacity', '0'); continue; }
        if (p.t >= 1){
          p.g.remove(); pulses.splice(i, 1);
          core.classList.remove('hit'); void core.offsetWidth; core.classList.add('hit');
          if (performance.now() > hold && Math.random() < .5) say(p.o, p.o.t[3]);
          continue;
        }
        var q = bez(p.o, p.t);
        p.g.setAttribute('cx', q[0].toFixed(1)); p.g.setAttribute('cy', q[1].toFixed(1));
        p.g.setAttribute('opacity', String(Math.min(1, p.t * 6, (1 - p.t) * 6)));
      }
      if (!calm && now > nextAuto){
        pulse(nodes[Math.floor(Math.random() * nodes.length)], 0);
        nextAuto = now + 650 + Math.random() * 700;
      }
    }
    requestAnimationFrame(frame);
  });
})();

/* ── Page polish: sections rise in as they scroll into view, cards tilt toward
   the pointer, and the hero glow follows the mouse. All skipped under reduced motion. */
(function(){
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var sel = '.s-head, .pipe li, .feat, .firm, .col, .stepcard, .plan-card, .build-fee, .included, .split-copy, .split > .card, .teaser, .faq details, .term, .stat, .side-card, .ptable-wrap, .closer';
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
  Array.prototype.forEach.call(document.querySelectorAll('.firm, .feat, .plan-card'), function(c){
    c.addEventListener('pointermove', function(e){
      if (e.pointerType !== 'mouse') return;
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left)/r.width - .5, y = (e.clientY - r.top)/r.height - .5;
      c.style.transform = 'perspective(900px) rotateX(' + (-y*6).toFixed(2) + 'deg) rotateY(' + (x*6).toFixed(2) + 'deg) translateY(-3px)';
      c.style.setProperty('--gx', ((x + .5)*100).toFixed(1) + '%'); c.style.setProperty('--gy', ((y + .5)*100).toFixed(1) + '%');
    });
    c.addEventListener('pointerleave', function(){ c.style.transform = ''; });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.hero, .page-hero'), function(h){
    h.addEventListener('pointermove', function(e){
      var r = h.getBoundingClientRect();
      h.style.setProperty('--mx', (e.clientX - r.left) + 'px'); h.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });
})();
