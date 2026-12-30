/* Insights: the figures follow the Costco spending dashboard's own definitions */
const dash={loaders:{},calcs:{},loader:(n,o)=>{dash.loaders[n]=o.fn},calc:(n,o)=>{dash.calcs[n]=o}};
const readTable = ({answer, items}) => {
  const find = (a) => a && (a.values || (a.content && a.content.values));
  const v = find(answer) || (items || []).map(find).find(Boolean);
  if (!v || !v.length) throw new Error('The sheet returned no rows');
  const money = new Set(['Qty', 'Amount', 'Discount', 'Net', 'Unit price', 'Subtotal', 'Tax and fees', 'Total', '2% Reward', "Costco's figure", 'From receipts', 'Difference']);
  const head = v[0];
  const rows = v.slice(1).filter((r) => r[0]).map((r) => Object.fromEntries(head.map((h, i) => {
    const c = r[i] == null ? '' : r[i];
    return [h, money.has(h) ? Number(String(c).replace(/[$,]/g, '')) : c];
  })));
  return {columns: head, rows};
};
dash.loader('items', {description: 'Reads the Items tab: first row is the header, money and quantities become numbers.', fn: readTable});
dash.loader('receipts', {description: 'Reads the Receipts tab: first row is the header, money becomes numbers.', fn: readTable});

