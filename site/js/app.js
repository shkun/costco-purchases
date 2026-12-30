{
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=s=>Number(String(s??'').replace(/[$,%]/g,''))||0;
const usd=(v,d=2)=>(v<0?'-':'')+'$'+Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const D=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d||1)};
const day=(s,o={month:'short',day:'numeric',year:'numeric'})=>/^\d{4}-\d\d/.test(s)?D(s).toLocaleDateString('en-US',o):String(s??'');
const mon=s=>D(s+'-01').toLocaleDateString('en-US',{month:'long',year:'numeric'});
const clock=t=>{if(!/^\d\d?:\d\d/.test(t||''))return'';const[h,m]=t.split(':');return(h%12||12)+':'+m+(h>11?' PM':' AM')};
const plural=(n,w)=>n.toLocaleString('en-US')+' '+w+(n===1?'':'s'),qty=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
const S={view:'receipts',q:'',type:'',loc:'',from:'',to:'',month:'',sort:{},max:100};
try{const v=localStorage.getItem('costco.view');if(v)S.view=v}catch{}
let L=[],R=[],byId=new Map(),PW=[],PK=[],rows=[];

const table=v=>{const h=v[0]||[];return v.slice(1).filter(r=>r[0]).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]??''])))};
function setItems(v){L=table(v).map(r=>({id:r['Receipt ID'],date:r.Date,loc:r.Location,type:r.Type,no:String(r['Item #']),raw:r['Receipt name'],qty:num(r.Qty),amt:num(r.Amount),disc:num(r.Discount),net:num(r.Net),unit:num(r['Unit price']),item:r.Item||r['Receipt name'],cat:r.Category||'Other',month:r.Month||String(r.Date).slice(0,7)}));L.forEach(l=>l.hay=[l.item,l.raw,l.no,l.loc,l.cat,l.type,l.date,day(l.date),mon(l.month)].join(' ').toLowerCase());join()}
function setReceipts(v){R=table(v).map(r=>({id:r['Receipt ID'],date:r.Date,time:r.Time,loc:r.Location,type:r.Type,sub:num(r.Subtotal),tax:num(r['Tax and fees']),total:num(r.Total),paid:r['Paid with'],check:r.Check,file:r['Receipt file']||''}));join()}
function join(){byId=new Map(R.map(r=>[r.id,(r.lines=[],r)]));L.forEach(l=>byId.get(l.id)?.lines.push(l));R.forEach(r=>{r.disc=r.type==='Return'?0:r.lines.reduce((t,l)=>t+l.disc,0);r.n=r.lines.reduce((t,l)=>t+(l.cat==='Gas'?1:Math.abs(l.qty)),0)});if(L.length&&R.length)ready()}

const VIEWS={receipts:'Receipts',products:'Products',categories:'Categories'};
if(!VIEWS[S.view])S.view='receipts';
$('views').innerHTML=Object.entries(VIEWS).map(([k,t])=>`<button type="button" data-v="${k}">${t}</button>`).join('');
const C=(k,t,v,f,o={})=>({k,t,v,f,...o});
const COLS={
 receipts:[C('date','Date',r=>r.date+(r.time||''),r=>`${esc(day(r.date))}<small>${esc(clock(r.time))}</small>`),C('loc','Place',r=>r.loc,r=>`${esc(r.loc)}<small>${esc(r.type)}${r.file?' · original saved':''}</small>`),C('n','Items',r=>r.n,r=>qty(r.n),{n:1,w:1}),C('disc','Saved',r=>r.disc,r=>r.disc?`<span class="save">${usd(r.disc)}</span>`:'',{n:1,w:1}),C('paid','Paid with',r=>r.paid,r=>esc(r.paid),{w:1}),C('total','Total',r=>r.total,r=>amt(r.total),{n:1})],
 products:[C('item','Product',r=>r.item.toLowerCase(),r=>esc(r.item)+(catPage()?'':`<small>${esc(r.cat)}</small>`)),C('times','Times bought',r=>r.times,r=>r.times,{n:1}),C('units','Units',r=>r.units,r=>qty(r.units),{n:1,w:1}),C('last','Last price',r=>r.last,r=>usd(r.last),{n:1,w:1}),C('date','Last bought',r=>r.date,r=>esc(day(r.date)),{w:1}),C('saved','Saved',r=>r.saved,r=>r.saved?`<span class="save">${usd(r.saved)}</span>`:'',{n:1,w:1}),C('net','Spent',r=>r.net,r=>amt(r.net),{n:1})],
 categories:[C('cat','Category',r=>r.cat,r=>`${esc(r.cat)}<div class="track"><i style="width:${Math.max(0,r.net/r.top*100).toFixed(1)}%"></i></div>`),C('items','Products',r=>r.items,r=>r.items,{n:1,w:1}),C('saved','Saved',r=>r.saved,r=>r.saved?`<span class="save">${usd(r.saved)}</span>`:'',{n:1,w:1}),C('share','Share',r=>r.net,r=>(r.net/r.all*100).toFixed(0)+'%',{n:1}),C('net','Spent',r=>r.net,r=>amt(r.net),{n:1})]};
