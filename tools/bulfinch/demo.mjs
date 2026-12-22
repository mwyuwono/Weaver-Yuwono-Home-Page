// Markup for the claim demo: one stage for a Mac, one for an iPhone. Positions come from projects/bulfinch/demo/demo.js.
import fs from 'fs';
// The avatar has one source, the site's own script, so the static HTML shows the same drawing.
export const ORB=new Function(fs.readFileSync(new URL('../../projects/bulfinch/orb.js',import.meta.url),'utf8')+';return ORB;')();
// CALM marks ordinary active elements; SIGNAL only a problem Bulfinch has found.
export const INK='#14180F',SLATE='#55594E',FOREST='#12291F',SIGNAL='#FF4A1C',CALM='#6FC7A0',PALE='#D9DACC',PAPER='#ECE7DD',LIT='#D5D2C2',WHITE='#FCF9F2',CARD='#F2EEE4',GROUND=PAPER;
export const SERIF="Newsreader, 'Iowan Old Style', Georgia, serif";
export const FONT="Inter, -apple-system, 'Helvetica Neue', Arial, sans-serif";
export const CAPS=['A claim email is ready for the insurer.','Before I send it, Bulfinch checks the math.','One line covers 18 of 24 rooms.','That should be $24,000. The sheet lists $22,500.','A $1,500 error, found before the claim was sent.'];
export const SIZE={wide:[992,664],phone:[464,768]};
// A recessed arch lit at 45 degrees: the shade is the arch itself, the lit wall is the same arch moved along the light.
export const arch=(inner)=>{const R='border-radius:232px 232px 0 0',at='left:max(0px, calc(50% - 232px)); right:max(0px, calc(50% - 232px)); top:0; bottom:0';return `<div style="position:absolute; left:0; right:0; top:0; height:612px; overflow:hidden; pointer-events:none"><div style="position:absolute; ${at}; ${R}; clip-path:inset(0 round 232px 232px 0 0); background:${LIT}"><div style="position:absolute; inset:.7px .7px 0; ${R}; background:${FOREST}"></div><div style="position:absolute; inset:0; ${R}; clip-path:inset(0 round 232px 232px 0 0); background:${LIT}; transform:translate(46px,46px)"></div><div style="position:absolute; left:50%; top:97px; width:min(316px,calc(100% - 28px)); height:620px; border-radius:52px; background:${FOREST}; transform:translate(calc(-50% + 29px),29px)"></div></div>${inner}</div>`;};
const ROWS=[['Emergency cleanup','Full invoice','$6,400'],['Flooring',null,'$22,500'],['Painting','Full invoice','$9,200'],['Light fixtures','Full invoice','$3,900']];
const HAIR='rgba(20,24,15,.1)',FILL=FOREST;
const svg=(w,h,vb,inner,style='')=>`<svg width="${w}" height="${h}" viewBox="${vb}" aria-hidden="true" style="display:block; ${style}">${inner}</svg>`;
const up=(s,c)=>svg(s,s,'0 0 16 16',`<path d="M8 13.2 V3.2 M3.6 7.4 L8 3 L12.4 7.4" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>`);
const wifi=(c)=>svg(17,13,'0 0 17 13',`<g fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round"><path d="M1.6 4.6 A10 10 0 0 1 15.4 4.6"></path><path d="M4.3 7.5 A6 6 0 0 1 12.7 7.5"></path></g><circle cx="8.5" cy="10.7" r="1.5" fill="${c}"></circle>`);
const battery=(c)=>svg(26,13,'0 0 26 13',`<rect x=".6" y=".6" width="21.8" height="11.8" rx="3.7" fill="none" stroke="${c}" stroke-opacity=".45" stroke-width="1.1"></rect><rect x="2.3" y="2.3" width="16" height="8.4" rx="2.2" fill="${c}"></rect><path d="M24 4.4 a2.4 2.4 0 0 1 0 4.2 z" fill="${c}" fill-opacity=".5"></path>`);
const signal=(c)=>svg(18,12,'0 0 18 12',[0,1,2,3].map(i=>`<rect x="${i*4.8}" y="${8-i*2.6}" width="3.2" height="${4+i*2.6}" rx="1" fill="${c}"></rect>`).join(''));
const clip=(c)=>svg(17,17,'0 0 17 17',`<path d="M13.8 8 L8.4 13.3 a3.3 3.3 0 0 1 -4.7 -4.7 L9.5 2.9 a2.2 2.2 0 0 1 3.1 3.1 L7 11.6 a1.05 1.05 0 0 1 -1.5 -1.5 L10.4 5.2" fill="none" stroke="${c}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"></path>`);
const cross=(c)=>svg(13,13,'0 0 13 13',`<path d="M2 2 L11 11 M11 2 L2 11" stroke="${c}" stroke-width="1.8" stroke-linecap="round"></path>`);
const [NICHE,SILL]=arch('\u0000').split('\u0000');
export function stage(phone){
  const S=phone?{M:16,cap:24,capTop:636,row:16,sub:13,head:13,lab:13,val:17,form:13,small:13,res:38,tot:16,orb:64,bloom:260}
              :{M:76,cap:31,capTop:552,row:16,sub:14.5,head:13.5,lab:14.5,val:21,form:15.5,small:14,res:58,tot:16,orb:64,bloom:420};
  const abs='position:absolute; left:0; top:0; transform-origin:0 0; white-space:nowrap; line-height:1.2';
  const t=(k,txt,size,color=INK,weight=400,extra='')=>`<div data-k="${k}" style="${abs}; font-size:${size}px; color:${color}; font-weight:${weight}; letter-spacing:-0.011em${extra}">${txt}</div>`;
  const box=(l,top,w,h,css,inner='')=>`<div style="position:absolute; left:${l}px; top:${top}px; width:${w}px; height:${h}px; ${css}">${inner}</div>`;
  const line=(l,r,y)=>`<div style="position:absolute; left:${l}px; right:${r}px; top:${y}px; height:1px; background:${HAIR}"></div>`;
  const at=(x,y,size,txt,color=INK,w=400,side='left')=>`<div style="position:absolute; ${side}:${x}px; top:${y}px; font-size:${size}px; line-height:20px; letter-spacing:-0.011em; color:${color}; font-weight:${w}; white-space:nowrap">${txt}</div>`;
  const put=(x,y,inner,side='left')=>`<div style="position:absolute; ${side}:${x}px; top:${y}px">${inner}</div>`;
  // The app icon holds the same avatar at rest, or lit and red-orange when it reports a problem.
  const REPORT={...ORB.pose({state:'settled',tone:'signal'},0,0,true),o:[1.3,.9,0]};
  const icon=(size,x,y,k)=>box(x,y,size,size,`border-radius:${Math.round(size*.28)}px; background:${FOREST}; overflow:hidden`,`<div ${k?`data-k="${k}" `:''}style="position:absolute; left:${k?-28:-20}%; top:${k?-28:-20}%">${ORB.html(Math.round(size*(k?15.6:14))/10,k?null:REPORT,{id:phone?'p':'w',dark:true})}</div>`);
  const lights=(y)=>put(18,y,`<div style="display:flex; gap:8px">${['#FF5F57','#FEBC2E','#28C840'].map(c=>`<div style="width:12px; height:12px; border-radius:50%; background:${c}; box-shadow:inset 0 0 0 .5px rgba(0,0,0,.14)"></div>`).join('')}</div>`);
  const send=(size)=>`width:${size}px; height:${size}px; border-radius:50%; background:${FOREST}; display:grid; place-items:center`;
  const chip=(x,y,s)=>put(x,y,`<div style="display:flex; align-items:center; gap:6px; height:26px; padding:0 11px 0 4px; border-radius:13px; background:#DFE2D5; color:${FOREST}; font-size:${s}px; font-weight:500; letter-spacing:-0.011em; white-space:nowrap"><span style="width:18px; height:18px; border-radius:50%; background:#3F6555; color:${WHITE}; font-size:10px; font-weight:600; display:grid; place-items:center">C</span>Claims adjuster</div>`);
  const o=[];
  CAPS.forEach((c,i)=>o.push(`<p data-k="cap${i}" style="position:absolute; left:${S.M}px; top:${S.capTop}px; width:calc(100% - ${2*S.M}px); margin:0; font-size:${S.cap}px; line-height:1.18; font-family:${SERIF}; font-weight:440; letter-spacing:-0.014em; color:${INK}; text-wrap:balance; text-align:center">${c.split(' ').map(w=>`<span style="display:inline-block">${w}</span>`).join(' ')}</p>`));
  // The device
  if(phone){
    const key=(side,top,h)=>`<div style="position:absolute; ${side}:-4px; top:${top}px; width:4px; height:${h}px; border-radius:2px; background:#8F9289"></div>`;
    o.push(NICHE+`<div data-k="body" style="position:absolute; border-radius:52px; background:#0F110D; box-shadow:0 0 0 1.5px #8D9389">${key('left',112,28)}${key('left',160,50)}${key('left',222,50)}${key('right',176,76)}</div>`);
  } else o.push(`<div style="position:absolute; left:0; top:-102px; width:992px; height:696px">`,
    box(74,110,844,500,'border-radius:20px 20px 5px 5px; background:#0F110D; box-shadow:0 0 0 1px #B5B7AE'),
    box(24,610,944,12,'border-radius:2px 2px 14px 14px; background:linear-gradient(180deg,#F4F1E9 0 4px,#C9C8BC 4px)',`<div style="position:absolute; left:50%; top:0; width:132px; height:5px; margin-left:-66px; border-radius:0 0 7px 7px; background:#A9A99C"></div>`));
  o.push(`<div data-k="scr" style="position:absolute; overflow:hidden; border-radius:${phone?'45px':'13px 13px 3px 3px'}; background:${phone?WHITE:LIT}"><div data-k="in" style="position:absolute; width:${phone?'100vw':'992px'}; height:${phone?768:696}px">`);
  if(!phone){
    const A=(cx,rad,top)=>`M${cx-rad} 500 V${top+rad} A${rad} ${rad} 0 0 1 ${cx+rad} ${top+rad} V500 Z`;
    const recess=(id,cx,rad,top,m)=>`<clipPath id="${id}"><path d="${A(cx,rad,top)}"></path></clipPath><g clip-path="url(#${id})"><path d="${A(cx,rad,top)}" fill="${FOREST}"></path><path d="${A(cx,rad,top)}" fill="${LIT}" transform="translate(${m} ${m})"></path></g>`;
    o.push(put(82,118,svg(828,484,'0 0 828 484',`<rect width="828" height="484" fill="${PAPER}"></rect>${recess('bfa1',118,186,60,66)}${recess('bfa2',622,186,60,66)}`)));
    o.push(box(82,118,828,28,'background:rgba(252,249,242,.5)',`${at(20,4,13.5,'Mail',INK,700)}${['File','Edit','View','Message','Window'].map((x,i)=>at([66,107,150,199,271][i],4,13.5,x,INK,500)).join('')}<div style="position:absolute; left:50%; top:0; width:116px; height:21px; margin-left:-58px; border-radius:0 0 10px 10px; background:#0F110D"></div>${icon(17,640,5,'mk0')}${put(141,8,wifi(INK),'right')}${put(104,8,battery(INK),'right')}${at(18,4,13.5,'Mon 9:41',INK,500,'right')}`));
  }
  // The draft email
  o.push(`<div data-k="mail" style="position:absolute; border-radius:${phone?0:18}px; background:${WHITE}; ${phone?'':'box-shadow:20px 20px 0 ${FOREST}; '}overflow:hidden">`);
  if(phone)o.push(box(14,50,36,36,`border-radius:50%; background:${WHITE}; box-shadow:0 0 0 .5px rgba(26,27,18,.1), 0 2px 10px rgba(26,34,26,.12); display:grid; place-items:center`,cross(INK)),`<div style="position:absolute; left:0; right:0; top:58px; text-align:center; font-size:16px; line-height:20px; font-weight:600; letter-spacing:-0.015em">New message</div><div style="position:absolute; right:14px; top:50px; ${send(36)}">${up(17,WHITE)}</div>`,
    at(20,105,15,'To',SLATE),chip(46,102,14),line(20,20,137),at(20,147,15,'Subject',SLATE),at(80,147,15,'Water damage claim'));
  else o.push(lights(20),`<div data-k="idle" style="position:absolute; left:18px; top:20px; display:flex; gap:8px">${'<div style="width:12px; height:12px; border-radius:50%; background:#D4D6CF"></div>'.repeat(3)}</div>`,`<div style="position:absolute; left:0; right:0; top:16px; text-align:center; font-size:14.5px; line-height:20px; font-weight:600; letter-spacing:-0.015em">New message</div>`,
    `<div style="position:absolute; right:62px; top:10px; width:32px; height:32px; border-radius:50%; background:${WHITE}; box-shadow:0 0 0 .5px rgba(26,27,18,.12), 0 2px 8px rgba(26,34,26,.1); display:grid; place-items:center">${clip(INK)}</div><div style="position:absolute; right:14px; top:10px; width:40px; height:32px; border-radius:16px; background:${FOREST}; display:grid; place-items:center">${up(16,WHITE)}</div>`,
    at(28,57,14.5,'To',SLATE),chip(54,54,13.5),line(28,28,88),at(28,96,14.5,'Subject',SLATE),at(88,96,14.5,'Water damage claim',INK,500));
  o.push(phone?`<div style="position:absolute; left:12px; right:12px; top:178px; height:282px; border-radius:20px; background:${CARD}"></div>`:`<div style="position:absolute; left:18px; right:18px; top:128px; height:254px; border-radius:14px; background:${CARD}"></div>`,'</div>');
  o.push(`<div data-k="hl" style="position:absolute; border-radius:${phone?13:10}px; background:${WHITE}; box-shadow:0 0 0 1.5px ${SIGNAL}, 0 0 24px 2px rgba(255,74,28,.42)"></div>`);
  o.push(t('head','Claim worksheet',S.head,INK,600),t('status','Draft, not sent',S.head,SLATE));
  ROWS.forEach(([w,b,a],i)=>{if(i!==1)o.push(t('w'+i,w,S.row,INK,500),t('b'+i,b,S.sub,SLATE),t('a'+i,a,S.row,INK,500));});
  o.push(`<div data-k="rule" style="position:absolute; left:0; top:0; height:1px; background:rgba(26,27,18,.16)"></div>`,t('tl','Total claimed',S.tot,INK,600),t('ta','$42,000',S.tot,INK,600));
  o.push(`<div data-k="veil" style="position:absolute; inset:0; background:rgba(18,41,31,${phone?.3:.14})"></div>`);
  // The turning glow around what Bulfinch says, as on the page. r: the card's corners.
  const halo=(r,cls='')=>{const out=(d)=>r.map(x=>(x?x+d:0)+'px').join(' ');return `<div class="halo${cls}" aria-hidden="true" style="border-radius:${out(2)}"><span style="border-radius:${out(8)}"><i></i></span><i></i></div>`;};
  // Bulfinch's own window
  o.push(`<div data-k="win" style="position:absolute; will-change:transform; border-radius:${phone?'34px 34px 0 0':'20px'}; background:rgba(252,249,242,${phone?.9:.86}); -webkit-backdrop-filter:blur(24px) saturate(1.5); backdrop-filter:blur(24px) saturate(1.5); box-shadow:inset 0 0 0 1px rgba(255,255,255,.7)${phone?'':`, 16px 16px 0 ${FOREST}`}">${halo(phone?[34,34,0,0]:[20],' calm')}<div data-k="wt" style="white-space:nowrap">${phone?`<div style="position:absolute; left:50%; top:8px; width:36px; height:5px; margin-left:-18px; border-radius:3px; background:#D3D5CD"></div>${icon(26,24,24,'mk1')}<div style="position:absolute; left:59px; top:26px; font-family:${SERIF}; font-size:20px; line-height:22px; font-weight:600; letter-spacing:-0.012em">Bulfinch</div>`:`${lights(18)}<div style="position:absolute; left:0; right:0; top:13px; display:flex; justify-content:center; align-items:center; gap:8px; font-family:${SERIF}; font-size:18px; line-height:22px; font-weight:600; letter-spacing:-0.01em"><div style="position:relative; width:22px; height:22px">${icon(22,0,0,'mk1')}</div>Bulfinch</div>`}</div></div>`);
  o.push(`<div data-k="bloom" aria-hidden="true" style="position:absolute; will-change:transform; left:-${S.bloom/2}px; top:-${S.bloom/2}px; width:${S.bloom}px; height:${S.bloom}px; border-radius:50%"><div data-cool style="position:absolute; inset:0; border-radius:50%; background:radial-gradient(circle, rgba(111,199,160,.34) 0%, rgba(111,199,160,.14) 40%, rgba(111,199,160,0) 70%)"></div><div data-hot style="position:absolute; inset:0; border-radius:50%; opacity:0; background:radial-gradient(circle, rgba(255,120,70,.3) 0%, rgba(255,130,80,.12) 40%, rgba(255,140,90,0) 70%)"></div></div>`);
  o.push(t('w1','Flooring',S.row,INK,600),t('b1a','18 of 24 rooms',S.sub,SLATE),t('b1c',',',S.sub,SLATE),t('b1b','$32,000 invoice',S.sub,SLATE),t('a1','$22,500',S.row,INK,600));
  o.push(`<div data-k="bar" style="position:absolute; will-change:transform; overflow:hidden; -webkit-mask-image:linear-gradient(90deg,rgba(0,0,0,calc(1 - var(--z,0))),#000 26% 74%,rgba(0,0,0,calc(1 - var(--z,0)))); mask-image:linear-gradient(90deg,rgba(0,0,0,calc(1 - var(--z,0))),#000 26% 74%,rgba(0,0,0,calc(1 - var(--z,0))))">`);
  for(let i=0;i<24;i++)o.push(`<div data-k="c${i}" style="position:absolute; left:0; top:0; width:10px; height:100%; overflow:hidden; transform-origin:0 50%; background:${PALE}"><div data-k="f${i}" style="width:100%; height:100%; transform-origin:0 0; background:${FILL}"></div></div>`);
  o.push(`<div data-k="gap" style="position:absolute; left:0; top:0; width:0; height:100%; background:${SIGNAL}"></div>`);
  o.push('</div>');
  for(const k of ['t22','t24'])o.push(`<div data-k="${k}" style="position:absolute; left:-1px; top:0; width:2px; height:${phone?46:50}px; border-radius:1px; background:${k==='t22'?SIGNAL:FOREST}; transform-origin:0 0"></div>`);
  o.push(t('form','$32,000 × 18/24 =',S.form,SLATE),t('v24','$24,000',S.val,INK,600,'; letter-spacing:-0.025em'),t('l24','Should be',S.small,SLATE),t('l22','Listed',S.small,SLATE));
  o.push(`<div data-k="res" style="${abs}; line-height:1.05; font-family:${SERIF}; font-size:${S.res}px; font-weight:600; letter-spacing:-0.032em; font-variant-numeric:lining-nums; color:${INK}">${['$1,500','too','low'].map((w,i)=>`<span data-k="r${i}" style="display:inline-block">${w}</span>`).join(' ')}</div>`);
  o.push(`<div data-k="orb" style="position:absolute; left:-${S.orb/2}px; top:-${S.orb/2}px; width:${S.orb}px; height:${S.orb}px">${ORB.html(S.orb,ORB.pose({state:'reading'},0,0,true),{id:phone?'p':'w',rim:true})}</div>`);
  // The notification
  const glass=`background:rgba(252,249,242,.8); -webkit-backdrop-filter:blur(24px) saturate(1.7); backdrop-filter:blur(24px) saturate(1.7); box-shadow:inset 0 0 0 .5px rgba(255,255,255,.9), 10px 10px 0 ${FOREST}`;
  const msg=(x,y,s)=>`<div data-k="msg" style="position:absolute; left:${x}px; top:${y}px; font-size:${s}px; line-height:20px; letter-spacing:-0.011em; white-space:nowrap">One line does not add up.</div>`;
  o.push(`<div data-k="note" style="position:absolute; will-change:transform; border-radius:${phone?24:22}px; ${phone?'background:#FCF9F2; box-shadow:6px 6px 0 #12291F':glass}">${halo([phone?24:22])}${phone?`${icon(38,14,14)}${at(63,13,15,'Bulfinch',INK,600)}${at(18,13,13,'now',SLATE,400,'right')}${msg(63,33,15)}`:`${icon(40,16,16)}${at(68,16,14.5,'Bulfinch',INK,600)}${msg(68,36,14.5)}<div data-k="btn" style="position:absolute; right:16px; top:20px; height:32px; padding:0 15px; border-radius:16px; background:${FOREST}; color:${WHITE}; font-size:14px; font-weight:600; letter-spacing:-0.011em; white-space:nowrap; display:flex; align-items:center">Show me</div>`}</div>`);
  if(phone)o.push(`<div data-k="bar0" style="position:absolute; pointer-events:none">${at(32,15,16,'9:41',INK,600)}<div style="position:absolute; left:50%; top:11px; width:92px; height:27px; margin-left:-46px; border-radius:14px; background:#0F110D"></div>${put(76,20,signal(INK),'right')}${put(53,19,wifi(INK),'right')}${put(22,19,battery(INK),'right')}</div>`);
  o.push(phone?`<div data-k="ptr" style="position:absolute; left:-18px; top:-18px; width:36px; height:36px; border-radius:50%; background:rgba(26,27,18,.16); box-shadow:inset 0 0 0 1px rgba(255,255,255,.6), 0 2px 10px rgba(26,27,18,.18)"></div>`
    :`<svg data-k="ptr" style="position:absolute; left:0; top:0; transform-origin:0 0; overflow:visible; filter:drop-shadow(0 2px 3px rgba(0,0,0,.28))" width="20" height="24" viewBox="0 0 20 24" aria-hidden="true"><path d="M0 0 L0 18.5 L4.9 14.2 L8.2 21.8 L11.4 20.4 L8.1 13 L14.6 13 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"></path></svg>`);
  o.push('</div></div>',phone?SILL:'</div>');
  const [w,h]=SIZE[phone?'phone':'wide'];
  return {S:{W:w,H:h},html:o.join('\n')};
}
