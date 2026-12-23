# CalcPro — Modern Web Calculator

A fast, responsive, and dependency-free **Standard & Scientific Calculator** web application built with **HTML5, CSS3, and Vanilla JavaScript**.

## Features

- **Standard & Scientific Modes:** Toggle between Standard (`+`, `-`, `×`, `÷`, `%`, `+/-`) and Scientific (`sin`, `cos`, `tan`, `log`, `ln`, `√`, `xʸ`, `π`, `( )`) modes.
- **No-`eval()` Safe Engine:** Uses a custom Tokenizer + Shunting-Yard + RPN evaluator with floating-point precision rounding and division-by-zero handling.
- **Live Result Preview:** Displays the calculated result in real time as you type an expression.
- **Calculation History:** Persisted in `localStorage` (up to 30 entries). Click any past calculation to reuse its result, or clear history anytime.
- **Dark & Light Themes:** Smooth theme switching with preference saved in `localStorage`.
- **Copy to Clipboard:** One-click copy for the current result.
- **Full Keyboard Support:**
  - `0–9`, `.`, `(`, `)` — Input numbers and parentheses
  - `+`, `-`, `*`, `/`, `%`, `^` — Operators
  - `Enter` or `=` — Evaluate expression
  - `Backspace` — Delete last character
  - `Escape` — Clear all (`AC`)

## Getting Started

1. Clone the repository:
   ```bash
   git clone git@github.com:tanvirahmadrahad/Calculator.git
   ```
2. Open `index.html` directly in any modern web browser.

## License

MIT
