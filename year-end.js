'use strict';
(() => {
  const sheet = document.getElementById('checklist');
  const tally = document.getElementById('tally');
  const print = document.getElementById('print');
  const boxes = [...document.querySelectorAll('#checklist input[type="checkbox"]')];
  const count = () => {
    tally.textContent = boxes.filter(box => box.checked).length + ' of ' + boxes.length + ' checked';
  };
  sheet.addEventListener('change', count);
  window.addEventListener('pageshow', count);
  print.addEventListener('click', () => window.print());
  count();
  tally.hidden = print.hidden = false;
})();
