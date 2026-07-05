let current           = '0';
let prevVal           = null;
let operator          = null;
let waitingForOperand = false;
let justEvaluated     = false;


const displayEl = document.getElementById('calcDisplay');
const exprEl    = document.getElementById('calcExpr');
const screenEl  = document.getElementById('calcScreen');
const memChipEl = document.getElementById('memChip');
const opChipEl  = document.getElementById('opChip');


function round(n) {
  return parseFloat(n.toPrecision(12));
}

function formatDisplay(val) {
  let s = String(val);
  if (s === 'ERR: DIV/0') return s;
  if (s.replace('-', '').replace('.', '').length > 11) {
    const n = parseFloat(val);
    s = n.toPrecision(8).replace(/\.?0+$/, '');
    if (s.length > 13) s = n.toExponential(4);
  }
  return s;
}

function formatShort(n) {
  let s = String(n);
  if (s.replace('-', '').replace('.', '').length > 7)
    s = parseFloat(n).toPrecision(5).replace(/\.?0+$/, '');
  return s;
}

function setDisplay(val) {
  const s = formatDisplay(val);
  const isError = s === 'ERR: DIV/0';
  displayEl.textContent = s;
  displayEl.classList.toggle('error', isError);
  const len = s.length;
  displayEl.style.fontSize =
    len > 12 ? '20px' :
    len >  9 ? '28px' :
    len >  6 ? '36px' : '48px';
}

function setExpr(text) {
  exprEl.textContent = text || '\u00a0';
}

function setOpChip(op) {
  opChipEl.textContent = op ? `OP: ${op}` : 'OP: —';
  opChipEl.classList.toggle('lit', !!op);
}

function highlightOpBtn(op) {
  document.querySelectorAll('.btn--op').forEach(b => {
    b.classList.toggle('active-op', b.dataset.val === op);
  });
}

function shakeScreen() {
  screenEl.classList.remove('shake');
  void screenEl.offsetWidth;
  screenEl.classList.add('shake');
}

function addRipple(btn, e) {
  const r = document.createElement('span');
  r.className = 'ripple';
  const rect = btn.getBoundingClientRect();
  r.style.left = `${e.clientX - rect.left - 40}px`;
  r.style.top  = `${e.clientY - rect.top  - 40}px`;
  btn.appendChild(r);
  setTimeout(() => r.remove(), 450);
}


function compute(a, b, op) {
  switch (op) {
    case '+': return round(a + b);
    case '−': return round(a - b);
    case '×': return round(a * b);
    case '÷': return b !== 0 ? round(a / b) : 'ERR: DIV/0';
    default:  return b;
  }
}


function inputNum(val) {
  if (justEvaluated) {
    current = val;
    justEvaluated = false;
  } else if (waitingForOperand) {
    current = val;
    waitingForOperand = false;
  } else {
    if (current.length >= 13) return;
    current = current === '0' ? val : current + val;
  }
  setDisplay(current);
}

function inputOp(op) {
  justEvaluated = false;
  const cur = parseFloat(current);

  if (prevVal !== null && !waitingForOperand) {
    const res = compute(prevVal, cur, operator);
    if (typeof res === 'string') { handleError(res); return; }
    prevVal = res;
    current = String(res);
    setDisplay(res);
    setExpr(`${formatShort(res)} ${op}`);
  } else {
    prevVal = cur;
    setExpr(`${formatShort(cur)} ${op}`);
  }

  operator = op;
  waitingForOperand = true;
  highlightOpBtn(op);
  setOpChip(op);
}

function inputEquals() {
  if (operator === null || waitingForOperand) return;
  const cur = parseFloat(current);
  const res = compute(prevVal, cur, operator);
  if (typeof res === 'string') { handleError(res); return; }

  setExpr(`${formatShort(prevVal)} ${operator} ${formatShort(cur)} =`);
  current = String(res);
  setDisplay(res);

  prevVal           = null;
  operator          = null;
  waitingForOperand = false;
  justEvaluated     = true;
  highlightOpBtn(null);
  setOpChip(null);
}

function clearAll() {
  current           = '0';
  prevVal           = null;
  operator          = null;
  waitingForOperand = false;
  justEvaluated     = false;
  setDisplay('0');
  setExpr('');
  highlightOpBtn(null);
  setOpChip(null);
  memChipEl.textContent = 'MEM: —';
  memChipEl.classList.remove('lit');
}

function toggleSign() {
  if (current === '0' || current === 'ERR: DIV/0') return;
  current = String(parseFloat(current) * -1);
  setDisplay(current);
}

function inputPercent() {
  if (current === 'ERR: DIV/0') return;
  current = String(round(parseFloat(current) / 100));
  setDisplay(current);
}

function inputDot() {
  if (waitingForOperand) {
    current = '0.';
    waitingForOperand = false;
    setDisplay('0.');
    return;
  }
  if (!current.includes('.')) {
    current += '.';
    setDisplay(current);
  }
}

function backspace() {
  if (justEvaluated || current === 'ERR: DIV/0') { clearAll(); return; }
  current = current.length > 1 ? current.slice(0, -1) : '0';
  setDisplay(current);
}

function handleError(msg) {
  current           = msg;
  prevVal           = null;
  operator          = null;
  waitingForOperand = false;
  justEvaluated     = true;
  setDisplay(msg);
  setExpr('FATAL: DIVISION BY ZERO');
  shakeScreen();
  highlightOpBtn(null);
  setOpChip(null);
}


document.querySelectorAll('.btn').forEach(btn => {
  btn.addEventListener('click', e => {
    addRipple(btn, e);
    const action = btn.dataset.action;
    if      (action === 'num')     inputNum(btn.dataset.val);
    else if (action === 'op')      inputOp(btn.dataset.val);
    else if (action === 'equals')  inputEquals();
    else if (action === 'clear')   clearAll();
    else if (action === 'sign')    toggleSign();
    else if (action === 'percent') inputPercent();
    else if (action === 'dot')     inputDot();
  });
});


document.addEventListener('keydown', e => {
  if (e.key >= '0' && e.key <= '9')            inputNum(e.key);
  else if (e.key === '.')                        inputDot();
  else if (e.key === '+')                        inputOp('+');
  else if (e.key === '-')                        inputOp('−');
  else if (e.key === '*')                        inputOp('×');
  else if (e.key === '/') { e.preventDefault();  inputOp('÷'); }
  else if (e.key === 'Enter' || e.key === '=')   inputEquals();
  else if (e.key === 'Escape')                   clearAll();
  else if (e.key === 'Backspace')                backspace();
  else if (e.key === '%')                        inputPercent();
});


function updateClock() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  document.getElementById('clockDisplay').textContent =
    `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}
updateClock();
setInterval(updateClock, 1000);