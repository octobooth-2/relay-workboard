(() => {
  'use strict';
  const R = Relay, $ = id => document.getElementById(id);
  const rail = $('rail'), top = $('top'), main = $('main'), dialog = $('dialog');
  const shared = document.querySelector('meta[name="relay-mode"]').content === 'shared';
  const prefix = 'relay-workboard.v1.', pref = prefix + (shared ? 'shared-choice' : 'local-choice');
  let board, rev = 0, kind = 'sample', generation = 0, busy = false, polling = false, warning = '', noticeTimer;
  let page = 'overview', person = '', filter = 'open', source = '', query = '', prFilter = 'open', menu = false;
  let modal = null, returnFocus = null;
  const pages = {overview: 'Overview', requests: 'Request queue', prs: 'Pull requests', dispatch: 'Dispatch', settings: 'Workspace settings'};
  const filters = {open:'All open', watch:'SLA watch', near:'Due work · next 24h', ours:'Team to act', theirs:'Waiting on others', incoming:'Incoming', undated:'No target set', done:'Resolved', all:'All requests'};
  const icons = {
    overview:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    requests:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 14h5l2 3h4l2-3h5M7 9h10"/>',
    prs:'<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="18" r="2"/><path d="M6 7v10M18 16V9a3 3 0 0 0-3-3h-3m2-3-3 3 3 3"/>',
    dispatch:'<path d="M3 17h4c4 0 4-10 9-10h5m-4-4 4 4-4 4M3 7h3m8 9 2 1h5m-4-4 4 4-4 4"/>',
    settings:'<path d="m9 4 1-2h4l1 2 2 1 2 .3 2 3-1 2v3l1 2-2 3-2 .4-2 1-1 2h-4l-1-2-2-1-2-.4-2-3 1-2v-3l-1-2 2-3L7 5z"/><circle cx="12" cy="11.8" r="3"/>',
    clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 6.5V12l3.5 2"/>', target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.3"/><circle cx="12" cy="12" r=".7"/>',
    load:'<path d="M3 14h4l3-7 4 12 3-8h4"/>', layers:'<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5m-18 9 9 5 9-5" transform="translate(0 -1) scale(1 .94)"/>',
    waiting:'<path d="M5 5h14m-14 14h14M7 5c0 3 1 4 5 7-4 3-5 4-5 7M17 5c0 3-1 4-5 7 4 3 5 4 5 7"/>',
    slack:'<path d="m9 3-3 18m11-18-3 18M3 9h18M2 15h18"/>', jira:'<path d="m12 3 9 9-9 9-9-9z"/><path d="m12 8 4 4-4 4-4-4z"/>',
    link:'<path d="m9 15 6-6m-5-2 2-2a4 4 0 0 1 6 6l-2 2m-2 4-2 2a4 4 0 0 1-6-6l2-2"/>', external:'<path d="M13 4h7v7m0-7L10 14m-1-9H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    plus:'<path d="M12 5v14M5 12h14"/>', arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>', chevron:'<path d="m9 5 7 7-7 7"/>', down:'<path d="m6 9 6 6 6-6"/>',
    menu:'<path d="M3 6h18M3 12h18M3 18h18"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>', check:'<path d="m4 12 5 5L20 6"/>', edit:'<path d="m4 16-1 5 5-1L20 8l-4-4zM13 7l4 4"/>',
    users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 3c2 1 3 2 3 5"/>',
    date:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>', flask:'<path d="M9 3h6m-5 0v6L4 18a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3l-6-9V3M7 15h10"/>',
    server:'<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M7 7h1m-1 10h1"/>',
    local:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M7 21h10m-5-4v4"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>', signal:'<path d="M3 16v4m5-9v9m5-14v14m5-17v17"/>',
    branch:'<circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M6 8v8m0-2c8 0 12-1 12-6"/>', note:'<path d="M5 3h11l3 3v15H5zM8 10h8m-8 4h7"/>',
    shield:'<path d="m12 3 8 3v5c0 5-3 8-8 11-5-3-8-6-8-11V6z"/><path d="m8 12 3 3 5-6"/>',
    inbox:'<path d="m3 14 4-9h10l4 9v5H3zm0 0h5l2 3h4l2-3h5"/>', info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-11v1"/>',
    chat:'<path d="M3 4h18v13H9l-6 4z"/>', reset:'<path d="M3 10a9 9 0 1 1 1.5 8M3 4v6h6"/>', route:'<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h6a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h6"/>'
  };
  const ico = (name, n=18) => `<svg class="ico" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ''}</svg>`;
  const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const member = id => board.members.find(m => m.id === id);
  const who = id => member(id)?.name || 'Unassigned';
  const short = m => m.name.trim().split(/\s+/)[0];
  const number = x => Number.isInteger(x) ? String(x) : String(Math.round(x*100)/100);
  const hrs = x => x === null ? 'Not set' : `${number(x)}h`;
  const fullDate = t => new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
  const shortDate = t => new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
  const estim = t => `${hrs(t.hours)}${t.unknown ? ` + ${t.unknown} unknown` : ''}`;
  const scoped = () => board.items.filter(r => !person || r.owner === person);
  const roster = () => board.members.filter(m => !person || m.id === person);
  const fits = now => R.suggestions(board, now).filter(x => !person || x.from.id === person || x.to.id === person);
  const opts = (entries,value) => entries.map(([k,v]) => `<option value="${e(k)}"${k === value ? ' selected' : ''}>${e(v)}</option>`).join('');
  const iconFor = src => ({GitHub:'prs',Slack:'slack',Jira:'jira',Other:'link'}[src] || 'link');
  const sourceMark = src => `<span class="source-mark s-${e(src.toLowerCase())}" title="${e(src)}">${ico(iconFor(src),17)}</span>`;
  function initials(name) {
    const words = name.trim().split(/\s+/);
    return (words[0].slice(0,1) + (words.length>1 ? words[words.length-1].slice(0,1) : words[0].slice(1,2))).toUpperCase();
  }
  const av = (id,small=false) => `<span class="avatar av-${e(id) || 'none'}${small?' av-sm':''}" aria-label="${e(who(id))}" title="${e(who(id))}">${id ? e(initials(who(id))) : '–'}</span>`;
  const button = (act,label,icon='',cls='btn',attrs='') => `<button type="button" class="${cls}" data-act="${act}" ${attrs}>${icon ? ico(icon,16) : ''}${e(label)}</button>`;
  const nav = (dest,label,cls='text-btn',attrs='') => button('nav',label,'',cls,`data-page="${dest}" ${attrs}`);
  const goLink = (dest,label,attrs='') => `<button type="button" class="text-btn" data-act="nav" data-page="${dest}" ${attrs}>${e(label)} ${ico('arrow',14)}</button>`;
  const empty = (icon,title,sub,action='') => `<div class="empty"><span class="empty-icon">${ico(icon,22)}</span><strong>${e(title)}</strong><p>${e(sub)}</p>${action}</div>`;
  const tally = (n,text) => `${n} ${text}${n===1?'':'s'}`;
  function duration(ms) {
    if(Math.abs(ms)<60000) return '<1m';
    const min=ms<0?Math.floor(-ms/60000):Math.ceil(ms/60000);
    if (min<60) return `${min}m`;
    if (min<1440) return `${Math.floor(min/60)}h${min%60 ? ` ${min%60}m` : ''}`;
    return `${Math.floor(min/1440)}d${Math.floor(min%1440/60) ? ` ${Math.floor(min%1440/60)}h` : ''}`;
  }
  function deadline(r,now) {
    const state=R.clock(r,now), d=r.due===null ? '' : duration(r.due-now);
    return {state, text:({late:`${d} late`,soon:`Due in ${d}`,ontrack:`In ${d}`,none:'No target',closed:'Resolved',met:'Met target','closed-late':'Closed late'})[state]};
  }
  function clockPill(r,now) {
    const c=deadline(r,now);
    return `<span class="chip clock-${c.state}" data-clock="${r.id}" title="${e(r.due===null?'No response target set':fullDate(r.due))}"><i></i><span>${e(c.text)}</span></span>`;
  }
  const stateTag = r => `<span class="state state-${r.state}"><i></i>${e(R.states[r.state])}</span>`;
  const stageTag = p => `<span class="pr-stage pr-${p.stage}">${e(R.stages[p.stage])}</span>`;
  const threadCount = p => p.threads===null ? '<span class="muted">Unknown</span>' : `<span class="thread-count ${p.threads?'has-threads':''}">${ico(p.threads?'chat':'check',14)} ${p.threads} open</span>`;
  const scopeSelect = () => `<label class="select-box scope-select">${ico('users',15)}<select id="scope" aria-label="View by person">${opts([['','Whole team'],...board.members.map(m=>[m.id,m.name])],person)}</select>${ico('down',12)}</label>`;
  function header(eyebrow,title,sub,actions=true) {
    return `<div class="page-head"><div class="page-titles"><div class="kicker"><i></i>${e(eyebrow)}</div><h1>${e(title)}</h1><p>${e(sub)}</p></div>${actions?`<div class="head-actions">${scopeSelect()}${button('new','New request','plus','btn primary')}</div>`:''}</div>`;
  }
  const panelHead = (eyebrow,title,action='') => `<div class="panel-head"><div><div class="label">${e(eyebrow)}</div><h2>${e(title)}</h2></div>${action}</div>`;
  const logo = `<svg class="brand-mark" width="35" height="35" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill="#c6f398"/><path d="M6 26 18 9h7L13 26zm11 0 8-12h5l-8 12z" fill="#123730"/></svg>`;
  function railHtml(now) {
    const count = board.items.filter(R.active).length, sug = R.suggestions(board,now).length;
    const row=(id,tag='')=>`<button class="rail-link ${page===id&&(id!=='overview'||!person)?'current':''}" data-act="nav" data-page="${id}"${id==='overview'?' data-person=""':''}>${ico(id,18)}<span>${e(pages[id])}</span>${tag}</button>`;
    return `<div class="brand">${logo}<div><b>Relay<span>.</span></b><small>SECURITY WORKBOARD</small></div></div>
      <div class="rail-scroll"><div class="rail-label">WORKSPACE</div><nav>${row('overview')}${row('requests',`<em>${count}</em>`)}${row('prs')}${row('dispatch',sug?`<em class="lime-count">${sug}</em>`:'')}</nav>
      <div class="rail-divider"></div><div class="rail-label">TEAM VIEWS <span>05</span></div><nav class="members-nav">${board.members.map(m=>`<button class="rail-person ${person===m.id?'selected':''}" data-act="person" data-person="${m.id}" aria-label="View ${e(m.name)}">${av(m.id,true)}<span>${e(m.name)}</span>${m.role==='Manager'?'<small>Lead</small>':''}</button>`).join('')}</nav></div>
      <div class="rail-foot">${row('settings')}<div class="rail-storage">${ico(shared?'server':'local',15)}<div><b>${shared?'Shared server':'Local workspace'}</b><span>${shared?'One board across browsers':'Saved in this browser'}</span></div></div></div>`;
  }
  function topHtml(now) {
    return `<div class="crumb"><button class="icon-btn mobile-toggle" data-act="menu" aria-label="Open navigation" aria-expanded="${menu}">${ico('menu')}</button><span class="crumb-home">${ico('shield',16)} Security workspace</span><span class="slash">/</span><b>${e(pages[page])}</b></div>
      <div class="top-tools"><button class="dataset ${kind}" data-act="nav" data-page="settings">${ico(kind==='sample'?'flask':'layers',13)}${kind==='sample'?'Sample data':'Team data'}</button><span class="today">${ico('date',15)}${e(new Date(now).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}))}</span></div>`;
  }
  const art = `<svg class="brief-art" viewBox="0 0 374 138" preserveAspectRatio="xMaxYMid slice" fill="none" aria-hidden="true"><defs><pattern id="grid" width="19" height="19" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#9cd7bb" opacity=".34"/></pattern><g id="traces" stroke="currentColor" stroke-width=".8"><path d="M-25 130C59 149 64 28 142 47s96 99 264-84"/><path d="M-25 137C64 154 66 35 143 54s97 98 264-84"/><path d="M-25 144C68 160 68 42 144 61s98 97 264-84"/><path d="M-25 151C72 166 70 49 145 68s99 96 264-84"/><path d="M-25 158C76 172 72 56 146 75s100 95 264-84"/><path d="M-25 165C80 178 74 63 147 82s101 94 264-84"/></g></defs><rect width="374" height="138" fill="url(#grid)"/><use href="#traces" color="#72a68e" opacity=".65"/><use href="#traces" transform="translate(1 -55)" color="#65917d" opacity=".48"/><use href="#traces" transform="translate(0 61)" color="#65917d" opacity=".48"/><path d="M-20 142C62 156 76 41 144 61s105 87 259-81" stroke="#c6f398" stroke-width="1.8"/><g stroke="#c6f398" fill="#16392f"><circle cx="141" cy="60" r="5"/><circle cx="256" cy="77" r="5"/><circle cx="141" cy="60" r="11" opacity=".45"/></g><circle cx="141" cy="60" r="2" fill="#d8ffac"/><circle cx="256" cy="77" r="2" fill="#d8ffac"/></svg>`;
  function brief(rows,now) {
    const open=R.ordered(rows.filter(R.active)), onWatch=open.filter(r=>R.watch(r,now)), next=open[0];
    const noTargets=open.length&&!open.some(r=>r.due!==null);
    const title=onWatch.length?`${tally(onWatch.length,'deadline')} in focus.`:noTargets?'No response targets set yet.':open.length?'The watch window is clear.':'A clear board to start from.';
    const desc=noTargets?'Set a response or check-in target to make urgency visible.':next ? (onWatch.length ? `First up: ${next.title}.` : `Next in the queue: ${next.title}.`) : (kind==='team'?'Set the roster, then capture the first request with an owner and a response target.':'No open requests for this view.');
    return `<section class="brief"><div class="brief-copy"><div class="brief-tag"><span class="beacon"></span> SHIFT BRIEF <i></i> NEXT 4 HOURS</div><h2>${e(title)}</h2><p>${e(desc)}</p></div>${art}${next?button('detail','Open first request','arrow','brief-btn',`data-id="${next.id}"`):button('nav','Set up team','users','brief-btn','data-page="settings"')}</section>`;
  }
  function metric(label,value,suffix,detail,icon,theme,f) {
    return `<button class="metric" data-act="nav" data-page="requests" data-filter="${f}"><div class="metric-top"><span>${e(label)}</span><span class="metric-icon ${theme}">${ico(icon,16)}</span></div><div class="metric-number">${e(value)}<small>${e(suffix)}</small></div><span class="metric-info">${e(detail)}</span></button>`;
  }
  function queueRows(rows,now) {
    return rows.map(r=>`<div class="queue-row">${sourceMark(r.source)}<div class="subject"><button data-act="detail" data-id="${r.id}">${e(r.title)}</button><small>${e(r.source)} <span>·</span> ${e(r.ref || r.category)}</small></div>${av(r.owner,true)}${clockPill(r,now)}</div>`).join('');
  }
  function loadRows(now) {
    return roster().map(m=>{
      const f=R.forecast(board.items.filter(r=>r.owner===m.id),now), n=f.near, cap=m.capacity;
      const over=cap!==null&&n.hours>cap, pct=cap===null?0:cap===0?(n.hours?100:0):Math.min(100,n.hours/cap*100);
      return `<button class="load-row" data-act="person" data-person="${m.id}" aria-label="${e(m.name)}: ${estim(n)} estimated, ${cap===null?'no focus budget':hrs(cap)+' planned'}">${av(m.id,true)}<span class="load-person"><span class="load-name"><strong>${e(m.name)}</strong>${over?`<small>${hrs(n.hours-cap)} over</small>`:''}</span><span class="meter ${over?'over':''} ${cap===null?'unset':''}"><b style="width:${pct}%"></b></span></span><span class="load-amount ${over?'over-text':''}"><strong>${hrs(n.hours)}${n.unknown?' + ?':''}</strong><small> / ${cap===null?'–':hrs(cap)}</small></span></button>`;
    }).join('');
  }
  function pipeline(rows,now) {
    const f=R.forecast(rows,now);
    const largest=rows.filter(r=>['theirs','incoming'].includes(r.state)&&R.work(r)!==null).sort((a,b)=>R.work(b)-R.work(a)||a.id.localeCompare(b.id))[0];
    const seg=(key,label,desc,fil)=>`<button class="horizon-row" data-act="nav" data-page="requests" data-filter="${fil}"><span class="horizon-dot ${key}"></span><span class="horizon-name"><b>${e(label)}</b><small>${e(desc)}</small></span><span class="horizon-val">${e(estim(f[key]))}<small>${tally(f[key].count,'request')}</small></span></button>`;
    return `<section class="panel">${panelHead('OUTLOOK','Work beyond the window')}${seg('blocked','Waiting on others','Potential follow-on effort','theirs')}${seg('incoming','Incoming','Tentative, not committed','incoming')}${seg('later','Later team work','Response target beyond 24h','later')}${seg('unscheduled','Unscheduled team work','Needs a target before forecasting','undated')}${largest?`<button class="future-item" data-act="detail" data-id="${largest.id}"><span class="label">LARGEST KNOWN FOLLOW-ON</span><strong>${e(largest.title)} <span>· ${hrs(R.work(largest))}</span></strong></button>`:''}<p class="panel-note">These estimates are separate from next-24h demand.</p></section>`;
  }
  function handoffCard(s,compact=false) {
    return `<div class="handoff-card ${compact?'compact':''}"><div class="handoff-tags"><span class="positive-tag">${ico('dispatch',13)} ${hrs(s.relief)} less overload</span><span class="soft-tag">${e(s.r.category)} match</span></div><h3>${e(s.r.title)}</h3><div class="people-route">${av(s.from.id,true)}<span>${e(short(s.from))}</span>${ico('arrow',16)}${av(s.to.id,true)}<span>${e(short(s.to))}</span></div>
      ${compact?'':`<div class="compare"><div><small>${e(short(s.from))} · releasing</small><b>${hrs(s.fromBefore)} → ${hrs(s.fromAfter)}</b><span>of ${hrs(s.from.capacity)} planned</span></div><div><small>${e(short(s.to))} · receiving</small><b>${hrs(s.toBefore)} → ${hrs(s.toAfter)}</b><span>of ${hrs(s.to.capacity)} planned</span></div></div>`}
      <p>${e(short(s.to))} has room for ${hrs(s.r.effort)} of work and a 30m handoff.</p>${button('handoff','Review handoff','dispatch','btn secondary',`data-id="${s.r.id}" data-to="${s.to.id}"`)}</div>`;
  }
  function dashboard(now) {
    const rows=scoped(), open=R.ordered(rows.filter(R.active)), m=member(person), f=R.forecast(rows,now), sug=fits(now), risk=open.filter(r=>R.watch(r,now)), late=risk.filter(r=>R.clock(r,now)==='late').length;
    const budgets=roster(), budget=budgets.reduce((s,x)=>s+(x.capacity??0),0), nBudget=budgets.filter(x=>x.capacity!==null).length;
    const prRows=R.ordered(rows.filter(r=>r.pr&&R.active(r)));
    return header(m?'PERSON VIEW / 01':'COMMAND CENTER / 01',m?`${m.name}’s overview`:'Team overview',m?`${m.role} · Response targets, estimated demand and possible handoffs.`:'Your security team’s requests, response targets and room to help.')+
      brief(rows,now)+`<div class="metrics">
      ${metric('Open requests',open.length,'',`${rows.filter(r=>r.state==='ours').length} need our response`,'requests','mint','open')}
      ${metric('SLA watch',risk.length,'',`${late} late · ${risk.length-late} due within 4h`,'clock','amber','watch')}
      ${metric('Near-term effort',number(f.near.hours),'h',f.near.unknown?`+ ${f.near.unknown} unestimated · next 24h`:nBudget?`${hrs(budget)} planned${nBudget<budgets.length?' · partial budget':' · next 24h'}`:'Next 24h · no budget set','load','blue','near')}
      ${metric('Waiting on others',f.blocked.count,'',`${estim(f.blocked)} follow-on estimate`,'waiting','violet','theirs')}</div>
      <div class="dashboard-grid"><section class="panel">${panelHead('RESPONSE TARGETS','Priority queue',goLink('requests','View queue'))}
      ${open.length?`<div class="queue-head"><span>Request / source</span><span>Target</span></div><div class="queue-list">${queueRows(open.slice(0,5),now)}</div><div class="panel-foot"><span>Earliest target first</span><span>${Math.min(open.length,5)} of ${open.length} open</span></div>`:empty('inbox','No open requests','Capture a request when work comes in.',button('new','New request','plus','btn secondary'))}</section>
      <section class="panel">${panelHead('NEXT 24 HOURS',person?'Individual load':'Team load',button('explain','','info','icon-btn','aria-label="How load is calculated"'))}<div class="load-legend"><span><i></i>Estimated effort</span><span>Effort / budget</span></div><div class="load-list">${loadRows(now)}</div><p class="panel-note">${person?`Waiting: ${estim(f.blocked)} · Incoming: ${estim(f.incoming)}. `:''}Planning estimates, not individual performance.</p></section></div>
      <div class="dashboard-grid lower"><section class="panel">${panelHead('HUMAN CONFIRMATION','Dispatch desk',goLink('dispatch','View dispatch'))}${sug.length?handoffCard(sug[0],true):empty('dispatch','No clear gain to dispatch','No eligible move reduces overload and fits a skilled teammate’s budget.')}</section>${pipeline(rows,now)}</div>
      <section class="panel strip">${panelHead('MANUAL OBSERVATIONS','Pull request watch',goLink('prs','View PRs'))}${prRows.length?`<div class="pr-peek">${prRows.slice(0,3).map(r=>`<button data-act="detail" data-id="${r.id}"><span class="peek-ref">${ico('prs',15)}${e(r.pr.ref)}</span><strong>${e(R.stages[r.pr.stage])}</strong><small>Next: ${e(R.nextActor(r,board.members))} · ${r.pr.threads===null?'Threads unknown':tally(r.pr.threads,'open thread')}</small></button>`).join('')}</div>`:empty('prs','No open linked PRs','Add a PR observation to any request.')}</section>`;
  }
  function matchesFilter(r,now) {
    switch(filter) {
      case 'all': return true; case 'open': return R.active(r); case 'watch': return R.watch(r,now); case 'near': return R.near(r,now);
      case 'later': return r.state==='ours'&&r.due!==null&&!R.near(r,now);
      case 'undated': return r.state==='ours'&&r.due===null;
      default: return r.state===filter;
    }
  }
  const searchHit = r => !query.trim() || [r.title,r.ref,r.pr?.ref,r.source,r.category,who(r.owner),r.waitingOn,r.note].filter(Boolean).join(' ').toLowerCase().includes(query.trim().toLowerCase());
  function recordsView(now,isPr=false) {
    const all=scoped(), rows=R.ordered(all.filter(r=>(isPr ? r.pr&&(prFilter==='all'||(prFilter==='open'?R.active(r):!R.active(r))) : matchesFilter(r,now)&&(!source||r.source===source))&&searchHit(r)));
    return header(isPr?'REVIEW TRACKER / 03':'INTAKE / 02',isPr?'Pull requests':'Request queue',isPr?'Manually recorded PR signals, the next response and unresolved review threads.':'One queue across sources. Response and check-in targets are set per request.')+
      `<section class="panel ledger"><div class="tools"><label class="search">${ico('search',16)}<input id="query" type="search" aria-label="Search ${isPr?'pull requests':'requests'}" placeholder="Search ${isPr?'pull requests':'requests'}…" value="${e(query)}"></label><label class="select-box"><select id="${isPr?'pr-filter':'filter'}" aria-label="${isPr?'Request completion':'Queue filter'}">${opts(isPr?[['open','Open requests'],['done','Resolved requests'],['all','All requests']]:Object.entries({...filters,later:'Later team work'}),isPr?prFilter:filter)}</select>${ico('down',12)}</label>${isPr?'':`<label class="select-box"><select id="source-filter" aria-label="Source filter">${opts([['','All sources'],...R.sources.map(s=>[s,s])],source)}</select>${ico('down',12)}</label>`}<span class="tools-count">${tally(rows.length,isPr?'PR':'request')}</span></div>
      ${rows.length?`<div class="list-table ${isPr?'pr-table':''}" role="table" aria-label="${isPr?'PR observations':'Requests'}"><div class="table-head" role="row">${(isPr?['Pull request / request','Reported stage','Next actor','Unresolved']:['Request / source','Next response','Owner','Response target']).map(x=>`<span role="columnheader">${x}</span>`).join('')}</div>
      ${rows.map(r=>isPr?`<div class="list-row" role="row"><div class="entity" role="cell">${sourceMark('GitHub')}<div class="subject"><button data-act="detail" data-id="${r.id}">${e(r.pr.ref)}</button><small>${e(r.title)}</small></div></div><div role="cell" data-label="Stage">${stageTag(r.pr)}</div><div role="cell" data-label="Next">${e(R.nextActor(r,board.members))}<small class="row-sub">${e(R.states[r.state])}</small></div><div role="cell" data-label="Threads">${threadCount(r.pr)}</div></div>`:
      `<div class="list-row" role="row"><div class="entity" role="cell">${sourceMark(r.source)}<div class="subject"><button data-act="detail" data-id="${r.id}">${e(r.title)}</button><small>${e(r.source)} · ${e(r.ref || r.category)}</small></div></div><div role="cell" data-label="Response">${stateTag(r)}${['theirs','incoming'].includes(r.state)?`<small class="row-sub">${r.effort===null?'Effort unknown':hrs(R.work(r))+' potential'}</small>`:''}</div><div class="owner-cell" role="cell" data-label="Owner">${av(r.owner,true)}<span>${e(who(r.owner))}</span></div><div role="cell" data-label="Target">${clockPill(r,now)}</div></div>`).join('')}</div>`:empty(isPr?'prs':'inbox',isPr?'No matching pull requests':'No matching requests',!all.length?'Capture a request to start this view.':'Try a different filter, search term or person.',button('new','New request','plus','btn secondary'))}
      <div class="panel-foot"><span>${isPr?'Unknown means not observed, never zero.':'Targets are wall-clock deadlines, not business hours.'}</span><span>${isPr?'No live GitHub sync':'Earliest target first'}</span></div></section>`;
  }
  function dispatchView(now) {
    const sug=fits(now);
    return header('WORK ROUTING / 04','Dispatch desk','Only moves with a concrete planning gain appear here. Nothing changes until you confirm.')+
      `<div class="dispatch-grid"><section class="panel">${panelHead('CURRENT ALTERNATIVES',`${tally(sug.length,'eligible handoff')}`)}${sug.length?sug.map(s=>handoffCard(s)).join(''):empty('dispatch','No eligible handoffs','No move currently passes the skill, budget, deadline and coordination checks.')}</section>
      <section class="panel rule-panel">${panelHead('DECISION RULE','What earns a suggestion')}<ol class="rules"><li><b>Start with overload</b><span>Only transferable team work due within 24h, owned by someone above their planned focus budget.</span></li><li><b>Find a real fit</b><span>The recipient needs a matching skill and room for the work plus 30m of coordination. The deadline must leave that much time.</span></li><li><b>Protect the forecast</b><span>Both people need budgets, sized near-term work and no unscheduled team work. Relief must exceed 30m.</span></li></ol><p class="panel-note">Each option is independent. A confirmation recalculates all proposals. This is a planning aid, not a staffing policy.</p></section></div>`;
  }
  function settingsView() {
    const other=kind==='sample'?'team':'sample';
    return header('CONFIGURATION / 05','Workspace settings','Choose a dataset and maintain the planning assumptions behind this board.',false)+
      `<div class="settings-grid"><section class="panel">${panelHead('DATASET','Workspace data')}<div class="settings-body"><span class="dataset ${kind}">${ico(kind==='sample'?'flask':'layers',14)}${kind==='sample'?'Sample data':'Team data'}</span><h3>${kind==='sample'?'You’re exploring a sample.':'You’re in the team workspace.'}</h3><p>${kind==='sample'?'Names, references, deadlines and estimates are fictional. Sample edits stay here. The separate team workspace starts empty.':'Requests here are manually maintained. Switching to the sample does not delete or mix either dataset.'}</p>${button('switch',other==='team'?'Open team workspace':'Open sample workspace','arrow','btn primary',`data-kind="${other}"`)}</div></section>
      <section class="panel">${panelHead('PERSISTENCE','Where changes go')}<div class="settings-body"><span class="device-icon">${ico(shared?'server':'local',22)}</span><h3>${shared?'Shared on this server':'Only in this browser'}</h3><p>${shared?'All five people can use the same server. Other open boards refresh every 5s; stale edits are rejected, not silently overwritten.':'This standalone page saves to browser storage. For team-wide handoffs, run the bundled Node server and open the same board there. Local edits are not uploaded or copied automatically.'}</p><small>No Slack, Jira, GitHub or AI service is connected.</small></div></section></div>
      <section class="panel strip">${panelHead('PLANNING INPUTS','Team roster')}<p class="roster-intro">Set each person’s focus budget for a rolling 24-hour window and the disciplines they can receive. Blank is unknown; zero means unavailable.</p><div class="roster">${board.members.map(m=>`<div class="roster-row">${av(m.id)}<div class="roster-name"><b>${e(m.name)}</b><small>${e(m.role)}</small></div><span class="roster-skills">${e(m.skills.join(' · ') || 'No receiving skills set')}</span><span class="budget">${m.capacity===null?'No budget':hrs(m.capacity)+' budget'}</span>${button('member','Edit','edit','btn small',`data-id="${m.id}" aria-label="Edit ${e(m.name)}"`)}</div>`).join('')}</div></section>`;
  }
  function focusKey(el) {
    if (!el || el===document.body || el===main || dialog.contains(el)) return null;
    if (el.id) return {id:el.id};
    if (el.dataset?.act) return {data:{...el.dataset},region:rail.contains(el)?'rail':top.contains(el)?'top':'main'};
    return null;
  }
  function restore(key) {
    if (!key || dialog.open) return;
    const root=key.region==='rail'?rail:key.region==='top'?top:main;
    const el=key.id?$(key.id):[...root.querySelectorAll('[data-act]')].find(n=>Object.entries(key.data).every(([k,v])=>n.dataset[k]===v));
    if (el) el.focus({preventScroll:true});
  }
  function render(preserve=true) {
    if (!board) return;
    const el=document.activeElement, key=preserve?focusKey(el):null, caret=el?.id==='query'?[el.selectionStart,el.selectionEnd]:null, now=Date.now();
    rail.innerHTML=railHtml(now); top.innerHTML=topHtml(now);
    main.innerHTML=page==='overview'?dashboard(now):page==='requests'?recordsView(now):page==='prs'?recordsView(now,true):page==='dispatch'?dispatchView(now):settingsView();
    document.title=`${pages[page]} · Relay`;
    restore(key); if(caret&&document.activeElement?.id==='query') $('query').setSelectionRange(...caret);
  }
  function setMenu(value) {
    menu=value; document.body.classList.toggle('menu-open',menu); $('veil').hidden=!menu;
    document.querySelector('.mobile-toggle')?.setAttribute('aria-expanded',String(menu));
    if(menu) rail.querySelector('button')?.focus(); else if(matchMedia('(max-width: 930px)').matches) document.querySelector('.mobile-toggle')?.focus({preventScroll:true});
  }
  function route(scroll=true) {
    const [name,qs='']=location.hash.slice(1).split('?'), p=new URLSearchParams(qs), prev=page;
    page=Object.hasOwn(pages,name)?name:'overview';
    person=/^p[1-5]$/.test(p.get('person')||'')?p.get('person'):'';
    filter=Object.hasOwn(filters,p.get('filter'))||p.get('filter')==='later'?p.get('filter'):'open';
    source=R.sources.includes(p.get('source'))?p.get('source'):'';
    prFilter=['open','all','done'].includes(p.get('pr'))?p.get('pr'):'open';
    if(prev!==page) query='';
    if(menu) setMenu(false);
    if(dialog.open) closeDialog();
    render(!scroll);
    if(scroll) { window.scrollTo(0,0); main.focus({preventScroll:true}); }
  }
  function go(dest,extra={}) {
    const p=new URLSearchParams(), id=extra.person??person;
    if(id) p.set('person',id);
    if(dest==='requests') {
      if(extra.filter&&extra.filter!=='open') p.set('filter',extra.filter);
      if(extra.source) p.set('source',extra.source);
    }
    if(dest==='prs'&&extra.pr&&extra.pr!=='open') p.set('pr',extra.pr);
    const h='#'+dest+(p.size?'?'+p:'');
    if(location.hash===h) route(); else location.hash=h;
  }
  function setWarning(text) {
    warning=text; const w=$('storage-warning'); w.textContent=text; w.hidden=!text;
  }
  function toast(text) {
    const t=$('toast'); clearTimeout(noticeTimer); t.textContent=text; t.classList.add('visible');
    noticeTimer=setTimeout(()=>t.classList.remove('visible'),3800);
  }
  function failure(text) {
    const box=dialog.open?$('form-error'):null;
    if(box) { box.textContent=text; box.hidden=false; box.focus(); }
    else setWarning(text);
  }
  const errText = err => err instanceof Error ? err.message : 'Unexpected workspace error.';
  function verify(env,k) {
    if(!env || !Number.isSafeInteger(env.revision) || env.revision<1) throw Error('Invalid saved revision. The existing data was not replaced.');
    R.check(env.board,k); return env;
  }
  async function api(k,method='GET',body) {
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),10000);
    try {
      const res=await fetch(`/api/boards/${k}`,{method,signal:controller.signal,cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
      const result=await res.json();
      if(!res.ok) { const ex=Error(result.error || `Server returned ${res.status}.`); ex.status=res.status; throw ex; }
      return verify(result,k);
    } finally { clearTimeout(timer); }
  }
  function localRead(k,create=false) {
    const raw=localStorage.getItem(prefix+k);
    if(raw!==null) return verify(JSON.parse(raw),k);
    if(!create) throw Error('This browser copy is missing. Reload to initialize a new workspace.');
    const env=verify({revision:1,board:R.seed(k)},k);
    localStorage.setItem(prefix+k,JSON.stringify(env));
    return env;
  }
  const lock=(k,fn)=>location.protocol!=='file:'&&navigator.locks?.request?navigator.locks.request(prefix+k,fn):fn();
  function install(env) { rev=env.revision; board=env.board; }
  async function load(k) {
    const g=++generation; kind=k; board=null; rev=0; if(dialog.open) closeDialog(); if(menu) setMenu(false);
    setWarning(''); rail.innerHTML=''; top.innerHTML=''; main.innerHTML='<div class="loading">Opening Relay workspace…</div>';
    try {
      const env=shared?await api(k):await lock(k,()=>localRead(k,true));
      if(g!==generation) return;
      install(env);
      try { localStorage.setItem(pref,k); } catch { setWarning('Workspace choice cannot be remembered by this browser.'); }
      route(false);
    } catch(err) {
      if(g!==generation) return;
      main.innerHTML=`<section class="panel start-error">${panelHead('RELAY / STORAGE','Workspace unavailable')}<div class="settings-body"><p>${e(errText(err))}</p><p>${shared?'Check the server or secure tunnel. There is no local fallback for shared edits.':'Browser storage must be available to save this page. Try a normal browser window or the bundled shared server. Existing data was not replaced.'}</p>${button('retry','Retry','reset','btn primary')}</div></section>`;
    }
  }
  async function refresh() {
    if(!board||busy||polling) return;
    const k=kind,g=generation; polling=true;
    try {
      const env=shared?await api(k):localRead(k);
      if(g!==generation||busy) return;
      if(env.revision<rev) throw Error('The saved revision went backwards. Reload before editing.');
      if(env.revision>rev) {
        install(env); render(); if(modal?.type==='detail') detail(modal.id);
      }
      if(warning) setWarning('');
    } catch(err) {
      if(g===generation) setWarning(`${shared?'Shared refresh failed':'Browser storage unavailable'}: ${errText(err)} Showing the last loaded data.`);
    } finally { polling=false; }
  }
  async function commit(expected,change,success) {
    if(busy) return false;
    busy=true; const k=kind; if($('form-error')) $('form-error').hidden=true;
    dialog.setAttribute('aria-busy','true');
    const changed='The board changed while this view was open. Nothing was saved. Close it and reopen the latest version before retrying.';
    try {
      if(expected!==rev) throw Error(changed);
      const next=JSON.parse(JSON.stringify(board)); change(next,Date.now()); R.check(next,k);
      let env;
      if(shared) env=await api(k,'PUT',{baseRevision:expected,board:next});
      else env=await lock(k,()=>{
        const latest=localRead(k);
        if(latest.revision!==expected) { install(latest); render(); throw Error(changed); }
        const value={revision:expected+1,board:next};
        localStorage.setItem(prefix+k,JSON.stringify(value)); return value;
      });
      install(env); setWarning(''); closeDialog(); render(); toast(success); return true;
    } catch(err) {
      if(err.status===409) {
        try { const latest=await api(k); install(latest); render(); }
        catch(readError) { setWarning(`Could not load the latest shared state: ${errText(readError)}`); }
        failure(changed);
      } else failure(`Save not confirmed: ${errText(err)}`);
      return false;
    } finally { busy=false; dialog.removeAttribute('aria-busy'); }
  }
  function closeDialog() {
    if(dialog.open) dialog.close();
    modal=null; restore(returnFocus); returnFocus=null;
  }
  function show(type,title,kicker,content,meta={}) {
    if(!dialog.open) returnFocus=focusKey(document.activeElement);
    modal={type,rev,...meta};
    dialog.className=type==='edit'?'wide-dialog':'';
    dialog.innerHTML=`<div class="dialog-head"><div><div class="label">${e(kicker)}</div><h2 id="dialog-title" tabindex="-1">${e(title)}</h2></div><button class="icon-btn" type="button" aria-label="Close dialog" data-act="close">${ico('close')}</button></div><div class="dialog-scroll"><div class="form-error" id="form-error" role="alert" tabindex="-1" hidden></div>${content}</div>`;
    if(!dialog.open) dialog.showModal();
    $('dialog-title').focus({preventScroll:true}); dialog.querySelector('.dialog-scroll').scrollTop=0;
  }
  const externalLink=(url,label)=>url&&R.linkOk(url)?`<a class="text-btn" href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(label)} ${ico('external',13)}</a>`:'';
  function detail(id) {
    const r=board.items.find(x=>x.id===id); if(!r) return;
    const now=Date.now(), p=r.pr;
    show('detail',r.title,`REQUEST DETAIL / ${r.category}`,`<div class="detail-body"><div class="detail-tags">${stateTag(r)}${clockPill(r,now)}</div>
      <div class="facts"><div><small>Owner</small><b class="person-inline">${av(r.owner,true)}${e(who(r.owner))}</b></div><div><small>Next actor</small><b>${e(R.nextActor(r,board.members))}</b></div><div><small>Response / check-in target</small><b>${r.due===null?'Not set':e(fullDate(r.due))}</b></div><div><small>Estimated team effort</small><b>${r.effort===null?'Unknown':hrs(r.effort)}${r.handoff?' + 30m handoff':''}</b></div></div>
      <div class="detail-source">${sourceMark(r.source)}<div><small>${e(r.source)} reference</small><strong>${e(r.ref||'No reference recorded')}</strong></div>${externalLink(r.url,'Open source')}</div>
      ${r.note?`<div class="note"><div class="label">WORKING NOTE</div><p>${e(r.note)}</p></div>`:''}
      ${p?`<div class="pr-detail"><div class="label">${ico('prs',14)} PR OBSERVATION · MANUAL</div><h3>${e(p.ref)}</h3><div class="detail-tags">${stageTag(p)}<span>Unresolved: ${threadCount(p)}</span></div><p>Next: ${e(R.nextActor(r,board.members))} · Recorded ${e(shortDate(p.observed))}</p>${externalLink(p.url,'Open pull request')}</div>`:''}
      <details class="activity"><summary>Recent activity <span>${r.log.length}</span></summary>${r.log.slice().reverse().map(v=>`<div><time>${e(shortDate(v.at))}</time><span>${e(v.text)}</span></div>`).join('')}</details>
      </div><div class="dialog-foot">${button('resolve',r.state==='done'?'Reopen for team':'Mark resolved',r.state==='done'?'reset':'check','btn secondary',`data-id="${id}"`)}${button('edit','Edit request','edit','btn primary',`data-id="${id}"`)}</div>`,{id});
  }
  function localTime(t) {
    if(t===null) return '';
    const d=new Date(t), pad=x=>String(x).padStart(2,'0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  const input=(name,value='',attr='')=>`<input name="${name}" value="${e(value)}" ${attr}>`;
  const sel=(name,entries,value)=>`<select name="${name}">${opts(entries,value)}</select>`;
  const field=(label,control,wide=false,help='')=>`<label class="field${wide?' full':''}"><span>${e(label)}</span>${control}${help?`<small>${e(help)}</small>`:''}</label>`;
  const check=(name,title,sub,yes=false)=>`<label class="check-line"><input type="checkbox" name="${name}"${yes?' checked':''}><span><b>${e(title)}</b>${sub?`<small>${e(sub)}</small>`:''}</span></label>`;
  const urlInput=(name,value)=>input(name,value,'type="url" maxlength="2048" placeholder="https://…"');
  function edit(id='') {
    const prior=id&&board.items.find(r=>r.id===id); if(id&&!prior) return;
    const r=prior||{...R.record('',Date.now()),owner:person}, p=r.pr;
    show('edit',id?'Edit request':'New request',kind==='sample'?'SAMPLE DATA / MANUAL ENTRY':'TEAM DATA / MANUAL ENTRY',`<form id="request-form"><div class="form-body"><div class="form-grid">
      ${field('Request title',input('title',r.title,'required maxlength="140" placeholder="What needs a response?"'),true)}
      ${field('Owner',sel('owner',[['','Unassigned'],...board.members.map(m=>[m.id,m.name])],r.owner))}${field('Discipline',sel('category',R.categories.map(s=>[s,s]),r.category))}
      ${field('Source',sel('source',R.sources.map(s=>[s,s]),r.source))}${field('Source reference',input('ref',r.ref,'maxlength="160" placeholder="SEC-142 or #sec-oncall"'))}
      ${field('Source link',urlInput('url',r.url),true)}
      </div><h3 class="form-section">Response & planning</h3><div class="form-grid">
      ${field('Next response',sel('state',Object.entries(R.states),r.state))}${field('Response / check-in target',input('due',localTime(r.due),'type="datetime-local"'),false,'Local time. Blank means no target.')}
      <div class="full" id="counterpart-field"${r.state==='theirs'?'':' hidden'}>${field('Waiting on whom?',input('waitingOn',r.waitingOn,'maxlength="100" placeholder="Person or team"'))}</div>
      ${field('Estimated team effort (hours)',input('effort',r.effort??'','type="number" min=".25" step=".25" max="500" placeholder="Unknown"'),false,'For waiting / incoming work, enter potential follow-on effort.')}
      ${check('transferable','Transferable','Enough context is available for someone else to take this work.',r.transferable)}
      ${field('Working note',`<textarea name="note" rows="2" maxlength="2000" placeholder="Next action, context or handoff details">${e(r.note)}</textarea>`,true)}
      </div><div class="pr-form">${check('hasPr','Track a pull request','Manually record signals; nothing is fetched from GitHub.',!!p)}
      <div id="pr-fields" class="form-grid"${p?'':' hidden'}>${field('PR reference',input('prRef',p?.ref,'maxlength="160" placeholder="team/repo#123"'))}${field('Reported stage',sel('stage',Object.entries(R.stages),p?.stage||'unknown'))}
      ${field('PR link',urlInput('prUrl',p?.url||''))}${field('Unresolved review threads',input('threads',p?.threads??'','type="number" min="0" max="10000" step="1" placeholder="Unknown"'),false,'Blank is unknown. Enter 0 only if observed.')}
      ${p?check('rechecked','Rechecked now','Refresh the observation time even if signals are unchanged.'):''}</div></div>
      </div><div class="dialog-foot">${button('close','Cancel','','btn secondary')}<button class="btn primary" type="submit">${ico('check',16)} ${id?'Save changes':'Create request'}</button></div></form>`,{id});
    togglePrFields();
  }
  function togglePrFields() {
    const f=$('request-form'); if(!f) return;
    const on=f.elements.hasPr.checked; $('pr-fields').hidden=!on;
    for (const el of $('pr-fields').querySelectorAll('input,select')) el.disabled=!on;
    f.elements.prRef.required=on;
  }
  function editMember(id) {
    const m=member(id);
    show('member',`Edit ${m.name}`,'TEAM ROSTER / PLANNING INPUT',`<form id="member-form"><div class="form-body"><div class="form-grid">
      ${field('Display name',input('name',m.name,'required maxlength="50"'),true)}
      ${field('Focus budget (hours / next 24h)',input('capacity',m.capacity??'','type="number" step=".25" min="0" max="24" placeholder="Not set"'),true,'A planning allowance, not a utilization or performance target.')}
      </div><fieldset class="skills"><legend>Can receive work in</legend>${R.categories.map(s=>`<label><input type="checkbox" name="skill" value="${e(s)}"${m.skills.includes(s)?' checked':''}>${e(s)}</label>`).join('')}</fieldset></div>
      <div class="dialog-foot">${button('close','Cancel','','btn secondary')}<button class="btn primary">Save teammate</button></div></form>`,{id});
  }
  function explain() {
    show('explain','How to read team load','PLANNING MODEL / NEXT 24H',`<div class="detail-body prose"><p><b>Near-term effort</b> sums known remaining team effort on “Team to act” requests due in the next 24 hours, including overdue work. A confirmed transfer adds 30 minutes to that item. Unknown effort is reported separately.</p><p><b>Focus budget</b> is what each person plans to make available in a rolling 24-hour window. An amber bar means known effort exceeds that budget. This is not a measure of output or performance.</p><p><b>Waiting, incoming, unscheduled and later work</b> are shown separately in the outlook. Unassigned work appears in team totals but not in any person’s bar.</p><p><b>SLA watch</b> flags an open request when its owner-set response or check-in target is late or within four hours. Elapsed wall time is used; there is no business-hours or organizational SLA policy built in.</p></div><div class="dialog-foot">${button('close','Got it','check','btn primary')}</div>`);
  }
  function handoff(id,toId) {
    const s=R.suggestions(board,Date.now()).find(x=>x.r.id===id&&x.to.id===toId);
    if(!s) { render(); toast('This move no longer qualifies.'); return; }
    show('handoff','Confirm this handoff','DISPATCH / HUMAN DECISION',`<div class="detail-body"><span class="positive-tag">${ico('dispatch',14)} ${hrs(s.relief)} less overload</span><h3 class="transfer-title">${e(s.r.title)}</h3><div class="people-route">${av(s.from.id,true)} ${e(s.from.name)} ${ico('arrow',16)} ${av(s.to.id,true)} ${e(s.to.name)}</div>
      <div class="compare"><div><small>${e(short(s.from))} · releasing</small><b>${hrs(s.fromBefore)} → ${hrs(s.fromAfter)}</b><span>of ${hrs(s.from.capacity)} planned</span></div><div><small>${e(short(s.to))} · receiving</small><b>${hrs(s.toBefore)} → ${hrs(s.toAfter)}</b><span>of ${hrs(s.to.capacity)} planned</span></div></div>
      <p class="muted">${e(short(s.to))} covers ${e(s.r.category)}. Their projected total includes ${hrs(s.r.effort)} of work and 30m for coordination. The response target stays unchanged.</p><p class="info-note">${ico(shared?'server':'local',16)} ${shared?'Changes ownership on this shared board.':'Changes ownership only in this browser copy.'} No source system is updated.</p></div><div class="dialog-foot">${button('close','Keep assignment','','btn secondary')}${button('confirm','Confirm handoff','check','btn primary')}</div>`,{id,toId});
  }
  async function saveRequest(f) {
    const v=new FormData(f), val=k=>String(v.get(k)??'').trim(), num=k=>val(k)===''?null:Number(val(k)), {id,rev:expected}=modal;
    await commit(expected,(b,now)=>{
      const existing=id?b.items.find(r=>r.id===id):null;
      if(id&&!existing) throw Error('This request no longer exists.');
      const newId=()=>`r-${Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('')}`;
      const r=existing||R.record(newId(),now), oldState=r.state, oldOwner=r.owner, oldPr=r.pr;
      const due=val('due')===localTime(r.due)?r.due:val('due')?new Date(val('due')).getTime():null;
      const s=val('state');
      Object.assign(r,{title:val('title'),owner:val('owner'),category:val('category'),source:val('source'),ref:val('ref'),url:val('url'),state:s,waitingOn:s==='theirs'?val('waitingOn'):'',due,effort:num('effort'),transferable:v.has('transferable'),note:val('note'),resolved:s==='done'?(r.resolved??now):null});
      if(oldOwner!==r.owner) r.handoff=null;
      if(v.has('hasPr')) {
        const signals={ref:val('prRef'),url:val('prUrl'),stage:val('stage'),threads:num('threads')};
        r.pr={...signals,observed:oldPr&&!v.has('rechecked')&&Object.entries(signals).every(([k,x])=>x===oldPr[k])?oldPr.observed:now};
      } else r.pr=null;
      const changes=[];
      if(existing&&r.owner!==oldOwner) changes.push(`${who(oldOwner)} → ${who(r.owner)}`);
      if(existing&&r.state!==oldState) changes.push(`${R.states[oldState]} → ${R.states[r.state]}`);
      if(r.pr&&oldPr?.observed!==r.pr.observed) changes.push('PR observation recorded');
      R.event(r,(id?'Request updated':'Request captured')+(changes.length?`: ${changes.join('; ')}`:'.'),now);
      if(!existing) b.items.push(r);
    },id?'Request updated.':'Request captured.');
  }
  document.addEventListener('submit',async ev=>{
    const f=ev.target;
    if(f.id!=='request-form'&&f.id!=='member-form') return;
    ev.preventDefault(); if(busy||!modal) return;
    if(f.id==='request-form') await saveRequest(f);
    else {
      const v=new FormData(f), {id,rev:expected}=modal;
      await commit(expected,b=>{
        const m=b.members.find(x=>x.id===id); m.name=String(v.get('name')).trim();
        m.capacity=v.get('capacity')===''?null:Number(v.get('capacity')); m.skills=v.getAll('skill');
      },'Teammate updated. Forecasts recalculated.');
    }
  });
  document.addEventListener('click',async ev=>{
    if(ev.target.closest('.skip')) { ev.preventDefault(); main.focus(); return; }
    if(ev.target===$('veil')) { setMenu(false); return; }
    const btn=ev.target.closest('[data-act]'); if(!btn||busy) return;
    const d=btn.dataset;
    switch(d.act) {
      case 'retry': await load(kind); break;
      case 'menu': setMenu(!menu); break;
      case 'nav': query=''; go(d.page,{person:d.person??person,filter:d.filter}); break;
      case 'person': go('overview',{person:d.person}); break;
      case 'new': edit(); break; case 'detail': detail(d.id); break; case 'edit': edit(d.id); break;
      case 'close': closeDialog(); break; case 'explain': explain(); break;
      case 'member': editMember(d.id); break; case 'handoff': handoff(d.id,d.to); break;
      case 'switch': query=''; await load(d.kind); break;
      case 'confirm': {
        if(modal?.type!=='handoff') return;
        const {id,toId,rev:expected}=modal; await commit(expected,(b,now)=>R.transfer(b,id,toId,now),'Handoff confirmed. Ownership and load updated.'); break;
      }
      case 'resolve': {
        if(modal?.type!=='detail') return;
        const id=d.id, done=board.items.find(r=>r.id===id)?.state==='done';
        await commit(modal.rev,(b,now)=>{
          const r=b.items.find(x=>x.id===id); r.state=done?'ours':'done'; r.resolved=done?null:now; r.waitingOn='';
          R.event(r,done?'Reopened for a team response.':'Marked resolved.',now);
        },done?'Request reopened for the team.':'Request resolved.'); break;
      }
    }
  });
  document.addEventListener('change',ev=>{
    const el=ev.target;
    if(el.id==='scope') go(page,{person:el.value,filter,source,pr:prFilter});
    if(el.id==='filter') go('requests',{filter:el.value,source});
    if(el.id==='source-filter') go('requests',{source:el.value,filter});
    if(el.id==='pr-filter') go('prs',{pr:el.value});
    if(el.name==='hasPr') togglePrFields();
    if(el.name==='state'&&$('counterpart-field')) $('counterpart-field').hidden=el.value!=='theirs';
  });
  document.addEventListener('input',ev=>{ if(ev.target.id==='query') { query=ev.target.value; render(); } });
  dialog.addEventListener('cancel',ev=>{ ev.preventDefault(); if(!busy) closeDialog(); });
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'&&menu) setMenu(false);
    if(menu&&ev.key==='Tab') {
      const controls=[...rail.querySelectorAll('button')];
      if(ev.shiftKey&&document.activeElement===controls[0]) { ev.preventDefault(); controls.at(-1)?.focus(); }
      if(!ev.shiftKey&&document.activeElement===controls.at(-1)) { ev.preventDefault(); controls[0]?.focus(); }
    }
  });
  addEventListener('hashchange',()=>route());
  addEventListener('storage',ev=>{ if(!shared&&(!ev.key||ev.key===prefix+kind)) void refresh(); });
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) { void refresh(); tick(); } });
  matchMedia('(max-width: 930px)').addEventListener('change',m=>{ if(!m.matches&&menu) setMenu(false); });
  function tick() {
    if(!board||busy||document.hidden) return;
    if(!dialog.open&&document.activeElement?.tagName!=='SELECT') render();
    const now=Date.now();
    for(const node of document.querySelectorAll('[data-clock]')) {
      const r=board.items.find(x=>x.id===node.dataset.clock); if(!r) continue;
      const c=deadline(r,now); node.className=`chip clock-${c.state}`; node.lastElementChild.textContent=c.text;
    }
  }
  setInterval(tick,15000);
  if(shared) setInterval(()=>{ if(!document.hidden) void refresh(); },5000);
  let initial='sample';
  try { if(localStorage.getItem(pref)==='team') initial='team'; } catch { /* Shared boards do not require browser storage. */ }
  void load(initial);
})();