const FIRST={receipts:['date',-1],products:['net',-1],categories:['net',-1]};
/* where you are: a category page, then a product or receipt, and so on. Back always takes off the last one. */
const P=[],catPage=()=>P[0]&&P[0].t==='cat'?P[0].id:'',detail=()=>{const x=P[P.length-1];return x&&x.t!=='cat'?x:null},sec=()=>['home','prices','insights'].includes(location.hash.slice(1))?location.hash.slice(1):'home',view=()=>catPage()?'products':S.view;
function amt(v){return v<0?`<span class="neg">${usd(v)}</span>`:usd(v)}

const okDate=(d,m)=>(!S.month||m===S.month)&&(!S.from||d>=S.from)&&(!S.to||d<=S.to);
const words=()=>S.q.toLowerCase().split(/\s+/).filter(Boolean);
const fl=l=>okDate(l.date,l.month)&&(!S.type||l.type===S.type)&&(!S.loc||l.loc===S.loc)&&words().every(w=>l.hay.includes(w));
const group=(a,k)=>{const m=new Map();for(const x of a){const g=k(x);m.has(g)?m.get(g).push(x):m.set(g,[x])}return[...m]};
const add=(a,f)=>a.reduce((t,x)=>t+f(x),0);
function data(){
 const c=catPage(),ls=L.filter(l=>fl(l)&&(!c||l.cat===c)),ids=new Set(ls.map(l=>l.id)),rs=R.filter(r=>ids.has(r.id)),V=view();
 if(V==='receipts')return[rs,rs,ls];
 if(V==='products')return[group(ls,l=>l.item).map(([item,a])=>{const b=a.filter(l=>l.type!=='Return'),z=[...(b.length?b:a)].sort((x,y)=>x.date<y.date?-1:1).pop();return{item,cat:a[0].cat,times:new Set(b.map(l=>l.id)).size,units:add(a,l=>l.qty),last:z.unit,date:z.date,saved:add(b,l=>l.disc),net:add(a,l=>l.net)}}),rs,ls];
 const g=group(ls,l=>l.cat).map(([cat,a])=>({cat,items:new Set(a.map(l=>l.item)).size,saved:add(a.filter(l=>l.type!=='Return'),l=>l.disc),net:add(a,l=>l.net)})),top=Math.max(...g.map(x=>x.net),1),all=add(g,x=>x.net)||1;g.forEach(x=>{x.top=top;x.all=all});return[g,rs,ls]}
const keyOf=r=>r.id||r.item||r.cat;
const ARROW='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const FNL='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4"/></svg>';
const chips=()=>[['month',S.month&&mon(S.month)],['type',S.type],['loc',S.loc],['from',S.from&&'From '+day(S.from)],['to',S.to&&'To '+day(S.to)]].filter(x=>x[1]);

