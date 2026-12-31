'use strict';

// The six choices stay in memory until the visitor chooses to open or copy a draft.
const questions = [
  {
    "title": "Which describes your business?",
    "help": "For a U.S. business, choose the closest match. You can add your industry when you open the email draft.",
    "label": "Business",
    "choices": [
      [
        "consult",
        "Consulting",
        "U.S. consultant"
      ],
      [
        "design",
        "Design",
        "U.S. design business"
      ],
      [
        "service",
        "Other solo service",
        "U.S. solo service business"
      ],
      [
        "restaurant",
        "Restaurant or hospitality",
        "U.S. restaurant or hospitality business",
        "custom"
      ],
      [
        "contractor",
        "Contracting or construction",
        "U.S. contractor or construction business",
        "custom"
      ],
      [
        "retail",
        "Retail or e-commerce",
        "U.S. retail or e-commerce business",
        "custom"
      ],
      [
        "team",
        "Another U.S. business or nonprofit",
        "Other U.S. business or nonprofit",
        "custom"
      ]
    ],
    "negative": "Outside the U.S.",
    "reason": "Books by Shane serves U.S. businesses. Please keep records and account details private."
  },
  {
    "title": "How are your books set up?",
    "help": "For one QuickBooks Online file in U.S. dollars, choose the closest match. Current means reconciled through the last completed period without unexplained differences.",
    "label": "Books",
    "choices": [
      [
        "qbo",
        "Cash basis, up to date",
        "Current QuickBooks Online, cash basis, USD, reconciled"
      ],
      [
        "accrual",
        "Accrual basis, up to date",
        "Current QuickBooks Online, accrual basis, USD, reconciled",
        "custom"
      ],
      [
        "behind",
        "I need catch-up work in QuickBooks Online",
        "QuickBooks Online in USD, catch-up or cleanup needed",
        "custom"
      ]
    ],
    "negative": "Different software, currency or multiple files",
    "reason": "This check covers one QuickBooks Online file in U.S. dollars. If you’re still choosing software, email your question without sending records."
  },
  {
    "title": "How many accounts do you use?",
    "help": "Count business accounts only. These options assume personal spending stays separate.",
    "label": "Accounts",
    "choices": [
      [
        "checking",
        "One checking account only",
        "One separate checking account, no card"
      ],
      [
        "card",
        "One checking account and one credit card",
        "One separate checking account and one business card"
      ],
      [
        "multiple",
        "More business bank or card accounts",
        "Additional separate business accounts or cards",
        "custom"
      ]
    ],
    "negative": "Personal and business funds are mixed",
    "reason": "This service requires separate business accounts. Please keep financial documents and login details out of email."
  },
  {
    "title": "How many transactions?",
    "help": "Count posted lines across your bank and card statements in the busiest of the past three months. Count each side of a transfer. If you’re unsure, choose that option below.",
    "label": "Busiest month",
    "choices": [],
    "negative": "",
    "reason": ""
  },
  {
    "title": "How do customers pay?",
    "help": "Choose the closest match. For cash sales, you handle the money and provide the sales and deposit records after onboarding.",
    "label": "Deposits",
    "choices": [
      [
        "direct",
        "Direct payments in full",
        "Direct to checking, no cash or net payouts"
      ],
      [
        "payouts",
        "Processor deposits after fees",
        "Payment processor deposits net of fees",
        "custom"
      ],
      [
        "cash",
        "Cash sales or a mix of payment methods",
        "Recorded cash sales or mixed payment methods",
        "custom"
      ]
    ],
    "negative": "",
    "reason": ""
  },
  {
    "title": "What would you like help with?",
    "help": "Choose the main task. You keep control of payments, payroll and all financial decisions.",
    "label": "Scope",
    "choices": [
      [
        "monthly",
        "Monthly reconciliation and reports",
        "Monthly reconciliation and owner reports only"
      ],
      [
        "aging",
        "Monthly books plus unpaid invoice or bill tracking",
        "Monthly reports and receivables or payables tracking",
        "custom"
      ],
      [
        "project",
        "One-time catch-up or cleanup",
        "One-time catch-up or cleanup",
        "custom"
      ],
      [
        "complex",
        "Inventory, job costs, POS or payroll reconciliation",
        "Review inventory, job costs, POS or payroll records for reconciliation",
        "custom"
      ]
    ],
    "negative": "Tax filing, audits, running payroll or moving money",
    "reason": "Books by Shane provides bookkeeping and management reports. You’ll need a separate provider for tax filing, audits, payroll processing or moving money."
  }
];
const unknown = 'Unsure';
const beginning = 'Books by Shane | Monthly inquiry';
const customHeading = 'Books by Shane | Custom inquiry';
const ending = 'Last month reconciled (or unsure): \nPlease reply in writing.';
function fitResult(answers) {
  const decline = answers.indexOf('no');
  if (decline !== -1) return {
    title:'Outside the current service',
    text:questions[decline].reason,
    target:'#service', label:'Review the service', draft:''
  };
  if (answers.length < questions.length) return null;
  if (answers.length !== questions.length) throw new Error('Incorrect number of answers');
  const unsure = answers.includes('unsure');
  let custom = false;
  const lines = questions.map((q,i) => {
    const a = answers[i];
    let line = unknown;
    if (a !== 'unsure') {
      if (q.choices.length === 0) {
        if (!/^(?:0|[1-9][0-9]{0,3})$/.test(a)) throw new Error('Invalid count');
        if (Number(a) > 75) custom = true;
        line = a + ' posted ' + (a === '1' ? 'line' : 'lines');
      } else {
        const choice = q.choices.find(row => row[0] === a);
        if (!choice) throw new Error('Invalid selection');
        if (choice[3] === 'custom') custom = true;
        line = choice[2];
      }
    }
    return q.label + ': ' + line;
  });
  const draft = [custom ? customHeading : beginning, ...lines, ending].join('\n');
  const subject = custom ? 'Custom bookkeeping inquiry' : unsure ? 'Monthly bookkeeping question' : 'Monthly bookkeeping quote request';
  return {
    title: custom ? 'Request a custom quote' : unsure ? 'Ask for clarification' : 'Ready for your written quote',
    text: custom ? 'This work gets a tailored fixed-fee scope and price. Add your last reconciled month in the email draft for a faster written reply. No records or account access needed.' : unsure ? 'Your draft marks the details still to confirm. Review it and send it for written guidance. No documents needed.'
      : 'Send this draft to receive a clear fixed monthly quote in writing. There’s no commitment.',
    target:'mailto:hello@booksbyshane.com?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(draft.replaceAll('\n','\r\n')),
    label:'Open email draft', draft
  };
}

