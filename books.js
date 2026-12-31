'use strict';

// The six choices stay in memory until the visitor chooses to open or copy a draft.
const questions = [
  {
    title: "What kind of business do you run?",
    help: "Choose the closest match. You can edit the email later.",
    label: "Business",
    choices: [
      ["consult", "Consulting", "U.S. consultant"],
      ["design", "Design", "U.S. design business"],
      ["service", "Other service business", "U.S. service business"],
      ["restaurant", "Restaurant or hospitality", "U.S. restaurant or hospitality business", "custom"],
      ["contractor", "Contracting or construction", "U.S. contractor or construction business", "custom"],
      ["retail", "Retail or e-commerce", "U.S. retail or e-commerce business", "custom"],
      ["health", "Medical or dental practice", "U.S. medical or dental practice", "custom"],
      ["nonprofit", "Nonprofit", "U.S. nonprofit", "custom"],
      ["team", "Another U.S. business", "Other U.S. business", "custom"]
    ],
    negative: "Outside the U.S.",
    reason: "Books by Shane serves U.S. businesses. Please keep records and account details private."
  },
  {
    title: "Do you use QuickBooks Online?",
    help: "If a few answers fit, choose the one you want to ask about.",
    label: "My books",
    choices: [
      ["qbo", "Yes, my books are up to date", "I use QuickBooks Online and my books are up to date"],
      ["current", "Yes, I’d like someone to check my work", "I use QuickBooks Online and would like my work checked", "custom"],
      ["behind", "Yes, but I’m behind", "I use QuickBooks Online and need to catch up", "custom"],
      ["new", "No, I use something else or haven’t started", "I don’t use QuickBooks Online yet", "custom"],
      ["files", "I have multiple companies or files", "I have several companies or sets of books", "custom"],
      ["currency", "I use a currency other than U.S. dollars", "I use a currency other than U.S. dollars", "custom"]
    ]
  },
  {
    title: "How many bank accounts and credit cards do you use?",
    help: "Count the ones you use for your business.",
    label: "Accounts",
    choices: [
      ["checking", "One bank account, no credit cards", "One bank account, no credit cards"],
      ["card", "One bank account and one credit card", "One bank account and one credit card"],
      ["multiple", "Two or more bank accounts or cards", "Several bank accounts or cards", "custom"],
      ["mixed", "I mix business and personal spending", "Some business and personal spending is mixed", "custom"],
      ["other", "Another combination", "Another combination of accounts or cards", "custom"]
    ]
  },
  {
    title: "About how many payments come in and go out in a busy month?",
    help: "Count each payment once. An estimate is fine.",
    label: "Busy month",
    choices: [],
    negative: "",
    reason: ""
  },
  {
    title: "How do customers pay you?",
    help: "Choose the closest match.",
    label: "Deposits",
    choices: [
      ["direct", "Customers pay me directly", "Customers pay me directly"],
      ["payouts", "The card company takes out fees first", "Card deposits arrive with fees taken out", "custom"],
      ["cash", "Cash or a mix of payment methods", "Cash or a mix of payment methods", "custom"]
    ],
    negative: "",
    reason: ""
  },
  {
    title: "What would you like help with?",
    help: "Pick one. You can add more in your email.",
    label: "I need help with",
    choices: [
      ["monthly", "Monthly bookkeeping", "Monthly bookkeeping and reports"],
      ["project", "Catching up", "Catch-up work on past months or years", "custom"],
      ["matching", "Matching deposits and accounts", "Matching payments to deposits and checking my accounts", "custom"],
      ["payroll", "Running payroll", "Running payroll remotely", "custom"],
      ["payments", "Paying bills", "Paying bills remotely", "custom"],
      ["aging", "Invoices and unpaid bills", "Invoicing and keeping track of unpaid bills", "custom"],
      ["contractors", "Filing 1099s", "Tracking contractor payments and filing 1099s", "custom"],
      ["complex", "Inventory and job costs", "Inventory or job costing", "custom"],
      ["planning", "Budgets and cash flow forecasts", "Business budgeting and cash flow forecasts", "custom"],
      ["software", "QuickBooks Online setup or training", "Setting up, moving to or learning QuickBooks Online", "custom"],
      ["reports", "Reports or CFO help", "Financial reports or CFO advice for my business", "custom"]
    ],
    negative: "Filing income taxes or getting an audit",
    reason: "I can get your books ready for your tax preparer. I don’t file income tax returns or perform audits."
  }
];
const beginning = 'Hi Shane, could you quote me for monthly bookkeeping?';
const customHeading = 'Hi Shane, could you tell me what this would cost?';
const ending = 'Last month I checked against my bank statement: Unsure';
function draftLink(subject, body) {
  // The visitor can edit only the body. Keep recipients and headers fixed.
  const text = body.replace(/\r\n?|\n/g, '\r\n');
  return 'mailto:hello@booksbyshane.com?subject=' + encodeURIComponent(subject) +
    '&body=' + encodeURIComponent(text.toWellFormed ? text.toWellFormed() : text);
}
function fitResult(answers) {
  const decline = answers.indexOf('no');
  if (decline !== -1 && !questions[decline]?.negative) throw new Error('Invalid selection');
  if (decline !== -1) return {
    title:'What I can help with',
    text:questions[decline].reason,
    target:'#tasks', label:'See what I handle', draft:''
  };
  if (answers.length < questions.length) return null;
  if (answers.length !== questions.length) throw new Error('Incorrect number of answers');
  const unsure = answers.includes('unsure');
  let custom = false;
  const lines = questions.map((q,i) => {
    const a = answers[i];
    if (a === 'unsure') return '';
    let line;
    if (q.choices.length === 0) {
      if (!/^(?:0|[1-9][0-9]{0,7})$/.test(a)) throw new Error('Invalid count');
      if (Number(a) > 75) custom = true;
      line = 'About ' + a + (a === '1' ? ' payment' : ' payments') + ' in and out';
    } else {
      const choice = q.choices.find(row => row[0] === a);
      if (!choice) throw new Error('Invalid selection');
      if (choice[3] === 'custom') custom = true;
      line = choice[2];
    }
    return q.label + ': ' + line;
  });
  const service = answers[questions.length - 1];
  let draft, subject;
  if (answers[1] === 'currency') {
    subject = 'Question about currencies';
    draft = 'Hi Shane, I use a currency other than U.S. dollars. What would you need to know to see if you can help?';
    const details = lines.filter((line, i) => i !== 1 && line);
    if (details.length) draft += '\n\n' + details.join('\n');
  } else if (service === 'payroll' || service === 'payments') {
    const payroll = service === 'payroll';
    const details = lines.slice(0, -1).filter(Boolean);
    subject = payroll ? 'Payroll quote' : 'Bill payment quote';
    const work = payroll ? 'running payroll' : 'paying bills';
    draft = 'Hi Shane, could you give me a quote for ' + work + ' remotely?';
    if (details.length) draft += '\n\n' + details.join('\n');
  } else {
    const details = lines.filter(Boolean);
    subject = custom ? 'Bookkeeping estimate' : unsure ? 'Bookkeeping question' : 'Monthly bookkeeping quote request';
    const askMonth = ['monthly', 'project', 'matching'].includes(service);
    draft = details.length
      ? [custom || unsure ? customHeading : beginning, '', ...details, ...(askMonth ? [ending] : [])].join('\n')
      : 'Hi Shane, I need help with my books and I’m unsure where to start. What would you need to know to give me a price?';
  }
  return {
    title: 'Review your email',
    text: 'Edit the draft here. Then open your email app or copy the text and send it when you’re ready.',
    target: draftLink(subject, draft), subject,
    label:'Open email app', draft
  };
}