function draw(){
 const V=view(),c=catPage(),D=detail();
 document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.view));
 document.querySelectorAll('#bars button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===S.month));
 const[list,rs,ls]=data(),cols=COLS[V],[sk,sd]=S.sort[V]||FIRST[V],col=cols.find(x=>x.k===sk)||cols[0],F=chips();
 rows=[...list].sort((a,b)=>{const x=col.v(a),y=col.v(b);return(x<y?-1:x>y?1:0)*sd});
 $('th').innerHTML='<tr>'+cols.map(c=>`<th class="${c.n?'n ':''}${c.w?'w':''}"${c.k===sk?` aria-sort="${sd<0?'descending':'ascending'}"`:''}><button type="button" data-k="${c.k}">${c.t}${c.k===sk?(sd<0?' ↓':' ↑'):''}</button></th>`).join('')+'</tr>';
 let last='',h='';const months=V==='receipts'&&sk==='date',sel=D&&(D.root||D.id);
 rows.slice(0,S.max).forEach((r,i)=>{if(months){const m=r.date.slice(0,7);if(m!==last){last=m;h+=`<tr class="mon"><td colspan="${cols.length}">${esc(mon(m))} <span class="dim" style="font-weight:500;font-size:14px">${usd(add(rows.filter(x=>x.date.slice(0,7)===m),x=>x.total))}</span></td></tr>`}}
  h+=`<tr tabindex="0" data-i="${i}" class="${sel===keyOf(r)?'on':''}">`+cols.map(c=>`<td class="${c.n?'n ':''}${c.w?'w':''}">${c.f(r)}</td>`).join('')+'</tr>'});
 $('tb').innerHTML=h||`<tr><td colspan="${cols.length}">Nothing matches. Try another search or clear the filters.</td></tr>`;
 $('more').hidden=rows.length<=S.max;
 $('top').hidden=!!c;$('catHead').hidden=!c;
 if(c)$('catHead').innerHTML=`<button class="btn bk" type="button" data-back>${ARROW}<span>${VIEWS[S.view]}</span></button><h2>${esc(c)}</h2>${F.length||S.q?`<p class="dim">Showing only: ${esc([...F.map(x=>x[1]),S.q&&'“'+S.q+'”'].filter(Boolean).join(', '))}</p>`:''}`;
 $('count').textContent=S.q||V!=='receipts'?`${plural(new Set(ls.map(l=>l.item)).size,'product')} on ${plural(rs.length,'receipt')}, ${usd(add(ls,l=>l.net))} before tax`:`${plural(rs.length,'receipt')}, ${usd(add(rs,r=>r.total))} with tax`;
 $('fb').innerHTML=FNL+'Filter'+(F.length?' ('+F.length+')':'');
 $('chips').innerHTML=F.map(([k,x])=>`<button type="button" data-c="${k}" aria-label="Remove filter ${esc(x)}">${esc(x)} ✕</button>`).join('');
}
function opts(id,label,vals){const v=S[id];$(id).innerHTML=`<option value="">${label}</option>`+vals.map(x=>`<option>${esc(x)}</option>`).join('');$(id).value=vals.includes(v)?v:'';S[id]=$(id).value}
function ready(){
 $('msg').hidden=true;const u=k=>[...new Set(L.map(l=>l[k]))].sort();
 opts('type','All types',u('type'));opts('loc','All places',u('loc'));
 const m=group(R,r=>r.date.slice(0,7)).map(([k,a])=>[k,add(a,r=>r.total)]).sort((a,b)=>a[0]<b[0]?-1:1).slice(-14),mx=Math.max(...m.map(x=>x[1]),1);
 $('bars').innerHTML=m.map(([k,v])=>`<button type="button" data-m="${esc(k)}" title="${esc(mon(k))}: ${usd(v)}"><b>${usd(v,0)}</b><i style="height:${Math.max(0,v/mx*(innerWidth>760?62:58)).toFixed(0)}px"></i>${esc(D(k+'-01').toLocaleDateString('en-US',{month:'short'}))}</button>`).join('');
 const ds=R.map(r=>r.date).sort();$('sum').innerHTML=`<b>${usd(add(R,r=>r.total),0)}</b><span>${plural(R.length,'receipt')}, with tax</span><span>${esc(day(ds[0]))} to ${esc(day(ds[ds.length-1]))}</span>`;
 render()}