dash.loader('rewards', {description: "Reads the log on the Rewards tab: one row each time Costco's figure was read.", fn: readTable});
dash.loader('rewardRules', {description: 'Reads the three settings at the top of the Rewards tab.', fn: ({answer, items}) => {
  const find = (a) => a && (a.values || (a.content && a.content.values));
  const v = find(answer) || (items || []).map(find).find(Boolean);
  if (!v) throw new Error('The sheet returned no rows');
  return {columns: ['name', 'value'], rows: v.filter((r) => r[0]).map(([name, x]) => ({name, value: Number(String(x).replace(/[$,%]/g, '')) / (String(x).includes('%') ? 100 : 1)}))};
}});
dash.calc('channels', {inputs: ['items'], title: 'Warehouse, online and gas', description: 'Net of discounts and returns, before tax. A return counts where the item was bought.', fn: (items) => {
  return ['Warehouse', 'Online', 'Gas'].map((place) => {
    const a = items.filter((r) => r.Channel === place), sum = (f) => a.reduce((t, r) => t + f(r), 0);
    const orders = new Set(a.filter((r) => r.Type !== 'Return').map((r) => r['Receipt ID'])).size, spent = sum((r) => r.Net);
    return {place, orders, spent, average: orders ? spent / orders : 0, saved: a.filter((r) => r.Type !== 'Return').reduce((t, r) => t + r.Discount, 0), reward: sum((r) => r['2% Reward'])};
  });
}});
dash.calc('rewardNow', {inputs: ['items', 'rewards', 'rewardRules'], title: '2% Reward', description: "Costco's latest figure, and an estimate for the latest calendar year from the receipts, capped at the yearly maximum.", fn: (items, rewards, rewardRules) => {
  const rule = (n) => (rewardRules.find((r) => r.name === n) || {}).value;
  const last = rewards[rewards.length - 1] || {}, year = items.map((r) => r.Date).sort().pop().slice(0, 4);
  const estimate = Math.min(rule('Yearly maximum'), items.filter((r) => r.Date.startsWith(year)).reduce((t, r) => t + r['2% Reward'], 0));
  const fee = rule('Extra yearly fee for Executive');
  return [{costco: last["Costco's figure"], since: last['Earned since'], asOf: last['Costco last updated'], year, estimate, fee, gap: Math.abs(estimate - fee), ahead: estimate >= fee}];
}});
dash.loader('cardRates', {description: 'Reads the Card rates tab: percentages become fractions, the limit becomes a number.', fn: ({answer, items}) => {
  const find = (a) => a && (a.values || (a.content && a.content.values));
  const v = find(answer) || (items || []).map(find).find(Boolean);
  if (!v || !v.length) throw new Error('The sheet returned no rows');
  const num = (x) => x == null || x === '' ? null : Number(String(x).replace(/[$,%]/g, '')) / (String(x).includes('%') ? 100 : 1);
  return {columns: v[0], rows: v.slice(1).filter((r) => r[0]).map((r) => Object.fromEntries(v[0].map((h, i) => [h, i ? num(r[i]) : r[0]])))};
}});
dash.calc('summary', {inputs: ['items', 'receipts'], title: 'Headline numbers', description: 'Totals, trips and gas from the two tabs.', fn: (items, receipts) => {
  const sum = (a, f) => a.reduce((t, r) => t + f(r), 0);
  const notGroceries = new Set(['Gas', 'Clothing & shoes', 'Home & garden', 'Household', 'Health & personal care', 'Baby & kids', 'Other']);
  const store = items.filter((r) => r.Category !== 'Gas'), gas = items.filter((r) => r.Category === 'Gas');
  const trips = receipts.filter((r) => r.Type === 'Warehouse');
  const totals = trips.map((r) => r.Total).sort((a, b) => a - b), h = totals.length >> 1;
  const dates = receipts.map((r) => r.Date).sort();
  return [{
    total: sum(receipts, (r) => r.Total),
    grocShare: sum(store.filter((r) => !notGroceries.has(r.Category)), (r) => r.Net) / sum(store, (r) => r.Net),
    trips: trips.length, avgTrip: sum(trips, (r) => r.Total) / trips.length,
    medTrip: totals.length % 2 ? totals[h] : (totals[h - 1] + totals[h]) / 2,
    saved: sum(items.filter((r) => r.Type !== 'Return'), (r) => r.Discount),
    gas: sum(gas, (r) => r.Net), gasPrice: sum(gas, (r) => r.Net) / sum(gas, (r) => r.Qty),
    from: dates[0], to: dates[dates.length - 1]}];
}});
dash.calc('categories', {inputs: ['items'], title: 'Spending by category', description: 'Net of discounts and returns, before tax.', fn: (items) => {
  const m = {};
  for (const r of items) m[r.Category] = (m[r.Category] || 0) + r.Net;
  return Object.entries(m).map(([category, spent]) => ({category, spent})).sort((a, b) => b.spent - a.spent);
}});
dash.calc('monthly', {inputs: ['items'], title: 'Spending by month', description: 'Net of discounts and returns, before tax, in four groups.', fn: (items) => {
  const group = {Gas: 'Gas', 'Clothing & shoes': 'Clothes and home', 'Home & garden': 'Clothes and home', Other: 'Clothes and home', Household: 'Household and care', 'Health & personal care': 'Household and care', 'Baby & kids': 'Household and care'};
  const m = {};
  for (const r of items) {
    m[r.Month] = m[r.Month] || {month: r.Month, Groceries: 0, 'Household and care': 0, 'Clothes and home': 0, Gas: 0};
    m[r.Month][group[r.Category] || 'Groceries'] += r.Net;
  }
  return Object.values(m).sort((a, b) => a.month < b.month ? -1 : 1);
}});
dash.calc('topItems', {inputs: ['items', 'receipts', 'cardRates'], title: 'Items by spending', description: 'Purchases less returns, before tax, for all places together and for each one. Visa cash back counts only receipts paid with a Costco Visa.', fn: (items, receipts, cardRates) => {
  const m = {}, paid = Object.fromEntries(receipts.map((p) => [p['Receipt ID'], p['Paid with']]));
  const rate = (n) => Number((cardRates.find((r) => r.Purchase === n) || {}).Rate || 0);
  for (const r of items) {
    if (r.Category === 'Gas') continue;
    for (const place of ['All', r.Channel]) {
      const k = place + '|' + r.Item, x = m[k] = m[k] || {place, item: r.Item, category: r.Category, days: new Set(), units: 0, spent: 0, reward: 0, visa: 0};
      if (r.Type !== 'Return') x.days.add(r['Receipt ID']);
      x.units += r.Qty; x.spent += r.Net; x.reward += r['2% Reward'];
      if (paid[r['Receipt ID']] === 'Costco Visa') x.visa += r.Net * rate(r.Channel === 'Travel' ? 'Costco Travel' : 'Other Costco');
    }
  }
  return Object.values(m).map((x) => ({place: x.place, item: x.item, category: x.category, trips: x.days.size, units: x.units, spent: x.spent, reward: x.reward, visa: x.visa, back: x.reward + x.visa})).filter((x) => x.spent > 0.005).sort((a, b) => b.spent - a.spent);
}});
dash.calc('regulars', {inputs: ['items'], title: 'Last price against usual price', description: 'Items bought on four or more trips. Usual is the median unit price of the earlier trips.', fn: (items) => {
  const m = {};
  for (const r of items) if (r.Type === 'Warehouse' && r.Category !== 'Meat & seafood' && r['Unit price'] > 0) (m[r.Item] = m[r.Item] || []).push(r);
  const median = (a) => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
  return Object.entries(m).filter(([, a]) => a.length >= 4).map(([item, a]) => {
    const s = [...a].sort((x, y) => x.Date < y.Date ? -1 : 1), last = s[s.length - 1];
    const usual = median(s.slice(0, -1).map((r) => r['Unit price']));
    return {item, usual, last: last['Unit price'], change: last['Unit price'] / usual - 1, date: last.Date};
  }).sort((a, b) => b.change - a.change);
}});
dash.calc('saleMiss', {inputs: ['items'], title: 'Full-price buys of items also bought on sale', description: 'Units bought at full price times the average discount on the same item. Produce, clothes and one-off items are left out.', fn: (items) => {
  const skip = new Set(['Produce', 'Clothing & shoes', 'Home & garden', 'Gas', 'Other']), m = {};
  for (const r of items) if (r.Type === 'Warehouse' && !skip.has(r.Category)) (m[r.Item] = m[r.Item] || []).push(r);
  return Object.entries(m).map(([item, a]) => {
    const sale = a.filter((r) => r.Discount > 0), full = a.filter((r) => !(r.Discount > 0));
    if (!sale.length || !full.length) return null;
    const off = sale.reduce((t, r) => t + r.Discount, 0) / sale.reduce((t, r) => t + r.Qty, 0);
    const units = full.reduce((t, r) => t + r.Qty, 0);
    return {item, off, units, missed: off * units};
  }).filter(Boolean).sort((a, b) => b.missed - a.missed);
}});
dash.calc('onlineGap', {inputs: ['items'], title: 'Online and warehouse prices for the same item', description: 'Latest unit price each way, where online cost more.', fn: (items) => {
  const m = {};
  for (const r of [...items].sort((a, b) => a.Date < b.Date ? -1 : 1)) if (r.Type === 'Online' || r.Type === 'Warehouse') (m[r.Item] = m[r.Item] || {item: r.Item})[r.Type === 'Online' ? 'online' : 'warehouse'] = (r.Net / r.Qty);
  return Object.values(m).filter((x) => x.online > x.warehouse);
}});
dash.calc('tips', {inputs: ['items', 'saleMiss'], title: 'Recommendation figures', description: 'Missed sale savings, and clothing, shoes, home and garden spending.', fn: (items, saleMiss) => {
  const extraCats = new Set(['Clothing & shoes', 'Home & garden']);
  const store = items.filter((r) => r.Category !== 'Gas');
  const extra = store.filter((r) => extraCats.has(r.Category)).reduce((t, r) => t + r.Net, 0);
  return [{saleTotal: (saleMiss || []).reduce((t, r) => t + r.missed, 0), extra, extraShare: extra / store.reduce((t, r) => t + r.Net, 0), extraMonth: extra / new Set(items.map((r) => r.Month)).size}];
}});
dash.calc('visa', {inputs: ['receipts', 'items', 'cardRates'], title: 'Costco Visa cash back by place', description: 'What was charged to a Costco Visa this year, with tax and after refunds, times the card rate. Receipts paid another way are left out.', fn: (receipts, items, cardRates) => {
  const year = receipts.map((r) => r.Date).sort().pop().slice(0, 4);
  const paid = Object.fromEntries(receipts.map((p) => [p['Receipt ID'], p['Paid with']]));
  const channel = Object.fromEntries(items.map((r) => [r['Receipt ID'], r.Channel]));
  const rate = (n) => cardRates.find((r) => r.Purchase === n), gas = rate('Gas');
  return ['Warehouse', 'Online', 'Travel', 'Gas'].map((place) => {
    const charged = receipts.filter((r) => r.Date.startsWith(year) && paid[r['Receipt ID']] === 'Costco Visa' && channel[r['Receipt ID']] === place).reduce((t, r) => t + r.Total, 0);
    const other = Number(((place === 'Travel' && rate('Costco Travel')) || rate('Other Costco')).Rate);
    if (place !== 'Gas') return {place, charged, rate: other, back: charged * other};
    const limit = Number(gas['Yearly limit']), first = Math.min(charged, limit);
    return {place, charged, rate: Number(gas.Rate), back: first * gas.Rate + (charged - first) * gas['Rate after limit']};
  }).filter((r) => r.place !== 'Travel' || r.charged);
}});
dash.calc('cashBack', {inputs: ['visa', 'rewardNow'], title: 'Cash back in total', description: 'Costco Visa cash back plus the estimated Executive 2% Reward for the same year.', fn: (visa, rewardNow) => {
  const card = visa.reduce((t, r) => t + r.back, 0), reward = rewardNow[0].estimate;
  return [{card, reward, both: card + reward}];
}});

