const screen = document.getElementById("screen");
const historyEl = document.getElementById("history");
const keys = document.querySelector(".keys");

// Estado simples
let a = null;       // número 1
let op = null;      // operador
let b = null;       // número 2 (quando calculando)
let typing = "";    // string digitada (para manter vírgula e zeros)
let justEvaluated = false;


function parseBRL(text) {
  // aceita "1234,56", "1.234,56", "R$ 1.234,56"
  if (!text) return 0;
  const cleaned = text
    .replace(/\s/g, "")
    // .replace("R$", "")
    .replace(/\./g, "")
    .replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}
function clampInput(text) {
  // só números e uma vírgula, e opcional sinal -
  // mantém vírgula pra digitação natural
  let t = text.replace(/[^\d,-]/g, "");
  // apenas um "-"
  t = t.replace(/(?!^)-/g, "");
  // apenas uma vírgula
  const parts = t.split(",");
  if (parts.length > 2) t = parts[0] + "," + parts.slice(1).join("");
  // limita casas decimais a 2 (financeiro)
  if (t.includes(",")) {
    const [i, d] = t.split(",");
    t = i + "," + d.slice(0, 2);
  }
  return t;
}

function setScreenFromTyping() {
  screen.value = typing || "0";
}

function setScreenFromNumber(n) {
  if (!Number.isFinite(n)) {
    screen.value = "Erro";
    return;
  }
  screen.value = n;
}

function currentNumber() {
  const n = parseBRL(typing || screen.value);
  return n;
}

function clearAll() {
  a = null; op = null; b = null; typing = ""; justEvaluated = false;
  historyEl.textContent = "";
  screen.value = "0";
}

function backspace() {
  if (screen.value === "Erro") return clearAll();
  typing = typing.slice(0, -1);
  setScreenFromTyping();
}

function toggleSign() {
  if (screen.value === "Erro") return;
  if (!typing) typing = screen.value === "0" ? "" : screen.value;
  if (typing.startsWith("-")) typing = typing.slice(1);
  else typing = "-" + typing;
  typing = clampInput(typing);
  setScreenFromTyping();
}

function addComma() {
  if (screen.value === "Erro") return;
  if (justEvaluated) { typing = ""; justEvaluated = false; }
  if (!typing) typing = "0";
  if (!typing.includes(",")) typing += ",";
  setScreenFromTyping();
}

function inputDigit(d) {
  if (screen.value === "Erro") return clearAll();
  if (justEvaluated) { typing = ""; justEvaluated = false; }

  if (typing === "0") typing = "";
  typing += d;
  typing = clampInput(typing);
  setScreenFromTyping();
}

function chooseOp(nextOp) {
  if (screen.value === "Erro") return;

  const n = currentNumber();
  if (!Number.isFinite(n)) return;

  if (a === null) {
    a = n;
  } else if (op && (typing !== "" || justEvaluated)) {
    // se já tem operador e um segundo valor, calcula antes de trocar o op
    b = n;
    const res = compute(a, op, b);
    if (res === null) return;
    a = res;
    setScreenFromNumber(res);
  }

  op = nextOp;
  b = null;
  typing = "";
  justEvaluated = false;

  historyEl.textContent = `${ a }  ${symbol(op)}`;
}

function symbol(o) {
  return o === "/" ? "÷" : o === "*" ? "×" : o;
}

function compute(x, o, y) {
  if (o === "/" && y === 0) {
    screen.value = "Erro";
    historyEl.textContent = "Divisão por zero";
    return null;
  }
  let res = 0;
  if (o === "+") res = x + y;
  if (o === "-") res = x - y;
  if (o === "*") res = x * y;
  if (o === "/") res = x / y;

  // arredondamento financeiro 2 casas
  res = Math.round((res + Number.EPSILON) * 100) / 100;
  return res;
}

function equals() {
  if (screen.value === "Erro") return;

  if (a === null || !op) {
    // só formata o que está na tela
    const n = currentNumber();
    if (Number.isFinite(n)) setScreenFromNumber(n);
    typing = "";
    justEvaluated = true;
    return;
  }

  const n = currentNumber();
  if (!Number.isFinite(n)) return;

  b = n;
  const res = compute(a, op, b);
  if (res === null) return;

  historyEl.textContent = `${ a } ${symbol(op)} ${ b } =`;
  setScreenFromNumber(res);

  a = res;
  typing = "";
  justEvaluated = true;
}

// Click nos botões
keys.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const digit = btn.dataset.digit;
  const operator = btn.dataset.op;
  const action = btn.dataset.action;

  if (digit) return inputDigit(digit);
  if (operator) return chooseOp(operator);

  if (action === "clear") return clearAll();
  if (action === "back") return backspace();
  if (action === "sign") return toggleSign();
  if (action === "comma") return addComma();
  if (action === "equals") return equals();
});

// Teclado
window.addEventListener("keydown", (e) => {
  const k = e.key;

  if (k >= "0" && k <= "9") return inputDigit(k);
  if (k === "," || k === ".") return addComma();

  if (k === "+" || k === "-" || k === "*" || k === "/") return chooseOp(k);

  if (k === "Enter" || k === "=") { e.preventDefault(); return equals(); }
  if (k === "Backspace") return backspace();
  if (k === "Escape") return clearAll();
});

clearAll();