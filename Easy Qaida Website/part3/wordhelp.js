/* =====================================================================
   eQaida word help (shared by Parts 1, 2 and 3): the reading engine (P2), the coloured signs (paint),
   and the help box for a word: Break it, + to join, Explain step by step, Stop here (Waqf).
   Uses Part 1's globals (analyze, SND, CH, L, ZWJ, X, xBody, xCtl, ctlBtn, setTitle, stopTimers, XI) at call time.
   ===================================================================== */
/* ---------- reading engine: any vowelled syllable or word → simple Latin ("ab", "bun", "baa", "ab-ba") ---------- */
const P2=(()=>{
  const F="َ",K="ِ",D="ُ",S="ْ",FF="ً",KK="ٍ",DD="ٌ",SH="ّ",SF="ٰ",SK="ٖ",SD="ٗ",MD="ٓ";
  /* Part 3 signs: small Meem (Iqlab), small Seen, small Noon with Kasra (Noon Qutni), "this Alif is not read" */
  const SM="\u06E2",SS="\u06DC",QN="\u08D9",ZA="\u06DF";
  /* the opening letters of some surahs are read by their names */
  const MUQ=new Set(), NAMES={}, JOINED=new Set();   /* JOINED: the last Alif is not read when we read on (اَنَا) */
  const QAL=new Set(["qaf","tta","ba","jeem","dal"]);
  const vowelOf=m=>m.includes(SF)?"aa":m.includes(SK)?"ee":m.includes(SD)?"oo":m.includes(FF)?"an":m.includes(KK)?"in":m.includes(DD)?"un":m.includes(F)?"a":m.includes(K)?"i":m.includes(D)?"u":"";
  const SEP=/[\s\/]+/;
  function pieces(w){ const out=[]; let ay=false, sak=false; w.split(SEP).filter(Boolean).forEach(word=>{ if(word==="۝"){ ay=true; return; } if(word===SS){ sak=true; return; }
    analyze(word).forEach((p,i)=>{ p.ws=i===0; if(p.ws){ if(ay) p.ay=true; if(sak) p.sak=true; ay=sak=false; } out.push(p); }); }); return out; }
  const gapOf=(p,i)=>p.ws&&i?(p.ay?" ۝ ":p.sak?" "+SS+" ":" "):"";
  const isArticle=(ps,i)=>{ const p=ps[i], n=ps[i+1]; return p&&p.id==="alif"&&p.m===""&&n&&n.id==="lam"&&(n.m===""||n.m===S)&&ps[i+2]&&!ps[i+2].ws; };
  function read(w){
    const ps=pieces(w), parts=ps.map(()=>({t:"",role:""})), sy=[], SW=[]; let wasl=false, wn=-1; const remap={};
    if(MUQ.has(w)){ ps.forEach((p,i)=>{ parts[i].role="vowel"; parts[i].t=(L[p.id]||{}).en||p.ch; parts[i].sy=i; sy.push(parts[i].t); SW.push(i); }); return {text:sy.join(" "),parts,ps,tags:[],syl:sy,sw:SW,muq:true}; }
    ps.forEach(p=>{ if(p.ws) wn++; p.wi=wn; });
    const ew=i=>remap[ps[i].wi]!==undefined?remap[ps[i].wi]:ps[i].wi;
    const cons=(p,i)=>{ if(p.ch==="ة") return "t"; if(p.id==="alif"||p.id==="hamza") return p.ws?"":"'"; if(p.m.includes(SM)&&p.id==="noon") return "m"; if(p.m.includes(SS)&&!/مُصَ/.test(w)) return "s"; return SND[p.id]; };
    const shorten=t=>t.replace(/(aa|ee|oo)~?$/,m=>({a:"a",e:"i",o:"u"})[m[0]]);
    const close=(c,i)=>{ if(!sy.length){ sy.push(c); SW.push(ew(i)); parts[i].cl=0; return; } parts[i].cl=sy.length-1; let t=sy[sy.length-1]; if(wasl){ const t2=shorten(t); if(t2!==t){ for(let j=i-1;j>=0;j--){ if(parts[j].role==="madd"){ parts[j].role="silent"; parts[j].t=""; break; } if(parts[j].role&&parts[j].role!=="silent") break; } } t=t2; wasl=false; } sy[sy.length-1]=t+c;
      if(SW[SW.length-1]!==ew(i)) remap[ps[i].wi]=SW[SW.length-1]; };
    const push=(t,i)=>{ sy.push(t); SW.push(ew(i)); parts[i].sy=sy.length-1; };
    for(let i=0;i<ps.length;i++){
      const p=ps[i], m=p.m; if(parts[i].role) continue;
      if(isArticle(ps,i)||i===0&&p.id==="alif"&&m===""&&ps[1]&&ps[1].id==="lam"&&ps[1].m.includes(SH)){ if(i===0){ parts[i].role="vowel"; parts[i].t="a"; push("a",i); continue; } parts[i].role="silent"; wasl=true; continue; }
      if(m===""||m===MD&&p.id==="alif"||m.includes(ZA)){ parts[i].role="silent"; continue; }
      if(m.includes(QN)){ parts[i].role="vowel"; parts[i].t="ni"; wasl=false; push("ni",i); continue; }                                   /* Noon Qutni: Tanween + joining Alif = "ni" */
      if(p.ay&&i&&p.id==="alif"&&ps[i+1]&&ps[i+1].m===S){ parts[i].role="silent"; wasl=ps[i+1].id==="lam"; continue; }                  /* reading on across an ayah: the joining Alif drops */
      const C=cons(p,i), sh=m.includes(SH); let V=vowelOf(m);
      if(sh){ /* a Noon with Sukun at the end of the word before is skipped (یَكُنْ لَّهٗ) */
        let j=i-1; if(p.ws) while(j>0&&parts[j].role==="silent"&&/[\u064B-\u064D]/.test(ps[j-1].m)) j--;
        if(j>=0&&parts[j].role==="rest"&&ps[j].m===S&&sy.length){ const t=parts[j].t, y=sy[sy.length-1]; if(t&&y.endsWith(t)) sy[sy.length-1]=y.slice(0,-t.length); parts[j].role="silent"; parts[j].t=""; }   /* Idghaam: the resting letter is joined away */
        else if(p.ws&&j>=0&&parts[j].role==="tanween"&&sy.length) sy[sy.length-1]=sy[sy.length-1].replace(/n$/,""); 
        close(C,i); parts[i].role="shadda"; if(!V){ sy[sy.length-1]+=C; parts[i].t=C+C; continue; } }
      else if(!V){ close(C,i); parts[i].t=C; parts[i].role="rest"; continue; }
      if(!sh) parts[i].role=/an|in|un/.test(V)&&V.length===2&&!/aa|ee|oo/.test(V)?"tanween":/aa|ee|oo/.test(V)?"standing":"vowel";
      const n=ps[i+1], nn=n&&!n.ws?n:null;
      if(nn){
        const nm=nn.m, nb=nm.replace(MD,""), nMD=nm.includes(MD), n2=ps[i+2], n2same=n2&&!n2.ws;
        if(JOINED.has(w)&&i===ps.length-2&&nn.id==="alif") parts[i+1].role="silent"; else
        if(V==="a"&&nn.id==="alif"&&(nm===""||nm===MD||nn.ch==="آ")&&!isArticle(ps,i+1)){
          if(n2&&n2.ws&&n2.m.includes(QN)) parts[i+1].role="silent";
          else if(nm===""&&nn.ch!=="آ"&&n2same&&(n2.m.includes(SH)||n2.m.includes(S)&&ps[i+3]&&!ps[i+3].ws)) parts[i+1].role="silent";   /* joining Alif: وَانْحَرْ */
          else { V="aa"+(nm===MD||nn.ch==="آ"?"~":""); parts[i+1].role="madd"; } }
        else if(V==="i"&&nn.id==="ya"&&(nb===S||nb==="")){ V="ee"+(nMD?"~":""); parts[i+1].role="madd"; }
        else if(V==="i"&&nn.id==="alif"&&nm===""&&n2same&&n2.id==="ya"&&n2.m.includes(S)){ V="ee"+(n2.m.includes(MD)?"~":""); parts[i+1].role="silent"; parts[i+2].role="madd"; }   /* وَجِایْٓءَ */
        else if(V==="u"&&nn.id==="waw"&&(nb===S||nm===MD)){ V="oo"+(nMD?"~":""); parts[i+1].role="madd";
          if(n2same&&n2.id==="alif"&&n2.m===""&&(!ps[i+3]||ps[i+3].ws)) parts[i+2].role="silent"; }
        else if(V==="u"&&nn.id==="waw"&&nm===""){ parts[i+1].role="silent"; }   /* written, not read: اُولٰٓئِكَ */
        else if(V==="a"&&(nn.id==="waw"||nn.id==="ya")&&nm===S){ V=nn.id==="waw"?"aw":"ay"; parts[i+1].role="leen"; }
        else if(V==="an"&&n2&&n2.ws&&n2.sak&&nm===""){ V="aa"; parts[i+1].role="madd"; }   /* pause (Sakta) on two Fathas: "aa" */
        else if((V==="an"||/^(aa|ee|oo)$/.test(V)&&parts[i].role==="standing")&&nm===""&&(nn.id==="alif"||nn.id==="ya"||nn.id==="waw")&&!isArticle(ps,i+1)){ parts[i+1].role="silent"; }
      }
      if(m.includes(MD)&&!/~/.test(V)) V+="~";
      if(m.includes(SM)) V=V.replace(/n$/,"m");
      wasl=false;
      push(C+V,i); parts[i].t=(sh?C:"")+C+V;
    }
    const tags=[];
    if(ps.some((p,i)=>QAL.has(p.id)&&p.ch!=="ة"&&(parts[i].role==="rest"||parts[i].role==="shadda"&&!vowelOf(p.m)))) tags.push("bounce");
    if(ps.some(p=>(p.id==="noon"||p.id==="meem")&&p.m.includes(SH))) tags.push("nose");
    const sakW=new Set(ps.filter(p=>p.sak).map(p=>p.wi)), text=sy.map((t,k)=>(k===0?"":SW[k]===SW[k-1]?"-":sakW.has(SW[k])?" · ":" ")+t).join("").replace(/^[-\s]+|[-\s]+$/g,"");
    return {text:NAMES[w]||text, parts, ps, tags, syl:sy, sw:SW};
  }
  /* sign families, used to find "the same letter with another sign" */
  const FAM={short:["Xَ","Xِ","Xُ"],sukun:["اَXْ","اِXْ","اُXْ"],tanween:["Xًا","Xٍ","Xٌ"],standing:["Xٰ","Xٖ","Xٗ"],madd:["Xَا","Xِیْ","Xُوْ"],leen:["Xَوْ","Xَیْ"],shadda:["اَXَّ","اِXَّ","اُXَّ"]};
  const EXTRA={"Xًی":"tanween","Xً":"tanween"};
  const nz=t=>t.replace(/([\u064B-\u0650\u0670])\u0651/g,"\u0651$1");
  for(const f in FAM) FAM[f]=FAM[f].map(nz);
  const LESSONFAM={1:["sukun","short"],2:["tanween","short"],3:["standing","short","tanween","sukun"],4:["madd","standing","short","tanween"],5:["leen","madd","sukun"],6:["shadda","sukun","short","tanween"]};
  const TANSEAT={"ء":"ءً","ت":"ةً","ذ":"ذًی","د":"دًی","م":"مًا"};
  function core(w,lesson){
    w=nz(w); const prefer=LESSONFAM[lesson]||[]; const chars=[...new Set([...w].filter(c=>CH[c]))]; let best=null;
    for(const c of chars){ const pat=w.replace(c,"X"); let fam=null;
      for(const f in FAM) if(FAM[f].includes(pat)) fam=f; if(!fam&&EXTRA[pat]) fam=EXTRA[pat];
      if(fam){ const score=prefer.includes(fam)?prefer.indexOf(fam):9; if(!best||score<best.score) best={c,pat,fam,score}; } }
    return best;
  }
  function variants(w,lesson,n){
    const co=core(w,lesson); if(!co||co.c==="ا") return [];
    const mine=read(w).text, fams=[co.fam,...(LESSONFAM[lesson]||[]).filter(f=>f!==co.fam)], out=[], seen=new Set([mine]);
    for(const f of fams) for(const pat of FAM[f]){ const v=pat==="Xًا"&&TANSEAT[co.c]?TANSEAT[co.c]:pat.replace("X",co.c); if(v===w) continue; const r=read(v).text; if(seen.has(r)) continue; seen.add(r); out.push(v); }
    return out.slice(0,n||8);
  }
  return {read,pieces,core,variants,FAM,vowelOf,gapOf,MUQ,NAMES,JOINED,marks:{F,K,D,S,FF,KK,DD,SH,SF,SK,SD,MD,SM,SS,QN,ZA}};
})();
window.P2=P2;
window.READ2=w=>P2.read(w).text;