/* details */
const label=i=>{const x=P[i];return!x?(sec()==='home'?VIEWS[S.view]:sec()==='prices'?'Price drops':'Insights'):x.t==='receipt'?'Receipt':x.id};
const wide=()=>innerWidth>=1000;
function render(){
 const h=sec(),D=detail(),s=$('side');
 for(const x of['home','prices','insights'])$(x).hidden=x!==h;
 document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+h?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(L.length&&R.length)draw();
 $('cols').classList.toggle('open',!!D);s.hidden=!D;if(!D){s.innerHTML='';return}
 const deep=P.filter(x=>x.t!=='cat').length>1,r=D.t==='receipt'&&byId.get(D.id);
 s.innerHTML=`<div class="bar"><button class="btn bk${deep?'':' first'}" type="button" data-back>${ARROW}<span>${esc(label(P.length-2))}</span></button>${deep?'':`<h2>${D.t==='product'?'Product':'Receipt'}</h2>`}<button class="x" type="button" data-x aria-label="Close this panel"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`+(D.t==='product'?product(D.id):r?receipt(r):'<p>This receipt is not in the sheet.</p>');
 if(D.t==='product')chart(D.id)}
/* tap to go in: one that is already on the way here is returned to, so the trail never loops */
function go(t,id,fresh){
 const at=P.findIndex(x=>x.t===t&&x.id===id);
 if(fresh)while(detail())P.pop();else if(at>=0){while(P.length>at+1)P.pop();render();$('side').scrollTop=0;if(!wide())scrollTo(0,0);return}
 const d=detail();P.push({t,id,root:d?d.root:id,y:scrollY,sy:$('side').scrollTop});S.max=t==='cat'?100:S.max;render();
 if(t==='cat'||!wide())scrollTo(0,0);$('side').scrollTop=0;
 ((t==='cat'?$('catHead'):$('side')).querySelector(wide()&&t!=='cat'&&P.filter(x=>x.t!=='cat').length<2?'[data-x]':'[data-back]')||document.body).focus({preventScroll:true})}