/* works out every figure from the sheet's rows, then draws the Insights section */
window.drawInsights=(sheet,hide=[])=>{
 const skip=n=>hide.some(h=>n.toLowerCase().includes(h.toLowerCase()));
 const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const memo={},get=n=>n in memo?memo[n]:(memo[n]=sheet[n]?dash.loaders[n]({answer:{values:sheet[n]}}).rows:dash.calcs[n]?dash.calcs[n].fn(...dash.calcs[n].inputs.map(get)):[]);
 const usd=v=>(v<0?'-$':'$')+Math.abs(Math.round(v||0)).toLocaleString('en-US'),u2=v=>(v<0?'-$':'$')+Math.abs(v||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),pct=v=>Math.round((v||0)*100)+'%';
 const D=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d||1)},day=s=>/^\d{4}-/.test(s||'')?D(s).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'';
 const s=get('summary')[0],rw=get('rewardNow')[0],cb=get('cashBack')[0],tip=get('tips')[0],miss=get('saleMiss').filter(r=>!skip(r.item)),reg=get('regulars'),gap=get('onlineGap').filter(r=>!skip(r.item)),rise=reg.filter(r=>r.change>=.05).slice(0,5);
 $('iLead').textContent=`Groceries were ${pct(s.grocShare)} of your spending, not counting gas`;$('iSpan').textContent=`${day(s.from)} to ${day(s.to)}`;
 $('iK').innerHTML=[['Total spent, with tax',usd(s.total),'After returns, gas included'],['Average warehouse receipt',usd(s.avgTrip),s.trips+' receipts'],['Median warehouse receipt',usd(s.medTrip),'Half were smaller, half larger'],['Saved by discounts',usd(s.saved),'In store and online'],['2% Reward so far',rw.costco==null?'—':u2(rw.costco),'Since '+day(rw.since)],['Costco Visa cash back',usd(cb.card),'Estimate for '+rw.year],['Gas',usd(s.gas),`Average ${u2(s.gasPrice)} a gallon`]].map(([a,b,c])=>`<div><span>${a}</span><b>${esc(b)}</b><span>${esc(c)}</span></div>`).join('');
 const li=a=>'<ul>'+a.map(([p,x])=>`<li><button class="lk" type="button" data-p="${esc(p)}">${esc(p)}</button>: ${esc(x)}</li>`).join('')+'</ul>',tips=[];
 if(miss.length)tips.push(['Stock up when these go on sale',`You paid full price for things you have also bought at a discount. Getting the sale price each time would have saved about <b>${usd(tip.saleTotal)}</b>.`+li(miss.slice(0,5).map(r=>[r.item,`about ${u2(r.off)} off on sale, ${r.units} bought at full price`]))]);
 if(rise.length)tips.push(['Compare before you rebuy these','Your last price was above what you usually pay. Skip them that week, or buy another kind.'+li(rise.map(r=>[r.item,`${u2(r.last)}, usually ${u2(r.usual)}`]))]);
 tips.push(['Set a limit for clothes and home items',`These came to <b>${usd(tip.extra)}</b>, or <b>${pct(tip.extraShare)}</b> of spending outside gas. That is about <b>${usd(tip.extraMonth)}</b> a month, and the easiest part to cut.`]);
 if(gap.length)tips.push(['Buy these in the warehouse','You have bought the same item both ways, and online cost more before shipping and tax.'+li(gap.slice(0,5).map(r=>[r.item,`${u2(r.online)} online, ${u2(r.warehouse)} in the warehouse`]))]);
 $('iT').innerHTML=tips.map(([h,b])=>`<div class="card"><h3>${h}</h3><div>${b}</div></div>`).join('');
 const cats=get('categories'),mx=Math.max(...cats.map(r=>r.spent),1);
 $('iC').innerHTML=cats.map(r=>`<div class="hb"><span>${esc(r.category)}</span><i><u style="width:${Math.max(.5,r.spent/mx*100).toFixed(1)}%"></u></i><b>${usd(r.spent)}</b></div>`).join('');
 const G=['Groceries','Household and care','Clothes and home','Gas'],ms=get('monthly').slice(-14),tot=r=>G.reduce((t,k)=>t+Math.max(0,r[k]),0),mm=Math.max(...ms.map(tot),1),mn=(m,o)=>D(m+'-01').toLocaleDateString('en-US',o);
 $('iM').innerHTML=ms.map((r,i)=>`<button type="button" data-i="${i}" aria-label="${esc(mn(r.month,{month:'long',year:'numeric'}))}, ${usd(tot(r))}"><b>${usd(tot(r))}</b>${[...G].reverse().map(k=>`<i style="height:${(Math.max(0,r[k])/mm*200).toFixed(1)}px;background:var(--g${G.indexOf(k)})"></i>`).join('')}<span>${esc(mn(r.month,{month:'short'}))}</span></button>`).join('');
 const read=i=>{const r=ms[i];$('iR').innerHTML=`<strong>${esc(mn(r.month,{month:'long',year:'numeric'}))}</strong>`+G.map((k,j)=>`<span><i style="background:var(--g${j})"></i>${k} ${usd(r[k])}</span>`).join('');$('iM').querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.i===i))};
 const over=e=>{const b=e.target.closest('button');if(b)read(+b.dataset.i)};$('iM').onclick=over;$('iM').onpointerover=over;$('iM').onfocusin=over;read(ms.length-1);
 const row=(c,k,p)=>`<tr${p?` tabindex="0" data-p="${esc(p)}"`:''}>`+c.map((x,i)=>`<td class="${i?'n':''}"${k&&i===c.length-1&&k!==' '?` style="color:var(${k})"`:''}>${esc(x)}</td>`).join('')+'</tr>';
 $('iP').innerHTML=get('channels').map(r=>row([r.place,r.orders,u2(r.spent),u2(r.average),u2(r.saved)])).join('');
 $('iE').innerHTML=[["Costco's own figure, since "+day(rw.since),u2(rw.costco)],[`Estimated from your ${rw.year} receipts`,u2(rw.estimate)],['Extra yearly fee for Executive',u2(rw.fee)],[`You come out ${rw.ahead?'ahead':'behind'} by`,u2(rw.gap)]].map(r=>row(r)).join('');
 $('iV').innerHTML=get('visa').map(r=>row([r.place,u2(r.charged),pct(r.rate),u2(r.back)])).join('');
 $('iB').innerHTML=`With the Executive 2% Reward of <b>${u2(cb.reward)}</b>, you have earned about <b>${u2(cb.both)}</b> back in ${esc(rw.year)}.`;
 const pc=$('iPc'),pp=$('iPp'),old=pc.value;pc.innerHTML='<option value="">All categories</option>'+cats.filter(r=>r.category!=='Gas').map(r=>`<option>${esc(r.category)}</option>`).join('');pc.value=old;if(pc.selectedIndex<0)pc.value='';
 const top=()=>{$('iTop').innerHTML=get('topItems').filter(r=>r.place===pp.value&&(!pc.value||r.category===pc.value)).slice(0,12).map(r=>row([r.item,r.trips,r.units,u2(r.spent),u2(r.reward),u2(r.visa),u2(r.back)],' ',r.item)).join('')||'<tr><td colspan="7">Nothing bought in this group.</td></tr>'};pc.onchange=pp.onchange=top;top();
 let all=false;const regs=()=>{$('iU').innerHTML=(all?reg:reg.slice(0,8)).map(r=>row([r.item,u2(r.usual),u2(r.last),Math.abs(r.change)<.005?'0%':(r.change>0?'+':'')+pct(r.change)],r.change>=.05?'--red':r.change<=-.05?'--good':' ',r.item)).join('');$('iAll').hidden=reg.length<=8;$('iAll').textContent=all?'Show fewer':`Show all ${reg.length}`};$('iAll').onclick=()=>{all=!all;regs()};regs();
};
