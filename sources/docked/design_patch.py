# ================= Docked's own design: a container terminal =================
# Concrete quay by day, asphalt under sodium lamps by night, the Docked orange, lane-marking yellow,
# condensed signage type (Big Shoulders), Archivo for reading, IBM Plex Mono for commands.
# One memorable detail: every step carries a real container number (ISO 6346), check digit boxed, stencilled.
rep('<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">',
    '<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@87.5..100,400..700&family=Big+Shoulders:opsz,wght@10..72,600..800&family=Big+Shoulders+Stencil:opsz,wght@10..72,800&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">')
css_end = s.index('</style>')
css, rest = s[:css_end], s[css_end:]
css = (css.replace('"Space Grotesk"', '"Big Shoulders"').replace('"JetBrains Mono"', '"IBM Plex Mono"').replace('"Martian Mono"', '"IBM Plex Mono"')
          .replace('"Atkinson Hyperlegible Next"', 'Archivo').replace('Inter,', 'Archivo,').replace('font-stretch:87.5%;', ''))
def corner(m):
    v = int(m.group(1))
    return 'border-radius:%dpx' % (v if v <= 3 else 3 if v <= 9 else 5 if v < 999 else 4)
css = re.sub(r'border-radius:(\d+)px', corner, css)
s = css + rest
s = s.replace('"Martian Mono"', '"IBM Plex Mono"').replace('"Atkinson Hyperlegible Next"', 'Archivo')
rep("""const measure=(t,px,fam)=>{cv.font=fam==='face'?'600 '+px+'px "Space Grotesk",sans-serif':(fam==='b'?'600 ':'400 ')+px+'px "JetBrains Mono",monospace';return cv.measureText(t).width};""",
    """const measure=(t,px,fam)=>{cv.font=fam==='face'?'700 '+px+'px "Big Shoulders",sans-serif':(fam==='b'?'600 ':'400 ')+px+'px "IBM Plex Mono",monospace';return cv.measureText(t).width};""")

rx(r':root\{color-scheme:light dark;[^}]*\}',
   ':root{color-scheme:light dark;--bg:light-dark(#e2e6e9,#0c1217);--panel:light-dark(#f8f9fa,#141c23);--panel2:light-dark(#eef1f3,#10171d);'
   '--ink:light-dark(#14202a,#e4e9ed);--ink2:light-dark(#4f5d68,#97a5b0);--line:light-dark(#cad1d7,#25313b);--chip:light-dark(#ffffff,#18232c);'
   '--grid:light-dark(#cdd4da,#212c35);--hl:light-dark(#14202a,#ffffff);--acc:#ef5a24;--acct:light-dark(#b93d0e,#ff8a5c);--acc2:#1f8fa3;'
   '--lane:#f2b705;--quay:light-dark(#d9dee2,#182128);--req:#ef5a24;--res:#2fae63;--ctl:#8b6cf0;--dat:#e9a90f;--bad:#e0453a;--codebg:light-dark(#14202a,#081015)}')

# type: condensed signage for titles, as painted on terminal buildings
rx(r'h1\{font:700 clamp\(26px,3\.2vw,38px\)/1\.05 "Big Shoulders",sans-serif;letter-spacing:-\.02em;',
   'h1{font:800 clamp(32px,3.9vw,50px)/.98 "Big Shoulders",sans-serif;letter-spacing:0;')
rep('.logo b{font:700 21px/1 "Big Shoulders",sans-serif;letter-spacing:-.02em}', '.logo b{font:800 26px/1 "Big Shoulders",sans-serif;letter-spacing:.01em}')

rep('.langsel{position:relative}', """.top::after{content:"";position:absolute;left:0;right:0;bottom:-4px;height:3px;background:repeating-linear-gradient(90deg,var(--lane) 0 34px,transparent 34px 52px);pointer-events:none}
.bay{display:inline-block;min-width:1.7em;font:800 19px/1 "Big Shoulders",sans-serif;color:var(--acct);letter-spacing:.02em}
.chh>span{display:flex;align-items:baseline;gap:4px}
.lbtn[aria-current=true]{box-shadow:inset 3px 0 0 var(--acc)}
.plate{display:inline-flex;align-items:center;gap:.32em;margin:0 0 6px;font:800 23px/1 "Big Shoulders Stencil","Big Shoulders",sans-serif;letter-spacing:.07em;color:var(--acct);cursor:help}
.plate b{font-weight:800;padding:1px 4px 0;border:2px solid currentColor;line-height:1}
.yard{position:absolute;inset:0;pointer-events:none;z-index:0}
.yard i{position:absolute;width:26px;height:26px;border:0 solid var(--lane);opacity:.85}
.yard i:nth-child(1){top:12px;left:12px;border-width:4px 0 0 4px}.yard i:nth-child(2){top:12px;right:12px;border-width:4px 4px 0 0}
.yard i:nth-child(3){bottom:12px;left:12px;border-width:0 0 4px 4px}.yard i:nth-child(4){bottom:12px;right:12px;border-width:0 4px 4px 0}
.yard span{position:absolute;right:46px;bottom:14px;font:800 20px/1 "Big Shoulders Stencil","Big Shoulders",sans-serif;letter-spacing:.12em;color:light-dark(rgba(20,32,42,.2),rgba(228,233,237,.2))}
.langsel{position:relative}""")
# the stage is a slot on the quay: concrete slabs with their joints, yellow corner marks, a stencilled bay number
JOINTS = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='120'%3E"
          "%3Cpath d='M0 .5h180M.5 0v120' stroke='%2314202a' stroke-opacity='.09'/%3E"
          "%3Cpath d='M58 30l9 3M122 84l7-2M30 96l4 4' stroke='%2314202a' stroke-opacity='.05' stroke-linecap='round'/%3E%3C/svg%3E")