const COL={fatha:"#E03131",kasra:"#1971C2",damma:"#2F9E44",sukun:"#7048E8",shadda:"#E8590C",madd:"#0C8599",ink:"#3D4A44"};
const COLN={fatha:"Fatha",kasra:"Kasra",damma:"Damma",sukun:"Sukun",shadda:"Shadda",madd:"Madd sign"};
const MARKGRP={"\u064E":"fatha","\u064B":"fatha","\u0670":"fatha","\u0650":"kasra","\u064D":"kasra","\u0656":"kasra","\u064F":"damma","\u064C":"damma","\u0657":"damma","\u0652":"sukun","\u0653":"madd","\u08F1":"damma","\u08D9":"kasra"};
const isMk=c=>/[\u064B-\u065F\u0670\u06DC\u06DF\u06E2\u08D9\u08F0-\u08F2]/.test(c);
const disp=t=>(t.replace(/\u064C/g,"\u08F1")).replace(/\u06DF/g,"");   /* the book does not print a sign on the silent Alif */
const JOINSVG=`<svg class="yj" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M94 5 C80 30 22 30 7 7"/><path class="yjh" d="M7 7 L19 9 M7 7 L9 19"/></svg>`;
/* draw Arabic with every sign in its own colour: one layer per colour, the letters in ink on top */
function paint(w,o){ o=o||{};
  /* Part 3: an ayah mark, a pause (Sakta) or the small Noon stands between the words */
  if(typeof w==="string"&&(/[\u06DD\u08D9]/.test(w)||/(^| )\u06DC( |$)/.test(w))){ const out=[]; let cur=[]; const flush=()=>{ if(cur.length) out.push(paint(cur.join(" "))); cur=[]; };
    w.split(" ").forEach(t=>{ if(t==="\u06DD"){ flush(); out.push(`<i class="y3ay">\u06DD</i>`); } else if(t==="\u06DC"){ flush(); out.push(`<i class="ysak">سَكْتَة</i>`); }
      else if(t.includes("\u08D9")){ flush(); out.push(`<span class="yqn">${paint("نِ")}</span>`); cur.push(t.replace("\u08D9","")); } else cur.push(t); }); flush();
    return `<span class="yp ypx${o.cls?" "+o.cls:""}">${out.join("")}</span>`; }
  const segs=(typeof w==="string"?[{t:w}]:w).map(g=>({t:disp(g.t.replace(/آ/g,"ا\u0653")),grey:g.grey})), all=segs.map(g=>g.t).join(""), ch=[...all];
  /* the name of Allah has its own joined shape: it is written in one piece, plain, as in the Mushaf */
  if(/لله/.test(all.replace(/[\u064B-\u065F\u0670\u08F0-\u08F2\u200D]/g,""))) return `<span class="yp yplain${o.cls?" "+o.cls:""}"><span class="yg base">${all}</span></span>`;
  /* each letter's signs get ONE colour (its vowel's colour first), so stacked signs keep their exact place */
  const grpOf=[], cg=m=>{ for(const c of m){ const g=MARKGRP[c]; if(g&&g!=="sukun"&&g!=="madd") return g; } return m.includes("\u0652")?"sukun":m.includes("\u0653")?"madd":m.includes("\u0651")?"shadda":null; };
  for(let i=0;i<ch.length;){ if(isMk(ch[i])){ let j=i; while(j<ch.length&&isMk(ch[j])) j++; const g=cg(ch.slice(i,j).join("")); for(let k=i;k<j;k++) grpOf[k]=g; i=j; } else { grpOf[i]=null; i++; } }
  const keepIdx=f=>ch.filter((c,i)=>!isMk(c)||f(i)).join("");
  const grps=["fatha","kasra","damma","sukun","madd","shadda"].filter(g=>grpOf.includes(g));
  const L=grps.map(g=>`<span class="yg" style="color:${COL[g]}">${keepIdx(i=>grpOf[i]===g)}</span>`);
  const keep=(t,f)=>[...t].filter(c=>!isMk(c)||f(c)).join("");
  const base=segs.length>1?segs.map(g=>`<span${g.grey?' class="ysk"':""}>${keep(g.t,()=>false)}</span>`).join(""):keep(all,()=>false);
  return `<span class="yp${o.cls?" "+o.cls:""}">${L.join("")}<span class="yg base">${base}</span>${o.join?JOINSVG:""}</span>`; }
