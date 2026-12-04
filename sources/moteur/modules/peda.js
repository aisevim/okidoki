/* ---------- pédagogie et accessibilité communes ----------
   quiz de fin de leçon (les.quiz) et question de rappel d'étape (st.rappel) : {q, c:[choix…], r:index juste, e:explication}
   essai de la leçon (les.essai) : {outil:'git version 2.43.0', date:'2026-12-01', script:'trois-zones'} → bandeau des sorties
   code non testé : bloc dont la première ligne commence par « # non testé »
   simplification assumée du schéma (st.simpl) : petit bandeau sur la scène
   résumé textuel de la scène pour les lecteurs d'écran, et interrupteur « Réduire les animations » */
const plainCode=t=>String(t).split('`').map((p,i)=>i%2?`<code>${esc(p)}</code>`:esc(p)).join('');
const NONTESTE=c=>!!c&&/^#\s*non testé/i.test(c.text||'');
function dateFr(d){try{return new Date(d+'T12:00:00').toLocaleDateString(LANG==='fr'?'fr-FR':'en-GB',{day:'numeric',month:'long',year:'numeric'})}catch(e){return d}}
function essaiTxt(les,code){
  if(!code||code.lang!=='sh')return '';
  if(NONTESTE(code))return `<span class="cm warn">${esc(tr('Non testé : tiré de la documentation'))}</span>`;
  if(les.essai)return `<span class="cm">${esc(tf('Sortie réelle · {o} · essai du {d}',{o:les.essai.outil,d:dateFr(les.essai.date)}))}</span>`;
  return '';
}
function quizHtml(items,key,titre){
  if(!items||!items.length)return '';
  return `<section class="qz" data-k="${esc(key)}"><h3>${esc(titre)}</h3><ol>${items.map((q,i)=>`<li class="qq" data-r="${q.r}"><p class="qp">${linkify(q.q)}</p><div class="qc" role="group">${q.c.map((c,j)=>`<button type="button" class="qb" data-j="${j}">${plainCode(c)}</button>`).join('')}</div><p class="qe" hidden aria-live="polite"></p></li>`).join('')}</ol></section>`;
}
function qzAnswer(btn){
  const li=btn.closest('.qq'),r=+li.dataset.r,j=+btn.dataset.j,ok=r===j,les=LS[cur];
  li.querySelectorAll('.qb').forEach((b,k)=>{b.disabled=true;if(k===r)b.classList.add('ok');else if(k===j)b.classList.add('ko')});
  const box=btn.closest('.qz'),k=box.dataset.k,idx=[...box.querySelectorAll('.qq')].indexOf(li);
  const src=k==='quiz'?les.quiz[idx]:(les.steps[+k.split(':')[1]].rappel);
  const e=li.querySelector('.qe');e.hidden=false;e.innerHTML=`<b>${tr(ok?'Juste.':'Pas tout à fait.')}</b> ${linkify(src.e||'')}`;
}
document.addEventListener('click',e=>{const b=e.target.closest('.qb');if(b&&!b.disabled)qzAnswer(b)});
function sceneSummary(les,st,R){
  const nm=n=>(n.l||n.s||n.id).replace(/\n/g,' ');
  const vis=les.nodes.filter(n=>R.vis.has(n.id)),hl=new Set(st.hl||[]),bad=new Set(st.bad||[]);
  const parts=[tf('Étape {i} : {t}.',{i:si+1,t:st.t}),tr('Sur le schéma')+' : '+vis.map(n=>{const g=geo(si,n.id);return nm(g)+(g.s&&g.l?' ('+g.s+')':'')+(bad.has(n.id)?' — '+tr('en erreur'):hl.has(n.id)?' — '+tr('mis en avant'):'')}).join(', ')+'.'];
  const fl=(st.flows||[]).filter(f=>R.vis.has(f[0])&&R.vis.has(f[1]));
  if(fl.length)parts.push(fl.map(f=>`${nm(geo(si,f[0]))} → ${nm(geo(si,f[1]))} (${tr(FLOW[f[2]||'req'][0])})`).join(' ; ')+'.');
  if(st.simpl)parts.push(tr('Simplification')+' : '+st.simpl);
  $('sceneSum').textContent=parts.join(' ');
}
function pedaStep(les,st,R,n){
  let h='';
  if(st.rappel)h+=quizHtml([st.rappel],'rappel:'+si,tr('Avant de continuer'));
  if(si===n-1&&les.quiz)h+=quizHtml(les.quiz,'quiz',tr('Teste-toi'));
  $('stepMore').innerHTML=h;
  $('simplB').hidden=!st.simpl;$('simplB').innerHTML=st.simpl?`<b>${tr('Simplification')}</b> ${linkify(st.simpl)}`:'';
  $('codeMeta').innerHTML=essaiTxt(les,R.code);
  sceneSummary(les,st,R);
}
/* réduire les animations : réglage du système, ou interrupteur de la page (gardé dans le navigateur) */
let calme=false;try{calme=localStorage.getItem(STORE_ID+'-calme')==='1'}catch(e){}
function setCalme(on,save){calme=on;reduced=on||matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.toggle('calme',on);const b=$('calmeBtn');b.setAttribute('aria-pressed',on);b.title=tr(on?'Animations réduites':'Réduire les animations');
  if(save)try{localStorage.setItem(STORE_ID+'-calme',on?'1':'0')}catch(e){}
  if(save){try{render(si,true)}catch(e){}}}
$('calmeBtn').addEventListener('click',()=>setCalme(!calme,true));
setCalme(calme,false);
