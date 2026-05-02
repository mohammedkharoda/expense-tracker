export function evalExpr(expr: string): number {
  try {
    const n = expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/[^0-9+\-*/.()%]/g, "");
    // eslint-disable-next-line no-new-func
    const result = Number(new Function(`return ${n}`)());
    return Number.isFinite(result) ? result : 0;
  } catch {
    return 0;
  }
}