const MSIGNS=[["\u064E","Fatha","fatha"],["\u064B","Fathatain (2 Fathas)","fatha"],["\u0670","Standing Fatha","fatha"],["\u0650","Kasra","kasra"],["\u064D","Kasratain (2 Kasras)","kasra"],["\u0656","Standing Kasra","kasra"],
  ["\u064F","Damma","damma"],["\u064C","Dammatain (2 Dammas)","damma"],["\u0657","Standing Damma","damma"],["\u0652","Sukun","sukun"],["\u0651","Shadda","ink"],["\u0653","Madd sign","madd"]];
const signsIn=w=>{ const t=w.replace(/آ/g,"ا\u0653"); return MSIGNS.filter(([c])=>t.includes(c)); };

/* =====================================================================
   HELP BOXES for Part 2 cells (y: one cell, z: a stopping pair)
   ===================================================================== */
/* each help line: [sample, one short line, examples [[Arabic, reading]]] */
const HELP={
  short:["بَ","Quick sounds. Do not stretch them.",[["بَ","ba"],["بِ","bi"],["بُ","bu"]]],
  sukun:["بْ","Sukun: the letter rests. Join it to the letter before.",[["اَبْ","ab"],["اِبْ","ib"],["اُبْ","ub"]]],
  bounce:["قْ","ق ط ب ج د bounce a little when they rest.",[["اَقْ","aq"],["اَدْ","ad"]]],
  raa:["رْ","Full after Fatha or Damma. Light after Kasra.",[["اَرْ","ar"],["اِرْ","ir"]]],
  tanween:["بٌ","Two signs: add “n”.",[["بًا","ban"],["بٍ","bin"],["بٌ","bun"]]],
  roundta:["ةٌ","Round Ta is a “t”. When we stop, it is a soft “h”.",[["ةٌ","tun"],["ةْ","h"]]],
  standing:["بٰ","A standing sign makes a long sound.",[["بٰ","baa"],["بٖ","bee"],["بٗ","boo"]]],
  madd:["بَا","Alif, Yaa and Waaw stretch the sound.",[["بَا","baa"],["بِیْ","bee"],["بُوْ","boo"]]],
  leen:["بَوْ","Fatha, then Waaw or Yaa resting: soft and quick.",[["بَوْ","baw"],["بَیْ","bay"]]],
  leenmadd:["بَوْ","Fatha before it: soft. Damma or Kasra before it: stretch.",[["بَوْ","baw"],["بُوْ","boo"],["بَیْ","bay"],["بِیْ","bee"]]],
  shadda:["بّ","Shadda: say the letter twice. First it rests, then it moves.",[["اَبَّ","ab-ba"]]],
  maddsign:["آ","Stretch it extra long. Follow your teacher.",[["جَآءَ","jaa~-'a"]]],
  nose:["نّ","Noon or Meem with Shadda: hum through the nose.",[["اِنَّ","in-na"],["ثُمَّ","thum-ma"]]],
  alaam:["اَلْ","Laam with Sukun: read it. Laam with no sign: skip it.",[["اَلْقَمَرُ","al-qa-ma-ru"],["اَلشَّمْسُ","ash-sham-su"]]],
  allah:["اللّٰه","After Fatha or Damma: full. After Kasra: light.",[["هُوَ اللّٰهُ","hu-wal-laa-hu"],["بِسْمِ اللّٰهِ","bis-mil-laa-hi"]]],
  hamza:["ءْ","A tiny catch in the throat.",[["اِقْرَأْ","iq-ra'"]]],
  silent:["","A letter with no sign is not read. It is shown in grey.",[]]
};
const KCOL={short:COL.fatha,sukun:COL.sukun,bounce:COL.sukun,raa:COL.sukun,hamza:COL.sukun,tanween:COL.kasra,roundta:COL.kasra,standing:COL.fatha,madd:COL.damma,leen:COL.shadda,leenmadd:COL.shadda,shadda:COL.shadda,maddsign:COL.madd,nose:COL.madd,alaam:"#0B6B45",allah:"#0B6B45",silent:"#868E96"};
const HELPT={short:"Quick sounds",sukun:"Sukun",bounce:"The bounce (Qalqala)",raa:"Raa with Sukun",tanween:"Tanween",roundta:"Round Ta",standing:"Standing sounds",madd:"Madd letters",leen:"Leen letters",leenmadd:"Leen or Madd?",shadda:"Shadda",maddsign:"The Madd sign",nose:"Noon and Meem with Shadda",alaam:"Alif-Laam",allah:"The name of Allah",hamza:"Hamza with Sukun",silent:"Silent letters",stop:"Stopping",hold:"Hold"};
function helpKeys(w,R,lesson,title){
  const ps=R.ps, roles=R.parts.map(p=>p.role), M=P2.marks, k=[];
  const has=re=>ps.some(p=>re.test(p.m));
  if(lesson===1&&roles.includes("rest")) k.push("sukun");
  if(ps.some(p=>p.m.includes(M.MD)||p.ch==="آ")) k.push("maddsign");
  if(R.tags.includes("nose")) k.push("nose");
  if(/اللّٰه/.test(w)) k.push("allah"); else if(ps.some((p,i)=>p.id==="alif"&&(p.ws||roles[i]==="silent")&&ps[i+1]&&ps[i+1].id==="lam"&&!ps[i+1].ws&&(ps[i+1].m===""||ps[i+1].m===M.S))) k.push("alaam");
  const byLesson={1:"sukun",2:"tanween",3:"standing",4:"madd",5:roles.includes("madd")&&roles.includes("leen")?"leenmadd":"leen",6:"shadda"};
  const main=title==="Leen or Madd?"?"leenmadd":byLesson[lesson];
  const present={shadda:has(/ّ/),leen:roles.includes("leen"),madd:roles.includes("madd"),standing:has(/[ٰٖٗ]/),tanween:has(/[ً-ٍ]/),sukun:roles.includes("rest"),leenmadd:roles.includes("leen")||roles.includes("madd")};
  if(main&&present[main]) k.push(main);
  ["shadda","leen","madd","standing","tanween","sukun"].forEach(x=>{ if(present[x]&&!k.includes(x)&&!(x==="leen"&&k.includes("leenmadd"))&&!(x==="madd"&&k.includes("leenmadd"))) k.push(x); });
  if(R.tags.includes("bounce")) k.push("bounce");
  if(ps.some((p,i)=>p.id==="ra"&&roles[i]==="rest")&&lesson===1) k.push("raa");
  if(ps.some(p=>p.ch==="ة")) k.push("roundta");
  if(ps.some((p,i)=>p.id==="hamza"&&roles[i]==="rest")) k.push("hamza");
  const silentOwn=ps.some((p,i)=>roles[i]==="silent"&&!(i>0&&/[\u064B-\u064D\u0670\u0656\u0657]/.test(ps[i-1].m))&&!(i>1&&roles[i-1]==="madd"&&ps[i-1].id==="waw"&&false));
  if(silentOwn&&!k.includes("alaam")&&!k.includes("allah")) k.push("silent");
  if(!k.length&&ps.length===1&&/[\u064E-\u0650]/.test(ps[0].m)) k.push("short");
  return [...new Set(k)].slice(0,3);
}
const TAGN={bounce:"bounce",nose:"nose sound",hold:"hold"};
/* how a word is said when we stop on it (Waqf) */
function stopForm(w){ const M=P2.marks, R=P2.read(w), ps=R.ps, P=R.parts; let j=ps.length-1, long=false;
  while(j>0&&["madd","leen","silent"].includes(P[j].role)&&!ps[j].ws){ if(P[j].role!=="silent") long=true; j--; }
  if(R.muq||P2.JOINED.has(w)||ps[ps.length-1].m.includes(M.ZA)) return {s:w,k:"already"};
  const p=ps[j], m=p.m, build=(nm,ch,tail)=>ps.slice(0,j).map((q,i)=>P2.gapOf(q,i)+q.ch+q.m).join("")+P2.gapOf(p,j)+(ch||p.ch)+nm+(tail!==undefined?tail:ps.slice(j+1).map(q=>q.ch+q.m).join(""));
  const hold=j>0&&["madd","leen"].includes(P[j-1].role);
  if(long||m.includes(M.SF)) return {s:w,k:"long"};
  if(p.ch==="ة") return {s:build(M.S,"ه",""),k:"ta"};
  if(m.includes(M.FF)){ const seat=ps[j+1]; if(seat&&(seat.id==="ya")) return {s:build(m.replace(M.FF,M.SF)),k:"aa"};
    return {s:seat?build(m.replace(M.FF,M.F)):build(m.replace(M.FF,M.F),null,"ا"),k:"aa"}; }
  const v=/\u0657/.test(m)?"Standing Damma":/\u0656/.test(m)?"Standing Kasra":/[\u064F\u064C]/.test(m)?"Damma":/[\u0650\u064D\u0656]/.test(m)?"Kasra":/[\u064E]/.test(m)?"Fatha":"";
  if(!v) return {s:w,k:"already"};
  return {s:build((m.includes(M.SH)?M.SH:"")+M.S),k:/[\u064C\u064D]/.test(m)?"tan":"rest",v,hold}; }
