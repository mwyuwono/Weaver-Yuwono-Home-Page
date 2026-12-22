// Markup for the case page. The words are here; the styles and scripts are in projects/bulfinch/.
import {stage,ORB} from './demo.mjs';
const sb=stage(true).html.match(/<div data-k="bar0"[^>]*>([\s\S]*?)<div data-k="ptr"/)[1].replace(/<\/div>\s*$/,'');
const words=(s)=>s.split(' ').map((w,i)=>`<span style="--n:${i}; display:inline-block">${w}</span>`).join(' ');
const tick=`<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="11" fill="#12291F"></circle><path d="M6.4 11.4 L9.6 14.5 L15.6 8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>`;
const ring=`<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9.9" fill="none" stroke="#FF4A1C" stroke-width="2.2" stroke-dasharray="3.4 3.4"></circle></svg>`;
// The brand mark is the agent avatar held still in its neutral state. Only the gallery card's is live: the disc keeps the mark's size and the rings may reach past it.
const mark=(attr='')=>`<span class="mk"${attr}>${ORB.html('100%',null,{id:'mk',crop:true,boost:attr.includes('--s')?1:1.7})}</span>`;
const liveMark=`<span class="mk" data-live>${ORB.html('100%',ORB.pose({state:'settled',tone:'signal'},0,0,true),{id:'mk'})}</span>`;
const who=(where,live)=>`<div class="who">${live?liveMark:mark()}<b>Bulfinch</b>${where?`<small>${where}</small>`:''}</div>`;
// The turning glow around everything Bulfinch says: red-orange when it reports a problem, green for the rest.
const halo=(calm)=>`<div class="halo${calm?' calm':''}" aria-hidden="true"><span><i></i></span><i></i></div>`;
const cast=(cls,d)=>`<div class="cast ${cls}" style="--d:${d}"></div>`;
const top=`<div class="top"><a href="/"><img src="../assets/images/wy-logo.svg" alt="" width="40" height="30"><span>Weaver - Yuwono</span></a><a href="../">All projects</a></div>`;
export const hero=`<header class="hero" data-sun="96">
<h1 class="name">Bulfinch</h1>
${cast('find',.2)}
<div class="niche" aria-hidden="true"><div class="sh"></div><div class="name">Bulfinch</div><div class="lit"><div class="name">Bulfinch</div></div>${cast('find',.52)}</div>
<p class="say">Bulfinch is the AI chief of staff I&nbsp;designed and built for Stanton and me. It draws insights from our messages, email, calendar and files, prepares the next step before we ask, and keeps me learning.</p>
<div class="glass find" data-near="1">${halo()}${who('Claim email, draft')}<p class="headline">${words('One line is $1,500 too low')}</p><div class="sum"><span>18 of 24 rooms should be</span><b>$24,000</b><span class="bad">The sheet lists</span><b>$22,500</b></div><a class="btn" href="#claim">Show me</a></div>
<div class="wings"><p>I started it in early 2026, when a burst sprinkler pipe flooded my condo building. Coordinating the vendors, the insurer and the homeowners association meant working across messages, photos, estimates and invoices. Bulfinch began by reading that material and bringing the findings together.</p><p>It now helps with about thirty projects, from building repairs to this website. It compares new messages with our open commitments, drafts a follow-up, catches a figure that does not add up, and builds a painting lesson around something I drew. Nothing is sent without my approval.</p><p>The name is for Charles Bulfinch, the architect of the Massachusetts State House. I admire his structured approach, and the arches on this page are borrowed from his houses.</p></div>
</header>`;
const phone=(inner)=>`<div class="box" data-sun="62"><div class="niche"><div class="sh"></div><div class="lit"></div>${cast('',.62)}</div><div class="ph"><div class="sc">${inner}<div class="bar">${sb}</div></div></div></div>`;
const bars=Array.from({length:44},(_,i)=>`<i${i<16?' class="p"':i===16?' class="now"':''} style="height:${Math.round(7+24*Math.abs(Math.sin(i*1.7)*Math.cos(i*.53)))}px"></i>`).join('');
const proofs=phone(`<div class="nav">Claims adjuster</div><div class="mail"><b>Final payment</b>Please send the three items below.<ol><li>Repairs nearly complete</li><li>Signed contracts</li><li>Paid checks</li></ol></div><div class="dim"></div>
<div class="glass sheet" data-near="1">${halo()}${who('')}<h3>One check is holding up $38,400</h3><ul><li>${tick}<span><b>Repairs</b><small>Nearly complete, photos on file</small></span></li><li>${tick}<span><b>Signed contracts</b><small>4 of 4 on file</small></span></li><li class="on">${ring}<span><b>Paid checks</b><small>8 of 9 on file</small></span></li></ul><span class="btn">Ask the bank for a copy</span></div>`);
const lesson=phone(`<div class="nav">Today’s lesson</div><div class="pic" role="img" aria-label="My ink and wash drawing of an Ionic capital"></div><div class="glass play" data-near="1"><h3>Form and cast shadow</h3><div class="wave" aria-hidden="true">${bars}</div><div class="tm"><span>7:24</span><span>20:00</span></div></div>
<div class="ex">${mark(' style="--s:40px"')}<span><small>Today’s exercise</small><b>Find the core shadow on your Ionic capital.</b></span></div>`);
const beside=(flip,h,why,p,fig,cap)=>`<section class="beside${flip?' flip':''}"><div class="txt"><h2>${h}</h2><p class="why">${why}</p><p>${p}</p></div><figure>${fig}<figcaption>${cap}</figcaption></figure></section>`;
const arches=`<div class="arches">`+beside(false,'The last payment waits for three proofs','Until all three arrive, the insurer keeps the rest of the money.','The first payment covers only what the damaged things were worth. The rest of the replacement cost follows when the insurer has seen nearly finished repairs, signed contracts and paid checks. Bulfinch compares that list with the files I have, so I hear about the gap before the insurer does.',proofs,'Eight checks are on file. The ninth is not.')+
beside(true,'A lesson about something I drew','Advice about shadow is easier to use when the shadow is my own.','My painting lessons run about twenty minutes, and each ends with one exercise. Here Bulfinch matches the lesson on shadow to an Ionic capital I drew in ink and wash, so the exercise starts from work I already know.',lesson,'The lesson ends with an exercise on my own drawing.')+`</div>`;