const money = n => '$' + Math.abs(n).toLocaleString('en-US');
function example(draw, outstanding = false) {
  const change = 4800 - draw - (outstanding ? 2000 : 0);
  const direction = change === 0 ? 'cash stayed level' : (change > 0 ? 'cash rose by ' : 'cash fell by ') + money(change);
  const note = outstanding
    ? 'The studio earned $4,800 in profit, but $2,000 is still due from a client. After ' + (draw ? 'a ' + money(draw) + ' withdrawal' : 'expenses and no withdrawal') + ', ' + direction + '.'
    : draw === 0 ? 'With no withdrawal, the full $4,800 profit stayed in checking.'
    : change === 0 ? 'The owner took out all $4,800 of profit. Checking ended exactly where it started.'
    : change < 0 ? 'The owner took out more than the $4,800 profit. The difference was ' + money(change) + '. Checking fell by that amount even though the studio made a profit.'
    : 'After the owner took out ' + money(draw) + ', the business kept ' + money(change) + ' of its $4,800 profit in checking.';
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
  // A person following a shared link should land on the actual content.
  // The native summaries remain available even with scripts disabled.
  const disclosures = new Map([['#firms','firm-info'],['#example','report']]);
  function reveal(hash) {
    const id = disclosures.get(hash);
    if (id) document.getElementById(id).open = true;
  }
  reveal(window.location.hash);
  window.addEventListener('hashchange', () => reveal(window.location.hash));
  for (const link of document.querySelectorAll('a[href="#firms"],a[href="#example"]')) {
    link.addEventListener('click', event => {
      if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) reveal(link.hash);
    });
  }
  document.documentElement.classList.add('enhanced');
  const byId = id => document.getElementById(id);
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
  const previous = [];
  let draftSubject = '';
  const edited = new Map();
  const review = byId('review');
  const preview = byId('preview');
  const copyInquiry = byId('copy-inquiry');
  const copyStatus = byId('copied-inquiry');
  function reflectEdit() {
    const valid = preview.value.trim().length > 0;
    if (valid) {
      next.href = draftLink(draftSubject,preview.value);
      next.removeAttribute('aria-disabled');
    } else {
      next.removeAttribute('href');
      next.setAttribute('aria-disabled','true');
    }
    copyInquiry.disabled = !valid;
    copyStatus.textContent = valid ? '' : 'Type a message before opening your email app.';
  }
  preview.addEventListener('input', () => {
    edited.set(answers.join('|'),preview.value);
    reflectEdit();
  });
  const clearDraft = () => {
    next.removeAttribute('aria-disabled');
    copyInquiry.disabled = false;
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
    previous[answers.length] = key;
    answers.push(key);
    render();
  }
  function addOption(key,label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    if (previous[answers.length] === key) {
      button.classList.add('chosen');
      button.setAttribute('aria-label',label + ', previous answer');
    }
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
    amount.max = '99999999';
    amount.step = '1';
    amount.placeholder = 'e.g. 32';
    const prior = previous[answers.length];
    if (prior && prior !== 'unsure') amount.value = prior;
    amount.inputMode = 'numeric';
    amount.autocomplete = 'off';
    amount.setAttribute('aria-label','Estimated number of payments');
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
      if (!/^\d{1,8}$/.test(amount.value) || !amount.validity.valid) {
        error.textContent = 'Enter up to eight digits without commas, or choose “I’m not sure.”';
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
    options.classList.toggle('business-choices',answers.length === 0 || answers.length === questions.length - 1);
    options.replaceChildren();
    options.hidden = Boolean(result);
    byId('outcome').hidden = !result;
    prev.hidden = restart.hidden = !answers.length;
    progress.hidden = Boolean(result);
    byId('step-mark').textContent = result ? 'Quote request' : 'Question ' + (answers.length + 1) + ' of ' + questions.length;
    if (result) {
      title.textContent = result.title;
      byId('fit-info').textContent = result.text;
      next.href = result.target;
      next.textContent = result.label;
      if (result.draft) {
        review.hidden = false;
        copyInquiry.hidden = false;
        draftSubject = result.subject;
        preview.value = edited.get(answers.join('|')) ?? result.draft;
        preview.rows = preview.value.length < 150 ? 5 : 9;
        reflectEdit();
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
  function clearAnswers() {
    previous.length = answers.length = 0;
    edited.clear();
    draftSubject = '';
  }
  restart.addEventListener('click', () => { clearAnswers(); render(); });
  byId('close-fit').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog && review.hidden) dialog.close();
  });
  dialog.addEventListener('close', () => {
    clearAnswers();
    options.replaceChildren();
    title.textContent = 'Write an email to Shane';
    byId('fit-info').textContent = '';
    clearDraft();
  });
  next.addEventListener('click', () => { if (review.hidden) dialog.close(); });
  // A visitor may already be reading the questions on a slow connection.
  const guide = byId('quote-guide');
  if (guide) {
    if (guide.open) return;
    guide.hidden = true;
  }
  byId('start-quote').hidden = false;
  // A visitor can opt in from the payout page without carrying any amounts across.
  if (new URLSearchParams(window.location.search).has('quote')) {
    byId('start-quote').focus({preventScroll:true});
    startFit();
    // Reloading after dismissing a direct quote should show the contact section.
    const here = new URL(window.location.href);
    here.searchParams.delete('quote');
    window.history.replaceState(window.history.state,'',here);
  }
}
if (typeof document !== 'undefined') enablePage();