const STOPWHY={long:"It ends with a long sound, so nothing changes.",already:"The last letter already rests.",ta:"Round Ta becomes a soft “h”.",aa:"Two Fathas become a long “aa”.",
  tan:v=>`The two ${v}s are dropped. No “n”. The last letter rests.`,rest:v=>`The last letter rests. Its ${v} is dropped.`};
/* the word cut into the pieces we say (one group per syllable), with each letter's job */
function yGroups(R){ const ps=R.ps, P=R.parts, M=P2.marks, G=R.syl.map((t,k)=>({t,k,items:[]})); let last=0;
  ps.forEach((p,i)=>{ const pt=P[i];
    if(pt.role==="shadda"&&pt.cl!=null&&pt.sy!=null){ G[pt.cl].items.push({p,i,m:M.S,role:"sh1"}); G[pt.sy].items.push({p,i,m:p.m.replace(M.SH,""),role:"sh2"}); last=pt.sy; return; }
    const k=pt.sy!=null?pt.sy:pt.cl!=null?pt.cl:last; if(G[k]) G[k].items.push({p,i,m:p.m,role:pt.role==="shadda"?"sh1":pt.role}); last=k; });
  return G.filter(g=>g.items.length); }
const isHead=it=>["vowel","tanween","standing","sh2"].includes(it.role);
const LNAME=p=>p.ch==="ة"?"Round Ta":p.ch==="آ"?"Alif":p.id==="alif"?"Alif":(L[p.id]||{}).en||p.ch;
const nameOf2=it=>it.p.id==="alif"&&isHead(it)?"Hamza (Alif)":LNAME(it.p);
function signOf(m){ const M=P2.marks, sh=m.includes(M.SH);
  const n=m.includes(M.FF)?"Fathatain (2 Fathas)":m.includes(M.KK)?"Kasratain (2 Kasras)":m.includes(M.DD)?"Dammatain (2 Dammas)":m.includes(M.SF)?"Standing Fatha":m.includes(M.SK)?"Standing Kasra":m.includes(M.SD)?"Standing Damma":
    m.includes(M.F)?"Fatha":m.includes(M.K)?"Kasra":m.includes(M.D)?"Damma":m.includes(M.S)?"Sukun":m.includes(M.MD)?"Madd sign":"";
  const c=/[ًَٰ]/.test(m)?COL.fatha:/[ٍِٖ]/.test(m)?COL.kasra:/[ٌُٗ]/.test(m)?COL.damma:m.includes(M.S)?COL.sukun:sh?COL.shadda:m.includes(M.MD)?COL.madd:"#868E96";
  return {n:sh?(n?"Shadda + "+n:"Shadda"):(n||"No sign"),c}; }
