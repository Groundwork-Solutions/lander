'use strict';
// The header on every page: white bar after scrolling, the phone menu, the Solutions drop-down.
// Split out of app.js 2026-12-24 so pages without the home demo (/ai-consulting/) get a working menu.
(()=>{
const $=s=>document.querySelector(s);
const header=$('#topbar'),menu=$('.menu'),dropdown=$('#solutionsButton');
if(!header||!menu||!dropdown)return;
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
 if(e.target.closest('a[href*="calendar.app.google"]'))document.querySelectorAll('dialog[open]').forEach(d=>d.close()); // q.js asks its one question on the page, under any open window
});
})();
