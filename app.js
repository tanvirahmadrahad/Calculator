(() => {
  const expressionDisplay = document.getElementById("expressionDisplay");
  const resultDisplay = document.getElementById("resultDisplay");
  const scientificPad = document.getElementById("scientificPad");
  const modeToggle = document.getElementById("modeToggle");
  const historyToggle = document.getElementById("historyToggle");
  const themeToggle = document.getElementById("themeToggle");
  const historyPanel = document.getElementById("historyPanel");
  const historyList = document.getElementById("historyList");
  const clearHistoryBtn = document.getElementById("clearHistoryBtn");
  const copyBtn = document.getElementById("copyBtn");

  let expression = "";
  let lastResult = "0";
  let justEvaluated = false;
  let history = JSON.parse(localStorage.getItem("calcpro_history") || "[]");

  // Theme & Accent initialization
  const savedTheme = localStorage.getItem("calcpro_theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  themeToggle.textContent = savedTheme === "dark" ? "☀" : "🌙";

  const savedAccent = localStorage.getItem("calcpro_accent") || "#4f8cff";
  function applyAccent(color) {
    document.documentElement.style.setProperty("--accent", color);
    document.documentElement.style.setProperty("--accent-hover", color);
    document.querySelectorAll(".accent-dot").forEach((dot) => {
      dot.classList.toggle("active", dot.dataset.accent === color);
    });
  }
  applyAccent(savedAccent);

  document.querySelectorAll(".accent-dot").forEach((dot) => {
    dot.addEventListener("click", () => {
      const color = dot.dataset.accent;
      localStorage.setItem("calcpro_accent", color);
      applyAccent(color);
    });
  });

  function updateDisplay() {
    expressionDisplay.textContent = expression;
    if (!justEvaluated && expression && /[+\-*/%^()]|sin|cos|tan|log|ln|sqrt/.test(expression)) {
      try {
        const preview = evaluateExpression(expression);
        resultDisplay.textContent = preview;
        return;
      } catch {
        // Incomplete expression while typing; keep previous result
      }
    }
    resultDisplay.textContent = lastResult;
  }

  function formatNumber(num) {
    if (!Number.isFinite(num)) return "Error";
    // Fix floating point precision issues (e.g. 0.1 + 0.2)
    const rounded = Math.round(num * 1e12) / 1e12;
    return String(rounded);
  }

  // Safe Tokenizer + Shunting-Yard + RPN Evaluator (no eval)
  function tokenize(expr) {
    const tokens = [];
    let i = 0;
    const s = expr.replace(/π/g, String(Math.PI));

    while (i < s.length) {
      const ch = s[i];
      if (ch === " ") {
        i++;
        continue;
      }

      // Number or unary minus
      if (
        /[0-9.]/.test(ch) ||
        (ch === "-" &&
          (tokens.length === 0 ||
            ["(", "+", "-", "*", "/", "%", "^"].includes(tokens[tokens.length - 1])))
      ) {
        let numStr = ch;
        i++;
        while (i < s.length && /[0-9.]/.test(s[i])) {
          numStr += s[i++];
        }
        if (numStr === "-" || numStr === ".") {
          throw new Error("Invalid number");
        }
        tokens.push(parseFloat(numStr));
        continue;
      }

      // Functions (sin, cos, tan, log, ln, sqrt)
      if (/[a-z]/i.test(ch)) {
        let fn = "";
        while (i < s.length && /[a-z]/i.test(s[i])) {
          fn += s[i++];
        }
        tokens.push(fn);
        continue;
      }

      if (["+", "-", "*", "/", "%", "^", "(", ")"].includes(ch)) {
        tokens.push(ch);
        i++;
        continue;
      }

      throw new Error("Unexpected character");
    }
    return tokens;
  }

  function evaluateExpression(expr) {
    if (!expr.trim()) return "0";
    // Smart percentage: e.g. 1500+15% -> 1500+(1500*15/100)
    const smartExpr = expr.replace(
      /(\d+(?:\.\d+)?)\s*([+\-])\s*(\d+(?:\.\d+)?)%/g,
      (_, base, op, pct) => `${base}${op}(${base}*${pct}/100)`
    );
    const tokens = tokenize(smartExpr);
    const output = [];
    const ops = [];

    const precedence = { "+": 1, "-": 1, "*": 2, "/": 2, "%": 2, "^": 3 };
    const rightAssoc = { "^": true };
    const functions = new Set(["sin", "cos", "tan", "log", "ln", "sqrt"]);

    for (const token of tokens) {
      if (typeof token === "number") {
        output.push(token);
      } else if (functions.has(token)) {
        ops.push(token);
      } else if (token === "(") {
        ops.push(token);
      } else if (token === ")") {
        while (ops.length && ops[ops.length - 1] !== "(") {
          output.push(ops.pop());
        }
        if (!ops.length) throw new Error("Mismatched parentheses");
        ops.pop(); // remove "("
        if (ops.length && functions.has(ops[ops.length - 1])) {
          output.push(ops.pop());
        }
      } else if (token in precedence) {
        while (
          ops.length &&
          ops[ops.length - 1] !== "(" &&
          (precedence[ops[ops.length - 1]] > precedence[token] ||
            (precedence[ops[ops.length - 1]] === precedence[token] && !rightAssoc[token]))
        ) {
          output.push(ops.pop());
        }
        ops.push(token);
      }
    }

    while (ops.length) {
      const op = ops.pop();
      if (op === "(" || op === ")") throw new Error("Mismatched parentheses");
      output.push(op);
    }

    const stack = [];
    for (const token of output) {
      if (typeof token === "number") {
        stack.push(token);
      } else if (functions.has(token)) {
        const a = stack.pop();
        if (a === undefined) throw new Error("Invalid syntax");
        if (token === "sin") stack.push(Math.sin((a * Math.PI) / 180));
        else if (token === "cos") stack.push(Math.cos((a * Math.PI) / 180));
        else if (token === "tan") stack.push(Math.tan((a * Math.PI) / 180));
        else if (token === "log") {
          if (a <= 0) throw new Error("Domain error");
          stack.push(Math.log10(a));
        } else if (token === "ln") {
          if (a <= 0) throw new Error("Domain error");
          stack.push(Math.log(a));
        } else if (token === "sqrt") {
          if (a < 0) throw new Error("Domain error");
          stack.push(Math.sqrt(a));
        }
      } else {
        const b = stack.pop();
        const a = stack.pop();
        if (a === undefined || b === undefined) throw new Error("Invalid syntax");
        if (token === "+") stack.push(a + b);
        else if (token === "-") stack.push(a - b);
        else if (token === "*") stack.push(a * b);
        else if (token === "/") {
          if (b === 0) throw new Error("Cannot divide by zero");
          stack.push(a / b);
        } else if (token === "%") {
          if (b === 0) throw new Error("Cannot divide by zero");
          stack.push(a % b);
        } else if (token === "^") stack.push(Math.pow(a, b));
      }
    }

    if (stack.length !== 1) throw new Error("Invalid expression");
    return formatNumber(stack[0]);
  }

  function renderHistory() {
    historyList.innerHTML = "";
    if (history.length === 0) {
      historyList.innerHTML = '<li class="history-empty">No calculations yet</li>';
      return;
    }
    history.forEach((item) => {
      const li = document.createElement("li");
      li.className = "history-item";
      li.innerHTML = `
        <div class="history-exp">${item.expr} =</div>
        <div class="history-res">${item.result}</div>
      `;
      li.addEventListener("click", () => {
        expression = item.result;
        lastResult = item.result;
        justEvaluated = true;
        updateDisplay();
      });
      historyList.appendChild(li);
    });
  }

  function saveHistory(expr, result) {
    history.unshift({ expr, result });
    if (history.length > 30) history.pop();
    localStorage.setItem("calcpro_history", JSON.stringify(history));
    renderHistory();
  }

  function handleInput(val) {
    if (justEvaluated) {
      expression = "";
      justEvaluated = false;
    }
    expression += val;
    updateDisplay();
  }

  function handleOperator(op) {
    if (justEvaluated) {
      expression = lastResult === "Error" ? "" : lastResult;
      justEvaluated = false;
    }
    if (!expression && op !== "-") return;
    if (/[+\-*/%^]$/.test(expression)) {
      expression = expression.slice(0, -1) + op;
    } else {
      expression += op;
    }
    updateDisplay();
  }

  function handleEquals() {
    if (!expression) return;
    try {
      const res = evaluateExpression(expression);
      saveHistory(expression, res);
      lastResult = res;
      justEvaluated = true;
    } catch (err) {
      lastResult = err.message === "Cannot divide by zero" ? "Divide by 0" : "Error";
      justEvaluated = true;
    }
    updateDisplay();
  }

  function handleClear() {
    expression = "";
    lastResult = "0";
    justEvaluated = false;
    updateDisplay();
  }

  function handleDelete() {
    if (justEvaluated) {
      handleClear();
      return;
    }
    expression = expression.slice(0, -1);
    updateDisplay();
  }

  function handleNegate() {
    if (justEvaluated && lastResult !== "Error") {
      expression = lastResult.startsWith("-") ? lastResult.slice(1) : "-" + lastResult;
      lastResult = expression;
      updateDisplay();
      return;
    }
    if (!expression) {
      expression = "-";
    } else if (expression.startsWith("-")) {
      expression = expression.slice(1);
    } else {
      expression = "-" + expression;
    }
    updateDisplay();
  }

  // Button clicks
  document.querySelector(".calculator").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const { action, value } = btn.dataset;

    if (action === "input" || action === "func" || action === "const") handleInput(value);
    else if (action === "operator") handleOperator(value);
    else if (action === "equals") handleEquals();
    else if (action === "clear") handleClear();
    else if (action === "delete") handleDelete();
    else if (action === "negate") handleNegate();
  });

  // Keyboard support
  document.addEventListener("keydown", (e) => {
    if (e.key >= "0" && e.key <= "9") handleInput(e.key);
    else if (e.key === "." || e.key === "(" || e.key === ")") handleInput(e.key);
    else if (["+", "-", "*", "/", "%", "^"].includes(e.key)) handleOperator(e.key);
    else if (e.key === "Enter" || e.key === "=") {
      e.preventDefault();
      handleEquals();
    } else if (e.key === "Backspace") handleDelete();
    else if (e.key === "Escape") handleClear();
  });

  // Toggles
  modeToggle.addEventListener("click", () => {
    const isHidden = scientificPad.classList.toggle("hidden");
    modeToggle.setAttribute("aria-pressed", String(!isHidden));
    scientificPad.setAttribute("aria-hidden", String(isHidden));
  });

  historyToggle.addEventListener("click", () => {
    const isHidden = historyPanel.classList.toggle("hidden");
    historyToggle.setAttribute("aria-expanded", String(!isHidden));
  });

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("calcpro_theme", next);
    themeToggle.textContent = next === "dark" ? "☀" : "🌙";
  });

  clearHistoryBtn.addEventListener("click", () => {
    history = [];
    localStorage.removeItem("calcpro_history");
    renderHistory();
  });

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(lastResult);
      copyBtn.textContent = "Copied!";
      setTimeout(() => (copyBtn.textContent = "Copy"), 1200);
    } catch {
      copyBtn.textContent = "Failed";
      setTimeout(() => (copyBtn.textContent = "Copy"), 1200);
    }
  });

  renderHistory();
  updateDisplay();
})();
