export function hash(value) {
  let result = 2166136261;
  for (const letter of String(value)) {
    result = Math.imul(result ^ letter.codePointAt(0), 16777619);
  }
  return result >>> 0;
}

export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), seed | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