rx(r'\.figwrap\{margin-top:14px;[^}]*\}',
   '.figwrap{margin-top:14px;border:1px solid var(--line);border-radius:5px;overflow:hidden;background-color:var(--quay);'
   'background-image:url("%s");background-size:180px 120px}' % JOINTS)
rep('<div class="fig" id="fig">','<div class="fig" id="fig"><div class="yard" aria-hidden="true"><i></i><i></i><i></i><i></i><span id="bayNo"></span></div>')
# labels become placards: square-cornered plates
rep('<rect class="chipr" width="${W.toFixed(1)}" height="${H.toFixed(1)}" rx="${(H/2).toFixed(1)}"',
    '<rect class="chipr" width="${W.toFixed(1)}" height="${H.toFixed(1)}" rx="${(2.5*k).toFixed(1)}"')
# containers get their corner castings: the steel blocks a crane's spreader locks into
rep("""  for(const b of[D*.25,D*.4,D*.6,D*.75])s+=`<line x1="${b.toFixed(1)}" y1="5" x2="${b.toFixed(1)}" y2="${(H-5).toFixed(1)}" stroke-opacity=".6"/>`;
  return s+'</g>';""","""  for(const b of[D*.25,D*.4,D*.6,D*.75])s+=`<line x1="${b.toFixed(1)}" y1="5" x2="${b.toFixed(1)}" y2="${(H-5).toFixed(1)}" stroke-opacity=".6"/>`;
  const cc=(L)=>{const c=Math.min(5,L/6,H/5);return [[0,0],[L-c,0],[0,H-c],[L-c,H-c]].map(([a,b])=>`<rect x="${a.toFixed(1)}" y="${b.toFixed(1)}" width="${c.toFixed(1)}" height="${c.toFixed(1)}"/>`).join('')};
  s+=`</g><g fill="${shade(col,-.58)}"><g transform="${mLeft(x,y+d,z+h)}">${cc(W)}</g><g transform="${mRight(x+w,y,z+h)}">${cc(D)}</g>`;
  return s+'</g>';""")

# chapters in the side list: the number painted large, like a bay number
rep("""<span><i class="chev" aria-hidden="true"></i>${String(c+1).padStart(2,'0')} · ${esc(name)}</span>""",
    """<span><i class="chev" aria-hidden="true"></i><b class="bay">${String(c+1).padStart(2,'0')}</b>${esc(name)}</span>""")

# the container number of the step (ISO 6346): owner DCK, category U, serial = chapter, lesson, step, then the check digit
rep('<div><div class="crumb" id="crumb"></div>', '<div><div class="plate" id="plate"></div><div class="crumb" id="crumb"></div>')
rep("  $('title').textContent=les.t;$('lsub').textContent=les.sub;",
    """  {const ser=[les.ch+1,pos,si+1].map(v=>String(v).padStart(2,'0')).join(''),code='DCKU'+ser;
   $('plate').innerHTML=`DCKU ${ser} <b>${iso6346(code)}</b>`;$('plate').title=tr('Numéro de conteneur de cette étape, au format de la norme ISO 6346 : propriétaire, catégorie, numéro de série, chiffre de contrôle');
   $('bayNo').textContent=tr('BAIE')+' '+String(les.ch+1).padStart(2,'0')+'-'+String(pos).padStart(2,'0')}
  $('title').textContent=les.t;$('lsub').textContent=les.sub;""")
rep("function build(){", r"""/* ISO 6346 check digit: letters are worth 10 to 38 (multiples of 11 skipped), each position weighs 2^i, sum mod 11, then mod 10 */
function iso6346(c){const v=ch=>{if(/\d/.test(ch))return +ch;let n=10+ch.charCodeAt(0)-65;n+=Math.floor((n-1)/10);return n};
  let t=0;for(let i=0;i<10;i++)t+=v(c[i])*2**i;return t%11%10}
function build(){""")
rep('"Thème": "Theme"', '"Thème": "Theme", "BAIE": "BAY", "Numéro de conteneur de cette étape, au format de la norme ISO 6346 : propriétaire, catégorie, numéro de série, chiffre de contrôle": "Container number of this step, in the ISO 6346 format: owner, category, serial number, check digit"')

# where the display face goes, and where reading comfort wins
rep('</style>', """
/* ---- Docked: type roles ---- */
.card h2{font:800 27px/1.05 "Big Shoulders",sans-serif;letter-spacing:.005em}
.dh b{font:800 22px/1 "Big Shoulders",sans-serif;letter-spacing:.01em}
.learn h3,.qh h3,.exoc h3,.refs h3{font:700 15px Archivo,sans-serif}
.sheetbody h4,.fiche .ft2{font-family:Archivo,sans-serif;font-weight:700}
.ft{font-family:Archivo,sans-serif;font-weight:700}
.rh h2{font:800 30px/1.02 "Big Shoulders",sans-serif;letter-spacing:.005em}
.dot b,.rnum{font:700 14px/1 Archivo,sans-serif;border-radius:3px}
#qscore{font:800 18px "Big Shoulders",sans-serif}
.rtag,.anh span,.lmh span{font-family:Archivo,sans-serif}
.rsteps li::marker{font-family:"Big Shoulders",sans-serif;font-weight:800}
.yard span{top:20px;bottom:auto;right:50px}
</style>""")
rep("""const measure=(t,px,fam)=>{cv.font=fam==='face'?'700 '+px+'px "Big Shoulders",sans-serif'""",
    """const measure=(t,px,fam)=>{cv.font=fam==='face'?'700 '+px+'px Archivo,sans-serif'""")
rep('</style>', '.lvl[hidden]{display:none}\n</style>')
