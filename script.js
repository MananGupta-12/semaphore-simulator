'use strict';
const $ = id => document.getElementById(id);
const COLORS = ['#3b82f6', '#a855f7', '#ec4899', '#14b8a6', '#f97316', '#84cc16'];
const CS = ['CS_READ', 'CS_MODIFY', 'CS_WRITE'];
const BADGE = { REMAINDER: 'Idle', ENTRY: 'Entry', BLOCKED: 'Blocked', CS_READ: 'In CS', CS_MODIFY: 'In CS', CS_WRITE: 'In CS', EXIT: 'Exit' };
const CODE = ['wait(S);', '  if (S < 0) block();  // FIFO', 'temp = sharedCounter; // READ', 'temp = temp + 1;      // MODIFY', 'sharedCounter = temp; // WRITE', 'signal(S); // wake if S <= 0'];
const results = { sync: null, unsync: null };
const makeProc = n => ({ id: 'P' + n, color: COLORS[n - 1], phase: 'REMAINDER', temp: null, runs: 0 });
let procs = [1, 2, 3, 4].map(n => makeProc(n));
let st, timer = null;

const isSync = () => $('mode').value === 'sync';
const limit = () => isSync() ? Number($('sem').value) : 1;
const inCS = () => procs.filter(p => CS.includes(p.phase));
const busy = () => procs.some(p => p.phase !== 'REMAINDER');
const hit = (line, p) => (st.hits[line] ||= []).push(p.id);

function log(msg, type = 'info') {
  const li = document.createElement('li');
  li.className = type;
  li.textContent = `[T${st.tick}] ${msg}`;
  $('log').prepend(li);
}

function pause() {
  clearInterval(timer);
  timer = null;
  $('btnPlay').textContent = '▶ Play';
}
function play() {
  clearInterval(timer);
  timer = setInterval(stepSimulation, 1000 / Number($('speed').value));
  $('btnPlay').textContent = '⏸ Pause';
}

function reset() {
  pause();
  procs.forEach(p => Object.assign(p, { phase: 'REMAINDER', temp: null, runs: 0 }));
  st = { S: Number($('sem').value), queue: [], counter: 0, expected: 0, viol: 0, tick: 0, hits: {} };
  $('log').innerHTML = '';
  log(isSync() ? `Reset: Synchronized, S = ${st.S}` : 'Reset: Unsynchronized (no wait/signal)');
  render();
}

// Entering the CS performs the READ.
function enterCS(p) {
  p.phase = 'CS_READ';
  p.temp = st.counter;
  hit(2, p);
  log(`${p.id} enters CS and reads ${p.temp}`, 'ok');
  const inside = inCS();
  if (inside.length > limit()) {
    st.viol++;
    log(`VIOLATION: ${inside.map(x => x.id).join(', ')} inside CS together`, 'bad');
  }
}

function stepSimulation() {
  if (!busy()) {
    pause();
    log('All processes are idle. Request CS to continue.', 'warn');
    return;
  }
  st.tick++;
  st.hits = {};
  // Snapshot first, so each process advances at most one stage per tick.
  const snap = {};
  ['EXIT', 'CS_WRITE', 'CS_MODIFY', 'CS_READ', 'ENTRY'].forEach(k => snap[k] = procs.filter(p => p.phase === k));

  snap.EXIT.forEach(p => {
    Object.assign(p, { phase: 'REMAINDER', temp: null });
    p.runs++;
    if (!isSync()) return log(`${p.id} finishes`);
    st.S++;
    hit(5, p);
    log(`${p.id} signal(S), S = ${st.S}`, 'ok');
    if (st.S <= 0 && st.queue.length) {
      const next = st.queue.shift();
      log(`${next.id} woken from the front of the queue`, 'warn');
      enterCS(next);
    }
  });
  snap.CS_WRITE.forEach(p => { p.phase = 'EXIT'; log(`${p.id} leaves the CS`); });
  snap.CS_MODIFY.forEach(p => {
    p.phase = 'CS_WRITE';
    st.counter = p.temp;
    st.expected++;
    hit(4, p);
    log(`${p.id} writes sharedCounter = ${p.temp}`, st.counter < st.expected ? 'bad' : 'ok');
  });
  snap.CS_READ.forEach(p => { p.phase = 'CS_MODIFY'; p.temp++; hit(3, p); log(`${p.id} modifies temp to ${p.temp}`); });
  snap.ENTRY.forEach(p => {
    if (!isSync()) return enterCS(p);
    st.S--;
    hit(0, p);
    log(`${p.id} wait(S), S = ${st.S}`);
    if (st.S < 0) {
      p.phase = 'BLOCKED';
      st.queue.push(p);
      hit(1, p);
      log(`${p.id} is BLOCKED and joins the queue`, 'warn');
    } else enterCS(p);
  });

  results[$('mode').value] = {
    sem: isSync() ? limit() : 'OFF',
    runs: procs.reduce((n, p) => n + p.runs, 0),
    actual: st.counter, expected: st.expected, lost: st.expected - st.counter,
    viol: st.viol, tick: st.tick, done: !busy()
  };
  if (!busy()) { pause(); log(`Run complete: actual ${st.counter}, expected ${st.expected}`, st.counter < st.expected ? 'bad' : 'ok'); }
  render();
}

function request(list) {
  list.filter(p => p.phase === 'REMAINDER').forEach(p => { p.phase = 'ENTRY'; log(`${p.id} requests the CS`); });
  render();
}

