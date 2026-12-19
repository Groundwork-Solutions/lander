'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const pic=name=>'<img src="/assets/'+name+'.svg" alt="">';
const page=document.body.dataset.page, primary=Number(document.body.dataset.team);
const flowNames=['recruiting','consulting','sales'];
// Visits, clicks and form sends are counted by v.js (the /stats page); Meta leads by mp.js. Nothing to report here.
const header=$('#topbar'),menu=$('.menu'),dropdown=$('#solutionsButton');
function updateBar(){header.classList.toggle('scrolled',scrollY>42)}
updateBar();addEventListener('scroll',updateBar,{passive:true});
function toggleDrop(open){dropdown.setAttribute('aria-expanded',open);$('#choices').hidden=!open}
function toggleNav(open){header.classList.toggle('expanded',open);menu.setAttribute('aria-expanded',open);menu.querySelector('use').setAttribute('href',open?'#close':'#menu');toggleDrop(false)}
menu.onclick=e=>{e.stopPropagation();toggleNav(!header.classList.contains('expanded'))};
dropdown.onclick=()=>toggleDrop($('#choices').hidden);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#choices').hidden){toggleDrop(false);dropdown.focus()}else if(header.classList.contains('expanded')){toggleNav(false);menu.focus()}}});
document.addEventListener('click',e=>{
 if(!e.target.closest('.drop'))toggleDrop(false);
 if(header.classList.contains('expanded')&&(e.target.closest('a')||!e.target.closest('header')))toggleNav(false);
 if(e.target.closest('a[href="#projects"]'))$('#projects').open=true;
 const booking=e.target.closest('a[href*="calendar.app.google"]');
 if(booking)all('dialog[open]').forEach(d=>d.close()); // q.js asks its one question on the page, under any open window
 const trigger=e.target.closest('[data-demo]');
 if(trigger)start(Number(trigger.dataset.demo),trigger.closest('.route')?'app':trigger.closest('#preview')?'preview':'hero');
 const ask=e.target.closest('[data-request]');
 if(ask)inquire(ask.dataset.request);
});
if(location.hash==='#projects')$('#projects').open=true;
const logos={
 'google-gmail':'Gmail','linkedin-icon':'LinkedIn','google-calendar':'Google Calendar','hubspot':'HubSpot',
 'slack-icon':'Slack','notion-icon':'Notion','google-drive':'Google Drive','groundwork':'Groundwork',
 'salesforce':'Salesforce','zoom-icon':'Zoom','airtable':'Airtable','google-meet':'Google Meet'
};
const pins=[
 ['google-gmail',141,66,-11,1,'Answer a prospect'],
 ['linkedin-icon',343,152,9,primary,'Answer a LinkedIn reply'],
 ['slack-icon',518,88,-9,1,'Start a client brief'],
 ['groundwork',720,172,0,primary,'Try a workflow'],
 ['google-calendar',922,88,9,0,'Book a call'],
 ['hubspot',1097,152,-10,2,'Update a deal'],
 ['notion-icon',1299,66,11,1,'Save a client brief']
];
$('#apps').innerHTML=pins.map(([app,x,y,r,t,h],i)=>`<div class="pin" style="--x:${x/14.4}%;--y:${y/2.4}%;--r:${r}deg;--d:-${i*1.8}s">
 <div class="buoy"><button data-demo="${t}" class="app ${i===3?'core':''}" aria-label="${logos[app]} · ${h}">${pic(app)}</button></div><span class="hint">${h}</span></div>`).join('');
