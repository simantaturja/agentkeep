export function isCorrection(text, patterns) {
  return patterns.some(p => new RegExp(p, 'i').test(text));
}

export function firstLine(text, cap = 300) {
  return text.split('\n')[0].trim().slice(0, cap);
}
