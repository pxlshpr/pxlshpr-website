// The pipeline, as a small state machine. No drawing in here: stage.js reads the
// state and paints it, so pausing, speeding up and testing are all just `step(dt)`.
//
// The rules it keeps, which are the rules of the real thing:
//   one build at a time · one build ahead, never more · a pass lands at once ·
//   a finding never causes a rebuild, it goes on the ledger and rides the next
//   build that starts · the run outlives the chat that drives it

export const CELLS = 6;

const NAMES = [
  ['Search by photo', 'Dark mode', 'Faster first open', 'Export to a file', 'Undo a delete',
   'Sign-in loop', 'Share sheet', 'Offline mode', 'New settings page', 'Smaller download'],
  ['Weekly summary', 'Widgets', 'Better empty states', 'Bulk edit', 'Voice notes',
   'Slow scrolling', 'Import old data', 'Keyboard shortcuts', 'Tidy the menus', 'Fewer pop-ups'],
];
const COLORS = ['purple', 'pink', 'orange', 'pink', 'teal', 'purple', 'pink', 'orange', 'pink', 'teal'];

//             work, build, test   (seconds at 1x)
const PACE = [
  [5.8, 3.8, 4.6], [10, 3.6, 4.3], [3.6, 4.0, 4.9], [14, 3.6, 4.2], [7.8, 4.0, 4.7],
  [18, 3.6, 4.3], [8, 3.8, 4.3], [11, 4.0, 4.4], [7, 3.6, 4.3], [9, 3.8, 4.4],
];
// What turns up while a build is tested: when, who finds it, and what it is.
const FINDS = {
  0: [[0.62, 'tests', 'Crash with no photo']],
  2: [[0.7, 'you', 'Button is hidden']],
  4: [[0.45, 'tests', 'Date is a day off'], [0.75, 'you', 'Undo takes two taps']],
  6: [[0.6, 'you', 'Wrong share icon']],
  8: [[0.7, 'you', 'Back jumps to top']],
};

const FIX_TIME = 4.2;
const HOP = 0.8;