const niche='<div class="niche"><div class="sh"></div><div class="lit"></div></div>';
const obj=(cls,d,inner)=>`<div class="obj ${cls}"><div class="cast" style="--d:${d}"></div>${inner}</div>`;
const say=(where,inner)=>`<div class="glass" data-near="1">${halo(true)}${who(where)}${inner}</div>`;
// One bar for each module of the painting course, as tall as its number of lessons. Thirteen are finished and the fourteenth is under way.
const course=[4,3,3,3,4,5,4,4,4,4,3,3,3,4,3,3,3,4,3,3,4,3,3,6].map((n,i)=>`<i${i===13?' class="now"':i>13?' class="later"':''} style="--h:${Math.round(n/6*1000)/10}"></i>`).join('');
// The reply shows the audio being made, then its player. The waiting bars and the player share one place, so the card never changes size.
const voice=Array.from({length:26},(_,i)=>`<i style="--i:${i}; height:${Math.round(8+22*Math.abs(Math.sin(i*2.1+.6)*Math.cos(i*.47)))}px"></i>`).join('');
const essay=`<b class="big swap"><span class="gen">Generating your long-form audio…</span><span class="ready">Your long-form audio is ready</span></b><div class="sum"><span>Expert level</span><b>3,000 words</b></div>
<div class="audio swap"><div class="gen" aria-hidden="true">${voice}</div><div class="ready"><button type="button" data-listen aria-label="Play the audio essay, a silent simulation" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2.5 L13.5 8 L5 13.5 Z"></path></svg></button><div class="bars" aria-hidden="true">${voice}</div><small data-time>20:40</small></div></div>`;
const item=(n,sun,view,h,p)=>`<article class="it it${n}"><div class="view"${sun?` data-sun="${sun}"`:''}>${view}</div><div class="said"><h3>${h}</h3><p>${p}</p></div></article>`;
const trio=`<section class="trio"><h2>Bulfinch for deeper understanding</h2>`+
item(1,0,`<div class="days" role="img" aria-label="A painting course of twenty-four modules, each bar as tall as its number of lessons. Thirteen are finished and the fourteenth is under way.">${course}</div>`,'An expert painting coach','Bulfinch gives me an in-depth lesson every morning.')+
item(2,12,`<div class="arcade" aria-hidden="true">${[0,1,2,3,4].map(i=>`<div${i===2?' class="gap"':''}>${niche}</div>`).join('')}</div>`,'… and critic','I share a photo of a painting, and Bulfinch tells me what to improve first.')+
item(3,54,niche+`<div class="chat">${obj('sent',.24,'<div class="paper">Go deeper on this IEEE article.<br>I want to listen to it.</div>')}${obj('reply',.3,say('Audio essay',essay))}</div>`,'A lecturer on any subject','Bulfinch studies the topic and sends an expert essay to ElevenLabs for audio. iCloud puts it on all of my devices.')+`</section>`;
const cells=Array.from({length:200},(_,i)=>`<i style="--i:${i}"${i?'':' class="g"'}></i>`).join('');
const code=[['','&lt;h1&gt;Drawings and paintings&lt;/h1&gt;'],['del','&lt;p&gt;New work, autumn&lt;/p&gt;'],['add','&lt;p&gt;New work, winter&lt;/p&gt;'],['','&lt;ul class="works"&gt;']];
// A meter that falls from one figure to another when the images move. bulfinch.js counts the figure down.
const meter=(l,unit,from,to,of)=>`<div class="row"><span>${l}</span><b data-from="${from}" data-to="${to}" data-unit="${unit}">${from.toFixed(1)} ${unit}</b></div><div class="meter"><i style="--from:${from/of*100}%; --to:${(to/of*100).toFixed(1)}%"></i></div>`;
const gallery=`<section class="gal"><h2>A one-line edit was using 46 MB</h2>
<div class="scene" data-sun="26"><div class="tiles cast" style="--d:.42" aria-hidden="true">${cells}</div><div class="tiles front" aria-hidden="true">${cells}</div>
${obj('ed',.7,`<div class="paper"><div class="ptop"><span class="tl"><i></i><i></i><i></i></span>Gallery site</div><pre>${code.map(([c,x],i)=>`<span class="${c}"><em>${i+13}</em>${x}</span>`).join('')}</pre></div>`)}
${obj('card',1,`<div class="glass" data-near="1">${halo()}${who('Vercel, art gallery',true)}<b class="big swap"><span class="was">Vercel is storing the same 199 images 65 times</span><span class="now">Each deployment now carries only the code</span></b>${meter('Each deployment','MB',46.3,1.5,46.3)}${meter('65 deployments, out of 10 GB','GB',3,.1,10)}<button class="btn" type="button" data-store aria-pressed="false">Store the images once</button></div>`)}</div>
<div class="foot"><p class="why">Twelve sites share 10&nbsp;GB of deployment storage, so one heavy site crowds out the rest.</p><p>Vercel keeps a complete copy of a site each time I publish, so a bad change is easy to undo. I published my art gallery 65 times in one month, and every copy carried the same 199 image files. Bulfinch traced the storage to that repetition and proposed keeping the images in one place outside the project.</p></div>
<p class="end">The next edit took 1.5&nbsp;MB.</p></section>`;
// How it is built: the sources are an arcade with their names on its base, and the steps below are what everything rests on. The brief's figures are an example.
const SOURCES=[['Messages','iMessage',1],['Email','Gmail'],['Calendar','Google Calendar'],['Files','Watch Folders'],['Tasks','Apple Reminders']];
const STEPS=[['Shared instructions','The same rules and index for either agent'],['Project records','Facts, decisions and evidence in Google&nbsp;Drive']];
const LESSONS=[['Help needs one clear next step','I learned to build each suggestion around a specific action and the evidence for it. Bulfinch can file a document, prepare a comparison or draft a follow-up. The judgment calls stay with me.'],
['A gap belongs beside the findings','When a source fails, the brief still reports what it read and names what it missed. An attachment that did not arrive stays open until Bulfinch has tried again.'],
['Ordinary parts, joined together','Python and shell jobs run on a schedule on macOS, with a Swift helper for Reminders and a dashboard in HTML, CSS and JavaScript. A scheduled Codex run delivers the daily brief, and Amazon S3 holds a&nbsp;backup.']];
const built=`<section class="built"><div class="lede"><div><h2>Two agents work from one set of records</h2><p class="why">Bulfinch checks which of us is asking, then puts that person’s work first.</p></div><p>Codex and Claude Code both open with the same written instructions. These say which source to trust, who is asking and what needs approval, and an index points to the files for the job at hand. Stanton and I share the records, and a correction I make in one session carries into the next.</p></div>
<div class="plan" data-sun="34"><div class="arcade" aria-hidden="true">${SOURCES.map(x=>`<div${x[2]?' class="gap"':''}>${niche}</div>`).join('')}</div>
${obj('brief',.62,`<div class="glass" data-near="1">${halo()}${who('Daily brief')}<b class="big">Four of five sources read</b><div class="sum"><span class="bad">Messages</span><b>Stopped partway</b><span>The other four</span><b>Read</b></div><p class="then">Next time, it picks up from the message that failed.</p></div>`)}
<div class="steps"><div class="course"><div class="cast" style="--d:.32"></div><ul class="step names" aria-label="Where Bulfinch reads from">${SOURCES.map(([a,b])=>`<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul></div>${STEPS.map(([a,b])=>`<div class="course"><div class="cast" style="--d:.32"></div><div class="step"><b>${a}</b><span>${b}</span></div></div>`).join('')}</div></div>
<div class="learned">${LESSONS.map(([h,t])=>`<div><h3>${h}</h3><p>${t}</p></div>`).join('')}</div></section>`;
const lede=`<div class="lede"><div><h2>A claim only recovers what it asks for</h2><p class="why">A line that is $1,500 too low is $1,500 the building has to find somewhere else.</p></div><p>In this example, one flooring invoice covers 24 rooms and the claim covers 18 of them, but the worksheet gets the share wrong. Bulfinch works it out again while the email is still a draft, when a correction costs nothing.</p></div>`;
const claim=`<section class="claim" id="claim">${lede}<iframe class="demo" src="demo/?embed=1" title="Bulfinch checks a claim worksheet" loading="lazy"></iframe></section>`;
// next: { slug, title, location } of the project that follows this one in projects-data.js
const onward=(next)=>`<nav class="onward" aria-label="Projects"><a href="../">All projects</a><a class="next" href="../${next.slug}/"><small>Next project</small>${next.title}, ${next.location}</a></nav>`;
export const page=(next)=>`<div class="page">
${top}
<main>
${hero}
${claim}
${arches}
${trio}
${gallery}
${built}
</main>
${onward(next)}
</div>`;