const money = n => '$' + Math.abs(n).toLocaleString('en-US');
function example(draw, outstanding = false) {
  const change = 4800 - draw - (outstanding ? 2000 : 0);
  const direction = change === 0 ? 'cash stayed level' : (change > 0 ? 'cash rose by ' : 'cash fell by ') + money(change);
  const note = outstanding
    ? 'The studio earned $4,800 in profit, but $2,000 is still due from a client. After ' + (draw ? 'a ' + money(draw) + ' draw' : 'expenses and no draw') + ', ' + direction + '.'
    : draw === 0 ? 'With no draw, the full $4,800 profit stayed in checking.'
    : change === 0 ? 'The owner took out all $4,800 of profit. Checking ended exactly where it started.'
    : change < 0 ? 'The draw exceeded the $4,800 profit by ' + money(change) + '. Checking fell by that amount even though the studio made a profit.'
    : 'After the ' + money(draw) + ' draw, the business kept ' + money(change) + ' of its $4,800 profit in checking.';
  return {
    draw: (draw ? '−' : '') + money(draw),
    change: (change > 0 ? '+' : change < 0 ? '−' : '') + money(change),
    balance: money(6600 + change),
    note
  };
}

// Swapping in the site fonts can move this section after a direct link lands.
// Adjust once, and only if the visitor hasn't started navigating.
function settleFirmLink() {
  if (window.location.hash !== '#firms' || window.location.search === '?quote' ||
      !document.fonts || typeof AbortController === 'undefined') return;
  const target = document.getElementById('firms');
  if (!target || window.performance?.getEntriesByType?.('navigation')[0]?.type === 'back_forward') return;
  const pending = new AbortController();
  const options = {once:true, passive:true, signal:pending.signal};
  const cancel = () => pending.abort();
  for (const event of ['pointerdown','touchstart','wheel','keydown','hashchange','pagehide']) {
    window.addEventListener(event, cancel, options);
  }
  window.addEventListener('load', async () => {
    await document.fonts.ready;
    window.requestAnimationFrame(() => {
      if (pending.signal.aborted) return;
      cancel();
      if (window.location.hash === '#firms' && !document.querySelector('dialog[open]')) {
        target.scrollIntoView({block:'start', behavior:'instant'});
      }
    });
  }, options);
}