const teams=[
 {name:'Recruiting & search',icon:'people',text:'Find the people who fit your desk, reach them in your voice, and answer the replies. Your ATS stays in sync from first message through placement.',label:'Turn a reply into a call',person:'Jordan Reyes',role:'VP of People · Harbor Health',status:'Call booked',steps:['Replied on LinkedIn','Answered in your voice','Call on your calendar'],tools:['linkedin-icon','groundwork','google-calendar'],
 subject:'New LinkedIn reply',message:'Good timing. We’re about to hire two finance directors. I’m free Thursday between 1 and 4 PM Eastern.',source:'LinkedIn',title:'Pick a time that’s open on your calendar',options:['1:00 PM','2:00 PM','3:00 PM'],
 draft:v=>'Hi Jordan, great to hear. Thursday at '+v+' ET works for me. I’ll send the invite now. Talk then!',
 active:'Checking your calendar',outcome:v=>'Call booked for Thursday at '+v+' ET',detail:'The invite is out and Jordan’s record in your ATS moved to Call booked. You just take the call.',goal:'Find people who fit our desk, write to them in our voice, and book the calls.'},
 {name:'Consulting & advisory',icon:'case',text:'Find the decision makers who fit your work and book the calls. Then turn call notes into proposals, and check timesheets against scope.',label:'Answer a prospect',person:'Maya Chen',role:'COO · Northline',status:'Call offered',steps:['Replied on LinkedIn','Answered in your voice','Client brief started'],tools:['linkedin-icon','groundwork','notion-icon'],
 subject:'New LinkedIn reply',message:'Approvals take us three weeks across three teams. How would you go about fixing that?',source:'LinkedIn',title:'Choose what to suggest first',options:['Process map','Team interviews','Pilot plan'],
 draft:v=>'Hi Maya, I’d start with '+({'Process map':'a map of your approval process','Team interviews':'short interviews across the three teams','Pilot plan':'a pilot with one team'}[v])+' to find where it stalls. Does Tuesday at 10 work for a quick call?',
 active:'Reading the thread',outcome:()=>'Maya has your answer and a time to talk',detail:'The brief is started in Notion and a follow-up is set in case Maya goes quiet.',goal:'Find decision makers who fit our work, write to them in our voice, and book the calls.'},
 {name:'Sales outreach',icon:'target',text:'Find prospects who look like your best accounts, reach them in your voice, and turn interested replies into meetings. You see the list and the messages before anything starts.',label:'Reply to a warm lead',person:'Alex Rivera',role:'Fieldstone · New business',status:'Interested',steps:['Lead matched on LinkedIn','Interest confirmed','Reply logged in HubSpot'],tools:['linkedin-icon','groundwork','hubspot'],
 subject:'New LinkedIn message',message:'We’re opening a second office and need help hiring the first five people. Could we talk next week?',source:'LinkedIn',title:'Choose a tone for your reply',options:['Friendly','Direct','Formal'],
 draft:v=>({Friendly:'Hi Alex, congrats on the new office! I’d love to hear about those first five roles. How about a quick call Tuesday at 10?',Direct:'Alex, we can help with your first five hires. Are you available Tuesday at 10 to go over the roles?',Formal:'Hello Alex, thank you for reaching out. May we discuss the hiring plan for your second office on Tuesday at 10?'}[v]),
 active:'Matching the reply to a deal',outcome:()=>'Fieldstone moved to Interested',detail:'Your reply is on the HubSpot record. The outreach sequence stopped, and a follow-up task is ready.',goal:'Find prospects, answer replies, and keep our sales pipeline up to date.'}
];
function selectTeam(id){
 const t=teams[id];
 all('.team-head').forEach((el,i)=>{el.setAttribute('aria-expanded',i===id);el.nextElementSibling.hidden=i!==id});
 $('#preview').innerHTML=`<article class="record show"><div class="rec-heading">${pic('groundwork')} Custom CRM <small>Sample record</small></div>
 <div class="person"><span class="avatar">${t.person.split(' ').map(x=>x[0]).join('')}</span><div><h3>${t.person}</h3><p>${t.role}</p></div></div>
 <div class="progress"><i></i><i></i><i></i><i></i><i></i></div>
 <div class="rec-stage">Current stage <b>${t.status}</b></div>
 <ul>${t.steps.map((v,i)=>`<li>${pic(t.tools[i])}${v}${icon('check')}</li>`).join('')}</ul>
 <button class="btn blue" data-demo="${id}">${icon('play')}${t.label}</button></article>`;
}
$('#teams').innerHTML=teams.map((t,i)=>`<div class="team"><button class="team-head" aria-controls="info${i}"><span class="team-name">${icon(t.icon)}${t.name}</span>${icon('chevron')}</button><div id="info${i}"><p>${t.text}</p><a href="/${flowNames[i]}/">Explore ${flowNames[i]}</a></div></div>`).join('');
all('.team-head').forEach((el,i)=>el.onclick=()=>selectTeam(i));selectTeam(primary);
$('#toolList').innerHTML=['google-gmail','slack-icon','hubspot','salesforce','linkedin-icon','google-drive','notion-icon','zoom-icon','airtable','google-meet'].map(name=>`<span>${pic(name)}${logos[name]}</span>`).join('');
$('#moreTools').onclick=()=>{
 const d=$('#directory');d.hidden=!d.hidden;$('#moreTools').setAttribute('aria-expanded',!d.hidden);
 $('#moreTools').innerHTML=(d.hidden?'Explore integrations':'Hide integrations')+icon('chevron');
};
const qty=$('#count'),slider=$('#seats');
function calculate(n){
 n=Math.max(1,Math.min(9999,Math.floor(+n)||1));
 const tier=n<5?0:n<16?1:2,rate=[500,400,350][tier];
 qty.value=n;slider.value=Math.min(n,50);
 slider.style.setProperty('--fill',((slider.value-1)/49*100)+'%');
 slider.setAttribute('aria-valuetext',n+' seats');$('#more').disabled=n===9999;$('#less').disabled=n===1;
 $('#amount').textContent='$'+(n*rate).toLocaleString('en-US');
 $('#formula').textContent=n+' seat'+(n>1?'s':'')+' at $'+rate+' per seat';
 all('[data-seats]').forEach((b,i)=>b.setAttribute('aria-pressed',i===tier));
 
}
slider.oninput=()=>calculate(slider.value);qty.oninput=()=>{if(qty.value)calculate(qty.value)};qty.onchange=()=>calculate(qty.value);
$('#less').onclick=()=>calculate(+qty.value-1);$('#more').onclick=()=>calculate(+qty.value+1);
all('[data-seats]').forEach(b=>b.onclick=()=>calculate(b.dataset.seats));calculate(8);
const lab=$('#lab'),stage=$('#stage'),form=$('#brief'),inquiry=$('#inquiry');
let flow=primary,transitionTimer,step=0,choice='',currentDraft='',placement,offer;
all('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d&&!(e.clientX>=d.getBoundingClientRect().left&&e.clientX<=d.getBoundingClientRect().right&&e.clientY>=d.getBoundingClientRect().top&&e.clientY<=d.getBoundingClientRect().bottom))d.close()});
});
lab.onclose=()=>clearTimeout(transitionTimer);
function start(id,origin){
 clearTimeout(transitionTimer);flow=id;step=0;choice=teams[flow].options[0];currentDraft='';
 all('[data-flow]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.flow===id));
 $('#flowTitle').textContent=teams[id].label;
 renderStep();if(!lab.open)lab.showModal();lab.scrollTop=0;
}
all('[data-flow]').forEach(b=>b.onclick=()=>start(+b.dataset.flow,'switcher'));$('#reset').onclick=()=>start(flow,'restart');
function renderStep(){
 const t=teams[flow];
 $('#track').innerHTML=t.tools.map((app,i)=>`<div class="node ${i<=Math.ceil(step)?'on':''} ${step===i?'active':''}">${pic(app)}<small>${logos[app]}</small></div>`).join('');
 stage.classList.remove('show');void stage.offsetWidth;stage.classList.add('show');
 if(step===0){
  stage.innerHTML=`<div class="input-card"><p class="cap">${t.subject}</p><h3>${t.person}</h3><p>${t.message}</p></div><button class="btn blue" id="run">${icon('play')}Run workflow</button>`;
  $('#run').onclick=()=>{step=.5;renderStep();transitionTimer=setTimeout(()=>{step=1;renderStep()},800)};
 }else if(step===.5){
  stage.innerHTML=`<div class="working"><span class="spin"></span>${t.active}…</div>`;
 }else if(step===1){
  stage.innerHTML=`<h3>${t.title}</h3><div class="options">${t.options.map((v,i)=>`<button aria-pressed="${i===0}">${v}</button>`).join('')}</div>
   <label class="draft-label" for="draft">Edit your message</label><textarea id="draft" maxlength="600" rows="4"></textarea>
   <button class="btn blue" id="approve">${icon('check')}Approve &amp; sync</button>`;
  const draft=$('#draft');draft.value=t.draft(choice);
  const drafts={};
  all('.options button').forEach((b,i)=>b.onclick=()=>{
   drafts[choice]=draft.value;choice=t.options[i];draft.value=drafts[choice]??t.draft(choice);
   all('.options button').forEach(x=>x.setAttribute('aria-pressed',x===b));draft.oninput();
  });
  draft.oninput=()=>$('#approve').disabled=!draft.value.trim();
  $('#approve').onclick=()=>{currentDraft=draft.value;step=2;renderStep();};
 }else{
  stage.innerHTML=`<div class="result"><div class="ok">${icon('check')}</div><h3>${t.outcome(choice)}</h3><p>${t.detail}</p><details><summary>View approved message</summary><p></p></details></div>
   <button class="btn blue" data-request="${page==='home'?'demo':'list'}">${page==='home'?'Build this for my team':'See who we’d reach for you'}</button>`;
  $('.result details p').textContent=currentDraft;
 }
 if(lab.open){lab.scrollTop=0;const first=stage.querySelector('button');if(first&&document.activeElement===document.body)first.focus({preventScroll:true})}
}
// One window, two forms, both emailed to azi@ by the gw-site Worker (/api/enquiry):
//   'list'    the free list: 20 real people we could reach (kind: sample). Name, email, firm size, who to reach.
//   the rest  a message (home page, pricing, a one-off project): name, email, what they need.
const WHO={recruiting:['What roles do you fill, and where?','e.g. software engineers in Austin'],
 consulting:['Who do you sell to?','e.g. CFOs at mid-size manufacturers'],
 sales:['Who do you sell to?','e.g. owners of dental practices in Ohio']};
function inquire(where){
 placement=where;
 if(lab.open)lab.close();
 const list=where==='list'&&WHO[page];offer=list?'list':'message';
 form.reset();form.hidden=false;$('#saved').hidden=true;$('#error').hidden=true;$('#submitLead').disabled=false;
 $('#sizeBox').hidden=!list;all('#sizeBox input').forEach(i=>i.required=!!list);
 $('#form-title').textContent=list?'See who we’d reach':where==='project'?'Get a project quote':'Tell us what to build';
 $('#explain').textContent=list?'Get a list of 20 real people we could reach for your firm, with why each one fits. Free, within one business day.':where==='project'?'Describe the job. We’ll scope it with you and quote it before any work starts.':'Tell us what slows your team down. We reply within one business day.';
 $('#need').textContent=list?WHO[page][0]:where==='project'?'What would you like us to build?':'What should we take off your team?';
 const brief=form.elements.namedItem('brief');
 brief.placeholder=list?WHO[page][1]:'e.g. I spend hours following up after calls';
 if(where==='demo')brief.value=teams[flow].goal;
 if(where==='pricing')brief.value='Pricing for '+qty.value+' seat'+(qty.value==='1'?'':'s')+'. ';
 $('#submitLead').textContent=list?'Send me my 20':'Send';
 inquiry.showModal();inquiry.scrollTop=0;
}
function done(title,text,book){
 form.hidden=true;$('#form-title').textContent='Groundwork';$('#savedTitle').textContent=title;$('#savedText').textContent=text;
 $('#savedBook').hidden=!book;$('#saved').hidden=false;inquiry.scrollTop=0;
}
$('#notFirm').onclick=()=>done('Thanks for checking','This is built for firms, so it isn’t a fit right now.',false);
form.onsubmit=async e=>{
 e.preventDefault();
 const button=$('#submitLead'),err=$('#error'),v=Object.fromEntries(new FormData(form)),say=t=>{err.textContent=t;err.hidden=false};
 const name=v.name.trim(),email=v.email.trim(),brief=v.brief.trim(),list=offer==='list';
 if(!name||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return say('Please add your name and a valid work email.');
 if(brief.length<(list?3:5))return say(list?'Please tell us who to look for.':'Please add a few words about what you need.');
 err.hidden=true;button.disabled=true;const words=button.textContent;button.textContent='Sending…';
 const body=list?{kind:'sample',name,email,size:v.size,desk:brief,website:v.website,page:location.pathname}:{name,email,message:brief,website:v.website};
 let res;
 try{res=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json())}catch{res={ok:false}}
 button.disabled=false;button.textContent=words;
 if(!res.ok)return say(res.error||'That didn’t send. Please email azi@trygroundworksolutions.com.');
 if(window.fbq)fbq('track','Lead',list?{content_name:'Free list (20 people)',content_category:location.pathname,team_size:v.size}:{content_name:'Website message',content_category:location.pathname});
 if(list)window.gwSize=v.size; // q.js: they already said their firm size, so Book a call goes straight to the calendar
 form.reset();
 if(list)done('Got it.','Your list is on its way within one business day. Want to talk sooner? Book a call.',true);
 else done('Got it.','We’ll reply within one business day. Want to talk sooner? Book a call.',true);
};
// Links that open a form: /recruiting/#sample (the free list) and /#ask (a message; the old /contact/ page lands here).
function openFromHash(){
 if(location.hash==='#sample')inquire('list');
 if(location.hash==='#ask')inquire('footer');
}
addEventListener('hashchange',openFromHash);openFromHash();
document.addEventListener('click',e=>{const a=e.target.closest('a[href="#ask"]');if(a){e.preventDefault();inquire('footer')}});