function addProc() {
  if (procs.length >= 6) return log('Maximum is 6 processes.', 'warn');
  procs.push(makeProc(procs.length + 1));
  render();
}
function removeProc() {
  if (procs.length <= 2) return log('At least 2 processes are required.', 'warn');
  const p = procs[procs.length - 1];
  if (p.phase !== 'REMAINDER') return log(`Cannot remove ${p.id} while it is ${BADGE[p.phase]}. Let it finish first.`, 'warn');
  procs.pop();
  render();
}

function runCase(mode) {
  $('mode').value = mode;
  $('sem').value = '1';
  while (procs.length < 3) addProc();
  reset();
  request(procs.slice(0, 3));
  play();
}

const pill = p => `<span class="pill ${p.phase}" style="--c:${p.color}">${p.id}${CS.includes(p.phase) ? `<small>${p.phase.slice(3)} temp=${p.temp}</small>` : ''}</span>`;

function render() {
  const on = isSync(), inside = inCS(), lost = st.expected - st.counter, bad = inside.length > limit();
  $('mCounter').textContent = st.counter;
  $('mExpected').textContent = st.expected;
  $('mLost').textContent = lost;
  $('mLost').className = lost ? 'red' : '';
  $('mViol').textContent = st.viol;
  $('mViol').className = st.viol ? 'red' : '';
  $('pMode').textContent = on ? 'Synchronized' : 'Unsynchronized';
  $('pMode').className = 'tag ' + (on ? 'green' : 'red');
  $('pTick').textContent = 'Tick ' + st.tick;
  $('sem').disabled = !on;
  $('sVal').textContent = on ? st.S : 'OFF';
  $('sState').textContent = !on ? 'UNPROTECTED' : st.S > 0 ? 'UNLOCKED' : 'LOCKED';
  $('sState').className = 'tag ' + (!on ? 'red' : st.S > 0 ? 'green' : 'amber');
  $('occ').textContent = `${inside.length} / ${limit()}`;
  $('qLen').textContent = st.queue.length;

  [['zRem', ['REMAINDER']], ['zEntry', ['ENTRY', 'BLOCKED']], ['zCS', CS], ['zExit', ['EXIT']]]
    .forEach(([id, phases]) => $(id).innerHTML = procs.filter(p => phases.includes(p.phase)).map(pill).join(''));
  $('queue').innerHTML = st.queue.map(pill).join('') || 'Queue is empty';
  $('csZone').className = bad ? 'zone danger' : 'zone';
  $('banner').hidden = !bad;
  $('banner').textContent = bad ? `⚠ MUTUAL EXCLUSION VIOLATION DETECTED: ${inside.map(p => p.id).join(', ')} are colliding` : '';

  $('cards').innerHTML = procs.map(p => {
    const idle = p.phase === 'REMAINDER';
    const tone = idle ? '' : CS.includes(p.phase) ? 'green' : 'amber';
    return `<div class="proc" style="--c:${p.color}"><b><i></i>${p.id}</b><span class="tag ${tone}">${BADGE[p.phase]}</span><small>temp: ${p.temp ?? '–'}, runs: ${p.runs}</small><button data-id="${p.id}" ${idle ? '' : 'disabled'}>Request CS</button></div>`;
  }).join('');

  $('trace').innerHTML = CODE.map((c, i) =>
    `<li class="${st.hits[i] ? 'active' : ''} ${!on && (i < 2 || i === 5) ? 'off' : ''}"><code>${c}</code><b>${(st.hits[i] || []).join(' ')}</b></li>`).join('');

  const rows = [['Semaphore', 'sem'], ['Completed runs', 'runs'], ['Shared Counter (Actual)', 'actual'], ['Expected Counter', 'expected'], ['Lost Updates', 'lost'], ['ME Violations', 'viol'], ['Ticks', 'tick']];
  const verdict = r => !r ? 'Not run yet' : (r.lost || r.viol) ? '<span class="tag red">RACE CONDITION</span>' : r.done ? '<span class="tag green">SAFE</span>' : 'In progress';
  $('resBody').innerHTML = rows.map(([label, k]) => `<tr><th>${label}</th><td>${results.sync?.[k] ?? '—'}</td><td>${results.unsync?.[k] ?? '—'}</td></tr>`).join('')
    + `<tr><th>Verdict</th><td>${verdict(results.sync)}</td><td>${verdict(results.unsync)}</td></tr>`;
}

function show(tab) {
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'v-' + tab));
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
}

document.querySelectorAll('nav button').forEach(b => b.onclick = () => show(b.dataset.tab));
$('btnLaunch').onclick = () => show('sim');
$('mode').onchange = $('sem').onchange = $('btnReset').onclick = reset;
$('btnPlay').onclick = () => timer ? pause() : play();
$('btnStep').onclick = () => { pause(); stepSimulation(); };
$('speed').oninput = () => {
  $('speedVal').textContent = Number($('speed').value).toFixed(1) + 'x';
  if (timer) play();
};
$('btnAll').onclick = () => request(procs);
$('btnAdd').onclick = addProc;
$('btnRemove').onclick = removeProc;
$('cards').onclick = e => { const p = procs.find(x => x.id === e.target.dataset.id); if (p) request([p]); };
$('btnClear').onclick = () => $('log').innerHTML = '';
$('case1').onclick = () => runCase('sync');
$('case2').onclick = () => runCase('unsync');
reset();
