/* ---------- scène « graphe » : schéma à plat, pour les sujets qui sont des graphes (historique Git…) ----------
   Contrat (voir moteur/SCENES.md) : P projette (x,y,z) en pixels, body dessine un élément dans son repère,
   chip son étiquette, anchor le point d'attache des liens et des flux ; linksUnder place les liens sous les éléments.
   Unités : 1 = U pixels ; x, y = coin haut gauche ; w = largeur, d = hauteur. h et z sont ignorés.
   Style : G2D_STYLE vaut 'rail' (thème A) ou 'fiche' (thème C), défini par le thème.
   Formes : plat (zone), doc, commit, ref (étiquette, pd:'down' pour pointer vers le bas), person,
   acteur (en-tête + ligne de vie ; d = hauteur de la ligne), msg (flèche de x à x+w ; dir:'left' pour l'autre sens ; l au-dessus, s en dessous),
   tok (morceau de code annoté par s), etat (état d'une machine à états). */
SCENES.graphe={linksUnder:true,
  P:(x,y,z)=>[x*U,y*U],
  anchor:g=>[(g.x+g.w/2)*U,(g.y+g.d/2)*U],
  chip:()=>'',
  body(g,f){
    const W=g.w*U,H=g.d*U,col=f.bad?COL.red:(COL[g.c]||g.c),cx=W/2,cy=H/2,st=typeof G2D_STYLE==='string'?G2D_STYLE:'rail';
    const T=(x,y,t,c,o)=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${c||''}" ${o||''}>${esc(t)}</text>`;
    let s='';
    switch(g.kind){
    case 'plat':s=`<rect class="g2z" width="${W}" height="${H}" rx="8" style="--c:${col}"/>`+(st==='rail'?`<rect class="g2edge" y="${H-7}" width="${W}" height="7"/>`:`<rect class="g2rim" x="5" y="5" width="${W-10}" height="${H-10}" rx="5" style="--c:${col}"/>`)+T(14,26,g.l,'g2zt');break;
    case 'doc':s=`<path class="g2doc" d="M0 0H${W-16}L${W} 16V${H}H0Z" style="--c:${col}"/><path class="g2fold" d="M${W-16} 0V16H${W}"/>`+T(12,22,g.l,'g2dt')+(g.s?T(12,40,g.s,'g2ds'):'');break;
    case 'commit':
      if(st==='rail')s=`<circle class="g2st" cx="${cx}" cy="${cy}" r="${Math.min(W,H)*.36}" style="--c:${col}"/>`+T(cx,H+16,g.l,'g2h','text-anchor="middle"')+(g.s?T(cx,H+31,g.s,'g2m','text-anchor="middle"'):'');
      else{const cw=U*3.1,ch=U*1.3,x0=cx-cw/2,y0=cy-ch/2;
        s=`<rect class="g2card" x="${x0}" y="${y0}" width="${cw}" height="${ch}" rx="2"/><rect x="${x0}" y="${y0}" width="${cw}" height="6" fill="${col}"/>`+
          `<line x1="${x0}" y1="${y0+19}" x2="${x0+cw}" y2="${y0+19}" class="g2rule"/>`+T(x0+8,y0+36,g.l,'g2h')+(g.s?T(x0+8,y0+50,g.s.length>24?g.s.slice(0,23)+'…':g.s,'g2m'):'');}
      break;
    case 'ref':{const up=g.pd!=='down';
      s=st==='rail'
        ?`<rect class="g2sig" width="${W}" height="${H}" rx="${H/2}"/><circle cx="${H/2}" cy="${H/2}" r="${H*.22}" fill="${col}"/>`+T(H*.95,H/2+4.5,g.l,'g2rt')+`<path class="g2sig" d="M${cx-6} ${up?0:H}L${cx} ${up?-8:H+8}L${cx+6} ${up?0:H}Z"/>`
        :`<path class="g2tab" d="M0 ${H}V6Q0 0 6 0H${W-6}Q${W} 0 ${W} 6V${H}Z" style="--c:${col}"/>`+T(cx,H/2+5,g.l,'g2rt','text-anchor="middle"');break;}
    /* diagramme de séquence : un acteur (en-tête + ligne de vie) et un message horizontal entre deux lignes de vie */
    case 'acteur':s=`<line class="g2life" x1="${cx}" y1="${U*.9}" x2="${cx}" y2="${H}"/><rect class="g2act" width="${W}" height="${U*.9}" rx="6" style="--c:${col}"/>`+T(cx,U*.9/2+5,g.l,'g2at','text-anchor="middle"');break;
    case 'msg':{const L=g.dir==='left';s=`<line class="g2msg" x1="${L?W-6:0}" y1="${H/2}" x2="${L?6:W-6}" y2="${H/2}" style="--c:${col}"/><path d="${L?`M0 ${H/2}l10 -6v12z`:`M${W} ${H/2}l-10 -6v12z`}" fill="${col}"/>`+T(cx,H/2-7,g.l,'g2ml','text-anchor="middle"')+(g.s?T(cx,H/2+17,g.s,'g2ms','text-anchor="middle"'):'');break;}
    /* anatomie annotée : un morceau de commande ou de fichier */
    case 'tok':s=`<rect class="g2tok" width="${W}" height="${H}" rx="4" style="--c:${col}"/>`+T(cx,H/2+5,g.l,'g2tt','text-anchor="middle"')+(g.s?T(cx,H+16,g.s,'g2m','text-anchor="middle"'):'');break;
    /* machine à états : un état ; l'état courant est mis en avant (hl) */
    case 'etat':s=`<rect class="g2etat" width="${W}" height="${H}" rx="${Math.min(H/2,18)}" style="--c:${col}"/>`+T(cx,H/2+5,g.l,'g2et','text-anchor="middle"')+(g.s?T(cx,H+16,g.s,'g2m','text-anchor="middle"'):'');break;
    case 'person':s=`<circle cx="${cx}" cy="${H*.3}" r="${H*.2}" fill="${col}"/><path d="M${cx-H*.32} ${H}Q${cx-H*.32} ${H*.55} ${cx} ${H*.55}Q${cx+H*.32} ${H*.55} ${cx+H*.32} ${H}Z" fill="${col}"/>`+T(cx,H+16,g.l,'g2h','text-anchor="middle"');break;
    default:s=`<rect width="${W}" height="${H}" rx="6" fill="${col}"/>`+T(8,18,g.l||'','g2h');
    }
    if(f.ghost)s=`<g class="g2ghost">${s}</g>`;else if(f.hl)s=`<g class="g2hl">${s}</g>`;
    return f.bad?`<g class="shk g2bad">${s}</g>`:s;
  }};
/* les modes séquence, anatomie et états utilisent la même scène à plat, avec leurs formes propres */
SCENES.sequence=SCENES.anatomie=SCENES.etats=SCENES.graphe;