const consOf=p=>p.ch==="ة"?"t":(p.id==="alif"||p.id==="hamza")?(p.ws?"":"'"):SND[p.id];
function cardSound(it,R){ const p=it.p, V=P2.vowelOf(it.m.replace(P2.marks.SH,""));
  if(isHead(it)) return consOf(p)+V;
  return {rest:consOf(p),sh1:consOf(p),madd:"stretch",leen:it.p.id==="waw"?"w (soft)":"y (soft)",silent:"not read"}[it.role]||consOf(p); }
const OCT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8.5 3h7L21 8.5v7L15.5 21h-7L3 15.5v-7z"/><path d="M8 12h8"/></svg>';
const XIC={brk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8 8.5L20 17M8 15.5L20 7"/></svg>',
  exp:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>'};
function yHelp(w,stopped,tag){
  const pgEl=X.list[X.i]&&X.list[X.i].closest(".page"), lesson=+(pgEl&&pgEl.dataset.lesson)||0, R0=P2.read(w), keys=helpKeys(w,R0,lesson,pgEl&&pgEl.dataset.title);
  const SFm=stopped?Object.assign(stopForm(w),{s:stopped}):stopForm(w), noWaqf=window.EQAIDA_BOOK==="part1", canStop=!noWaqf&&(SFm.s!==w||SFm.k==="long");
  let stop=!!stopped, mode="word", step=0, steps=[], G=[], R=R0, lad=[], bBlocks=[], rk=0;
  const spots=window.TJ&&!stopped?TJ.spots(w,pgEl&&pgEl.dataset.tj||""):[];
  /* the letters of joined parts, written together */
  const blockText=gs=>{ const map=new Map(); gs.forEach(gi=>G[gi].items.forEach(it=>{ const e=map.get(it.i); if(!e) map.set(it.i,{p:it.p,roles:[it.role],m:it.m}); else { e.roles.push(it.role); if(e.roles.includes("sh1")&&e.roles.includes("sh2")) e.m=it.p.m; } }));
    const arr=[...map.entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
    return arr.map((e,k)=>P2.gapOf(e.p,k)+(k===0&&e.p.jp?ZWJ:"")+(e.p.ch==="ي"?"ی":e.p.ch)+e.m+(k===arr.length-1&&e.p.jn?ZWJ:"")).join(""); };
  const mergeAt=(bl,gi)=>{ const bi=bl.findIndex(b=>b.includes(gi)); if(bi<1) return bl; const out=bl.slice(); out.splice(bi-1,2,bl[bi-1].concat(bl[bi])); return out; };
  function drawGroups(bl){ const box=$("#ygs"); if(!box) return; const sig=mode+"|"+JSON.stringify(bl); if(box.dataset.sig===sig) return; box.dataset.sig=sig;
    box.innerHTML=bl.map((b,k)=>{ const gap=k&&R.sw[G[b[0]].k]!==R.sw[G[bl[k-1][bl[k-1].length-1]].k];
      const plus=k?`<button class="ygplus${gap?" sp":""}" data-k="${k}" title="Join">+</button>`:"";
      const body=b.length===1?`<div class="ygp" data-g="${b[0]}"><div class="ycds${G[b[0]].items.length>1?" multi":""}">${G[b[0]].items.map((it,ci)=>card(it,b[0],ci)).join("")}</div><div class="ypl">${G[b[0]].t}</div></div>`
        :`<div class="ygp ymg"><div class="ycds"><div class="ycd ymc" data-k="${k}" title="Split again"><div class="ycg">${paint(blockText(b))}</div></div></div></div>`;
      return plus+body; }).join("");
    box.classList.toggle("all",bl.length===1&&G.length>1); }
  window.__yJoin=k=>{ if(mode!=="break") { if(mode==="explain"&&step<steps.length-1){ step++; show(); } return; }
    const bl=bBlocks.slice(); bl.splice(k-1,2,bl[k-1].concat(bl[k])); bBlocks=bl; show();
    if(window.EQSfx){ if(bl.length===1){ EQSfx.swish(); setTimeout(()=>EQSfx.yay(),250); } else { EQSfx.swish(); setTimeout(()=>EQSfx.coin(),250); } }
    const m=$$(".ymc")[0]&&[...$$(".ygp")].map(x=>x.querySelector(".ymc")).filter(Boolean); (m||[]).forEach(x=>{ x.classList.remove("pop"); }); const just=$(`.ymc[data-k="${k-1}"]`); if(just) just.classList.add("pop"); };
  window.__ySplit=k=>{ if(mode!=="break") return; const b=bBlocks[k]; if(!b||b.length<2) return; const bl=bBlocks.slice(); bl.splice(k,1,...b.map(x=>[x])); bBlocks=bl; if(window.EQSfx) EQSfx.flip(); show(); };
  if(!window.__yClickOn){ window.__yClickOn=1; document.addEventListener("click",e=>{ const p=e.target.closest(".yh3 .ygplus"); if(p){ e.preventDefault(); window.__yJoin(+p.dataset.k); return; } const m=e.target.closest(".yh3 .ymc"); if(m) window.__ySplit(+m.dataset.k); }); }
  const why=()=>(typeof STOPWHY[SFm.k]==="function"?STOPWHY[SFm.k](SFm.v):STOPWHY[SFm.k])+((tag==="hold"||SFm.hold)?" Hold the long sound a little.":"")+(P2.read(SFm.s).tags.includes("bounce")?" Let it bounce.":"");
  const rule=k=>{ const h=HELP[k]; if(!h) return ""; const [smp,line,ex]=h;
    return `<div class="yr" style="--c:${KCOL[k]||"#0B6B45"}">${smp?`<div class="ys">${paint(smp)}</div>`:""}<div class="yrt"><h4>${HELPT[k]}</h4><p>${line}</p>${ex.length?`<div class="yx">${ex.map(([a,b])=>`<span>${paint(a)}<b>${b}</b></span>`).join("")}</div>`:""}</div></div>`; };
  const card=(it,gi,ci)=>{ const p=it.p, sg=signOf(it.m), g=(p.jp?ZWJ:"")+(p.ch==="ي"?"ی":p.ch)+it.m+(p.jn?ZWJ:"");
    return `<div class="ycd${it.role==="silent"?" sil":""}" data-g="${gi}" data-c="${ci}"><div class="ycg">${paint(g)}</div>${R.muq?`<div class="ymn">${paint(TJ.lname(p))}</div>`:""}<div class="ycn">${nameOf2(it)}</div>
      <div class="ycs" style="--c:${sg.c}">${it.m.replace(/[ّ]/g,"")||it.m?`<span class="ycm">${paint("ـ"+it.m)}</span>`:""}<span>${sg.n}</span></div><b class="ycb">${cardSound(it,R)}</b></div>`; };
  function build(){ const word=stop?SFm.s:w; R=stop?P2.read(word):R0; G=yGroups(R);
    const tt=t=>disp(t.replace(/ \u06DC /g," ").replace(/\u08D9/g,"")); setTitle(`<bdi class="xa">${tt(w)}</bdi>${stop?` → <bdi class="xa">${tt(SFm.s)}</bdi>`:""}`);
    lad=[]; let acc=G.length?G[0].t:""; G.forEach((g,gi)=>{ if(!gi) return; const sp=R.sw[g.k]!==R.sw[G[gi-1].k]?" ":""; const c=acc+sp+g.t; lad.push({a:acc,b:g.t,c}); acc=c; });
    if(G.length>8) lad=[];
    steps=[]; G.forEach((g,gi)=>{ const hi=g.items.findIndex(isHead), h=hi>=0?g.items[hi]:null, others=g.items.map((it,ci)=>({it,ci})).filter(x=>x.ci!==hi);
      if(h) steps.push({ring:[[gi,hi]],cap:h.role==="sh2"?`This is <b>${nameOf2(h)}</b> again: the second half of the Shadda.`:`This is <b>${nameOf2(h)}</b>.`});
      let prevCi=hi;
      others.forEach(({it,ci})=>{ const n=`<b>${nameOf2(it)}</b>`, jn=(it.role!=="silent"&&prevCi>=0&&ci>prevCi)?[gi,prevCi,ci]:null; if(jn) prevCi=ci;
        steps.push({join:jn,ring:[[gi,ci]],cap:{rest:`${n} has <b>Sukun</b>: it rests (Saakin). It joins the letter before it.`,sh1:`${n} has <b>Shadda</b>: we say it twice. First it rests here, with the letter before it.`,
          madd:`${n} is a Madd letter: it stretches the sound.`,leen:`${n} has Sukun after a Fatha: say it softly (Leen).`,silent:`${n} has no sign: we do not read it.`}[it.role]||`${n}.`}); });
      const snd=h?cardSound(h,R):"";
      steps.push({sign:h?[[gi,hi]]:[],pill:gi,cap:h?`${nameOf2(h)} with <b style="color:${signOf(h.m).c}">${signOf(h.m).n}</b> says “${snd}”.${g.items.length>1?` Put it together: <b class="ycapr">${g.t}</b>`:""}`:`Say <b class="ycapr">${g.t}</b>`});
      if(gi&&lad[gi-1]) steps.push({lad:gi,cap:`Join them: ${lad[gi-1].a} <b>+</b> ${lad[gi-1].b} = <b class="ycapr">${lad[gi-1].c}</b>`}); });
    if(stop) steps.push({ring:[[G.length-1,G[G.length-1].items.length-1]],cap:`<span class="ycstop">${OCT}STOP</span> ${why()}`});
    steps.push({final:1,cap:`Now read it all together: <b class="ycapr">${R.text}</b>`});
    if(!stop) spots.forEach((_,k)=>steps.push({rule:k,cap:"Tajweed"}));
    if(!stop&&!noWaqf&&SFm.s!==w) steps.push({waqf:1,cap:"Waqf"});
    bBlocks=G.map((_,i)=>[i]);
    xBody.innerHTML=`<div class="yh3 m-${mode}">
      <div class="yh2key">${signsIn(word).map(([,n,c])=>`<span style="background:${COL[c]}">${n}</span>`).join("")}</div>
      <div class="ycap" id="ycap"></div>
      <div class="yhst" id="yhst"><div class="ywd" data-w="${word.replace(/"/g,"")}">${paint(word)}${stop?`<span class="yh2sb">${OCT}STOP</span>`:""}</div><div class="ywq">${paint(SFm.s)}<span class="yh2sb">${OCT}STOP</span></div>
        <div class="yrl" id="yrl"></div><div class="ygs" id="ygs"></div>
        <svg class="yar" id="yar"></svg><svg class="yjn" id="yjn"></svg></div>
      ${lad.length?`<div class="yldr">${lad.map((l,k)=>`<div class="ylr" data-k="${k+1}"><span>${l.a}</span><i>+</i><span>${l.b}</span><i>=</i><b>${l.c}</b></div>`).join("")}</div>`:""}
      <div class="yread"><b>${R.text}</b>${stop?`<p class="ywhy">${OCT} ${why()}</p>`:""}</div>
      <div class="yrs">${keys.map(rule).join("")}</div></div>`;
    fitW(); show(); }
  /* long phrases shrink until they fit the box */
  /* real sizes (offsetWidth), not the size in the middle of the pop animation; the STOP sign's own width is taken off */
  function fitW(){ xBody.querySelectorAll(".ywd>.yp,.ywq>.yp").forEach(e=>{ const par=e.parentNode, was=par.style.display; e.style.fontSize=""; par.style.display="flex";
      const cs=getComputedStyle(par), sb=par.querySelector(".yh2sb"), ph=innerWidth<=700, box=xBody.clientWidth-(ph?24:60)-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-8-(sb?sb.offsetWidth+(parseFloat(cs.columnGap)||0)+(parseFloat(getComputedStyle(sb).marginRight)||0)+(parseFloat(getComputedStyle(sb).marginLeft)||0):0);
      const n=Math.max(e.offsetWidth,e.scrollWidth), fs=parseFloat(getComputedStyle(e).fontSize); if(n>box) e.style.fontSize=Math.floor(fs*box/n*.99)+"px"; par.style.display=was; }); }
  const $=q=>xBody.querySelector(q), $$=q=>[...xBody.querySelectorAll(q)];
  const cardEl=(gi,ci)=>$(`.ycd[data-g="${gi}"][data-c="${ci}"]`);
  /* curved arrow under the cards: from the letter with the vowel to the letter that rests and joins it */
  /* words on two rows: the cards get a little smaller until everything fits */
  function fitRows(){ const g=$("#ygs"), yh=$(".yh3")||xBody; if(!g) return; const ph=innerWidth<=700;
    for(const k of (ph?[1.5,1.3,1.15,1,.88,.76,.64]:[1,.92,.84,.76,.68,.6])){ g.style.setProperty("--cs",k);
      if(xBody.scrollHeight<=xBody.clientHeight+1&&yh.scrollHeight<=yh.clientHeight+1&&[...g.querySelectorAll(".ycds")].every(e=>e.offsetWidth<=g.clientWidth)) break; } }
  function joinArrows(list,animLast){ if(list.length||mode==="break") fitRows(); const svg=$("#yjn"), st=$("#yhst"); if(!svg||!st) return; const sr=st.getBoundingClientRect(); svg.setAttribute("viewBox",`0 0 ${sr.width} ${sr.height}`);
    /* a clean joining arrow: a dot under the first letter, a round turn, and a solid head pointing up at the letter it joins */
    svg.innerHTML=list.map(([g,a,b],k)=>{ const A=cardEl(g,a), B=cardEl(g,b); if(!A||!B) return "";
      const at=e=>{ let x=0,y=0,n=e; while(n&&n!==st){ x+=n.offsetLeft; y+=n.offsetTop; n=n.offsetParent; } return {x:x+e.offsetWidth/2,b:y+e.offsetHeight,w:e.offsetWidth}; }, ar=at(A), br=at(B), s=innerWidth<=700?.72:1, x1=ar.x, x2=br.x, y=Math.max(ar.b,br.b)+6*s,   /* layout places, not moving ones */
        dir=x2<x1?-1:1, hw=10*s, hh=14*s, yb=y+25*s, r=Math.min(16*s,Math.abs(x2-x1)/2), an=animLast&&k===list.length-1?" an":"";
      return `<g class="${an}" style="stroke-width:${5*s}"><path class="ln" pathLength="1" d="M${x1} ${y+5*s}V${yb-r}Q${x1} ${yb} ${x1+dir*r} ${yb}H${x2-dir*r}Q${x2} ${yb} ${x2} ${yb-r}V${y+hh-1}"/><circle cx="${x1}" cy="${y+5*s}" r="${6*s}"/><path class="hd" d="M${x2} ${y}L${x2+hw} ${y+hh}H${x2-hw}Z"/></g>`; }).join(""); }
  function signRing(ycg,col){ try{
      const yp=ycg.querySelector(".yp"); if(!yp) return false; const base=yp.querySelector(".yg.base"); const lay=[...yp.querySelectorAll(".yg")].filter(x=>x!==base);
      const full=lay.map(x=>x.textContent).find(t=>/[\u064B-\u065F\u0670\u08F0-\u08F2]/.test(t)); if(!full) return false;
      const cs=getComputedStyle(yp), fs=parseFloat(cs.fontSize), lh=parseFloat(cs.lineHeight)||fs*1.6, cv=document.createElement("canvas"), W=Math.ceil(yp.offsetWidth+fs*2), H=Math.ceil(lh+fs*2);
      cv.width=W; cv.height=H; const x=cv.getContext("2d",{willReadFrequently:true}); x.font=`${cs.fontWeight} ${fs}px ${cs.fontFamily}`; x.direction="rtl"; x.textAlign="right"; x.textBaseline="alphabetic"; x.fillStyle="#000";
      const m=x.measureText(full), xr=W-fs, by=Math.round(fs*1.4), px=t=>{ x.clearRect(0,0,W,H); x.fillText(t,xr,by); return x.getImageData(0,0,W,H).data; };
      const A=px(full), B=px(base.textContent); let x0=W,y0=H,x1=-1,y1=-1;
      for(let yy=0;yy<H;yy++) for(let xx=0;xx<W;xx++){ const k=(yy*W+xx)*4+3; if(A[k]>90&&B[k]<30){ if(xx<x0)x0=xx; if(xx>x1)x1=xx; if(yy<y0)y0=yy; if(yy>y1)y1=yy; } }
      if(x1<0) return false;
      const asc=m.fontBoundingBoxAscent, desc=m.fontBoundingBoxDescent, baseDom=(lh-(asc+desc))/2+asc, left=x0-(xr-m.width), top=y0-by+baseDom, pad=Math.max(6,fs*.08);
      const ring=document.createElement("i"); ring.className="ysgring"; ring.style.cssText=`left:${left-pad}px;top:${top-pad}px;width:${x1-x0+pad*2}px;height:${y1-y0+pad*2}px;--rc:${col}`; yp.appendChild(ring); return true;
    }catch(err){ return false; } }
  const allJoins=()=>{ const out=[]; G.forEach((g,gi)=>{ const hi=g.items.findIndex(isHead); let prev=hi; g.items.forEach((it,ci)=>{ if(ci===hi||it.role==="silent"||prev<0||ci<prev) return; out.push([gi,prev,ci]); prev=ci; }); }); return out; };
  function arrows(gis,anim){ const svg=$("#yar"), st=$("#yhst"); if(!svg||!st) return; const sr=st.getBoundingClientRect(); svg.setAttribute("viewBox",`0 0 ${sr.width} ${sr.height}`);
    svg.innerHTML=`<defs><marker id="yah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#7048E8"/></marker></defs>`+gis.map(gi=>{ const pl=$(`.ygp[data-g="${gi}"] .ypl`); if(!pl) return ""; const pr=pl.getBoundingClientRect(), x2=pr.left+pr.width/2-sr.left, y2=pr.top-sr.top-3;
      const cs=$$(`.ycd[data-g="${gi}"]:not(.sil)`), sp=Math.min(26,pr.width/2-14); return cs.map((c,ci)=>{ const cr=c.getBoundingClientRect(), x1=cr.left+cr.width/2-sr.left, y1=cr.bottom-sr.top+2, xe=x2+Math.max(-sp,Math.min(sp,(x1-x2)*.45)), dy=y2-y1;
        return `<path class="${anim?"an":""}" pathLength="1" d="M${x1} ${y1} C${x1} ${y1+dy*.6} ${xe} ${y2-dy*.6} ${xe} ${y2}" marker-end="url(#yah)"/>`; }).join(""); }).join(""); }
  function show(){ const yh=$(".yh3"); if(!yh) return; yh.className="yh3 m-"+mode+(G.length===1&&!stop?" one":""); const cap=$("#ycap");
    if(mode==="explain"){ let bl=G.map((_,i)=>[i]); for(let k=0;k<=step;k++) if(steps[k].lad) bl=mergeAt(bl,steps[k].lad); drawGroups(bl); } else drawGroups(bBlocks);
    $$(".ring,.sgr").forEach(e=>e.classList.remove("ring","sgr")); $$(".ysgring").forEach(e=>e.remove()); $$(".ypl,.ylr,.ygplus").forEach(e=>e.classList.remove("on"));
    if(mode==="word"){ cap.innerHTML=""; arrows([]); joinArrows([]); }
    $$(".ycds.yfr").forEach(e=>e.classList.remove("yfr"));
    if(mode==="break") $$(".ycds.multi").forEach(e=>e.classList.add("yfr"));
    const rl=mode==="rule"?spots[rk]:mode==="explain"&&steps[step].rule!=null?spots[steps[step].rule]:null;
    if(rl) TJ.view($("#yrl"),R0,rl); else $("#yrl").innerHTML="";
    if(mode==="word"){}
    else if(mode==="rule"){ cap.innerHTML=""; arrows([]); joinArrows([]); if(window.EQSfx){ if(rl.hum) EQSfx.hum(); else EQSfx.coin(); } }
    else if(mode==="break"){ cap.innerHTML=""; $$(".ypl,.ylr,.ygplus").forEach(e=>e.classList.add("on")); arrows([]); requestAnimationFrame(()=>joinArrows(allJoins(),false)); }
    else { const sp=steps[step]; cap.innerHTML=`<span class="ycn2">${step+1} / ${steps.length}</span>`;
      const done=new Set(); for(let k=0;k<=step;k++) if(steps[k].pill!=null) done.add(steps[k].pill);
      done.forEach(gi=>{ const e=$(`.ygp[data-g="${gi}"] .ypl`); if(e) e.classList.add("on"); const f=$(`.ygp[data-g="${gi}"] .ycds.multi`); if(f){ f.classList.add("yfr"); if(sp.pill===gi){ f.classList.remove("now"); void f.offsetWidth; f.classList.add("now"); } } });
      for(let k=0;k<=step;k++) if(steps[k].lad){ const e=$(`.ylr[data-k="${steps[k].lad}"]`); if(e){ e.classList.add("on"); if(k===step) e.classList.add("now"); } const pl=$$(".ygplus")[steps[k].lad-1]; if(pl) pl.classList.add("on"); }
      $$(".ylr.now").forEach(e=>{ if(+e.dataset.k!==sp.lad) e.classList.remove("now"); });
      (sp.ring||[]).forEach(([g,c])=>{ const e=cardEl(g,c); if(e) e.classList.add("ring"); });
      (sp.sign||[]).forEach(([g,c])=>{ const e=cardEl(g,c), it=G[g]&&G[g].items[c]; if(e&&it){ const q=e.querySelector(".ycg"), col=signOf(it.m).c; if(!signRing(q,col)){ q.style.setProperty("--rc",col); q.classList.add("ring","sgr"); } } });
      if(sp.final) $$(".ygplus").forEach(e=>e.classList.add("on"));
      yh.classList.toggle("fin",!!sp.final); yh.classList.toggle("wq",!!sp.waqf); yh.classList.toggle("rl",sp.rule!=null); yh.classList.toggle("allm",!!$("#ygs.all")); if(sp.waqf) fitW();
      xBody.querySelectorAll(".ymc .ycg>.yp").forEach(e=>{ e.style.fontSize=""; const mx=xBody.clientWidth-70, n=e.offsetWidth; if(n>mx) e.style.fontSize=Math.floor(parseFloat(getComputedStyle(e).fontSize)*mx/n)+"px"; });
      arrows([]); const js=[]; for(let k=0;k<=step;k++) if(steps[k].join) js.push(steps[k].join); requestAnimationFrame(()=>joinArrows(js,!!sp.join));
      if(window.EQSfx){ if(sp.waqf) EQSfx.stop(); else if(sp.rule!=null){ if(rl.hum) EQSfx.hum(); else EQSfx.coin(); } else if(sp.final) EQSfx.yay(); else if(sp.lad){ EQSfx.swish(); setTimeout(()=>EQSfx.ok(),300); } else if(sp.pill!=null){ EQSfx.swish(); setTimeout(()=>EQSfx.coin(),420); } else if(/STOP/.test(sp.cap)) EQSfx.stop(); else EQSfx.bloop(); } }
    btns(); }
  /* buttons along the bottom change with the view */
  function btns(){ xCtl.innerHTML="";
    if(mode==="explain"){
      ctlBtn(XI.back+"Back",()=>{ if(step>0){ step--; show(); } }).disabled=step===0;
      if(step<steps.length-1) ctlBtn("Next step"+XI.fwd,()=>{ step++; show(); },true);
      else ctlBtn(XI.again+"<span>Explain again</span>",()=>{ step=0; show(); },true);
      ctlBtn(XI.x+"<span>Close</span>",()=>{ mode="word"; show(); });
      X.space=()=>{ if(step<steps.length-1){ step++; show(); } };
      return; }
    if(mode==="rule"){
      ctlBtn(XI.back+"Back",()=>{ if(rk>0) rk--; else mode="word"; show(); });
      if(rk<spots.length-1) ctlBtn("Next one"+XI.fwd,()=>{ rk++; show(); },true); else ctlBtn(XI.again+"<span>Again</span>",()=>{ rk=0; show(); },true);
      ctlBtn(XI.x+"<span>Close</span>",()=>{ mode="word"; show(); }); X.space=()=>{ if(rk<spots.length-1){ rk++; show(); } else { mode="word"; show(); } }; return; }
    ctlBtn(mode==="break"?XI.join+"Join it":XIC.brk+"Break it",()=>{ mode=mode==="break"?"word":"break"; bBlocks=G.map((_,i)=>[i]); if(window.EQSfx) EQSfx.swish(); show(); },mode==="word");
    ctlBtn(XIC.exp+"Explain: how to read it",()=>{ mode="explain"; step=0; show(); },true);
    if(spots.length&&!stop) ctlBtn(TJ.ICON+"Tajweed",()=>{ mode="rule"; rk=0; show(); },true).classList.add("tjb");
    if(canStop){ const b=ctlBtn(stop?XI.play+"Read on":OCT+"Stop here (Waqf)",()=>{ stop=!stop; if(window.EQSfx) EQSfx.stop(); build(); }); b.classList.toggle("stopon",stop); }
    X.space=()=>{ mode="explain"; step=0; show(); };
  }
  if(!window.__yRS){ window.__yRS=1; addEventListener("resize",()=>{ const f=window.__yRedraw; if(f) f(); }); }
  window.__yRedraw=()=>{ if(document.contains(xBody.querySelector(".yh3"))) show(); };
  build();
}
window.XT={y:arg=>yHelp(arg), z:arg=>{ const [w,s,tag]=arg.split("|"); yHelp(w,s,tag); }};