function back(){const x=P.pop();if(!x)return;render();if(x.t==='cat'||!wide())scrollTo(0,x.y);$('side').scrollTop=x.sy}
const shut=()=>{while(detail())P.pop();render()};
const start=()=>{P.length=0;render();scrollTo(0,0)};
/* the menu: opens from its button, closes on a choice, a tap elsewhere or Escape. The top row hides while you scroll down and returns when you scroll up. */
const menu=on=>{$('menu').hidden=!on;$('mb').setAttribute('aria-expanded',on)};
$('mb').onclick=()=>menu($('menu').hidden);
/* Home, from the menu or the title, always starts at the Receipts list */
const visit=e=>{const a=e.target.closest('a');if(!a)return;menu(false);P.length=0;if(a.hash==='#home')S.view='receipts';if(a.hash==='#'+sec()){e.preventDefault();start()}};
$('menu').onclick=$('hm').onclick=visit;
addEventListener('pointerdown',e=>{if(!$('menu').hidden&&!e.target.closest('header'))menu(false)});
let lastY=0;const bar=document.querySelector('header');addEventListener('scroll',()=>{const y=Math.max(0,scrollY);if(Math.abs(y-lastY)<8&&y>60)return;bar.classList.toggle('away',y>lastY&&y>60&&$('menu').hidden);lastY=y},{passive:true});
bar.addEventListener('focusin',()=>bar.classList.remove('away'));
addEventListener('hashchange',start);
let was=wide();addEventListener('resize',()=>{const w=wide();if(w!==was){was=w;render()}});
function receipt(r){
 return `<div class="paper"><h3>${esc(r.loc)}</h3><p>${esc(day(r.date,{weekday:'long',month:'long',day:'numeric',year:'numeric'}))}<br>${esc([clock(r.time),r.type].filter(Boolean).join(' · '))}</p>`+
 r.lines.map(l=>`<div class="ln"><span><button type="button" data-p="${esc(l.item)}">${esc(l.item)}</button><br><small>${esc(l.no)} ${esc(l.raw)}${l.cat==='Gas'?` · ${qty(l.qty)} gal at ${usd(l.unit,3)}`:Math.abs(l.qty)>1?` · ${qty(Math.abs(l.qty))} at ${usd(l.unit)}`:''}</small></span><span class="n">${usd(l.amt)}${l.disc?`<br><small style="color:#0d7250">${usd(-l.disc)}</small>`:''}</span></div>`).join('')+
 `<div class="ln t" style="margin-top:8px"><span>Subtotal</span><span class="n">${usd(r.sub)}</span></div><div class="ln t"><span>Tax and fees</span><span class="n">${usd(r.tax)}</span></div><div class="ln big"><span>Total</span><span class="n">${usd(r.total)}</span></div>`+
 `<div class="ln t"><small>Paid with ${esc(r.paid)}</small><small>${r.disc?'Saved '+usd(r.disc):''}</small></div></div>`+
 (R.some(x=>x.file)?`<div class="acts">${r.file?`<button class="btn" type="button" data-orig="${esc(r.id)}">Show original receipt</button>`:`<span class="dim">The original receipt isn't saved for this one.</span>`}</div><div id="orig"></div>`:'')}
function product(item){const a=L.filter(l=>l.item===item).sort((x,y)=>x.date<y.date?1:-1),b=a.filter(l=>l.type!=='Return');if(!a.length)return'<p>Not found.</p>';
 const each=l=>l.qty?l.net/l.qty:0,p=b.map(each),sale=b.filter(l=>l.disc>0).length;
 return `<h3 style="font-size:18px">${esc(item)}</h3><p class="dim" style="margin:4px 0">${esc(a[0].cat)} · item ${esc([...new Set(a.map(l=>l.no))].join(', '))}</p>
 <div class="stats"><div><b>${usd(add(a,l=>l.net))}</b><span>spent before tax</span></div><div><b>${new Set(b.map(l=>l.id)).size}</b><span>times bought</span></div>${p.length?`<div><b>${usd(p[0])}</b><span>last price paid</span></div><div><b>${usd(Math.min(...p))}</b><span>lowest price paid</span></div>`:''}<div><b>${usd(add(b,l=>l.disc))}</b><span>saved by discounts</span></div><div><b>${sale} of ${b.length}</b><span>bought on sale</span></div></div>
 ${b.length>1?'<svg id="pc" role="img" aria-label="Price paid each time"></svg>':''}
 <table><thead><tr><th>Date</th><th>Place</th><th class="n">Qty</th><th class="n">Each</th></tr></thead><tbody>${a.map(l=>`<tr tabindex="0" data-r="${esc(l.id)}"><td>${esc(day(l.date))}</td><td>${esc(l.loc)}${l.type==='Return'?'<small>Return</small>':''}</td><td class="n">${qty(l.qty)}</td><td class="n">${usd(each(l))}${l.disc>0&&l.type!=='Return'?'<small class="save">on sale</small>':''}</td></tr>`).join('')}</tbody></table>`}
function chart(item){const el=$('pc');if(!el)return;const a=L.filter(l=>l.item===item&&l.type!=='Return'&&l.qty).sort((x,y)=>x.date<y.date?-1:1).map(l=>({t:+D(l.date),p:l.net/l.qty,s:l.disc>0,d:l.date}));
 const W=el.clientWidth||340,H=170,x0=8,x1=W-52,t0=a[0].t,t1=a[a.length-1].t||1,lo=Math.min(...a.map(q=>q.p)),hi=Math.max(...a.map(q=>q.p)),X=t=>t1===t0?(x0+x1)/2:x0+(t-t0)/(t1-t0)*(x1-x0),Y=p=>hi===lo?70:24+(hi-p)/(hi-lo)*96;
 el.setAttribute('viewBox',`0 0 ${W} ${H}`);const pts=a.map(q=>`${X(q.t).toFixed(1)},${Y(q.p).toFixed(1)}`).join(' ');
 el.innerHTML=[hi,lo].filter((v,i)=>!i||hi!==lo).map(v=>`<line x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${x1+8}" y="${Y(v)+4}">${usd(v)}</text>`).join('')+`<polyline points="${pts}" fill="none" stroke="var(--blue)" stroke-width="2"/>`+a.map(q=>`<circle cx="${X(q.t)}" cy="${Y(q.p)}" r="4.5" fill="${q.s?'var(--good)':'var(--blue)'}"><title>${esc(day(q.d))}: ${usd(q.p)}${q.s?' on sale':''}</title></circle>`).join('')+`<text x="${x0}" y="152">${esc(day(a[0].d))}</text><text x="${x1}" y="152" text-anchor="end">${esc(day(a[a.length-1].d))}</text>`}

/* the original is a PDF that holds JPEG pictures: take them out so they show here */
async function original(btn,id){const box=btn.closest('.acts').nextElementSibling;if(box.firstChild){box.textContent='';btn.textContent='Show original receipt';return}
 btn.disabled=true;btn.textContent='Loading…';
 try{const s=atob((await Data.call({action:'receipt',id})).data);let a=0,n=0;while((a=s.indexOf('\xff\xd8\xff',a))>=0){const z=s.indexOf('endstream',a);const im=new Image();im.alt='Original Costco receipt';im.src='data:image/jpeg;base64,'+btoa(s.slice(a,s.lastIndexOf('\xff\xd9',z)+2));await im.decode();box.append(im);n++;a=z}if(!n)throw 0;btn.textContent='Hide original receipt'}
 catch(e){box.textContent="The receipt couldn't be loaded just now. Try again.";btn.textContent='Show original receipt'}
 btn.disabled=false}

function prices(){const lim=(PW[0]||[])[1],win=(PW[1]||[])[1];$('pwNote').textContent=lim?`Bought at full price for more than $${lim} each in the last ${win} days. If the price drops in that time, you can ask for the difference.`:'';
 const a=PW.slice(4).filter(r=>/^\d{4}-/.test(r[0]||''));$('pw').innerHTML=a.map(r=>`<tr tabindex="0" data-r="${esc(r[1])}"><td>${esc(r[4])}</td><td>${esc(day(r[0]))}</td><td class="n">${usd(num(r[6]))}</td><td class="n">${esc(day(r[7]))}</td></tr>`).join('')||'<tr><td colspan="4">No recent purchases to watch.</td></tr>';
 $('pk').innerHTML=table(PK).reverse().map(r=>`<tr tabindex="0" data-r="${esc(r['Receipt ID'])}"><td>${esc(r.Item)}<small>paid ${usd(num(r['Unit price paid']))}, checked ${esc(day(r['Checked on']))}</small></td><td>${esc(/^\d+(\.\d+)?$/.test(r['Current price'])?usd(num(r['Current price'])):r['Current price'])}</td><td class="n">${usd(num(r.Refund))}</td><td>${esc(r.Result)}</td></tr>`).join('')||'<tr><td colspan="4">Nothing checked yet.</td></tr>'}

/* events */

const redraw=()=>{S.max=100;draw()};
$('views').onclick=e=>{const v=e.target.dataset.v;if(!v)return;S.view=v;try{localStorage.setItem('costco.view',v)}catch{}P.length=0;S.max=100;render()};
$('bars').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.month=S.month===b.dataset.m?'':b.dataset.m;redraw()};
for(const id of['q','type','loc','from','to'])$(id).addEventListener('input',()=>{S[id]=$(id).value;redraw()});
$('fb').onclick=()=>{const o=$('fp').hidden;$('fp').hidden=!o;$('fb').setAttribute('aria-expanded',o)};
$('chips').onclick=e=>{const k=e.target.dataset.c;if(!k)return;S[k]='';if(k!=='month')$(k).value='';redraw()};
$('clear').onclick=()=>{for(const id of['q','type','loc','from','to'])S[id]=$(id).value='';S.month='';redraw()};
$('more').onclick=()=>{S.max+=200;draw()};
$('th').onclick=e=>{const k=e.target.dataset.k;if(!k)return;const[a,d]=S.sort[view()]||FIRST[view()];S.sort[view()]=[k,a===k?-d:COLS[view()].find(c=>c.k===k).n||k==='date'?-1:1];redraw()};
const pick=tr=>{const r=rows[tr.dataset.i],V=view();if(r)V==='categories'?go('cat',r.cat):go(V==='receipts'?'receipt':'product',keyOf(r),true)};
$('tb').onclick=$('tb').onkeydown=e=>{if(e.type==='click'||e.key==='Enter'){const t=e.target.closest('tr[tabindex]');if(t){e.preventDefault();pick(t)}}};
/* anything marked with a product or a receipt opens it, in every section */
const open=e=>{if(e.type==='keydown'&&(e.key!=='Enter'||e.target.closest('button')))return;const b=e.target.closest('[data-back],[data-x],[data-orig],[data-p],[data-r]');if(!b)return;e.preventDefault();const d=b.dataset,inSide=!!b.closest('#side');
 if('back'in d)back();else if('x'in d)shut();else if(d.orig)original(b,d.orig);else if(d.p)go('product',d.p,!inSide);else go('receipt',d.r,!inSide)};
$('cols').addEventListener('click',open);$('cols').addEventListener('keydown',open);
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('menu').hidden){menu(false);$('mb').focus()}else if(P.length)back()});
const save=({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+data],{type:'text/csv'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e4)};
$('csv').onclick=async()=>{const c=COLS[S.view],q=v=>{v=String(v??'');if(/^[=+@]/.test(v))v="'"+v;return/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
 const val=(r,k,x)=>k==='item'?r.item:k==='share'?(r.net/r.all*100).toFixed(1)+'%':k==='date'?r.date:typeof x==='number'?Math.round(x*100)/100:x;
 try{save({filename:`costco-${S.view}.csv`,data:[c.map(x=>x.t),...rows.map(r=>c.map(x=>val(r,x.k,x.v(r))))].map(r=>r.map(q).join(',')).join('\n')})}catch{}};
render();


/* data: signs in, shows the copy saved on this device, then the latest from the Sheet */
let shown='';
function fill(d){const t=JSON.stringify(d);if(t===shown)return;shown=t;const T=d.tabs;
 setItems(T.items);setReceipts(T.receipts);PW=T.watch;PK=T.checks;prices();
 try{drawInsights({items:T.items,receipts:T.receipts,rewardRules:T.rewards.slice(0,3),rewards:T.rewards.slice(4),cardRates:T.rates},d.hide||[])}catch(e){console.error(e);$('iLead').textContent="Insights couldn't be worked out from the sheet."}}
const say=(t,btn)=>{$('msg').hidden=!t;$('msg').textContent=t||'';if(btn){const b=document.createElement('button');b.className='btn';b.textContent=btn;b.onclick=load;$('msg').append(b)}};
function gate(on,msg){$('gate').hidden=!on;$('cols').hidden=on;$('mb').style.visibility=on?'hidden':'';$('gateMsg').textContent=msg||'';if(on){menu(false);P.length=0;say('');Data.button($('gsi'),async()=>{gate(false);await load()},m=>{$('gateMsg').textContent=m})}}
/* a fresh page is the sure way to leave no purchase behind on screen or in memory */
const leave=()=>{Data.signOut();history.replaceState(null,'',location.pathname);location.reload()};
async function load(){
 const old=Data.saved();if(old)fill(old);say('');
 try{fill(await Data.latest())}
 catch(e){if(e.code==='signin')leave();else if(e.code==='setup')say('This app is not connected yet. Follow backend/SETUP.md.');else say(L.length?"Showing the copy saved on this device. The latest couldn't be loaded.":"Your purchases couldn't be loaded.",'Try again')}}
$('csv').hidden=false;$('out').onclick=leave;
if(Data.signedIn()){gate(false);load()}else gate(true);
let last=Date.now();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Data.signedIn()&&Date.now()-last>6e5){last=Date.now();load()}});
}
