/* ---------- terminal à essayer : rejoue les sorties réelles des essais, n'exécute rien ----------
   Les commandes d'une étape sont les lignes « $ … » de son code ; la sortie est ce qui suit jusqu'à la commande suivante. */
const TERM={on:false,cmds:[],done:0,step:-1};
const tnorm=c=>c.replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ').trim();
function termParse(code){const out=[];if(!code||code.lang!=='sh')return out;
  for(const l of code.text.split('\n')){if(l.startsWith('$ '))out.push({c:l.slice(2),o:[]});else if(out.length)out[out.length-1].o.push(l)}return out}
function termReset(){const les=LS[cur],st=les.steps[si];TERM.cmds=termParse(st.code);TERM.done=0;TERM.step=si;
  $('termBtn').hidden=!TERM.cmds.length;if(!TERM.cmds.length&&TERM.on)termMode(false);if(TERM.on)termDraw()}
function termDraw(){const pre=$('codePre');
  pre.innerHTML=TERM.cmds.slice(0,TERM.done).map(x=>`<span class="tp">$</span> ${esc(x.c)}${x.o.length?'\n'+x.o.map(esc).join('\n'):''}`).join('\n')||`<span class="tc">${esc(tr('Tape la commande de l’étape, ou Tab pour la compléter.'))}</span>`;
  pre.scrollTop=pre.scrollHeight;const nx=TERM.cmds[TERM.done];
  $('termIn').placeholder=nx?nx.c:tr('Étape terminée');$('termIn').disabled=!nx;
  $('termHint').textContent=nx?'':tr('Toutes les commandes de l’étape sont passées. Flèche droite pour continuer.')}
function termMode(on){TERM.on=on;$('codeCard').classList.toggle('try',on);$('termBtn').textContent=on?tr('Voir le code'):tr('Essayer');
  if(on){termDraw();$('termIn').focus()}else{const R=LS[cur].R[si];if(R.code)$('codePre').innerHTML=hlCode(R.code);$('termHint').textContent=''}}
function termRun(raw){const v=tnorm(raw),nx=TERM.cmds[TERM.done];if(!v)return;
  if(nx&&tnorm(nx.c)===v){TERM.done++;$('termIn').value='';$('termHint').textContent='';termDraw();return}
  const les=LS[cur],at=les.steps.findIndex(st=>termParse(st.code).some(x=>tnorm(x.c)===v));
  $('termHint').textContent=at>=0?tf('Cette commande vient à l’étape {n}.',{n:at+1})
    :tr('Ce terminal rejoue les sorties d’un essai réel : il ne lance pas Git. Tape la commande proposée (Tab pour la compléter).')}
$('termBtn').addEventListener('click',()=>termMode(!TERM.on));
$('termForm').addEventListener('submit',e=>{e.preventDefault();termRun($('termIn').value)});
$('termIn').addEventListener('keydown',e=>{if(e.key==='Tab'){const nx=TERM.cmds[TERM.done];if(nx){e.preventDefault();$('termIn').value=nx.c}}});
