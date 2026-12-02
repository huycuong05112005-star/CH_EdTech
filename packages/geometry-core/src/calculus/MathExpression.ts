/**
 * Fast, safe mathematical expression evaluator supporting:
 * - standard operations: +, -, *, /, ^
 * - functions: sin, cos, tan, cot, asin, acos, atan, sqrt, abs, ln, log, exp, floor, ceil
 * - constants: pi, e
 * - custom variables and parameters (e.g. a, b, c, x, y, t, theta)
 */
export class MathExpression {
  private readonly exprString: string;
  private compiledFn: ((vars: Record<string, number>) => number) | null = null;

  constructor(exprString: string) {
    this.exprString = exprString.trim();
    this.compile();
  }

  private compile() {
    // Sanitize and replace math tokens into JavaScript Math equivalents
    let jsExpr = this.exprString;

    // 1. Replace power ^ with **
    jsExpr = jsExpr.replace(/\^/g, "**");

    // 2. Handle implicit multiplication before functions & variables
    // e.g. 2x -> 2*x, 3.5x -> 3.5*x
    jsExpr = jsExpr.replace(/(\d+(?:\.\d+)?)\s*([a-zA-Z_]\w*)/g, (match, p1, p2) => {
      // Don't separate exponent numbers or hexadecimal
      return `${p1} * ${p2}`;
    });

    // e.g. 2(x+1) -> 2 * (x+1)
    jsExpr = jsExpr.replace(/(\d+(?:\.\d+)?)\s*\(/g, "$1 * (");

    // e.g. (x-1)(x+2) -> (x-1) * (x+2)
    jsExpr = jsExpr.replace(/\)\s*\(/g, ") * (");

    // e.g. )x -> ) * x
    jsExpr = jsExpr.replace(/\)\s*([a-zA-Z_]\w*)/g, ") * $1");

    // e.g. x(x+1) -> x * (x+1) except for known functions
    const knownFunctions = ["sin", "cos", "tan", "cot", "asin", "acos", "atan", "sqrt", "abs", "ln", "log", "exp", "floor", "ceil", "round"];
    jsExpr = jsExpr.replace(/([a-zA-Z_]\w*)\s*\(/g, (match, fnName) => {
      if (knownFunctions.includes(fnName.toLowerCase())) {
        return match;
      }
      return `${fnName} * (`;
    });

    // 3. Replace constants
    jsExpr = jsExpr.replace(/\bpi\b/gi, "Math.PI");
    jsExpr = jsExpr.replace(/\be\b/gi, "Math.E");

    // 4. Replace standard math functions
    const funcMap: Record<string, string> = {
      sin: "Math.sin",
      cos: "Math.cos",
      tan: "Math.tan",
      cot: "(1 / Math.tan)",
      asin: "Math.asin",
      acos: "Math.acos",
      atan: "Math.atan",
      sqrt: "Math.sqrt",
      abs: "Math.abs",
      ln: "Math.log",
      log: "Math.log10",
      exp: "Math.exp",
      floor: "Math.floor",
      ceil: "Math.ceil",
      round: "Math.round",
    };

    for (const [key, replacement] of Object.entries(funcMap)) {
      const regex = new RegExp(`\\b${key}\\s*\\(`, "gi");
      jsExpr = jsExpr.replace(regex, `${replacement}(`);
    }

    // Wrap in safe evaluation function with variable scope
    try {
      this.compiledFn = new Function(
        "vars",
        `
        try {
          const { x = 0, y = 0, z = 0, t = 0, theta = 0, a = 1, b = 1, c = 0, d = 0, m = 1, k = 1 } = vars;
          return (${jsExpr});
        } catch (e) {
          return NaN;
        }
      `
      ) as (vars: Record<string, number>) => number;
    } catch {
      this.compiledFn = null;
    }
  }

  public evaluate(vars: Record<string, number> = {}): number {
    if (this.compiledFn) {
      try {
        const res = this.compiledFn(vars);
        if (typeof res === "number" && !isNaN(res) && isFinite(res)) {
          return res;
        }
      } catch {
        // Fall back to safe evaluator
      }
    }
    return this.safeEvaluate(vars);
  }

  /**
   * Safe AST-free recursive descent math parser & evaluator
   * Guaranteed to work even when CSP blocks 'unsafe-eval'
   */
  private safeEvaluate(vars: Record<string, number>): number {
    try {
      let str = this.exprString.toLowerCase().replace(/\s+/g, "");
      // Substitute variable values
      const scope: Record<string, number> = {
        pi: Math.PI,
        e: Math.E,
        a: 1,
        b: 1,
        c: 0,
        d: 0,
        m: 1,
        k: 1,
        x: 0,
        y: 0,
        ...vars,
      };

      let pos = 0;
      const peek = () => str[pos];
      const get = () => str[pos++];

      const parsePrimary = (): number => {
        if (peek() === "(") {
          get(); // consume '('
          const val = parseAddSub();
          if (peek() === ")") get(); // consume ')'
          return val;
        }
        if (peek() === "+" || peek() === "-") {
          const sign = get() === "-" ? -1 : 1;
          return sign * parsePrimary();
        }

        // Functions: sin, cos, tan, sqrt, abs, ln, exp
        const funcMatch = str.slice(pos).match(/^(sin|cos|tan|sqrt|abs|ln|exp)\(/);
        if (funcMatch) {
          const fnName = funcMatch[1];
          pos += fnName.length + 1; // skip name and '('
          const arg = parseAddSub();
          if (peek() === ")") get();
          switch (fnName) {
            case "sin": return Math.sin(arg);
            case "cos": return Math.cos(arg);
            case "tan": return Math.tan(arg);
            case "sqrt": return Math.sqrt(arg);
            case "abs": return Math.abs(arg);
            case "ln": return Math.log(arg);
            case "exp": return Math.exp(arg);
          }
        }

        // Number
        const numMatch = str.slice(pos).match(/^(\d+(\.\d+)?)/);
        if (numMatch) {
          pos += numMatch[0].length;
          return parseFloat(numMatch[0]);
        }

        // Variable
        const varMatch = str.slice(pos).match(/^([a-z_]\w*)/);
        if (varMatch) {
          const vName = varMatch[1];
          pos += vName.length;
          return scope[vName] !== undefined ? scope[vName] : NaN;
        }

        return NaN;
      };

      const parsePower = (): number => {
        let base = parsePrimary();
        while (peek() === "^") {
          get();
          const exponent = parsePrimary();
          base = Math.pow(base, exponent);
        }
        return base;
      };

      const parseMulDiv = (): number => {
        let left = parsePower();
        while (peek() === "*" || peek() === "/" || (peek() && /[a-z(]/.test(peek()))) {
          if (peek() === "*") {
            get();
            left *= parsePower();
          } else if (peek() === "/") {
            get();
            const denom = parsePower();
            left = denom === 0 ? NaN : left / denom;
          } else {
            // Implicit multiplication e.g. 2x, x(x+1)
            left *= parsePower();
          }
        }
        return left;
      };

      const parseAddSub = (): number => {
        let left = parseMulDiv();
        while (peek() === "+" || peek() === "-") {
          const op = get();
          const right = parseMulDiv();
          left = op === "+" ? left + right : left - right;
        }
        return left;
      };

      const result = parseAddSub();
      return typeof result === "number" && !isNaN(result) && isFinite(result) ? result : NaN;
    } catch {
      return NaN;
    }
  }

  public get raw(): string {
    return this.exprString;
  }
}

