'use strict';

(function () {
  const fields = ['gross', 'refunds', 'fees', 'adjustment', 'bank'];
  const totals = ['gross', 'refunds', 'fees', 'adjustment', 'due', 'arrived', 'after', 'open'];
  const amount = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const decimal = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = cents => amount.format((cents || 0) / 100).replace('-', '−');
  const empty = () => ({ gross: '', refunds: '', fees: '', adjustment: '', bank: '', direction: 'subtract', later: false });
  const sample = () => [
    { ...empty(), gross: '2,700.00', fees: '81.00', bank: '2,619.00' },
    { ...empty(), gross: '2,260.00', refunds: '100.00', fees: '67.80', bank: '2,092.20' },
    { ...empty(), gross: '1,350.00', fees: '40.50', bank: '1,309.50', later: true }
  ];

  // Aggregate integer cents only. The input cap also keeps every possible sum exact.
  function parse(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const text = trimmed.replace(/^\$\s*/, '');
    if (!/^(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{0,2})?|\.\d{1,2})$/.test(text)) return NaN;
    const [whole, fraction = ''] = text.replace(/,/g, '').split('.');
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    return Number.isSafeInteger(cents) && cents <= 99999999999 ? cents : NaN;
  }

  function compare(row) {
    const values = Object.fromEntries(fields.map(key => [key, parse(row[key])]));
    const invalid = fields.filter(key => Number.isNaN(values[key]));
    if (invalid.length) return { invalid, warning: 'Check the highlighted amounts.' };
    const { gross, refunds, fees, adjustment, bank } = values;
    if (fields.every(key => values[key] === null)) return { blank: true };
    if (gross === null) return { missing: 'gross', warning: 'Enter the card payments for this payout.' };
    const signed = (adjustment || 0) * (row.direction === 'add' ? 1 : -1);
    const due = gross - (refunds || 0) - (fees || 0) + signed;
    if (due < 0) return { warning: 'The net amount is negative. Check the deductions or review a bank debit separately.' };
    if (!(gross || refunds || fees || signed || bank)) return { warning: 'Enter a payout with activity to compare.' };
    const later = row.later && bank !== null && bank > 0;
    const difference = due - (bank || 0);
    const pending = bank === null;
    return {
      gross, refunds: -(refunds || 0), fees: -(fees || 0), adjustment: signed, due,
      arrived: later ? 0 : (bank || 0), after: later ? bank : 0,
      open: Math.abs(difference), bank, difference, pending, later
    };
  }

  function summarize(rows) {
    const lines = rows.map(compare);
    const sum = Object.fromEntries(totals.map(key => [key, 0]));
    const check = [];
    let count = 0;
    let missing = 0;
    let blocked = false;
    lines.forEach((line, index) => {
      if (line.blank) return;
      count++;
      if (line.warning) {
        blocked = true;
        check.push([index, 'Review entry']);
        return;
      }
      for (const key of totals) sum[key] += line[key];
      if (line.pending) {
        missing++;
        check.push([index, 'Unconfirmed bank amount']);
      } else if (line.open) {
        check.push([index, money(line.open) + (line.difference > 0 ? ' short' : ' over')]);
      }
    });
    return { count, lines, sum, check, missing, blocked };
  }

  const get = id => document.getElementById(id);
  const set = (id, value) => { get(id).textContent = value; };
  const el = (tag, content) => {
    const node = document.createElement(tag);
    node.textContent = content;
    return node;
  };
  const sheets = {
    example: { rows: sample(), index: 2, changed: false },
    mine: { rows: [empty()], index: 0, changed: false }
  };
  let current = 'example';
  let confirmAction = '';
  const sheet = () => sheets[current];
  const selected = () => sheet().rows[sheet().index];
  const countString = n => n + (n === 1 ? ' payout' : ' payouts');

  function closeConfirm() {
    confirmAction = '';
    get('confirm').hidden = true;
    get('drop').parentElement.hidden = false;
  }

  function printable(report) {
    const box = get('paper');
    const title = el('h2', 'Payout detail in USD');
    const table = document.createElement('table');
    const header = table.createTHead().insertRow();
    for (const heading of ['No.', 'Cards', 'Refunds', 'Fees', 'Other', 'Expected', 'Deposit', 'Timing', 'Check']) {
      header.append(el('th', heading));
    }
    const body = table.createTBody();
    report.lines.forEach((line, index) => {
      if (line.blank) return;
      const row = body.insertRow();
      row.insertCell().textContent = String(index + 1);
      if (line.warning) {
        const cell = row.insertCell();
        cell.colSpan = 8;
        cell.textContent = line.warning;
        return;
      }
      const parts = ['gross', 'refunds', 'fees', 'adjustment', 'due', 'bank'];
      for (const part of parts) {
        row.insertCell().textContent = line[part] === null ? '—' : decimal.format(line[part] / 100 || 0);
      }
      row.insertCell().textContent = line.pending ? 'Unknown' : line.later ? 'Later' : 'By cutoff';
      row.insertCell().textContent = line.pending ? 'Pending' : !line.open ? 'Match' :
        decimal.format(line.open / 100) + (line.difference > 0 ? ' short' : ' over');
    });
    const note = 'Later means posted after month-end. The amount to check includes unconfirmed payouts and adds the size of each difference. Confirm dates and transfer references separately.';
    box.replaceChildren(title, table, el('p', note), el('p', 'Books by Shane   /   www.booksbyshane.com/payouts'));
  }

  function paint() {
    const { rows, index, changed } = sheet();
    const isExample = current === 'example';
    const report = summarize(rows);
    const { count, lines, sum, check, blocked, missing } = report;
    const line = lines[index];
    const hasTotals = count && !blocked;
    set('sheet-label', isExample ? (changed ? 'Edited example' : 'Photo studio') : 'My payouts');
    set('period', isExample ? 'Nov 30' : 'Month-end');
    set('count', countString(count) + ' · USD');
    set('mode-note', isExample
      ? (changed ? 'Edited studio example. Reset to restore the original three payouts.' : 'Fictional studio, November 30. Payout 3 arrived December 2. Try changing its deposit.')
      : 'Use one month-end and enter positive USD amounts. Blank payouts are skipped. Leaving the page clears your figures.');
    for (const key of fields) {
      const bad = line.invalid?.includes(key) || line.missing === key;
      const problem = get('err-' + key);
      problem.hidden = !bad;
      get(key).setAttribute('aria-invalid', String(!!bad));
      problem.textContent = !bad ? '' : line.missing ? 'Enter card payments, including 0 if applicable.'
        : 'Use USD up to 999,999,999.99 with no minus sign and up to two decimal places.';
    }
    set('expected', Number.isFinite(line.due) ? money(line.due) : '—');
    get('later').disabled = !(parse(rows[index].bank) > 0);
    if (get('later').disabled) get('later').checked = false;
    get('batch-result').classList.toggle('attention', !!(line.warning || line.pending || line.open));
    set('batch-result', line.blank ? 'Start with the gross card payments for one payout.'
      : line.warning || (line.pending ? 'Bank amount unconfirmed. Check the statement for this payout.'
      : line.open ? 'Deposit is ' + money(line.open) + (line.difference > 0 ? ' below' : ' above') + ' the expected amount.'
      : line.later ? 'Amount matches. The deposit posted after month-end.' : 'Amount matches by month-end.'));
    for (const key of totals) set('sum-' + key, hasTotals ? money(sum[key]) : '—');
    let conclusion;
    if (!count) conclusion = 'Your totals will appear here as you enter amounts.';
    else if (blocked) conclusion = 'Totals are paused until the flagged entries are corrected.';
    else if (check.length) {
      conclusion = countString(check.length) + (check.length === 1 ? ' needs' : ' need') + ' review.';
      conclusion += missing ? ' Confirm missing deposits before treating them as timing differences.'
        : ' Check the batch details and bank references. Each difference counts separately.';
    } else {
      conclusion = count === 1 ? 'The amount matches.' : 'All ' + count + ' amounts match.';
      conclusion += sum.after ? ' The bank received ' + money(sum.after) + ' after month-end.'
        : ' No timing difference is marked.';
    }
    document.querySelector('.review').classList.toggle('attention', check.length > 0);
    if (get('conclusion').textContent !== conclusion) set('conclusion', conclusion);
    const list = get('issues');
    list.replaceChildren();
    for (const [i, status] of check) {
      const btn = el('button', 'Payout ' + (i + 1) + ' · ' + status);
      btn.type = 'button';
      btn.className = 'plain-link';
      btn.addEventListener('click', () => {
        sheet().index = i;
        render();
        get(lines[i].invalid?.[0] || lines[i].missing || (lines[i].warning ? 'gross' : 'bank')).focus();
      });
      list.append(btn);
    }
    get('print').disabled = !hasTotals;
    get('add').disabled = !!(rows.length >= 20 || lines.some(item => item.blank));
    set('add', rows.length >= 20 ? '20 payouts max' : '+ Add payout');
    get('drop').hidden = !isExample && rows.length === 1;
    get('drop').disabled = !!(rows.length === 1 && line.blank);
    set('drop', rows.length === 1 ? 'Clear payout' : 'Remove payout');
    set('reset', isExample ? 'Reset example' : 'Clear worksheet');
    get('reset').disabled = isExample ? !changed : rows.length === 1 && !!line.blank;
    for (let i = 0; i < rows.length; i++) {
      const r = lines[i];
      const text = (i + 1) + ' of ' + rows.length + (r.blank ? ' · New' : r.warning || r.pending || r.open ? ' · Check' : '');
      if (get('batch').options[i].textContent !== text) get('batch').options[i].textContent = text;
    }
  }

  function render() {
    closeConfirm();
    for (const mode of Object.keys(sheets)) get(mode).setAttribute('aria-pressed', String(mode === current));
    const { rows, index } = sheet();
    const batch = get('batch');
    batch.replaceChildren();
    rows.forEach((row, i) => {
      const opt = el('option', String(i + 1));
      opt.value = String(i);
      batch.append(opt);
    });
    batch.value = String(index);
    const row = selected();
    for (const key of fields.concat('direction')) get(key).value = row[key];
    get('later').checked = row.later;
    paint();
  }

  for (const mode of Object.keys(sheets)) get(mode).addEventListener('click', () => {
    if (current === mode) return;
    current = mode;
    render();
  });
  get('batch').addEventListener('change', event => {
    sheet().index = Number(event.target.value);
    render();
  });
  for (const key of fields.concat('direction', 'later')) {
    const control = get(key);
    control.addEventListener(fields.includes(key) ? 'input' : 'change', () => {
      closeConfirm();
      selected()[key] = key === 'later' ? control.checked : control.value;
      sheet().changed = true;
      if (key === 'bank' && !(parse(control.value) > 0)) selected().later = false;
      paint();
    });
    if (fields.includes(key)) control.addEventListener('blur', () => {
      const cents = parse(control.value);
      if (Number.isFinite(cents)) control.value = selected()[key] = decimal.format(cents / 100);
    });
  }
  get('add').addEventListener('click', () => {
    if (get('add').disabled) return;
    sheet().changed = true;
    sheet().rows.push(empty());
    sheet().index = sheet().rows.length - 1;
    render();
    get('gross').focus();
  });
  for (const action of ['drop', 'reset']) get(action).addEventListener('click', () => {
    confirmAction = action;
    const prompt = action === 'drop'
      ? (sheet().rows.length === 1 ? 'Clear this payout?' : 'Remove payout ' + (sheet().index + 1) + ' and renumber the rest?')
      : current === 'example' ? 'Restore the three original studio payouts?' : 'Clear all your payouts from this page?';
    set('confirm-text', prompt);
    get('drop').parentElement.hidden = true;
    get('confirm').hidden = false;
    get('cancel').focus();
  });
  get('cancel').addEventListener('click', () => {
    const source = confirmAction;
    closeConfirm();
    if (source) get(source).focus();
  });
  get('yes').addEventListener('click', () => {
    if (confirmAction === 'drop') {
      const active = sheet();
      active.changed = true;
      active.rows.splice(active.index, 1);
      if (!active.rows.length) active.rows.push(empty());
      active.index = Math.min(active.index, active.rows.length - 1);
    } else if (confirmAction === 'reset') {
      sheets[current] = current === 'example' ? { rows: sample(), index: 2, changed: false }
        : { rows: [empty()], index: 0, changed: false };
    } else return;
    render();
    get('batch').focus();
  });
  window.addEventListener('beforeprint', () => printable(summarize(sheet().rows)));
  window.addEventListener('afterprint', () => get('paper').replaceChildren());
  get('print').addEventListener('click', () => window.print());
  // Explicitly clear the private worksheet before it can enter the back-forward cache.
  window.addEventListener('pagehide', () => {
    sheets.mine = { rows: [empty()], index: 0, changed: false };
    sheets.example = { rows: sample(), index: 2, changed: false };
    current = 'example';
    get('paper').replaceChildren();
    render();
  });
  render();
  get('checker').hidden = false;
})();