export function createSim(opts = {}) {
  const s = {
    t: 0, sprint: 0, phase: 'run', tasks: [], shelf: [], cells: Array(CELLS).fill(null),
    queue: [], building: null, staged: null, phone: null, ledger: [], fixing: null,
    merged: 0, buildNo: 0, ledgerNo: 0, packets: [], phaseAt: 0,
    chat: { n: 1, ctx: 0.06, say: '', sayAt: -9, mood: 'ok', hand: null },
    manual: !!opts.manual, log: [],
  };
  const lines = [];

  // What the chat says. Lines queue up so each can be read; when it gets busy the
  // least important one is dropped, and one that has gone stale is never said.
  function say(text, pri = 1, hold = 1.9) {
    lines.push({ text, hold, pri, at: s.t });
    if (lines.length > 2) { let w = 0; lines.forEach((l, i) => { if (l.pri < lines[w].pri) w = i; }); lines.splice(w, 1); }
  }
  function sayNow(text) { lines.length = 0; s.chat.say = text; s.chat.sayAt = s.t; s.chat.hold = 1.9; s.log.push(text); }
  function pack(kind, from, to, dur, extra = {}) { s.packets.push({ kind, from, to, t0: s.t, dur, ...extra }); }
  function fill(x) { s.chat.ctx = Math.min(1, s.chat.ctx + x); }

  function newSprint() {
    const base = 41 + s.sprint * 10, names = NAMES[s.sprint % NAMES.length];
    s.tasks = COLORS.map((color, i) => ({
      i, id: base + i, name: names[i], color, st: 'shelf', at: s.t, p: 0, cell: -1,
      work: PACE[i][0], build: PACE[i][1], test: PACE[i][2], finds: FINDS[i] || [],
    }));
    s.shelf = s.tasks.map(t => t.i);
    s.sprint += 1; s.merged = 0; s.phase = 'run'; s.phaseAt = s.t; s.ledger = []; s.ledgerNo = 0;
  }

  function enter(task, st) { task.st = st; task.at = s.t; }

  function start(cell) {
    const i = s.shelf.shift(), k = s.tasks[i];
    s.cells[cell] = i; k.cell = cell; enter(k, 'hop');
    pack('hop', 'shelf', 'cell' + cell, HOP, { task: i });
  }

  function beginBuild(task) {
    const rides = s.ledger.filter(l => l.st === 'fixed');
    rides.forEach((l, k) => { l.st = 'riding'; l.at = s.t; pack('fix', 'ledger', 'build', 0.7, { color: l.color, delay: k * 0.12 }); });
    s.buildNo += 1;
    const b = { no: s.buildNo, task: task ? task.i : null, p: 0, dur: task ? task.build : 4.6, rides, final: !task };
    s.building = b;
    if (task) { enter(task, 'building'); pack('order', 'chat', 'build', 0.5, { color: task.color }); }
    fill(0.03);
    if (b.final) say('Last build: everything together, every fix in it.', 3, 2.4);
    else if (rides.length) say(`Building ${task.id}. ${rides.length === 1 ? 'One fix' : ['Two', 'Three', 'Four', 'Five'][rides.length - 2] + ' fixes'} from the ledger ${rides.length === 1 ? 'rides' : 'ride'} along.`, 3);
    else if (s.phone) say(`Build ${b.no} is under way while you test build ${s.phone.no}.`);
    else say(`Building ${task.id} first.`);
  }

  function toPhone(b) {
    const k = b.task == null ? null : s.tasks[b.task];
    pack('build', 'build', 'phone', 0.6, { color: k ? k.color : 'gold' });
    s.phone = { ...b, p: -0.12, dur: k ? k.test : 6, auto: Array(10).fill(0), hand: [0, 0, 0], finds: (k ? k.finds : []).slice(), found: 0, waiting: false };
    if (k) enter(k, 'testing');
    say(b.final ? 'It’s on your phone. Try all of it.' : `Build ${b.no} is on your phone: ${k.name.toLowerCase()}.`, b.no === 1 || b.final ? 3 : 2);
  }

  function find(by, text) {
    const f = s.phone, k = f.task == null ? null : s.tasks[f.task];
    s.ledgerNo += 1;
    const item = { n: s.ledgerNo, by, text, color: k ? k.color : 'gold', st: 'coming', at: s.t };
    s.ledger.push(item); f.found += 1;
    pack('find', 'phone', 'ledger', 0.8, { color: item.color, item });
    fill(0.05);
    say(by === 'you' ? `Noted: “${text}.” No rebuild, it goes on the ledger.` : `One test failed: “${text}.” On the ledger.`, 4, 2.4);
  }

  function pass() {
    const f = s.phone; s.phone = null;
    f.rides.forEach(l => { l.st = 'done'; l.at = s.t; });
    if (f.task != null) {
      const k = s.tasks[f.task];
      enter(k, 'landing'); k.from = k.cell;
      pack('land', 'cell' + k.cell, 'main', 1.1, { task: k.i });
      fill(0.045);
      say(`${k.id} passed. Merged, and its clone is gone.`, s.merged < 2 ? 4 : 2);
    } else if (s.ledger.some(l => l.st !== 'done')) {
      // Something turned up in the last build: fix it all, then one more build.
      s.phase = 'run'; say('One more round, with everything you found in it.', 4);
    } else {
      s.phase = 'ship'; s.phaseAt = s.t;
      sayNow('A clean round. All ten are in main. Shipped.');
      s.chat.mood = 'happy';
    }
  }

  // The visitor plays the tester: pass it, or write down what they found.
  function verdict(v) {
    if (!s.phone || s.phone.p < 0.04) return false;
    if (v === 'found') { if (s.phone.found < 3) find('you', ['Text is cut off', 'Slow the first time', 'Hard to read'][s.phone.found % 3]); return true; }
    s.phone.hand = [1, 1, 1]; s.phone.auto = s.phone.auto.map(a => a || 1); pass(); return true;
  }

  function step(dt) {
    s.t += dt;
    const c = s.chat;

    // speech, one line at a time, long enough to read
    while (lines.length && s.t - lines[0].at > 3.4) lines.shift();
    if (lines.length && s.t - c.sayAt > (c.hold || 1.9) && !c.hand) {
      const l = lines.shift(); c.say = l.text; c.sayAt = s.t; c.hold = l.hold; s.log.push(l.text);
    }

    if (s.phase === 'ship') { if (s.t - s.phaseAt > 5) { s.phase = 'break'; s.phaseAt = s.t; c.mood = 'sleep'; sayNow('Break. The next sprint starts in a fresh chat.'); } }
    if (s.phase === 'break') {
      if (s.t - s.phaseAt > 4.5) { c.n += 1; c.ctx = 0.06; c.mood = 'ok'; newSprint(); sayNow('New chat, new sprint. Ten tasks on the shelf.'); }
      s.packets = s.packets.filter(p => s.t < p.t0 + (p.delay || 0) + p.dur);
      return;
    }

    // hand over when the chat is nearly full: write the state down, let a fresh one read it
    if (c.hand) {
      c.hand.p += dt / 4.2;
      if (c.hand.p > 0.42 && !c.hand.swapped) { c.hand.swapped = true; c.n += 1; c.ctx = 0.1; sayNow('Fresh chat here. Read the file, carrying on.'); }
      if (c.hand.p >= 1) { c.hand = null; c.mood = 'ok'; }
    } else if (c.ctx >= 0.9 && s.phase === 'run') {
      c.hand = { p: 0, swapped: false }; c.mood = 'tired';
      sayNow('This chat is nearly full. Writing the run down.');
    }

    // cells
    for (let i = 0; i < CELLS; i++) {
      if (s.cells[i] == null) {
        if (s.shelf.length && s.t - (s.freeAt?.[i] ?? -9) > 0.5 && s.t - (s.lastStart ?? -9) > 0.28) { start(i); s.lastStart = s.t; }
        continue;
      }
      const k = s.tasks[s.cells[i]], age = s.t - k.at;
      if (k.st === 'hop' && age > HOP) enter(k, 'clone');
      else if (k.st === 'clone') { k.p = Math.min(1, age / 1.4); if (age > 1.4) { k.p = 0; enter(k, 'work'); } }
      else if (k.st === 'work') {
        k.p = Math.min(1, age / k.work);
        if (k.p >= 1) { enter(k, 'ready'); pack('report', 'cell' + i, 'chat', 0.7, { color: k.color, task: k.i }); }
      } else if (k.st === 'ready' && !k.told && age > 0.7) {
        k.told = true; s.queue.push(k.i); fill(0.045);
        say(`${k.id} is done: ${k.name.toLowerCase()}.${s.building || s.staged ? ' It waits its turn.' : ''}`);
      } else if (k.st === 'landing' && age > 0.25) {
        s.cells[i] = null; (s.freeAt ||= {})[i] = s.t;
      }
    }
    s.tasks.forEach(k => { if (k.st === 'landing' && s.t - k.at > 1.1) { enter(k, 'done'); s.merged += 1; } });

    // the build slot: one at a time, and only one ahead of the phone
    if (!s.building && !s.staged && !c.hand) {
      if (s.queue.length) beginBuild(s.tasks[s.queue.shift()]);
      else if (s.merged === s.tasks.length && !s.phone && s.phase === 'run'
        && s.ledger.every(l => l.st === 'fixed' || l.st === 'done')) { s.phase = 'final'; beginBuild(null); }
    }
    if (s.building) {
      s.building.p += dt / s.building.dur;
      if (s.building.p >= 1) { s.building.p = 1; s.staged = s.building; s.building = null; }
    }
    if (s.staged && !s.phone) { const b = s.staged; s.staged = null; toPhone(b); }

    // the phone: your steps beside the automated tests
    const f = s.phone;
    if (f) {
      f.p += dt / f.dur;
      for (let i = 0; i < 10; i++) if (!f.auto[i] && f.p > 0.05 + i * 0.055) f.auto[i] = (f.finds[0] && f.finds[0][1] === 'tests' && i === 7) ? 2 : 1;
      while (f.finds.length && f.p > f.finds[0][0] && !(s.manual && f.finds[0][1] === 'you')) { const [, by, text] = f.finds.shift(); find(by, text); }
      if (s.manual) { if (f.p >= 1) { f.p = 1; if (!f.waiting) { f.waiting = true; say('Your call: does it pass?', 5); } } }
      else {
        for (let i = 0; i < 3; i++) if (f.p > 0.3 + i * 0.28) f.hand[i] = 1;
        if (f.p >= 1) pass();
      }
    }

    // the ledger: one chat fixes the list, oldest first
    s.ledger.forEach(l => { if (l.st === 'coming' && s.t - l.at > 0.8) { l.st = 'open'; l.at = s.t; } });
    if (!s.fixing) { const l = s.ledger.find(x => x.st === 'open'); if (l) { s.fixing = l; l.st = 'fixing'; l.at = s.t; } }
    else if (s.t - s.fixing.at > FIX_TIME) { s.fixing.st = 'fixed'; s.fixing.at = s.t; s.fixing = null; }

    s.packets = s.packets.filter(p => s.t < p.t0 + (p.delay || 0) + p.dur);
  }

  newSprint();
  return { s, step, verdict, say: sayNow, setManual(v) { s.manual = v; if (s.phone) s.phone.waiting = false; } };
}