function enablePage() {
  settleFirmLink();
  const byId = id => document.getElementById(id);
  const drawer = byId('main-nav');
  const menu = byId('menu');
  const small = window.matchMedia('(max-width: 55rem)');
  const setOpen = open => {
    drawer.hidden = small.matches && !open;
    menu.hidden = !small.matches;
    menu.setAttribute('aria-expanded', String(open));
  };
  setOpen(false);
  menu.addEventListener('click', () => setOpen(drawer.hidden));
  drawer.addEventListener('click', () => setOpen(false));
  small.addEventListener('change', () => setOpen(false));
  document.addEventListener('click', event => {
    if (!drawer.contains(event.target) && !menu.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && small.matches && !drawer.hidden) {
      setOpen(false);
      menu.focus();
    }
  });

  const draw = byId('draw');
  const unpaid = byId('unpaid');
  function updateMonth() {
    const amount = Number(draw.value);
    const report = example(amount, unpaid.checked);
    byId('outstanding').hidden = !unpaid.checked;
    byId('less').disabled = amount <= Number(draw.min);
    byId('more').disabled = amount >= Number(draw.max);
    byId('draw-value').textContent = money(amount);
    draw.setAttribute('aria-valuetext', money(amount));
    byId('draw-amount').textContent = report.draw;
    byId('cash-change').textContent = report.change;
    byId('ending').textContent = report.balance;
    byId('math-note').textContent = report.note;
    draw.style.setProperty('--value', (amount / Number(draw.max) * 100) + '%');
  }
  byId('adjust').hidden = false;
  unpaid.addEventListener('change', updateMonth);
  draw.addEventListener('input', updateMonth);
  draw.addEventListener('change', updateMonth);
  byId('less').addEventListener('click', () => { draw.stepDown(); updateMonth(); });
  byId('more').addEventListener('click', () => { draw.stepUp(); updateMonth(); });
  byId('reset-draw').addEventListener('click', () => {
    draw.value = draw.defaultValue;
    unpaid.checked = false;
    updateMonth();
    draw.focus();
  });
  updateMonth();

  const copy = byId('copy-email');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    copy.hidden = false;
    let timer;
    copy.addEventListener('click', async () => {
      const status = byId('copy-status');
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText('hello@booksbyshane.com');
        status.textContent = 'Email address copied';
      } catch {
        status.textContent = 'Select the address to copy it';
      }
      timer = setTimeout(() => { status.textContent = ''; }, 3500);
    });
  }

  const dialog = byId('fit');
  if (typeof dialog.showModal !== 'function') return;
  const title = byId('fit-title');
  const options = byId('answers');
  const next = byId('next-action');
  const prev = byId('prev-fit');
  const restart = byId('clear-fit');
  const progress = dialog.querySelector('progress');
  const answers = [];
  const review = byId('review');
  const preview = byId('preview');
  const copyInquiry = byId('copy-inquiry');
  const copyStatus = byId('copied-inquiry');
  const clearDraft = () => {
    preview.value = '';
    next.removeAttribute('href');
    copyStatus.textContent = '';
    review.hidden = true;
    copyInquiry.hidden = true;
  };
  copyInquiry.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(preview.value);
      copyStatus.textContent = 'Draft copied. Paste it in your email app.';
    } catch {
      preview.select();
      copyStatus.textContent = 'Draft selected. Use Copy on your device.';
    }
  });
  function choose(key) {
    answers.push(key);
    render();
  }
  function addOption(key,label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => choose(key));
    options.append(button);
  }
  function addCount() {
    const row = document.createElement('div');
    row.className = 'count-entry';
    const amount = document.createElement('input');
    amount.id = 'line-count';
    amount.type = 'number';
    amount.min = '0';
    amount.max = '9999';
    amount.step = '1';
    amount.placeholder = 'e.g. 32';
    amount.inputMode = 'numeric';
    amount.autocomplete = 'off';
    amount.setAttribute('aria-label','Highest posted line count');
    const confirm = document.createElement('button');
    confirm.type = 'button';
    confirm.textContent = 'Continue';
    confirm.className = 'action';
    const error = document.createElement('p');
    error.className = 'warning';
    error.id = 'count-error';
    error.setAttribute('role','alert');
    amount.setAttribute('aria-describedby',error.id);
    function submitCount() {
      if (!/^\d{1,4}$/.test(amount.value) || !amount.validity.valid) {
        error.textContent = 'Enter a whole number from 0 to 9,999 or choose “I’m not sure.”';
        amount.setAttribute('aria-invalid','true');
        amount.focus();
        return;
      }
      const count = Number(amount.value);
      choose(String(count));
    }
    confirm.addEventListener('click',submitCount);
    amount.addEventListener('keydown', e => {
      if (e.key === 'Enter') {e.preventDefault(); submitCount();}
    });
    row.append(amount,confirm);
    options.append(row,error);
  }
  function render() {
    clearDraft();
    const result = fitResult(answers);
    const question = questions[answers.length];
    options.replaceChildren();
    options.hidden = Boolean(result);
    byId('outcome').hidden = !result;
    prev.hidden = restart.hidden = !answers.length;
    progress.hidden = Boolean(result);
    byId('step-mark').textContent = result ? 'Your fit check' : 'Question ' + (answers.length + 1) + ' of ' + questions.length;
    if (result) {
      title.textContent = result.title;
      byId('fit-info').textContent = result.text;
      next.href = result.target;
      next.textContent = result.label;
      if (result.draft) {
        review.hidden = false;
        copyInquiry.hidden = false;
        preview.value = result.draft;
      }
    } else {
      progress.value = answers.length + 1;
      title.textContent = question.title;
      byId('fit-info').textContent = question.help;
      if (!question.choices.length) addCount();
      for (const [key,label] of question.choices) addOption(key,label);
      if (question.negative) addOption('no',question.negative);
      addOption('unsure','I’m not sure');
    }
    dialog.scrollTop = 0;
    title.focus({preventScroll:true});
  }
  function startFit() {
    if (dialog.open) return;
    answers.length = 0;
    dialog.showModal();
    render();
  }
  document.querySelectorAll('[data-fit]').forEach(link => {
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      startFit();
    });
  });
  prev.addEventListener('click', () => { answers.pop(); render(); });
  restart.addEventListener('click', () => { answers.length = 0; render(); });
  byId('close-fit').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    answers.length = 0;
    options.replaceChildren();
    title.textContent = 'Is this the right service for you?';
    byId('fit-info').textContent = '';
    clearDraft();
  });
  next.addEventListener('click', () => { if (review.hidden) dialog.close(); });
  // A visitor can opt in from the payout page without carrying any amounts across.
  if (window.location.search === '?quote') {
    byId('start-quote').focus({preventScroll:true});
    startFit();
  }
}
if (typeof document !== 'undefined') enablePage();
