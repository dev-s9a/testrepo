'use strict';

// ── State ────────────────────────────────────────────────────────────────────
const state = {
  current:      '0',   // number being built
  previous:     null,  // previous operand (string)
  operator:     null,  // pending operator symbol
  shouldReset:  false, // next digit replaces current display
  justEvaled:   false, // true right after pressing =
};

// ── DOM refs ────────────────────────────────────────────────────────────────
const resultEl     = document.getElementById('result');
const expressionEl = document.getElementById('expression');

// ── Helpers ──────────────────────────────────────────────────────────────────
function formatNumber(numStr) {
  const num = parseFloat(numStr);
  if (isNaN(num)) return numStr;

  // Keep the raw string if it ends with a dot or trailing zeros after dot
  if (numStr.endsWith('.') || /\.\d*0$/.test(numStr)) return numStr;

  // Use toPrecision to avoid floating-point noise, then trim trailing zeros
  let formatted = parseFloat(num.toPrecision(12)).toString();
  return formatted;
}

function updateDisplay() {
  const text = formatNumber(state.current);
  resultEl.textContent = text;

  // Shrink font for long numbers
  resultEl.classList.remove('small', 'xsmall');
  if (text.length > 12) resultEl.classList.add('xsmall');
  else if (text.length > 9) resultEl.classList.add('small');
}

function setExpression(str) {
  expressionEl.textContent = str || '\u00a0'; // non-breaking space keeps height
}

function compute(a, op, b) {
  const numA = parseFloat(a);
  const numB = parseFloat(b);
  switch (op) {
    case '+': return numA + numB;
    case '−': return numA - numB;
    case '×': return numA * numB;
    case '÷': return numB === 0 ? 'Error' : numA / numB;
    default:  return numB;
  }
}

// ── Actions ──────────────────────────────────────────────────────────────────
function handleNumber(digit) {
  if (state.shouldReset || state.justEvaled) {
    state.current     = digit;
    state.shouldReset = false;
    state.justEvaled  = false;
  } else {
    // Prevent leading zeros
    if (state.current === '0' && digit !== '.') {
      state.current = digit;
    } else {
      if (state.current.length >= 15) return; // max length guard
      state.current += digit;
    }
  }
  updateDisplay();
}

function handleDecimal() {
  if (state.shouldReset || state.justEvaled) {
    state.current     = '0.';
    state.shouldReset = false;
    state.justEvaled  = false;
    updateDisplay();
    return;
  }
  if (!state.current.includes('.')) {
    state.current += '.';
    updateDisplay();
  }
}

function handleOperator(op) {
  // If there's a pending operation and user hasn't just pressed =, chain it
  if (state.operator && !state.shouldReset) {
    const result = compute(state.previous, state.operator, state.current);
    if (result === 'Error') {
      state.current  = 'Error';
      state.previous = null;
      state.operator = null;
      updateDisplay();
      setExpression('');
      return;
    }
    state.current = String(parseFloat(result.toPrecision(12)));
    updateDisplay();
  }

  state.previous    = state.current;
  state.operator    = op;
  state.shouldReset = true;
  state.justEvaled  = false;

  setExpression(`${formatNumber(state.previous)} ${op}`);
  highlightOperator(op);
}

function handleEquals() {
  if (!state.operator || !state.previous) return;

  const exprText = `${formatNumber(state.previous)} ${state.operator} ${formatNumber(state.current)} =`;
  setExpression(exprText);

  const result = compute(state.previous, state.operator, state.current);
  if (result === 'Error') {
    state.current = 'Error';
  } else {
    state.current = String(parseFloat(result.toPrecision(12)));
  }

  state.previous    = null;
  state.operator    = null;
  state.shouldReset = false;
  state.justEvaled  = true;

  updateDisplay();
  clearOperatorHighlight();
}

function handleClear() {
  state.current     = '0';
  state.previous    = null;
  state.operator    = null;
  state.shouldReset = false;
  state.justEvaled  = false;
  updateDisplay();
  setExpression('');
  clearOperatorHighlight();
}

function handleSign() {
  if (state.current === '0' || state.current === 'Error') return;
  state.current = state.current.startsWith('-')
    ? state.current.slice(1)
    : '-' + state.current;
  updateDisplay();
}

function handlePercent() {
  if (state.current === 'Error') return;
  const val = parseFloat(state.current) / 100;
  state.current = String(parseFloat(val.toPrecision(12)));
  updateDisplay();
}

// ── Operator highlight ────────────────────────────────────────────────────────
function highlightOperator(op) {
  clearOperatorHighlight();
  document.querySelectorAll('.btn-operator').forEach(btn => {
    if (btn.dataset.value === op) btn.classList.add('active');
  });
}

function clearOperatorHighlight() {
  document.querySelectorAll('.btn-operator').forEach(btn =>
    btn.classList.remove('active')
  );
}

// ── Event wiring ─────────────────────────────────────────────────────────────
document.querySelector('.buttons').addEventListener('click', e => {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  const { action, value } = btn.dataset;

  switch (action) {
    case 'number':   handleNumber(value);   break;
    case 'decimal':  handleDecimal();        break;
    case 'operator': handleOperator(value); break;
    case 'equals':   handleEquals();        break;
    case 'clear':    handleClear();         break;
    case 'sign':     handleSign();          break;
    case 'percent':  handlePercent();       break;
  }
});

// ── Keyboard support ──────────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.key >= '0' && e.key <= '9')  { handleNumber(e.key);   return; }
  if (e.key === '.')                  { handleDecimal();         return; }
  if (e.key === 'Enter' || e.key === '=') { handleEquals();    return; }
  if (e.key === 'Backspace')          { handleClear();           return; }
  if (e.key === 'Escape')             { handleClear();           return; }
  if (e.key === '+')                  { handleOperator('+');    return; }
  if (e.key === '-')                  { handleOperator('−');    return; }
  if (e.key === '*')                  { handleOperator('×');    return; }
  if (e.key === '/')                  { e.preventDefault(); handleOperator('÷'); return; }
  if (e.key === '%')                  { handlePercent();         return; }
});

// ── Init ──────────────────────────────────────────────────────────────────────
updateDisplay();
