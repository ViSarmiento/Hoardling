/* The Master of Coin: a private planner that splits money as it comes in. Bills first, then the hoard, a rainy-day
   chest, and what's safe to spend each day. Private to you (supabase/v7-coin.sql); the phone keeps a copy for offline.
   app.js calls window.MasterOfCoin(api) once and gets back { show, refresh, flush }. */
(function () {
  'use strict';
  window.MasterOfCoin = function (api) {
    const $ = id => document.getElementById(id);
    const esc = api.esc, DAY = 864e5;
    // dates are kept as 'YYYY-MM-DD' (local) or ISO strings; read them as local days
    const pd = s => (typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s)) ? new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) : new Date(s);
    const day0 = d => { const x = pd(d); x.setHours(0, 0, 0, 0); return x; };
    const iso = d => { const x = pd(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    const plus = n => iso(new Date(Date.now() + n * DAY));
    const fmtDate = d => pd(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const ordinal = n => (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
    const daysBetween = (a, b) => Math.round((day0(b) - day0(a)) / DAY);
    const numIn = el => { const v = parseFloat(el && el.value); return isFinite(v) ? v : 0; };

    // ----- money in the book's currency. Plans are rounded to a sensible step (₱10, $1, ¥50…) -----
    const SCALE = { PHP: 1, USD: .05, EUR: .05, GBP: .05, JPY: 5, GP: .1 };
    const scale = () => SCALE[T.cur] || 1;
    const unit = () => Math.max(1, Math.round(10 * scale()));
    const downU = n => Math.max(0, Math.floor(n / unit()) * unit());
    const ceilU = n => Math.ceil(n / unit()) * unit();
    const money = v => api.fmt(scale() >= .5 ? Math.round(v) : Math.round(v * 100) / 100, T.cur);
    const sym = () => api.sym(T.cur);
    const sc = n => Math.round(n * scale()) || 1;   // a peso amount in this currency, for suggestions

    // ---------- where your coins come from ----------
    const WHO = {
      work: { icon: '💼', name: 'Working', blurb: 'A regular salary', pay: 'Regular pay', extra: 'Extra (gift, bonus, sideline)', from: 'Salary' },
      student: { icon: '🎓', name: 'Student', blurb: 'Allowance or baon from family', pay: 'Allowance', extra: 'Extra (gift, prize, sideline)', from: 'Allowance' },
      between: { icon: '🧭', name: 'Between jobs', blurb: 'No regular income right now', pay: null, extra: null, from: 'Sideline' },
      freelance: { icon: '🎨', name: 'Freelance', blurb: 'Income that changes from month to month', pay: 'Client payment', extra: 'Extra (gift)', from: 'Client' }
    };
    // a starting list of needs for each situation, with no amounts: you fill in yours, and blank ones are dropped.
    // Three kinds: fixed (every: month, week, pay, once), a bill that varies with use ('varies', about how much a month),
    // and day to day ('daily', about how much a day).
    const need = (name, every, extra) => ({ name, amount: 0, every, saved: 0, hist: [], logs: [], ...extra });
    const STARTER = {
      work: () => [need('Rent', 'month', { due: 5 }), need('Electricity', 'varies', { due: 20 }), need('Water', 'varies', { due: 15 }), need('Groceries', 'week'), need('Fare', 'daily'), need('Lunch', 'daily')],
      student: () => [need('Fare', 'daily'), need('Lunch', 'daily'), need('Load', 'week'), need('Projects and fees', 'once', { date: plus(14) })],
      between: () => [need('Rent', 'month', { due: 5 }), need('Electricity', 'varies', { due: 20 }), need('Water', 'varies', { due: 15 }), need('Food', 'daily'), need('Load', 'month', { due: 1 })],
      freelance: () => [need('Rent', 'month', { due: 5 }), need('Electricity', 'varies', { due: 20 }), need('Internet', 'month', { due: 25 }), need('Groceries', 'week'), need('Food', 'daily')]
    };
    const freshPouch = () => ({ budget: 0, spent: 0, swept: 0, from: null, to: null, log: [] });
    function blankBook() {
      const j = api.jars()[0] || {};
      return { v: 1, ready: false, who: 'work', rhythm: 'semi', jar: j.id || null, cur: J.cur || 'PHP', goal: 0, goalBy: '', minPct: 10, saveStyle: 'percent',
        rainyMonths: 1, rainy: 0, floorPerDay: 150, cash: 0, expectBy: '', buffer: 0, salary: 0, leftover: 0, toDrop: 0,
        spend: freshPouch(), day: freshPouch(), log: [], bills: STARTER.work(), edited: false };
    }

    // ---------- state ----------
    let T = null;                     // the book
    const J = { id: null, name: 'your jar', mine: 0, goal: 0, members: 1, cur: 'PHP', known: false };   // the jar it feeds
    let loaded = false, local = false, err = '', saveT = 0, KIND = 'pay', TAB = 'purse', built = false;

    const jarName = () => J.name || 'your jar';
    const saved = () => (J.known ? J.mine : T.mine || 0);

    // ---------- saving the book (a moment after each change; at once when the app is hidden) ----------
    function touch() { clearTimeout(saveT); saveT = setTimeout(flush, 700); }
    async function flush() {
      clearTimeout(saveT); saveT = 0;
      if (!T || !loaded) return;
      T.mine = saved();
      try { const r = await api.store.saveBook(T); if (r && r.local) local = true; }
      catch (e) { api.toast(e.message); }
    }

    // ---------- learning ----------
    // a bill that varies: plan with the average of the last three real bills (or your guess), plus a 15% cushion
    const est = b => b.hist && b.hist.length ? Math.round(b.hist.slice(-3).reduce((a, x) => a + x, 0) / Math.min(3, b.hist.length)) : b.amount;
    const cushion = b => ceilU(est(b) * 1.15);
    // what "spending nothing" on a day-to-day need is called
    const zeroWord = n => /fare|ride|jeep|bus|commute|transpo|trike|grab|angkas|taxi|train|mrt|lrt|gas/i.test(n) ? 'Walked' : /lunch|food|meal|breakfast|dinner|snack|merienda|kain|coffee/i.test(n) ? 'Skipped' : 'Didn’t need it';
    const word = () => (T.who === 'student' ? 'allowance' : 'pay');
    const payday = () => (T.who === 'student' ? 'allowance' : 'payday');

    // ---------- the calendar ----------
    function nextPayday(from, r) {
      const d = day0(from);
      if (r === 'daily') return new Date(+d + DAY);
      if (r === 'weekly') return new Date(+d + 7 * DAY);
      if (r === 'biweekly') return new Date(+d + 14 * DAY);
      if (r === 'monthly' || r === 'irregular') { const x = new Date(d); x.setMonth(x.getMonth() + 1); return x; }
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);   // twice a month: the 15th and the last day
      if (d.getDate() < 15) return new Date(d.getFullYear(), d.getMonth(), 15);
      if (d.getDate() < last.getDate()) return last;
      return new Date(d.getFullYear(), d.getMonth() + 1, 15);
    }
    // how many paydays you'll get before a date, counting this one and every scheduled one from `next` on
    function paydaysUntil(next, until, r) { let n = 1, d = day0(next); while (d < until && n < 400) { n++; d = nextPayday(d, r); } return n; }
    function nextDue(b, from) {
      if (b.every === 'once') return b.date ? day0(b.date) : null;
      const d = day0(from), x = new Date(d.getFullYear(), d.getMonth(), Math.min(b.due || 1, 28));
      if (x < d) x.setMonth(x.getMonth() + 1);
      return x;
    }
    const perMonth = () => ({ daily: 30, weekly: 52 / 12, biweekly: 26 / 12, semi: 2, monthly: 1, irregular: 1 }[T.rhythm] || 1);
    const monthNeeds = () => T.bills.reduce((a, b) => a + (b.every === 'month' ? b.amount : b.every === 'varies' ? est(b) : b.every === 'week' ? b.amount * 52 / 12 : b.every === 'daily' ? b.amount * 30 : b.every === 'pay' ? b.amount * perMonth() : 0), 0);
    const suggestSalary = () => Math.ceil((monthNeeds() + T.floorPerDay * 30) / (1 - T.minPct / 100) / (unit() * 10)) * unit() * 10;
    const salaryEach = () => (T.rhythm === 'semi' ? T.salary / 2 : T.salary);

    // ---------- the plan for working, students, and a freelancer's salary ----------
    // Bills first, but smarter: what's due before the next pay is covered in full; bigger bills due later are spread
    // evenly over the paydays left before them. Then the hoard gets what it needs to reach its goal on time (never less
    // than your minimum), the rainy-day chest fills until it holds your chosen months of bills, and the rest is spending money.
    function plan(income, kind, now = new Date(), salaryPay = false) {
      const today = day0(now);
      let next = nextPayday(today, T.rhythm);
      if (kind === 'pay' && T.rhythm !== 'daily' && next - today <= 4 * DAY) next = nextPayday(next, T.rhythm);   // pay that comes early counts as that payday
      const days = Math.max(1, Math.round((next - today) / DAY));
      const out = { mode: 'plan', income, kind, salaryPay, today: iso(today), next: iso(next), days, needs: [], short: [], hoard: 0, rainy: 0, wants: 0, why: {}, daily: 0 };
      const each = `each ${payday()}`;
      let left = income;
      const wants = T.bills.map(b => {
        if (!(b.amount > 0)) return null;
        if (b.every === 'daily') return { b, want: b.amount * days, due: null, daily: true, why: `about ${money(b.amount)} a day × ${days} day${days > 1 ? 's' : ''}. Walk, skip or find it cheaper, and what’s left is yours to save.` };
        if (b.every === 'varies') {
          const due = nextDue({ ...b, every: 'month' }, today), still = Math.max(0, cushion(b) - b.saved);
          const guess = b.hist && b.hist.length ? `your last ${Math.min(3, b.hist.length)} bill${b.hist.length > 1 ? 's' : ''} averaged ${money(est(b))}` : `about ${money(b.amount)}`;
          if (due <= next) return { b, want: still, due, why: `due ${fmtDate(due)}: ${guess}, plus a 15% cushion in case it’s higher. Whatever’s left after you pay comes back to you.` };
          const k = paydaysUntil(next, due, T.rhythm);
          return { b, want: ceilU(still / k), due, later: true, why: `due ${fmtDate(due)}: ${guess} plus a cushion, a share ${each} (${k} until then)` };
        }
        if (b.every === 'week') { const w = days / 7; return { b, want: ceilU(b.amount * w), due: null, why: days === 1 ? 'one day’s share' : `${days} days until your next ${word()} (${w.toFixed(1)} weeks)` }; }
        if (b.every === 'pay') return { b, want: b.amount, due: null, why: each };
        const due = nextDue(b, today); if (!due || due < today) return null;
        const still = Math.max(0, b.amount - b.saved);
        if (due <= next) return { b, want: still, due, why: `due ${fmtDate(due)}, before your next ${word()}, so it’s covered in full` };
        const k = paydaysUntil(next, due, T.rhythm);
        return { b, want: ceilU(still / k), due, later: true, why: `due ${fmtDate(due)}: a share ${each} (${k} until then, counting this one) so it’s never a shock` };
      }).filter(Boolean).sort((a, c) => (a.due || today) - (c.due || today));
      // extra money only fills a bill that's due before the next pay and still short
      if (kind === 'extra') wants.forEach(w => { if (!(w.due && w.due <= next && w.b.saved < w.b.amount)) w.want = 0; });
      wants.forEach(w => {
        const give = Math.min(left, w.want); left -= give;
        if (w.want > 0) out.needs.push({ i: T.bills.indexOf(w.b), name: w.b.name, give, want: w.want, why: w.why, daily: !!w.daily, varies: w.b.every === 'varies' });
        if (w.daily) out.daily += give;
        if (give < w.want) out.short.push({ name: w.b.name, missing: w.want - give, later: !!w.later });
      });
      const floor = T.floorPerDay * days, gap = Math.max(0, monthNeeds() * T.rainyMonths - T.rainy);
      if (kind !== 'extra' && T.saveStyle === 'leftover') {
        // "save what's left": nothing is taken up front; whatever you don't spend is swept into the hoard
        out.wants = left;
        out.why.hoard = 'You chose to save what’s left: nothing up front. Every bit you don’t need (walking, skipping, a cheaper bill) can be swept into your jar.';
        out.why.rainy = 'Filled from leftovers too, when there are some.';
        out.why.wants = (days === 1 ? `${money(left)} for today.` : `${money(left / days)} a day for ${days} days, until your next ${word()} on ${fmtDate(next)}.`) + ' What you don’t spend can go to your hoard.';
        return out;
      }
      if (kind === 'extra') {
        out.hoard = downU(left * .5); out.why.hoard = 'Half of extra money goes to the hoard: it’s the easiest money to save.';
        out.rainy = downU(Math.min(gap, left * .2)); out.why.rainy = gap ? 'Up to a fifth fills the rainy-day chest.' : 'Your rainy-day chest is already full.';
        out.wants = left - out.hoard - out.rainy; out.why.wants = 'The rest is yours to enjoy. You earned a treat.';
        return out;
      }
      const goalLeft = Math.max(0, T.goal - saved()), by = T.goalBy ? day0(T.goalBy) : null;
      const onTime = by && by > today ? Math.ceil(goalLeft / paydaysUntil(next, by, T.rhythm)) : 0;
      const minimum = income * T.minPct / 100;
      const hoardWant = goalLeft <= 0 ? minimum : Math.max(onTime, minimum);
      const hoard = left >= floor ? Math.min(hoardWant, left - floor) : Math.min(minimum * .25, left * .1);
      out.hoard = downU(hoard); left -= out.hoard;
      out.why.hoard = !T.goal ? `Your ${T.minPct}% habit.`
        : goalLeft <= 0 ? `Your goal is reached! Keeping your ${T.minPct}% habit.`
        : onTime > minimum ? `${money(goalLeft)} to go by ${fmtDate(by)}: ${money(onTime)} ${each} gets you there on time.`
        : by ? `Your ${T.minPct}% minimum. That’s already enough to reach ${money(T.goal)} by ${fmtDate(by)}.` : `Your ${T.minPct}% minimum.`;
      if (out.hoard < downU(hoardWant)) out.why.hoard += ` (Less this time, so you still have ${money(T.floorPerDay)} a day to live on.)`;
      out.rainy = downU(Math.min(gap, income * .1, Math.max(0, left - floor))); left -= out.rainy;
      out.why.rainy = gap <= 0 ? 'Your rainy-day chest is full. Nothing needed.' : out.rainy ? `Filling it until it holds ${T.rainyMonths} month${T.rainyMonths > 1 ? 's' : ''} of bills (${money(gap)} to go).` : 'Skipped this time, so you have enough to live on.';
      const roomy = T.floorPerDay * 4 * days;   // a big payday: half of the spending money you won't need goes to the hoard
      if (T.floorPerDay > 0 && left > roomy && goalLeft > out.hoard) {
        const more = downU(Math.min((left - roomy) / 2, goalLeft - out.hoard));
        if (more > 0) { out.hoard += more; left -= more; out.why.hoard += ` Plus ${money(more)} more: it’s a big ${word()}, and you’ll still have plenty to spend.`; }
      }
      out.wants = left; out.why.wants = days === 1 ? `${money(left)} for today.` : `${money(left / days)} a day for ${days} days, until your next ${word()} on ${fmtDate(next)}.`;
      if (left < floor) out.why.wants += ` Tight: that’s under your ${money(T.floorPerDay)} a day, but your needs are covered first.`;
      return out;
    }

    // ---------- between jobs: make the money you have last ----------
    // There's no next payday, so the plan works from the money you have now: bills by due date until you expect money
    // again (or the next 30 days), then the rest as a daily budget. The hoard rests. The rainy-day chest is there if needed.
    function lastPlan(extra = 0, now = new Date()) {
      const today = day0(now), known = !!T.expectBy && day0(T.expectBy) > today;
      const until = known ? day0(T.expectBy) : new Date(+today + 30 * DAY), days = Math.max(1, Math.round((until - today) / DAY));
      const out = { mode: 'last', until, days, known, cash: T.cash + extra, needs: [], short: [] };
      let left = out.cash;
      const wants = T.bills.map(b => {
        if (!(b.amount > 0)) return null;
        if (b.every === 'daily') return { b, want: b.amount * days, due: null, why: `about ${money(b.amount)} a day × ${days} days` };
        if (b.every === 'week') return { b, want: ceilU(b.amount * days / 7), due: null, why: `${(days / 7).toFixed(1)} weeks of it` };
        if (b.every === 'once') { const d = nextDue(b, today); return d && d >= today && d <= until ? { b, want: Math.max(0, b.amount - b.saved), due: d, why: `due ${fmtDate(d)}` } : null; }
        let n = 0, d = nextDue({ ...b, every: 'month' }, today); const first = d;   // monthly, varying (with a cushion), and "each payday" taken as monthly
        while (d && d <= until && n < 24) { n++; d = new Date(d); d.setMonth(d.getMonth() + 1); }
        const each = b.every === 'varies' ? cushion(b) : b.amount;
        return n ? { b, want: Math.max(0, each * n - b.saved), due: first, why: (b.every === 'varies' ? `about ${money(est(b))} plus a cushion, ` : '') + (n > 1 ? `due ${fmtDate(first)}, and ${n - 1} more time${n > 2 ? 's' : ''} before ${fmtDate(until)}` : `due ${fmtDate(first)}`) } : null;
      }).filter(Boolean).sort((a, c) => (a.due || today) - (c.due || today));
      wants.forEach(w => {
        const give = Math.min(left, w.want); left -= give;
        if (w.want > 0) out.needs.push({ name: w.b.name, give, want: w.want, why: w.why });
        if (give < w.want) out.short.push({ name: w.b.name, missing: w.want - give, due: w.due });
      });
      out.left = left; out.perDay = left / days;
      // how long the money lasts at your daily minimum, paying the bills as they come (and with the chest)
      const burn = Math.max(.01, T.floorPerDay + T.bills.reduce((a, b) => a + (!(b.amount > 0) ? 0 : b.every === 'week' ? b.amount / 7 : b.every === 'daily' ? b.amount : b.every === 'once' ? 0 : b.every === 'varies' ? est(b) / 30 : b.amount / 30), 0));
      out.lasts = new Date(+today + Math.max(0, Math.floor(out.cash / burn)) * DAY);
      out.lastsChest = new Date(+today + Math.max(0, Math.floor((out.cash + T.rainy) / burn)) * DAY);
      out.chestDays = Math.floor(T.rainy / burn);
      return out;
    }
    // money coming in while between jobs: it refills your purse first; the hoard only gets a little when there's room
    function incomeBetween(income) {
      const before = lastPlan(), after = lastPlan(income), comfy = after.perDay >= T.floorPerDay * 1.5;
      const gap = Math.max(0, monthNeeds() * T.rainyMonths - T.rainy);
      const hoard = comfy ? downU(income * .1) : 0, rainy = comfy && gap ? downU(Math.min(gap, income * .1)) : 0;
      return { mode: 'betweenIn', income, hoard, rainy, toPurse: income - hoard - rainy, before, after: lastPlan(income - hoard - rainy), comfy };
    }
    // freelance: client payments go into a holding pouch; each month (or twice) it pays you a steady salary
    function incomeFreelance(income) {
      const pouch = T.buffer + income, cap = T.salary * 3;
      const spare = T.salary > 0 && pouch > cap ? downU((pouch - cap) / 2) : 0;
      return { mode: 'freeIn', income, toPouch: income - spare, hoard: spare, pouchAfter: pouch - spare, months: (pouch - spare) / (T.salary || 1) };
    }

    // ---------- the frame: intro, four little tabs, and their pages ----------
    const TABS = [['purse', 'A purse arrives'], ['pouches', 'Your pouches'], ['book', 'Treasury book'], ['hist', 'Coin log']];
    function frame() {
      if (built) return; built = true;
      api.root.innerHTML = `
        <p class="mc-intro">Tell me what came in. I’ll cover your bills first, feed your hoard, and tell you what’s safe to spend. Only you can see this page. <button class="mc-how" id="mcHow" type="button">How does this work?</button></p>
        <div class="pills mc-tabs" role="tablist" aria-label="Master of Coin">${TABS.map(([k, n]) => `<button role="tab" type="button" data-t="${k}" aria-selected="${k === TAB}">${n}</button>`).join('')}</div>
        <p class="mc-msg" id="mcMsg" hidden></p>
        <section id="mcT-purse" class="mc-page">
          <div id="mcLast"></div>
          <div class="mc-card">
            <div class="mc-row">
              <label><span id="mcInAmtL">How much came in?</span><input id="mcInAmt" class="in" type="number" min="0" step="any" inputmode="decimal" placeholder="0"></label>
              <label>From<input id="mcInFrom" class="in" maxlength="40"></label>
            </div>
            <div id="mcKindWrap"><p class="lbl mc-lbl">What kind of money is it?</p>
              <div class="pills mc-seg" id="mcKind" role="group" aria-label="What kind of money"><button type="button" data-k="pay" aria-pressed="true"></button><button type="button" data-k="extra" aria-pressed="false"></button></div></div>
            <div class="row-btns"><button class="cta sm" id="mcAsk" type="button">Ask the Master of Coin</button></div>
          </div>
          <div id="mcPlan"></div>
        </section>
        <section id="mcT-pouches" class="mc-page" hidden></section>
        <section id="mcT-book" class="mc-page" hidden></section>
        <section id="mcT-hist" class="mc-page" hidden></section>`;
      api.root.querySelector('.mc-tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) tab(b.dataset.t); };
      $('mcKind').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; KIND = b.dataset.k; $('mcKind').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
      $('mcAsk').onclick = ask;
      $('mcInAmt').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ask(); } };
      $('mcHow').onclick = () => wzOpen();
      // the walkthrough lives in its own window over the app
      document.body.insertAdjacentHTML('beforeend', `<div class="modal mc-wiz mc" id="mcWiz" hidden><div class="mcard wide" role="dialog" aria-modal="true" aria-labelledby="mcWzTitle">
        <p class="mc-step" id="mcWzStep"></p><h2 id="mcWzTitle"></h2><div id="mcWzBody" class="mc-wzbody"></div><div class="mc-dots" id="mcWzDots" aria-hidden="true"></div>
        <div class="mc-wnav"><button class="ghost" id="mcWzBack" type="button">Back</button><button class="mc-how" id="mcWzSkip" type="button">Skip</button><button class="cta sm" id="mcWzNext" type="button">Next</button></div></div></div>`);
      $('mcWzNext').onclick = wzNext; $('mcWzBack').onclick = () => { if (WI) { WI--; wzShow(); } }; $('mcWzSkip').onclick = wzClose;
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('mcWiz').hidden) wzClose(); });
    }
    function tab(t) {
      TAB = t;
      api.root.querySelectorAll('.mc-tabs [data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t));
      TABS.forEach(([k]) => { $('mcT-' + k).hidden = k !== t; });
      if (t === 'purse') renderLast(); if (t === 'pouches') renderPouches(); if (t === 'book') renderBook(); if (t === 'hist') renderHist();
    }
    const rerender = () => tab(TAB);

    // ---------- showing a plan ----------
    const bar = parts => `<div class="mc-bar" aria-hidden="true">${parts.filter(([v]) => v > 0).map(([v, c]) => `<div style="flex:${v};background:${c}"></div>`).join('')}</div>`;
    const line = (name, tag, color, amt, why) => `<div class="mc-line"><b>${esc(name)}<span class="mc-tag" style="background:${color}">${tag}</span></b><span class="mc-amt">${amt}</span>${why ? `<small>${esc(why)}</small>` : ''}</div>`;
    const sealBtns = (hoard, label = 'Seal the plan') => `<div class="row-btns"><button class="cta sm" id="mcSeal" type="button">${label}</button>${hoard > 0 && J.id ? `<button class="btn" id="mcSealDrop" type="button">Seal and drop ${money(hoard)} into ${esc(jarName())}</button>` : ''}</div>
      ${hoard > 0 && J.id ? `<p class="small mc-note">Not holding the money yet? Seal it, and drop it in from <b>Your pouches</b> when you are.</p>` : ''}`;
    function showPlan(p) {
      if (p.mode === 'betweenIn') return showBetweenIn(p);
      if (p.mode === 'freeIn') return showFreeIn(p);
      const needs = p.needs.reduce((a, n) => a + n.give, 0);
      $('mcPlan').innerHTML = `
        <div class="mc-card mc-planc">
          <h3>${p.salaryPay ? 'Your salary, split' : 'The Master of Coin’s plan'}</h3>
          ${bar([[needs, 'var(--mc-need)'], [p.hoard, 'var(--mc-hoard)'], [p.rainy, 'var(--mc-rain)'], [p.wants, 'var(--mc-want)']])}
          <div class="mc-legend"><span><i style="background:var(--mc-need)"></i>Needs ${money(needs)}</span><span><i style="background:var(--mc-hoard)"></i>Hoard ${money(p.hoard)}</span><span><i style="background:var(--mc-rain)"></i>Rainy day ${money(p.rainy)}</span><span><i style="background:var(--mc-want)"></i>Spending ${money(p.wants)}</span></div>
          ${p.short.some(s => !s.later) ? `<p class="mc-warn">⚠ Not enough for everything due before ${fmtDate(p.next)}: ${p.short.filter(s => !s.later).map(s => `${esc(s.name)} is ${money(s.missing)} short`).join(', ')}. Bills come first, so the hoard and spending money wait until they’re safe.</p>` : ''}
          ${p.short.some(s => s.later) ? `<p class="mc-soft">Behind on setting aside: ${p.short.filter(s => s.later).map(s => `${esc(s.name)} (${money(s.missing)})`).join(', ')}. Catch up next time or from extra money.</p>` : ''}
          ${p.needs.map(n => line(n.name, n.daily ? 'day to day' : n.varies ? 'about' : 'need', 'var(--mc-need)', money(n.give), n.why)).join('')}
          ${line(jarName(), T.saveStyle === 'leftover' && p.kind !== 'extra' ? 'from leftovers' : 'hoard', 'var(--mc-hoard)', money(p.hoard), p.why.hoard)}
          ${line('Rainy-day chest', 'safety', 'var(--mc-rain)', money(p.rainy), p.why.rainy)}
          ${line('Spending pouch', 'wants', 'var(--mc-want)', money(p.wants), p.why.wants)}
          ${sealBtns(p.hoard)}
        </div>`;
      $('mcSeal').onclick = () => accept(p, false); if ($('mcSealDrop')) $('mcSealDrop').onclick = () => accept(p, true);
      $('mcPlan').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    const fromTxt = def => ($('mcInFrom').value.trim() || def).slice(0, 40);
    function logIt(x) { T.log.unshift({ at: new Date().toISOString(), ...x }); T.log = T.log.slice(0, 200); }
    function showBetweenIn(p) {
      $('mcPlan').innerHTML = `
        <div class="mc-card mc-planc">
          <h3>The Master of Coin’s plan</h3>
          ${bar([[p.toPurse, 'var(--mc-want)'], [p.hoard, 'var(--mc-hoard)'], [p.rainy, 'var(--mc-rain)']])}
          ${line('Into your purse', 'lasts longer', 'var(--mc-want)', money(p.toPurse), p.comfy ? 'Most of it keeps you going.' : 'All of it goes to your purse, to make your money last. That comes first right now.')}
          ${p.hoard ? line(jarName(), 'hoard', 'var(--mc-hoard)', money(p.hoard), 'A tenth for your beast, since you have room to breathe.') : ''}
          ${p.rainy ? line('Rainy-day chest', 'safety', 'var(--mc-rain)', money(p.rainy), 'Topping up the chest a little.') : ''}
          <p class="mc-say">Your money now lasts until <b>${fmtDate(p.after.lasts)}</b> (was ${fmtDate(p.before.lasts)}). You can spend <b>${money(Math.max(0, p.after.perDay))}</b> a day until ${p.after.known ? fmtDate(p.after.until) : 'the end of the month'}.</p>
          ${sealBtns(p.hoard)}
        </div>`;
      const seal = drop => {
        T.cash += p.toPurse; T.rainy += p.rainy;
        logIt({ amount: p.income, from: fromTxt('Coins'), kind: 'extra', hoard: p.hoard, needs: 0, rainy: p.rainy, wants: p.toPurse, dropped: drop && p.hoard > 0 });
        hoardIt(p.hoard, drop, 'Your purse is fuller.');
        $('mcPlan').innerHTML = ''; $('mcInAmt').value = ''; renderLast(); touch();
      };
      $('mcSeal').onclick = () => seal(false); if ($('mcSealDrop')) $('mcSealDrop').onclick = () => seal(true);
    }
    function showFreeIn(p) {
      $('mcPlan').innerHTML = `
        <div class="mc-card mc-planc">
          <h3>The Master of Coin’s plan</h3>
          ${bar([[p.toPouch, 'var(--mc-hold)'], [p.hoard, 'var(--mc-hoard)']])}
          ${line('Holding pouch', 'steady salary', 'var(--mc-hold)', money(p.toPouch), T.salary ? `It holds ${money(p.pouchAfter)} after this: ${p.months.toFixed(1)} months of your ${money(T.salary)} salary. Lean months are covered.` : `It holds ${money(p.pouchAfter)} after this. Set your monthly salary in the Treasury book.`)}
          ${p.hoard ? line(jarName(), 'hoard', 'var(--mc-hoard)', money(p.hoard), 'Your pouch holds over 3 months of salary, so half of the extra goes to the hoard.') : ''}
          <p class="mc-soft">Client money doesn’t get spent straight away. On payday, I pay you ${money(salaryEach())} from the pouch and split it like a regular paycheck.</p>
          ${sealBtns(p.hoard)}
          <div class="row-btns"><button class="btn" id="mcPayMe" type="button">Seal, then pay myself ${money(salaryEach())}</button></div>
        </div>`;
      const seal = drop => {
        T.buffer = p.pouchAfter;
        logIt({ amount: p.income, from: fromTxt('Client'), kind: 'client', hoard: p.hoard, needs: 0, rainy: 0, wants: 0, pouch: p.toPouch, dropped: drop && p.hoard > 0 });
        hoardIt(p.hoard, drop, `${money(p.toPouch)} is in your holding pouch.`); $('mcInAmt').value = ''; touch();
      };
      $('mcSeal').onclick = () => { seal(false); $('mcPlan').innerHTML = ''; };
      if ($('mcSealDrop')) $('mcSealDrop').onclick = () => { seal(true); $('mcPlan').innerHTML = ''; };
      $('mcPayMe').onclick = () => { seal(false); payMyself(); };
    }
    function payMyself() {
      const want = salaryEach(), pay = Math.min(want, T.buffer);
      if (!(want > 0)) { api.toast('Set your monthly salary in the Treasury book first.'); return tab('book'); }
      if (pay <= 0) return api.toast('Your holding pouch is empty. Log a client payment first.');
      const p = plan(pay, 'pay', new Date(), true); p.fromPouch = pay;
      tab('purse'); showPlan(p);
      if (pay < want) api.toast(`The pouch only had ${money(pay)}, less than your ${money(want)} salary. Lean month: bills come first.`);
    }
    // the hoard's share: dropped into the jar now, or kept as "ready for the jar" until you have the money in hand
    async function hoardIt(amount, drop, msg) {
      if (!(amount > 0)) { api.toast('Sealed! ' + msg); return; }
      if (!drop || !J.id) { T.toDrop = (T.toDrop || 0) + amount; touch(); api.toast(`Sealed! ${msg} ${money(amount)} is ready for ${jarName()}.`); return; }
      if (await dropIn(amount, 'Saved with the Master of Coin')) api.toast(`Sealed! ${money(amount)} dropped into ${jarName()}. Your beast is pleased.`);
      else { T.toDrop = (T.toDrop || 0) + amount; touch(); }
      if (TAB === 'pouches') renderPouches();
    }
    async function dropIn(amount, note) {
      if (!J.id) return false;
      try {
        await api.drop(J.id, amount, note);
        await jarLoad();                                    // count your coins again from the jar (the new entry included)
        if (!J.known) T.mine = (T.mine || 0) + amount;
        touch(); return true;
      }
      catch (e) { api.toast(e.message); return false; }
    }
    function accept(p, drop) {
      const old = T.day;
      p.needs.forEach(n => { const b = T.bills[n.i]; if (b && !n.daily) { b.saved = (b.saved || 0) + n.give; b.paid = false; } });
      if (p.kind !== 'extra') T.day = { budget: p.daily, spent: 0, swept: 0, from: p.today, to: p.next, log: [] };
      else T.day = old;
      T.rainy += p.rainy;
      if (p.fromPouch) T.buffer = Math.max(0, T.buffer - p.fromPouch);
      const s = T.spend, keep = p.kind === 'extra' && s.to && day0(s.to) > day0(new Date());
      T.spend = keep ? { ...s, budget: s.budget + p.wants } : { budget: p.wants, spent: 0, swept: 0, from: p.today, to: p.next, log: [] };
      logIt({ amount: p.income, from: p.salaryPay ? 'Salary from the pouch' : fromTxt(WHO[T.who].from), kind: p.salaryPay ? 'salary' : p.kind, hoard: p.hoard, needs: p.needs.reduce((a, n) => a + n.give, 0), rainy: p.rainy, wants: p.wants, dropped: drop && p.hoard > 0 });
      $('mcPlan').innerHTML = ''; $('mcInAmt').value = '';
      touch(); hoardIt(p.hoard, drop, 'The coins are in their pouches.');
      tab('pouches');
    }

    // ---------- between jobs: the "make it last" card on top of the purse page ----------
    function renderLast() {
      if (T.who !== 'between') { $('mcLast').innerHTML = ''; return; }
      const p = lastPlan(), until = p.known ? fmtDate(p.until) : 'the end of the month';
      $('mcLast').innerHTML = `
        <div class="mc-card">
          <h3>Make it last</h3>
          <div class="mc-row">
            <label>Money you have now<input id="mcLcCash" class="in" type="number" min="0" step="any" inputmode="decimal" value="${T.cash || ''}"></label>
            <label>Money expected again on<input id="mcLcBy" class="in" type="date" value="${T.expectBy}" ${T.expectBy ? '' : 'disabled'}></label>
          </div>
          <label class="mc-check"><input type="checkbox" id="mcLcUnk" ${T.expectBy ? '' : 'checked'}> I don’t know yet</label>
          <p class="mc-big">${money(Math.max(0, p.perDay))} <span>a day until ${until}</span></p>
          <p class="${p.lasts < p.until ? 'mc-warn' : 'mc-ok'}">${p.lasts < p.until
            ? `⚠ At ${money(T.floorPerDay)} a day, your money runs out around ${fmtDate(p.lasts)}, before ${until}.${T.rainy ? ` Your rainy-day chest would carry you to ${fmtDate(p.lastsChest)}.` : ''}`
            : `Your money lasts until about ${fmtDate(p.lasts)} at ${money(T.floorPerDay)} a day. You’re covered.`}</p>
          ${p.needs.map(n => line(n.name, 'need', 'var(--mc-need)', money(n.give), n.why)).join('')}
          ${p.short.length ? `<p class="mc-warn">Not enough for: ${p.short.map(s => `${esc(s.name)} (${money(s.missing)} short${s.due ? ', due ' + fmtDate(s.due) : ''})`).join(', ')}.</p>` : ''}
          ${line(jarName(), 'resting', 'var(--mc-hoard)', money(0), 'Your hoard rests while you’re between jobs. Your beast understands.')}
          ${line('Rainy-day chest', 'there for you', 'var(--mc-rain)', money(T.rainy), T.rainy ? `It’s okay to use it: it adds about ${p.chestDays} days. Move some to your purse from Your pouches.` : 'Empty for now.')}
          ${J.id ? `<div class="row-btns"><button class="ghost" id="mcLcToken" type="button">Drop ${money(unit() * 2)} into ${esc(jarName())} anyway</button></div>` : ''}
        </div>`;
      $('mcLcCash').oninput = () => {
        T.cash = numIn($('mcLcCash')); touch();
        clearTimeout(renderLast.t); renderLast.t = setTimeout(() => { if (document.activeElement !== $('mcLcCash')) return; const v = $('mcLcCash').value; renderLast(); const el = $('mcLcCash'); el.focus(); el.value = ''; el.value = v; }, 700);
      };
      $('mcLcBy').onchange = () => { T.expectBy = $('mcLcBy').value; touch(); renderLast(); };
      $('mcLcUnk').onchange = () => { T.expectBy = $('mcLcUnk').checked ? '' : plus(30); touch(); renderLast(); };
      if ($('mcLcToken')) $('mcLcToken').onclick = async () => {
        const a = unit() * 2; if (T.cash < a) return api.toast('Your purse is too light for that right now. That’s okay.');
        if (await dropIn(a, 'A little something')) { T.cash -= a; touch(); api.toast(`${money(a)} for your beast. It wiggles happily.`); renderLast(); }
      };
    }

    // ---------- the purse page, set up for your situation ----------
    function setupPurse() {
      const w = WHO[T.who];
      $('mcKindWrap').hidden = T.who === 'between';
      $('mcInAmtL').textContent = T.who === 'between' ? 'Money came in? (sideline, help, aid)' : T.who === 'student' ? 'How much did you get?' : 'How much came in?';
      if (w.pay) { $('mcKind').children[0].textContent = w.pay; $('mcKind').children[1].textContent = w.extra; }
      $('mcInFrom').value = w.from; $('mcInFrom').placeholder = w.from;
      KIND = T.who === 'between' ? 'extra' : 'pay';
      $('mcKind').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === KIND));
      $('mcPlan').innerHTML = '';
      renderLast();
    }
    function ask() {
      const a = numIn($('mcInAmt')); if (!(a > 0)) { api.toast(T.who === 'student' ? 'How much did you get?' : 'How much came in?'); $('mcInAmt').focus(); return; }
      if (T.who === 'between') return showPlan(incomeBetween(a));
      if (T.who === 'freelance' && KIND === 'pay') return showPlan(incomeFreelance(a));
      showPlan(plan(a, KIND));
    }

    // ---------- pouches ----------
    // the day-to-day pouch: how much of it was meant for the days already gone, and how much was really spent
    function dayState() {
      const d = T.day, now = day0(new Date());
      if (!d.to) return null;
      const total = Math.max(1, daysBetween(d.from, d.to)), gone = Math.min(total, Math.max(0, daysBetween(d.from, now)));
      const meant = d.budget * gone / total, left = d.budget - d.swept - d.spent, daysLeft = Math.max(1, total - gone);
      return { total, gone, meant, left, daysLeft, under: Math.max(0, Math.round(meant - d.spent - d.swept)), over: Math.max(0, -left), ended: gone >= total };
    }
    // what you usually spend on a day-to-day need, from the days you logged (it learns)
    function usual(b) {
      const byDay = {}; (b.logs || []).forEach(x => { byDay[x.d] = (byDay[x.d] || 0) + x.a; });
      const days = Object.keys(byDay).sort().slice(-14);
      if (days.length < 5) return null;
      const avg = Math.round(days.reduce((a, k) => a + byDay[k], 0) / days.length);
      return Math.abs(avg - b.amount) >= Math.max(sc(5), b.amount * .1) ? avg : null;
    }
    function logDaily(i, amt) {
      const b = T.bills[i], a = Math.max(0, amt); if (!b) return;
      b.logs = (b.logs || []).concat({ d: iso(new Date()), a }).slice(-40);
      T.day.spent += a; T.day.log.unshift({ name: b.name, a, at: new Date().toISOString() }); T.day.log = T.day.log.slice(0, 30);
      if (T.who === 'between') T.cash -= a;
      const diff = b.amount - a;
      api.toast(a === 0 ? `${zeroWord(b.name)}! That’s ${money(b.amount)} saved today.` : diff > 0 ? `${money(a)} on ${b.name}. ${money(diff)} less than usual: nice.` : diff < 0 ? `${money(a)} on ${b.name}, ${money(-diff)} more than usual. It happens.` : `${money(a)} on ${b.name}.`);
      touch(); renderPouches();
    }
    async function sweep(amount) {
      if (!(amount > 0)) return;
      if (!(await dropIn(amount, 'Leftovers ✨'))) return;
      const fromBills = Math.min(T.leftover, amount), fromDay = amount - fromBills;
      T.leftover -= fromBills; T.day.swept += fromDay;
      logIt({ amount, from: 'Leftovers', kind: 'sweep', hoard: amount, needs: 0, rainy: 0, wants: 0, dropped: true });
      touch(); api.toast(`${money(amount)} of leftovers swept into ${jarName()}. Every bit counts!`); renderPouches();
    }
    function renderPouches() {
      const s = T.spend, ds = dayState(), now = day0(new Date());
      const over = ds ? ds.over : 0;                                    // day-to-day overspending is covered by spending money
      const left = s.budget - s.spent - over;
      const total = s.to ? Math.max(1, daysBetween(s.from, s.to)) : 1, gone = s.to ? Math.min(total, Math.max(0, daysBetween(s.from, now))) : 0;
      const ended = !!s.to && gone >= total;
      const daysLeft = Math.max(1, total - gone), perDay = left / daysLeft, pace = s.budget * gone / total;
      const reserved = T.bills.reduce((a, b) => a + (b.every === 'daily' ? 0 : b.saved || 0), 0), rainyGoal = monthNeeds() * T.rainyMonths;
      const between = T.who === 'between', lp = between ? lastPlan() : null, daily = T.bills.map((b, i) => [b, i]).filter(([b]) => b.every === 'daily' && b.amount > 0);
      const leftovers = J.id ? (ds ? ds.under : 0) + T.leftover : 0;
      const learn = daily.map(([b, i]) => [b, i, usual(b)]).filter(x => x[2] !== null);
      const sbtn = 'btn sm';
      $('mcT-pouches').innerHTML = `
        <div class="mc-pouches">
          ${between ? `<div class="mc-pouch" style="background:var(--mc-want)"><div class="k">Your purse</div><div class="v">${money(T.cash)}</div><div class="k">${money(Math.max(0, lp.perDay))} a day · lasts to ${fmtDate(lp.lasts)}</div></div>`
            : `<div class="mc-pouch" style="background:var(--mc-want)"><div class="k">Spending pouch</div><div class="v">${money(left)}</div><div class="k">${!s.to ? 'Ask the Master of Coin first' : ended ? `Your ${word()} period ended ${fmtDate(s.to)}` : `${money(perDay)} a day · ${daysLeft} day${daysLeft > 1 ? 's' : ''} to go`}</div></div>`}
          ${!between && ds && daily.length ? `<div class="mc-pouch" style="background:var(--mc-day)"><div class="k">Day to day</div><div class="v">${money(Math.max(0, ds.left))}</div><div class="k">${ds.ended ? 'for ' : `${money(Math.max(0, ds.left) / ds.daysLeft)} a day for `}${esc(daily.map(([b]) => b.name.toLowerCase()).join(', '))}</div></div>` : ''}
          ${T.who === 'freelance' ? `<div class="mc-pouch" style="background:var(--mc-hold)"><div class="k">Holding pouch</div><div class="v">${money(T.buffer)}</div><div class="k">${T.salary ? `${(T.buffer / T.salary).toFixed(1)} months of your ${money(T.salary)} salary` : 'Set your salary in the Treasury book'}</div></div>` : ''}
          <div class="mc-pouch" style="background:var(--mc-need)"><div class="k">Set aside for bills</div><div class="v">${money(reserved)}</div><div class="k">Don’t touch: it’s spoken for</div></div>
          <div class="mc-pouch" style="background:var(--mc-rain)"><div class="k">Rainy-day chest</div><div class="v">${money(T.rainy)}</div><div class="mc-meter"><div style="width:${Math.min(100, T.rainy / (rainyGoal || 1) * 100)}%"></div></div><div class="k">of ${money(rainyGoal)}</div></div>
          ${J.id ? `<div class="mc-pouch" style="background:var(--mc-hoard)"><div class="k">Your coins in ${esc(jarName())}${between ? ' (resting)' : ''}</div><div class="v">${money(saved())}</div>${T.goal ? `<div class="mc-meter"><div style="width:${Math.min(100, saved() / T.goal * 100)}%"></div></div><div class="k">of your ${money(T.goal)} goal</div>` : ''}</div>` : ''}
        </div>
        ${T.toDrop > 0 && J.id ? `<div class="mc-card mc-gold"><h3>Ready for ${esc(jarName())}: ${money(T.toDrop)}</h3>
          <p class="mc-say">The hoard’s share from your sealed plans. Drop it in once you have the money in hand.</p>
          <div class="row-btns"><button class="cta sm" id="mcDropNow" type="button">Drop ${money(T.toDrop)} in</button><button class="ghost" id="mcDropSkip" type="button">I spent it after all</button></div></div>` : ''}
        ${!between && leftovers > 0 ? `<div class="mc-card mc-gold">
          <h3>✨ Leftovers: ${money(leftovers)}</h3>
          <p class="mc-say">${[ds && ds.under ? `${money(ds.under)} you didn’t spend on day-to-day needs (walking, skipping, cheaper rides)` : '', T.leftover ? `${money(T.leftover)} left over from bills that came in lower` : ''].filter(Boolean).join(', and ')}. ${T.saveStyle === 'leftover' ? 'This is how you save: sweep it into your jar.' : 'Sweep it into your jar, or keep it for later.'}</p>
          <div class="row-btns"><button class="cta sm" id="mcSweep" type="button">Sweep ${money(leftovers)} into ${esc(jarName())}</button></div></div>` : ''}
        ${learn.map(([b, i, avg]) => `<div class="mc-card"><h3>I’ve noticed something</h3>
          <p class="mc-say">You usually spend about <b>${money(avg)}</b> a day on ${esc(b.name.toLowerCase())}, not ${money(b.amount)}. Plan with ${money(avg)} from now on?</p>
          <div class="row-btns"><button class="btn" data-learn="${i}" data-v="${avg}" type="button">Use ${money(avg)}</button><button class="ghost" data-learnno="${i}" type="button">Keep ${money(b.amount)}</button></div></div>`).join('')}
        ${daily.length && (between || ds) ? `<div class="mc-card"><h3>Today</h3>
          <p class="mc-soft">One tap is enough, or log nothing and just keep an eye on what’s left.${over ? ` <span class="mc-warnin">Day-to-day costs ran ${money(over)} over (overcharging happens): it came out of your spending money.</span>` : ''}</p>
          ${daily.map(([b, i]) => `<div class="mc-daily"><p><b>${esc(b.name)}</b> <small>usually about ${money(b.amount)} a day</small></p>
            <div class="mc-dbtns"><button class="${sbtn}" data-dl="${i}" data-v="${b.amount}" type="button">${money(b.amount)}</button><button class="${sbtn}" data-dl="${i}" data-v="0" type="button">${zeroWord(b.name)} · ${money(0)}</button>
              <span class="mc-other"><input class="in" data-dlx="${i}" type="number" min="0" step="any" inputmode="decimal" placeholder="Other ${esc(sym())}" aria-label="Other amount for ${esc(b.name)}"><button class="ghost" data-dlgo="${i}" type="button">Log</button></span></div></div>`).join('')}
          ${T.day.log.slice(0, 6).map(x => `<div class="mc-line"><b>${esc(x.name)}</b><span class="mc-amt">${x.a ? '−' + money(x.a) : money(0) + ' ✓'}</span></div>`).join('')}
        </div>` : ''}
        ${T.who === 'freelance' ? `<div class="mc-card"><h3>Payday</h3><p class="mc-say">Pay yourself ${money(salaryEach())} ${T.rhythm === 'semi' ? 'twice a month' : 'once a month'} from the holding pouch. It’s split like a regular paycheck.</p><div class="row-btns"><button class="cta sm" id="mcPayMe2" type="button">Pay myself ${money(salaryEach())}</button></div></div>` : ''}
        ${between && T.rainy > 0 ? `<div class="mc-card"><h3>Use the rainy-day chest</h3><p class="mc-say">That’s what it’s for. Move some into your purse when you need it.</p><div class="mc-row"><input id="mcChAmt" class="in" type="number" min="0" step="any" inputmode="decimal" placeholder="${Math.round(Math.min(T.rainy, sc(1000)))}" aria-label="Amount to move"><button class="btn" id="mcChGo" type="button">Move to my purse</button></div></div>` : ''}
        ${!between && s.to ? `<div class="mc-card">
          <h3>Other spending</h3>
          <p class="${s.spent + over > pace + 1 ? 'mc-warn' : 'mc-ok'}">${ended ? `This ${word()} period is over. Ask the Master of Coin when money comes in.` : s.spent + over > pace + 1
            ? `You’re ${money(s.spent + over - pace)} ahead of pace. Keep it to ${money(Math.max(0, perDay))} a day and you’ll make it.`
            : `On track. You can spend ${money(perDay)} a day until ${fmtDate(s.to)}.`}</p>
          <div class="mc-row"><label>Spent<input id="mcSpAmt" class="in" type="number" min="0" step="any" inputmode="decimal" placeholder="0"></label><label>On<input id="mcSpOn" class="in" maxlength="40" placeholder="Milk tea"></label></div>
          <div class="row-btns"><button class="btn" id="mcSpGo" type="button">Take from the pouch</button></div>
          ${(s.log || []).slice(0, 8).map(x => `<div class="mc-line"><b>${esc(x.on || 'Spent')}</b><span class="mc-amt">−${money(x.amount)}</span></div>`).join('')}
        </div>` : ''}
        ${between ? `<div class="mc-card"><h3>Other spending</h3><div class="mc-row"><label>Spent<input id="mcSpAmt" class="in" type="number" min="0" step="any" inputmode="decimal" placeholder="0"></label><label>On<input id="mcSpOn" class="in" maxlength="40" placeholder="Groceries"></label></div><div class="row-btns"><button class="btn" id="mcSpGo" type="button">Take from my purse</button></div></div>` : ''}
        ${T.bills.some(b => b.every !== 'daily' && b.amount > 0) ? `<div class="mc-card">
          <h3>Bills</h3>
          ${T.bills.map((b, i) => [b, i]).filter(([b]) => b.every !== 'daily' && b.amount > 0).map(([b, i]) => `<div class="mc-bill ${b.paid ? 'paid' : ''}"><div class="n">${esc(b.name)} <small>${billWhen(b)} · ${money(b.saved || 0)} set aside</small></div>${b.every === 'varies' && !b.paid
            ? `<span class="mc-other"><input class="in" data-real="${i}" type="number" min="0" step="any" inputmode="decimal" placeholder="Real ${esc(sym())}" aria-label="The real amount of the ${esc(b.name)} bill"><button class="ghost" data-paidv="${i}" type="button">Paid</button></span>`
            : `<button class="ghost" data-pay="${i}" type="button">${b.paid ? 'Done ✓' : b.every === 'week' || b.every === 'pay' ? 'Used up' : 'Mark paid'}</button>`}</div>`).join('')}
        </div>` : ''}`;
      const on = (sel, f) => $('mcT-pouches').querySelectorAll(sel).forEach(b => { b.onclick = () => f(b); });
      on('[data-dl]', b => logDaily(+b.dataset.dl, +b.dataset.v));
      on('[data-dlgo]', b => { const el = $('mcT-pouches').querySelector(`[data-dlx="${b.dataset.dlgo}"]`); if (el.value !== '' && numIn(el) >= 0) logDaily(+b.dataset.dlgo, numIn(el)); });
      on('[data-learn]', b => { const x = T.bills[+b.dataset.learn]; x.amount = +b.dataset.v; x.logs = []; touch(); api.toast('Done. I’ll plan with that from now on.'); renderPouches(); });
      on('[data-learnno]', b => { T.bills[+b.dataset.learnno].logs = []; touch(); renderPouches(); });
      on('[data-paidv]', b => {
        const i = +b.dataset.paidv, bill = T.bills[i], real = numIn($('mcT-pouches').querySelector(`[data-real="${i}"]`));
        if (!(real > 0)) return api.toast('Type the amount on the bill first.');
        const had = bill.saved || 0; bill.hist = (bill.hist || []).concat(real).slice(-6); bill.paid = true; bill.saved = 0;
        let msg;
        if (real <= had) { if (!between) T.leftover += had - real; msg = `${bill.name}: ${money(real)}. ${had - real ? `${money(had - real)} left over${between ? ' stays in your purse' : ', ready to sweep into your jar'}.` : 'Exactly what was set aside.'}`; }
        else { if (between) T.cash -= real - had; else T.spend.spent += real - had; msg = `${bill.name}: ${money(real)}, ${money(real - had)} more than set aside. It came out of your ${between ? 'purse' : 'spending money'}.`; }
        touch(); api.toast(msg + ` Next time I’ll plan about ${money(est(bill))}.`); renderPouches();
      });
      on('[data-pay]', b => {
        const bill = T.bills[+b.dataset.pay];
        if (!bill.paid) {
          bill.paid = true;
          if (between && (bill.saved || 0) < bill.amount) T.cash -= bill.amount - (bill.saved || 0);
          bill.saved = bill.every === 'month' || bill.every === 'once' ? Math.max(0, (bill.saved || 0) - bill.amount) : 0;
          api.toast(`${bill.name} done. One less worry.`);
        } else bill.paid = false;
        touch(); renderPouches();
      });
      if ($('mcSweep')) $('mcSweep').onclick = () => sweep(leftovers);
      if ($('mcDropNow')) $('mcDropNow').onclick = async () => {
        const a = T.toDrop; $('mcDropNow').disabled = true;
        if (await dropIn(a, 'Saved with the Master of Coin')) { T.toDrop = 0; touch(); api.toast(`${money(a)} dropped into ${jarName()}. Your beast is pleased.`); }
        renderPouches();
      };
      if ($('mcDropSkip')) $('mcDropSkip').onclick = () => { const a = T.toDrop; T.toDrop = 0; touch(); renderPouches(); api.toast('Okay. Next time, then.', () => { T.toDrop = a; touch(); renderPouches(); }); };
      if ($('mcSpGo')) $('mcSpGo').onclick = () => {
        const a = numIn($('mcSpAmt')); if (!(a > 0)) return $('mcSpAmt').focus();
        if (between) { T.cash -= a; api.toast(T.cash < 0 ? 'Your purse is empty! Time for the rainy-day chest.' : `${money(a)} spent. ${money(T.cash)} left in your purse.`); }
        else { T.spend.spent += a; T.spend.log = [{ amount: a, on: $('mcSpOn').value.trim().slice(0, 40) }].concat(T.spend.log || []).slice(0, 50); if (T.spend.spent + over > T.spend.budget) api.toast('The spending pouch is empty. Anything more comes from somewhere it shouldn’t!'); }
        touch(); renderPouches();
      };
      if ($('mcPayMe2')) $('mcPayMe2').onclick = payMyself;
      if ($('mcChGo')) $('mcChGo').onclick = () => { const a = Math.min(T.rainy, numIn($('mcChAmt')) || Math.min(T.rainy, sc(1000))); T.rainy -= a; T.cash += a; touch(); api.toast(`${money(a)} moved to your purse.`); renderPouches(); };
    }
    const billWhen = b => b.every === 'month' ? `${money(b.amount)} monthly, due the ${b.due}${ordinal(b.due)}`
      : b.every === 'varies' ? `about ${money(est(b))} monthly, due the ${b.due}${ordinal(b.due)}${b.hist && b.hist.length ? `, last ${money(b.hist[b.hist.length - 1])}` : ''}`
      : b.every === 'once' ? `${money(b.amount)} once, due ${b.date ? fmtDate(b.date) : '(no date)'}`
      : b.every === 'week' ? `${money(b.amount)} a week` : `${money(b.amount)} each ${payday()}`;

    // ---------- your needs, as editable rows (in the walkthrough and the Treasury book) ----------
    const EVERY = () => [['daily', 'Day to day'], ['varies', 'Bill that varies'], ['month', 'Fixed monthly'], ['week', 'Fixed weekly'], ['pay', T.who === 'student' ? 'Each allowance' : 'Each payday'], ['once', 'One-time']];
    function billRows() {
      return T.bills.map((b, i) => `<div class="mc-edit">
        <input class="in" data-b="${i}" data-f="name" maxlength="40" value="${esc(b.name)}" placeholder="${T.who === 'student' ? 'Fare, lunch, project…' : 'Rent, food, fare…'}" aria-label="Name">
        <input class="in" data-b="${i}" data-f="amount" type="number" min="0" step="any" inputmode="decimal" value="${b.amount || ''}" placeholder="${b.every === 'daily' ? esc(sym()) + ' a day' : b.every === 'varies' ? 'about ' + esc(sym()) : esc(sym())}" aria-label="${b.every === 'daily' ? 'About how much a day' : b.every === 'varies' ? 'About how much' : 'Amount'}">
        <select class="in" data-b="${i}" data-f="every" aria-label="What kind">${EVERY().map(([v, n]) => `<option value="${v}" ${b.every === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
        ${b.every === 'once' ? `<input class="in" data-b="${i}" data-f="date" type="date" value="${b.date || ''}" aria-label="Due date">`
          : `<input class="in" data-b="${i}" data-f="due" type="number" min="1" max="31" value="${b.every === 'month' || b.every === 'varies' ? b.due || '' : ''}" placeholder="${b.every === 'daily' ? 'per day' : b.every === 'month' || b.every === 'varies' ? 'Due day' : '—'}" aria-label="Due day of the month" ${b.every === 'month' || b.every === 'varies' ? '' : 'disabled'}>`}
        <button class="ghost mc-x" data-del="${i}" type="button" aria-label="Remove ${esc(b.name || 'this need')}">✕</button></div>`).join('');
    }
    function wireBills(box, again) {
      box.oninput = box.onchange = e => {
        const el = e.target, b = T.bills[+el.dataset.b]; if (!b || !el.dataset.f) return;
        let v = el.type === 'number' ? Math.max(0, numIn(el)) : el.value;
        if (el.dataset.f === 'due') v = Math.min(31, Math.max(1, Math.round(v) || 1));
        b[el.dataset.f] = v; T.edited = true; touch();
        if (el.dataset.f === 'every' && e.type === 'change') { if (b.every === 'once' && !b.date) b.date = plus(14); if ((b.every === 'month' || b.every === 'varies') && !b.due) b.due = 1; b.hist = b.hist || []; b.logs = b.logs || []; again(); }
      };
      box.onclick = e => { const d = e.target.closest('[data-del]'); if (d) { T.bills.splice(+d.dataset.del, 1); T.edited = true; touch(); again(); } };
    }
    const addNeed = () => { T.bills.push(need('', T.who === 'student' ? 'daily' : 'month', { due: 1 })); T.edited = true; touch(); };

    // ---------- treasury book (your settings) ----------
    function rhythmOptions() {
      return T.who === 'student' ? [['daily', 'Every day (daily baon)'], ['weekly', 'Every week'], ['semi', 'Twice a month'], ['monthly', 'Once a month']]
        : T.who === 'freelance' ? [['monthly', 'Pay myself once a month'], ['semi', 'Pay myself twice a month']]
        : [['weekly', 'Every week'], ['biweekly', 'Every 2 weeks'], ['semi', 'Twice a month (15th and end of month)'], ['monthly', 'Once a month'], ['irregular', 'It changes']];
    }
    function setWho(w) {
      T.who = w;
      if (!T.ready) T.rhythm = { work: 'semi', student: 'weekly', between: 'monthly', freelance: 'monthly' }[w];
      if (!rhythmOptions().some(([v]) => v === T.rhythm)) T.rhythm = rhythmOptions()[0][0];
      if (!T.ready) {   // first time: sensible starting answers for this situation (you can change them all)
        if (!T.edited) T.bills = STARTER[w]();
        T.saveStyle = w === 'student' ? 'leftover' : 'percent'; T.minPct = w === 'student' ? 5 : w === 'between' ? 0 : 10;
        T.floorPerDay = sc(w === 'student' ? 30 : w === 'between' ? 80 : 150);
      }
      if (w === 'freelance' && !T.salary && T.ready) T.salary = suggestSalary();   // first time, it's suggested once your needs are in
      touch();
    }
    const jarOpts = () => api.jars().map(j => `<option value="${esc(j.id)}" ${j.id === T.jar ? 'selected' : ''}>${esc(j.pet_name)} · ${esc(j.name)}</option>`).join('');
    async function setJar(id) {
      T.jar = id; touch(); await jarLoad(); if (!T.goal && J.goal) T.goal = Math.round(J.goal / Math.max(1, J.members)); touch();
    }
    function renderBook() {
      $('mcT-book').innerHTML = `
        <div class="mc-card mc-form">
          <label>Where do your coins come from?<select id="mcBWho" class="in">${Object.entries(WHO).map(([k, w]) => `<option value="${k}" ${T.who === k ? 'selected' : ''}>${w.icon} ${w.name}: ${w.blurb}</option>`).join('')}</select></label>
          ${T.who === 'between' ? `<div class="mc-row">
            <label>Money you have now<input id="mcBCash" class="in" type="number" min="0" step="any" inputmode="decimal" value="${T.cash || ''}"></label>
            <label>Money expected again on<input id="mcBExp" class="in" type="date" value="${T.expectBy}"></label></div>`
          : `<label>${T.who === 'student' ? 'How often do you get your allowance?' : T.who === 'freelance' ? 'Your steady salary' : 'When do you usually get paid?'}<select id="mcBRh" class="in">${rhythmOptions().map(([v, n]) => `<option value="${v}" ${T.rhythm === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`}
          ${T.who === 'freelance' ? `<div class="mc-row"><label>Pay myself each month<input id="mcBSal" class="in" type="number" min="0" step="any" inputmode="decimal" value="${T.salary || ''}"></label><label>Holding pouch now<input id="mcBBuf" class="in" type="number" min="0" step="any" inputmode="decimal" value="${T.buffer || ''}"></label></div>` : ''}
          <div class="mc-row">
            <label>How to save<select id="mcBStyle" class="in"><option value="percent" ${T.saveStyle !== 'leftover' ? 'selected' : ''}>A set amount every time</option><option value="leftover" ${T.saveStyle === 'leftover' ? 'selected' : ''}>Save what’s left</option></select></label>
            <label>Always save at least<select id="mcBMin" class="in" ${T.saveStyle === 'leftover' ? 'disabled' : ''}>${[0, 5, 10, 15, 20, 25, 30].map(v => `<option value="${v}" ${T.minPct === v ? 'selected' : ''}>${v}% of every ${word()}</option>`).join('')}</select></label>
            <label>Leave me at least, per day<input id="mcBFloor" class="in" type="number" min="0" step="any" inputmode="decimal" value="${T.floorPerDay || ''}"></label>
          </div>
          <div class="mc-row">
            <label>The jar it feeds<select id="mcBJar" class="in">${jarOpts()}</select></label>
            <label>Your goal in it<input id="mcBGoal" class="in" type="number" min="0" step="any" inputmode="decimal" value="${T.goal || ''}"></label>
            <label>Reach it by<input id="mcBBy" class="in" type="date" value="${T.goalBy}"></label>
          </div>
          <div class="mc-row">
            <label>Rainy-day chest should hold<select id="mcBRain" class="in">${[1, 2, 3, 6].map(v => `<option value="${v}" ${T.rainyMonths === v ? 'selected' : ''}>${v} month${v > 1 ? 's' : ''} of bills</option>`).join('')}</select></label>
            <label>It holds now<input id="mcBRainNow" class="in" type="number" min="0" step="any" inputmode="decimal" value="${T.rainy || ''}"></label>
          </div>
        </div>
        <div class="mc-card"><h3>Your needs</h3><div id="mcBBills">${billRows()}</div>
          <div class="row-btns"><button class="ghost" id="mcBAdd" type="button">+ Add a need</button></div></div>
        <p class="small mc-note">${local ? 'Kept on this phone only for now: the 1.6 database update (supabase/v7-coin.sql) hasn’t been applied yet. ' : ''}Only you can see this book. Amounts are in ${esc(T.cur)}, the currency of the jar it feeds.</p>`;
      const on = (id, f, ev = 'oninput') => { if ($(id)) $(id)[ev] = () => { f(); touch(); }; };
      on('mcBWho', () => { setWho($('mcBWho').value); setupPurse(); renderBook(); }, 'onchange');
      on('mcBRh', () => { T.rhythm = $('mcBRh').value; }, 'onchange');
      on('mcBCash', () => { T.cash = numIn($('mcBCash')); }); on('mcBExp', () => { T.expectBy = $('mcBExp').value; }, 'onchange');
      on('mcBSal', () => { T.salary = numIn($('mcBSal')); }); on('mcBBuf', () => { T.buffer = numIn($('mcBBuf')); });
      on('mcBMin', () => { T.minPct = +$('mcBMin').value; }, 'onchange'); on('mcBStyle', () => { T.saveStyle = $('mcBStyle').value; renderBook(); }, 'onchange'); on('mcBFloor', () => { T.floorPerDay = numIn($('mcBFloor')); });
      on('mcBJar', () => { setJar($('mcBJar').value).then(renderBook); }, 'onchange');
      on('mcBGoal', () => { T.goal = numIn($('mcBGoal')); }); on('mcBBy', () => { T.goalBy = $('mcBBy').value; }, 'onchange');
      on('mcBRain', () => { T.rainyMonths = +$('mcBRain').value; }, 'onchange'); on('mcBRainNow', () => { T.rainy = numIn($('mcBRainNow')); });
      wireBills($('mcBBills'), renderBook);
      $('mcBAdd').onclick = () => { addNeed(); renderBook(); const ins = $('mcBBills').querySelectorAll('input[data-f=name]'); if (ins.length) ins[ins.length - 1].focus(); };
    }

    // ---------- coin log ----------
    function renderHist() {
      const swept = T.log.filter(x => x.kind === 'sweep').reduce((a, x) => a + x.amount, 0);
      const tot = T.log.reduce((a, x) => a + (x.kind === 'sweep' ? 0 : x.amount), 0), sv = T.log.reduce((a, x) => a + (x.hoard || 0) + (x.rainy || 0), 0);
      const tagOf = k => ({ extra: ['extra', 'var(--mc-rain)'], client: ['client', 'var(--mc-hold)'], salary: ['salary', 'var(--mc-want)'], sweep: ['leftovers ✨', 'var(--mc-hoard)'] }[k] || [word(), 'var(--mc-need)']);
      $('mcT-hist').innerHTML = `<div class="mc-card">
        ${T.log.length ? `<p class="mc-say">So far: <b>${money(tot)}</b> came in, <b>${money(sv)}</b> saved${swept ? `, ${money(swept)} of it from leftovers` : ''}.</p>` : '<p class="empty">No coins logged yet. Tell the Master of Coin when money comes in.</p>'}
        ${T.log.map(x => { const [t, c] = tagOf(x.kind); return `<div class="mc-line"><b>${esc(x.from)} <span class="mc-tag" style="background:${c}">${t}</span></b><span class="mc-amt">${money(x.amount)}</span><small>${fmtDate(x.at)} · ${x.kind === 'sweep' ? 'money you didn’t need, swept into your jar' : x.kind === 'client' ? `holding pouch ${money(x.pouch || 0)} · hoard ${money(x.hoard)}` : `bills ${money(x.needs)} · hoard ${money(x.hoard)}${x.dropped ? ' (dropped in)' : ''} · rainy day ${money(x.rainy)} · ${x.kind === 'extra' && T.who === 'between' ? 'purse' : 'spending'} ${money(x.wants)}`}</small></div>`; }).join('')}
      </div>`;
    }

    // ---------- the first-time walkthrough (and "How does this work?") ----------
    const pickList = (id, items, curv) => `<div class="mc-pick" id="${id}">${items.map(([v, n, h]) => `<button type="button" data-v="${v}" aria-pressed="${curv === v}">${n}${h ? `<small>${h}</small>` : ''}</button>`).join('')}</div>`;
    const SPLIT = {
      work: [['var(--mc-need)', 'Bills', 'Anything due before your next pay is covered in full. Bigger bills due later get a share each payday, so they never land on one paycheck.'],
        ['var(--mc-hoard)', 'Your hoard', () => T.saveStyle === 'leftover' ? 'Nothing up front. It’s fed from your leftovers instead.' : `Enough to reach your goal on time, and never less than your ${T.minPct}%. On a big payday, it gets a bit extra.`],
        ['var(--mc-rain)', 'Rainy-day chest', 'A little each time, until it’s full.'],
        ['var(--mc-want)', 'Spending money', 'The rest is yours, shown as how much you can spend each day until payday. Log what you spend and I’ll warn you if you’re going too fast.']],
      student: [['var(--mc-need)', 'Fare, food, load and school costs', 'What you need until your next allowance is covered first. Projects, fees and field trips get a share each time, so they’re ready when they’re due.'],
        ['var(--mc-hoard)', 'Your hoard', () => T.saveStyle === 'leftover' ? 'Fed from your leftovers: walk, skip, find it cheaper, and sweep the difference in. Small amounts add up!' : `A gentle ${T.minPct}%, or what your goal needs. Small amounts add up!`],
        ['var(--mc-rain)', 'Rainy-day chest', 'A little, for surprises.'],
        ['var(--mc-want)', 'Spending money', 'The rest is yours, shown as how much you can spend each day. Gifts and prizes count as extra money: half goes to your hoard.']],
      between: [['var(--mc-need)', 'Bills', 'Everything due before money comes in again is set aside from the money you have now, soonest first.'],
        ['var(--mc-want)', 'A daily budget', 'What’s left, divided by the days until money comes in. I’ll also tell you how long your money lasts, and warn you early if it won’t be long enough.'],
        ['var(--mc-rain)', 'Rainy-day chest', 'It’s there for you now. Use it if you need to; I’ll show how many days it adds.'],
        ['var(--mc-hoard)', 'Your hoard rests', 'No saving needed right now. Your beast understands. You can still drop in a little if you like.']],
      freelance: [['var(--mc-hold)', 'Holding pouch', 'Client payments go here first, not straight into your spending.'],
        ['var(--mc-want)', 'A steady salary', 'On your payday, I pay you the same amount from the pouch, so good months cover lean ones.'],
        ['var(--mc-need)', 'Split like a paycheck', 'Your salary is split the usual way: bills, then your hoard, the rainy-day chest, and spending money.'],
        ['var(--mc-hoard)', 'Extra for the hoard', 'When the pouch holds more than 3 months of salary, half of what’s extra goes to your hoard.']]
    };
    const pressed = (box, b) => box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    const WZ = [
      { t: 'Greetings! I am your Master of Coin', body: () => `
          <p class="mc-say">Whenever money comes in, tell me how much. I’ll split it for you: your bills are covered first, your hoard gets fed, a little goes into a rainy-day chest, and I tell you how much is safe to spend each day.</p>
          <p class="mc-say">First, a few questions so I know your treasury. It takes about a minute, and you can change any answer later in the <b>Treasury book</b>.</p>
          <p class="mc-say mc-mut">🔒 This is private. Only you see your income and your plan; your party only sees the coins you drop into a shared jar.</p>` },
      { t: 'Where do your coins come from?', body: () => `
          <p class="mc-say">Pick what fits you right now. You can change it anytime, say, when you graduate or find a job.</p>
          ${pickList('mcWzWho', Object.entries(WHO).map(([k, w]) => [k, `${w.icon} ${w.name}`, w.blurb]), T.who)}`,
        wire: () => { $('mcWzWho').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; setWho(b.dataset.v); setupPurse(); wzShow(); }; } },
      { t: () => T.who === 'between' ? 'How much money do you have?' : T.who === 'freelance' ? 'Your steady salary' : T.who === 'student' ? 'How often do you get your allowance?' : 'When do you usually get paid?',
        body: () => T.who === 'between' ? `
          <p class="mc-say">With no payday coming, I’ll plan from the money you have now and make it last.</p>
          <label>Money you have now (not counting savings)<input id="mcWzCash" class="in" type="number" min="0" step="any" inputmode="decimal" value="${T.cash || ''}"></label>
          <label>When do you expect money again?<input id="mcWzExp" class="in" type="date" value="${T.expectBy}" ${T.expectBy ? '' : 'disabled'}></label>
          <label class="mc-check"><input type="checkbox" id="mcWzUnk" ${T.expectBy ? '' : 'checked'}> I don’t know yet (I’ll plan a month at a time)</label>`
        : T.who === 'freelance' ? `
          <p class="mc-say">Your income changes, so client payments go into a <b>holding pouch</b>, and I pay you a steady salary from it.</p>
          ${pickList('mcWzRh', rhythmOptions(), T.rhythm)}
          <label>How much do you have from clients right now?<input id="mcWzBuf" class="in" type="number" min="0" step="any" inputmode="decimal" value="${T.buffer || ''}"></label>`
        : `<p class="mc-say">I plan each ${T.who === 'student' ? 'allowance' : 'payment'} to last until the next one.</p>${pickList('mcWzRh', rhythmOptions(), T.rhythm)}`,
        wire: () => {
          if ($('mcWzRh')) $('mcWzRh').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; T.rhythm = b.dataset.v; pressed($('mcWzRh'), b); touch(); };
          if ($('mcWzCash')) { $('mcWzCash').oninput = () => { T.cash = numIn($('mcWzCash')); touch(); }; $('mcWzExp').onchange = () => { T.expectBy = $('mcWzExp').value; touch(); }; $('mcWzUnk').onchange = () => { T.expectBy = $('mcWzUnk').checked ? '' : plus(30); touch(); wzShow(); }; }
          if ($('mcWzBuf')) $('mcWzBuf').oninput = () => { T.buffer = numIn($('mcWzBuf')); touch(); };
        } },
      { t: 'What do you need to pay for?', body: () => `
          <p class="mc-say">Not everything costs the same every time, so pick the kind that fits:</p>
          <ul class="mc-say mc-kinds">
            <li><b>Day to day</b>: fare, lunch, snacks. Just about how much a day. Walk or skip, and what’s left is yours.</li>
            <li><b>Bill that varies</b>: electricity, water. About how much; I keep a little cushion and learn from your real bills.</li>
            <li><b>Fixed</b>: the same price every time, like rent${T.who === 'student' ? '' : ' or internet'}.</li>
            <li><b>One-time</b>: ${T.who === 'student' ? 'projects, fees, field trips' : 'a repair, a gift, a fee'}, with the date it’s due.</li></ul>
          <p class="mc-say mc-mut">Leave the amount blank for anything you don’t pay for, and it’s left out.</p>
          <div id="mcWzBills">${billRows()}</div>
          <div class="row-btns"><button class="ghost" id="mcWzAdd" type="button">+ Add a need</button></div>`,
        wire: () => { wireBills($('mcWzBills'), wzShow); $('mcWzAdd').onclick = () => { addNeed(); wzShow(); const ins = $('mcWzBills').querySelectorAll('input[data-f=name]'); ins[ins.length - 1].focus(); }; } },
      { t: 'What are you saving for?', body: () => `
          ${T.who === 'between' ? '<p class="mc-say">While you’re between jobs, your hoard <b>rests</b>: I won’t ask you to save. Set your goal anyway, and I’ll pick it back up when money comes in again.</p>'
            : `<p class="mc-say">Your hoard is the jar your beast lives in. Tell me your goal and when you want to reach it, and I’ll work out how much each ${payday()} puts in.</p>`}
          ${api.jars().length > 1 ? `<label>The jar it feeds<select id="mcWzJar" class="in">${jarOpts()}</select></label>` : ''}
          <div class="mc-row"><label>Your goal in ${esc(jarName())}<input id="mcWzGoal" class="in" type="number" min="0" step="any" inputmode="decimal" value="${T.goal || ''}"></label><label>Reach it by<input id="mcWzBy" class="in" type="date" value="${T.goalBy}"></label></div>
          ${J.members > 1 ? `<p class="small">The jar’s goal is ${money(J.goal)}, shared by ${J.members} people, so I suggested your part.</p>` : ''}
          ${T.who === 'between' ? '' : `<p class="lbl mc-lbl">How would you like to save?</p>
          ${pickList('mcWzStyle', [['percent', 'A set amount every time', 'Some goes in first, every time money comes in. Steady and automatic.'], ['leftover', 'Save what’s left', 'Nothing taken up front. Whatever you don’t need goes to your jar. Good when money is tight.']], T.saveStyle)}
          <div id="mcWzMinBox" ${T.saveStyle === 'leftover' ? 'hidden' : ''}><label>Even if the goal is far off, always save at least
          <select id="mcWzMin" class="in">${[5, 10, 15, 20, 25, 30].map(v => `<option value="${v}" ${T.minPct === v ? 'selected' : ''}>${v}% of every ${word()}${v === (T.who === 'student' ? 5 : 10) ? ' (suggested)' : ''}</option>`).join('')}</select></label></div>`}`,
        wire: () => {
          $('mcWzGoal').oninput = () => { T.goal = numIn($('mcWzGoal')); touch(); }; $('mcWzBy').onchange = () => { T.goalBy = $('mcWzBy').value; touch(); };
          if ($('mcWzJar')) $('mcWzJar').onchange = () => { T.goal = 0; setJar($('mcWzJar').value).then(wzShow); };
          if ($('mcWzMin')) $('mcWzMin').onchange = () => { T.minPct = +$('mcWzMin').value; touch(); };
          if ($('mcWzStyle')) $('mcWzStyle').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; T.saveStyle = b.dataset.v; if (T.saveStyle === 'percent' && !T.minPct) T.minPct = 10; pressed($('mcWzStyle'), b); $('mcWzMinBox').hidden = T.saveStyle === 'leftover'; touch(); };
        } },
      { t: 'So you never go broke', body: () => `
          <p class="mc-say">What’s the least you need to live on each day${T.who === 'student' ? ' (snacks, a little fun)' : ', for meals out, snacks, a little fun'}? I’ll try to always leave you at least that.</p>
          <label>At least this much a day<input id="mcWzFloor" class="in" type="number" min="0" step="any" inputmode="decimal" value="${T.floorPerDay || ''}"></label>
          ${T.who === 'freelance' ? `<label>Pay myself each month<input id="mcWzSal" class="in" type="number" min="0" step="any" inputmode="decimal" value="${T.salary || suggestSalary()}"></label>
            <p class="small">Suggested: ${money(suggestSalary())}, which covers your needs, your daily minimum and your savings.</p>` : ''}
          <p class="mc-say">I’ll also fill a <b>rainy-day chest</b> for surprises (a sick day, a broken phone) until it holds:</p>
          <select id="mcWzRain" class="in" aria-label="Rainy-day chest size">${[1, 2, 3, 6].map(v => `<option value="${v}" ${T.rainyMonths === v ? 'selected' : ''}>${v} month${v > 1 ? 's' : ''} of needs</option>`).join('')}</select>
          <label>Already have some put aside for emergencies?<input id="mcWzRainNow" class="in" type="number" min="0" step="any" inputmode="decimal" value="${T.rainy || ''}" placeholder="0"></label>`,
        wire: () => {
          $('mcWzFloor').oninput = () => { T.floorPerDay = numIn($('mcWzFloor')); touch(); }; $('mcWzRain').onchange = () => { T.rainyMonths = +$('mcWzRain').value; touch(); };
          $('mcWzRainNow').oninput = () => { T.rainy = numIn($('mcWzRainNow')); touch(); };
          if ($('mcWzSal')) $('mcWzSal').oninput = () => { T.salary = numIn($('mcWzSal')); touch(); };
        } },
      { t: 'How I split your coins', body: () => `
          <p class="mc-say">${T.who === 'between' ? 'While you’re between jobs, here’s how I look after your money:' : T.who === 'freelance' ? 'Here’s how I turn uneven income into a steady one:' : 'Every time money comes in, I go in this order:'}</p>
          <ol class="mc-order">${SPLIT[T.who].map(([c, h, d]) => `<li style="--c:${c}"><b>${h}</b><span>${typeof d === 'function' ? d() : d}</span></li>`).join('')}</ol>
          <p class="mc-say">${T.who === 'between' ? '<b>Money that comes in</b> (a sideline, help from family, aid) refills your purse first. Only when you have room to breathe does a little go to your hoard.'
            : '<b>Extra money</b> (a gift, a bonus, a prize) is different: after any bill that’s short, half goes to your hoard, some to the rainy-day chest, and the rest is yours to enjoy.'}</p>
          ${T.who === 'between' ? '' : `<p class="mc-say">✨ <b>Leftovers</b>: when you walk instead of riding, skip a lunch, or a bill comes in lower, I’ll offer to sweep what you didn’t spend into your jar.${T.saveStyle === 'leftover' ? ' Since you chose <i>save what’s left</i>, that’s how your hoard grows.' : ''}</p>`}
          <p class="mc-say">If money is tight, bills always come first, and I’ll tell you plainly what’s short.</p>`, last: true }
    ];
    let WI = 0;
    function wzShow() {
      const w = WZ[WI], t = typeof w.t === 'function' ? w.t() : w.t;
      $('mcWzStep').textContent = `Step ${WI + 1} of ${WZ.length}`; $('mcWzTitle').textContent = t; $('mcWzBody').innerHTML = w.body();
      $('mcWzDots').innerHTML = WZ.map((_, i) => `<i class="${i === WI ? 'on' : i < WI ? 'past' : ''}"></i>`).join('');
      $('mcWzBack').style.visibility = WI ? 'visible' : 'hidden';
      $('mcWzSkip').hidden = !!w.last;
      $('mcWzNext').textContent = w.last ? (T.ready ? 'Done' : 'Start') : WI ? 'Next' : 'Let’s begin';
      if (w.wire) w.wire();
    }
    function wzOpen() { WI = 0; $('mcWiz').hidden = false; wzShow(); setTimeout(() => $('mcWzNext').focus(), 50); }
    function wzClose() {
      if ($('mcWiz').hidden) return;
      $('mcWiz').hidden = true;
      T.bills = T.bills.filter(b => String(b.name).trim() && b.amount > 0 || b.saved > 0);
      const first = !T.ready; T.ready = true; if (T.who === 'freelance' && !T.salary) T.salary = suggestSalary();
      touch(); flush(); setupPurse(); tab('purse');
      if (first) { api.toast('Your treasury is ready. Tell me when coins come in!'); setTimeout(() => $('mcInAmt').focus({ preventScroll: true }), 120); }
    }
    function wzNext() {
      if (WZ[WI].last) return wzClose();
      if (WI === 3) {
        if (!T.bills.some(b => String(b.name).trim() && b.amount > 0)) { api.toast('Add at least one need with an amount, like food or fare.'); return; }
        T.bills = T.bills.filter(b => String(b.name).trim() && b.amount > 0 || b.saved > 0);
      }
      if (WI === 5 && T.who === 'freelance' && !T.salary) T.salary = suggestSalary();
      WI++; wzShow(); $('mcWzTitle').scrollIntoView({ block: 'nearest' });
    }

    // ---------- loading ----------
    async function jarLoad() {
      const list = api.jars();
      if (!T.jar || !list.some(j => j.id === T.jar)) T.jar = (list.find(j => j.id === api.currentJar()) || list[0] || {}).id || null;
      J.id = T.jar; J.known = false;
      const j = list.find(x => x.id === T.jar); J.name = j ? j.name : 'your jar';
      if (!J.id) return;
      try { Object.assign(J, await api.jarInfo(J.id), { known: true }); T.cur = J.cur || T.cur; } catch (e) { }
    }
    function msg(t) { $('mcMsg').textContent = t; $('mcMsg').hidden = !t; }
    async function show() {
      frame();
      if (!loaded) {
        msg('Opening the treasury…');
        api.root.querySelectorAll('.mc-page').forEach(p => { p.hidden = true; });
        try {
          const r = await api.store.getBook({ fast: true });
          local = !!r.local;
          T = r.book && typeof r.book === 'object' ? r.book : blankBook();
          T = Object.assign(blankBook(), T);   // a book from an older version gets any new fields
          T.spend = Object.assign(freshPouch(), T.spend); T.day = Object.assign(freshPouch(), T.day);
          loaded = true; msg('');
        } catch (e) { msg(e.message); return; }
      }
      await jarLoad();
      if (!T.ready && !T.goal && J.goal) T.goal = Math.round(J.goal / Math.max(1, J.members));
      setupPurse(); tab(TAB);
      if (!T.ready && $('mcWiz').hidden) wzOpen();
    }
    // a newer book from another phone (o.book), or new coins in the jar: show it, unless you're typing in it right now
    async function refresh(o = {}) {
      if (!built || !loaded) return;
      const busy = () => api.root.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || !$('mcWiz').hidden;
      if (busy()) return;
      if (o.book && !saveT) {
        try { const r = await api.store.getBook(); if (r.book && r.book.ready) { T = Object.assign(blankBook(), r.book); T.spend = Object.assign(freshPouch(), T.spend); T.day = Object.assign(freshPouch(), T.day); } } catch (e) { }
      }
      const was = J.mine; await jarLoad();
      if (busy()) return;
      if (o.book || J.mine !== was) { if (o.book) setupPurse(); if (TAB !== 'purse' || o.book) rerender(); }
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) flush(); });
    addEventListener('pagehide', () => { if (saveT) flush(); });
    return { show, refresh, flush, get ready() { return !!(T && T.ready); } };
  };
})();
