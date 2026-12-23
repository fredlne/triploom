// Parse simple arithmetic without eval or executing user input.
export function calculate(expression: string): number {
  if (!expression || expression.length > 100 || /[^0-9.+*/()\s-]/.test(expression)) {
    throw new Error('請輸入正確算式');
  }

  let index = 0;
  const source = expression.replace(/\s/g, '');

  function factor(): number {
    const char = source[index];
    if (char === '+' || char === '-') {
      index++;
      return (char === '-' ? -1 : 1) * factor();
    }
    if (char === '(') {
      index++;
      const value = sum();
      if (source[index++] !== ')') throw new Error('括號未完成');
      return value;
    }
    const number = /^(?:\d+(?:\.\d*)?|\.\d+)/.exec(source.slice(index));
    if (!number) throw new Error('請輸入正確算式');
    index += number[0].length;
    return Number(number[0]);
  }

  function product(): number {
    let result = factor();
    while (source[index] === '*' || source[index] === '/') {
      const op = source[index++];
      const right = factor();
      if (op === '/' && right === 0) throw new Error('不可除以零');
      result = op === '*' ? result * right : result / right;
    }
    return result;
  }

  function sum(): number {
    let result = product();
    while (source[index] === '+' || source[index] === '-') {
      const op = source[index++];
      const right = product();
      result = op === '+' ? result + right : result - right;
    }
    return result;
  }

  const result = sum();
  if (index !== source.length || !Number.isFinite(result)) throw new Error('無法計算此算式');
  // Avoid visible floating-point artifacts such as 0.1 + 0.2 = 0.30000000000000004.
  return Number(result.toPrecision(12));
}
