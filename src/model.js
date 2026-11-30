// This module is also inlined into the standalone page by build.cjs.
const Relay = (() => {
  const HOUR = 3600000, WINDOW = 24 * HOUR, WATCH = 4 * HOUR, COST = 0.5;
  const sources = ['Slack', 'Jira', 'GitHub', 'Other'];
  const categories = ['SecOps', 'InfraSec', 'DevSecOps', 'Tooling', 'Code review'];
  const states = {ours: 'Team to act', theirs: 'Waiting on others', incoming: 'Incoming', done: 'Resolved'};
  const stages = {unknown: 'Unknown', draft: 'Draft', review: 'Ready for review', reviewing: 'In review', changes: 'Changes requested', merge: 'Ready to merge', merged: 'Merged', closed: 'Closed'};
  const roles = ['Engineer', 'Engineer', 'Engineer', 'Engineer', 'Manager'];
  function record(id, now) {
    return {id, title: '', owner: '', source: 'Slack', ref: '', url: '', category: 'SecOps', state: 'ours', waitingOn: '', due: null, effort: null, transferable: false, note: '', pr: null, handoff: null, created: now, updated: now, resolved: null, log: []};
  }
  function seed(kind, now = Date.now()) {
    const names = ['Mara Chen', 'Theo Brooks', 'Inez Costa', 'Sam Reed', 'Nia Bell'];
    const skills = [['SecOps', 'InfraSec', 'Code review'], ['InfraSec', 'Code review'], ['SecOps', 'DevSecOps'], ['Tooling', 'DevSecOps', 'Code review'], []];
    const members = roles.map((role, i) => ({id: `p${i+1}`, role, name: kind === 'sample' ? names[i] : i === 4 ? 'Team manager' : `Engineer ${i+1}`, capacity: kind === 'sample' ? [6, 5, 5, 5, 2][i] : null, skills: kind === 'sample' ? skills[i] : []}));
    const board = {schema: 1, kind, members, items: []};
    if (kind !== 'sample') return board;
    function add(id, title, owner, category, source, ref, state, offset, effort, options = {}) {
      const created = now - (20 + board.items.length * 3) * HOUR;
      const r = {...record(id, created), title, owner, category, source, ref, state, due: offset == null ? null : now + offset * HOUR, effort, ...options};
      if (r.state === 'done') r.resolved = now - 2 * HOUR;
      r.updated = r.resolved || now - (18 + board.items.length * 7) * 60000;
      r.log = [{at: created, text: 'Example request captured.'}, {at: r.updated, text: 'Example status recorded.'}];
      board.items.push(r);
    }
    const pr = (ref, stage, threads) => ({ref, url: '', stage, threads, observed: now - 45 * 60000});
    add('r101', 'Triage the partner SSO alert', 'p1', 'SecOps', 'Slack', '#sec-oncall', 'ours', -0.75, 2.5, {note: 'Identity Support needs a triage decision before they update the partner.'});
    add('r102', 'Review identity boundary changes', 'p1', 'Code review', 'GitHub', 'identity/service#284', 'ours', 3, 1.5, {pr: pr('identity/service#284', 'changes', 3), note: 'Platform asked us to respond to three open review threads.'});
    add('r103', 'Validate the egress allowlist', 'p1', 'InfraSec', 'Jira', 'NET-418', 'ours', 11, 3, {transferable: true, note: 'The proposed list, test evidence, and acceptance criteria are in the ticket. An InfraSec reviewer can take this over.'});
    add('r104', 'Review the runner trust policy', 'p1', 'DevSecOps', 'Jira', 'BUILD-73', 'ours', 19, 2.5, {note: 'Confirm the proposed owner boundaries with Developer Experience.'});
    add('r105', 'Approve the gateway policy rollout', 'p2', 'InfraSec', 'GitHub', 'edge/policy#91', 'ours', 1.5, 1, {pr: pr('edge/policy#91', 'merge', 0), note: 'The author recorded this as ready to merge after the final review.'});
    add('r106', 'Confirm the edge rollout window', 'p2', 'InfraSec', 'Slack', '#edge-platform', 'theirs', 22, 2, {waitingOn: 'Edge Platform', note: 'Check back for their rollout date; the estimate is our follow-on work.'});
    add('r107', 'Scope the billing webhook review', 'p3', 'SecOps', 'Slack', '#payments-eng', 'theirs', 5, 3, {waitingOn: 'Payments engineering', note: 'Waiting for an updated data-flow diagram before review.'});
    add('r108', 'Assess the access exception', 'p3', 'SecOps', 'Jira', 'IAM-226', 'ours', 8, 2);
    add('r109', 'Plan a rotation rehearsal', 'p3', 'DevSecOps', 'Jira', 'SEC-142', 'incoming', 72, 8, {note: 'Tentative request for the next release. Scope is not committed.'});
    add('r110', 'Address scanner review threads', 'p4', 'Tooling', 'GitHub', 'secops/scanner#118', 'ours', 7, 3, {pr: pr('secops/scanner#118', 'changes', 4)});
    add('r111', 'Release the token inventory exporter', 'p4', 'Tooling', 'GitHub', 'secops/inventory#52', 'theirs', 27, 1.5, {waitingOn: 'Observability reviewer', pr: pr('secops/inventory#52', 'review', null)});
    add('r112', 'Automate exception expiry checks', 'p4', 'Tooling', 'Jira', 'SEC-156', 'ours', null, null, {note: 'No estimate or response target has been agreed yet.'});
    add('r113', 'Update the image-signing hook', 'p4', 'DevSecOps', 'Slack', '#build-systems', 'incoming', null, 6);
    add('r114', 'Confirm the vendor assessment scope', 'p5', 'SecOps', 'Other', 'Vendor intake', 'theirs', 28, null, {waitingOn: 'Procurement'});
    add('r115', 'Publish the on-call coverage note', 'p5', 'SecOps', 'Slack', '#security-team', 'ours', 36, 1);
    add('r116', 'Review service account ownership', '', 'InfraSec', 'Jira', 'IAM-241', 'incoming', 54, 4);
    add('r117', 'Document the access review cadence', 'p2', 'InfraSec', 'GitHub', 'infra/runbooks#67', 'done', -1, 1, {pr: pr('infra/runbooks#67', 'merged', 0)});
    return board;
  }
  const active = r => r.state !== 'done';
  const near = (r, now) => r.state === 'ours' && r.due !== null && r.due <= now + WINDOW;
  function clock(r, now) {
    if (r.state === 'done') return r.due === null ? 'closed' : r.resolved > r.due ? 'closed-late' : 'met';
    if (r.due === null) return 'none';
    return r.due < now ? 'late' : r.due <= now + WATCH ? 'soon' : 'ontrack';
  }
  const watch = (r, now) => ['late', 'soon'].includes(clock(r, now));
  const work = r => r.effort === null ? null : r.effort + (r.handoff ? COST : 0);
  function total(rows) {
    return {count: rows.length, hours: rows.reduce((v,r) => v + (work(r) ?? 0), 0), unknown: rows.filter(r => work(r) === null).length};
  }
  function forecast(rows, now) {
    return {
      near: total(rows.filter(r => near(r, now))),
      later: total(rows.filter(r => r.state === 'ours' && r.due !== null && !near(r, now))),
      unscheduled: total(rows.filter(r => r.state === 'ours' && r.due === null)),
      blocked: total(rows.filter(r => r.state === 'theirs')),
      incoming: total(rows.filter(r => r.state === 'incoming'))
    };
  }
  function ordered(rows) {
    return [...rows].sort((a,b) => Number(!active(a)) - Number(!active(b)) || (a.due ?? Infinity) - (b.due ?? Infinity) || b.updated - a.updated || a.id.localeCompare(b.id));
  }
  function suggestions(board, now) {
    const load = new Map(board.members.map(m => [m.id, forecast(board.items.filter(r => r.owner === m.id), now)]));
    const out = [];
    for (const r of board.items) {
      if (!r.transferable || r.handoff || !near(r, now) || r.effort === null || r.due - now < (r.effort + COST) * HOUR) continue;
      const from = board.members.find(m => m.id === r.owner), a = load.get(r.owner);
      if (!from || from.capacity === null || a.near.unknown || a.unscheduled.count) continue;
      const relief = Math.min(r.effort, a.near.hours - from.capacity);
      if (relief <= COST) continue;
      const fits = [];
      for (const to of board.members) {
        const b = load.get(to.id), toAfter = b.near.hours + r.effort + COST;
        if (to.id === from.id || !to.skills.includes(r.category) || to.capacity === null || b.near.unknown || b.unscheduled.count || toAfter > to.capacity) continue;
        fits.push({r, from, to, relief, fromBefore: a.near.hours, fromAfter: a.near.hours - r.effort, toBefore: b.near.hours, toAfter});
      }
      fits.sort((a,b) => (b.to.capacity-b.toAfter) - (a.to.capacity-a.toAfter) || a.to.id.localeCompare(b.to.id));
      if (fits.length) out.push(fits[0]);
    }
    return out.sort((a,b) => b.relief-a.relief || a.r.due-b.r.due);
  }
  function event(r, text, now) {
    r.updated = now;
    r.log = [...r.log, {at: now, text}].slice(-30);
  }
  function transfer(board, id, toId, now) {
    const fit = suggestions(board, now).find(s => s.r.id === id && s.to.id === toId);
    if (!fit) throw Error('This handoff no longer qualifies. Reopen Dispatch for a fresh comparison.');
    fit.r.owner = toId;
    fit.r.handoff = {from: fit.from.id, to: toId, at: now};
    event(fit.r, `Handoff confirmed: ${fit.from.name} to ${fit.to.name}; 30 minutes added for coordination.`, now);
  }
  function nextActor(r, members) {
    if (r.state === 'done') return 'No next action';
    if (r.state === 'theirs') return r.waitingOn || 'External counterpart not named';
    const owner = members.find(m => m.id === r.owner)?.name;
    if (r.state === 'incoming') return owner ? `${owner} (triage)` : 'Team triage';
    return owner || 'Team (unassigned)';
  }
  const string = (x, max, required = false) => typeof x === 'string' && x.length <= max && (!required || x.trim().length > 0);
  const time = x => Number.isSafeInteger(x) && x > 0 && x < 8640000000000000;
  const quantity = (x, max) => Number.isFinite(x) && x >= 0 && x <= max && Number.isInteger(x * 4);
  const idOk = x => typeof x === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(x);
  function linkOk(url) {
    if (url === '') return true;
    if (!string(url, 2048) || !/^https?:\/\//i.test(url)) return false;
    try { const u = new URL(url); return !!u.hostname && !u.username && !u.password; } catch { return false; }
  }
  function check(board, kind) {
    function test(ok, message) { if (!ok) throw Error(message); }
    test(board && board.schema === 1 && board.kind === kind && ['sample','team'].includes(kind), 'Unrecognized workspace format.');
    test(Array.isArray(board.members) && board.members.length === 5, 'The roster needs four engineers and one manager.');
    const members = new Set();
    for (const [i,m] of board.members.entries()) {
      test(m && m.id === `p${i+1}` && string(m.name, 50, true) && m.role === roles[i], 'Invalid roster name or role.');
      test(m.capacity === null || quantity(m.capacity, 24), 'Focus budgets must be 0-24 hours in quarter-hour increments.');
      test(Array.isArray(m.skills) && m.skills.length <= categories.length && new Set(m.skills).size === m.skills.length && m.skills.every(s => categories.includes(s)), 'Invalid roster skills.');
      members.add(m.id);
    }
    test(Array.isArray(board.items) && board.items.length <= 1000, 'This workspace supports up to 1,000 requests.');
    const ids = new Set();
    for (const r of board.items) {
      test(r && idOk(r.id) && !ids.has(r.id), 'Invalid or duplicate request identifier.');
      ids.add(r.id);
      test(string(r.title, 140, true) && string(r.ref, 160) && string(r.note, 2000) && string(r.waitingOn, 100), 'Check the title, reference, counterpart and notes.');
      test((members.has(r.owner) || r.owner === '') && sources.includes(r.source) && categories.includes(r.category) && Object.hasOwn(states, r.state), 'Invalid owner, source, discipline or response state.');
      test(linkOk(r.url), 'Source links must be HTTP(S) URLs without embedded credentials.');
      test(r.effort === null || (quantity(r.effort, 500) && r.effort > 0), 'Effort must be 0.25-500 hours in quarter-hour increments, or blank.');
      test((r.due === null || time(r.due)) && time(r.created) && time(r.updated) && (r.state === 'done' ? time(r.resolved) : r.resolved === null), 'Invalid target or completion time.');
      test(typeof r.transferable === 'boolean', 'Invalid handoff eligibility.');
      test(r.handoff === null || (r.handoff && members.has(r.handoff.from) && r.handoff.to === r.owner && members.has(r.owner) && r.owner !== r.handoff.from && time(r.handoff.at)), 'Invalid confirmed handoff.');
      if (r.pr !== null) {
        const p = r.pr;
        test(p && string(p.ref, 160, true) && linkOk(p.url) && Object.hasOwn(stages,p.stage), 'A linked PR needs a reference, a valid status and an optional HTTP(S) link without credentials.');
        test(p.threads === null || (Number.isSafeInteger(p.threads) && p.threads >= 0 && p.threads <= 10000), 'Review threads must be a whole number from 0 to 10,000, or blank for unknown.');
        test(time(p.observed), 'Missing PR observation time.');
      }
      test(Array.isArray(r.log) && r.log.length <= 30 && r.log.every(e => e && time(e.at) && string(e.text, 500, true)), 'Invalid activity history.');
    }
    return board;
  }
  return {HOUR, WINDOW, WATCH, COST, sources, categories, states, stages, record, seed, active, near, clock, watch, work, total, forecast, ordered, suggestions, transfer, event, nextActor, linkOk, check};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Relay;
