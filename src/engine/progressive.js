// Show something useful at once, then refine it when the AI answers.
// Step 1 (instant, no network): exact numbers, dates and keywords. Step 2: the AI result, checked by the same validator.
// Replies are blocked while this runs, so refining can never overwrite work the user has done on top of the quick read.
import { analyse, analyseFast } from './analyse.js';

export async function analyseProgressive(text, { onFast, isCurrent = () => true, fastImpl = analyseFast, analyseImpl = analyse } = {}) {
  const fast = fastImpl(text); // throws for empty or over-long input, before any network call
  onFast?.(fast);
  try {
    const full = await analyseImpl(text);
    return { fast, full: isCurrent() ? full : null, error: null };
  } catch (error) {
    return { fast, full: null, error };
  }
}
