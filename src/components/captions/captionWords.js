/* Split a flat word list into display lines: at the word limit, at the end of a
   sentence, and at pauses. Works on whole words, so Devanagari clusters stay intact. */
export function groupWords(words, max) {
  const groups = [];
  let current = [];
  words.forEach((w, i) => {
    current.push({ ...w, index: i });
    const next = words[i + 1];
    if (!next || current.length >= max || /[.!?।]["']?$/.test(w.word.trim()) || next.start - w.end > 0.6) {
      groups.push(current);
      current = [];
    }
  });
  return groups;
}

/* Index of the word being spoken (or the last one spoken); -1 before the first. */
export function wordIndexAt(words, time) {
  let lo = 0, hi = words.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (words[mid].start <= time + 0.02) { found = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return found;
}
