/* Decision Lab data and arithmetic. Everything here is made up for the example: no Tailnode data,
   model or threshold. No DOM, so scripts/check.cjs can test it with Node.
   Row: [answer, suggested label, the AI's confidence %, type, correct label if the suggestion is wrong] */
const LAB_TYPES = { plain: 'Clear English', mixed: 'Hindi and English', multi: 'More than one reason' };
const LAB_ROWS = [
  ['too expensive now', 'Price', 98, 'plain'],
  ['price went up a lot', 'Price', 97, 'plain'],
  ['it costs more than the others', 'Price', 95, 'plain'],
  ['found a cheaper one', 'Price', 94, 'plain'],
  ['not worth the money', 'Price', 91, 'plain'],
  ['my shop stopped selling it', 'Availability', 97, 'plain'],
  ['out of stock every time', 'Availability', 98, 'plain'],
  ['couldn’t find it anywhere', 'Availability', 96, 'plain'],
  ['not sold in my town', 'Availability', 94, 'plain'],
  ['always sold out online', 'Availability', 93, 'plain'],
  ['made my hair dry', 'Results', 96, 'plain'],
  ['gave me dandruff', 'Results', 95, 'plain'],
  ['did nothing for hair fall', 'Results', 94, 'plain'],
  ['hair felt rough after a week', 'Results', 92, 'plain'],
  ['stopped working for me', 'Results', 88, 'plain'],
  ['the smell was too strong', 'Scent', 98, 'plain'],
  ['didn’t like the fragrance', 'Scent', 97, 'plain'],
  ['smelled like medicine', 'Scent', 93, 'plain'],
  ['they changed the smell', 'Scent', 90, 'plain'],
  ['the bottle leaks', 'Packaging', 95, 'plain'],
  ['cap broke on day one', 'Packaging', 92, 'plain'],
  ['only comes in huge bottles', 'Packaging', 84, 'plain'],
  ['my doctor suggested another', 'Recommendation', 95, 'plain'],
  ['friend told me to switch', 'Recommendation', 93, 'plain'],
  ['my sister uses a different one', 'Recommendation', 82, 'plain'],
  ['saw an ad for a new one', 'Recommendation', 79, 'plain'],
  ['just wanted a change', 'No clear reason', 86, 'plain'],
  ['no idea really', 'No clear reason', 90, 'plain'],
  ['it was fine I guess', 'Results', 71, 'plain', 'No clear reason'],
  ['the new one is smaller for the same money', 'Packaging', 83, 'plain', 'Price'],
  ['bahut mehenga ho gaya', 'Price', 92, 'mixed'],
  ['price zyada hai', 'Price', 94, 'mixed'],
  ['sasta wala mil gaya', 'Price', 81, 'mixed'],
  ['paise bachane the', 'Price', 74, 'mixed'],
  ['dukaan pe milta nahi', 'Availability', 89, 'mixed'],
  ['stock hi nahi hota', 'Availability', 87, 'mixed'],
  ['yahan available nahi hai', 'Availability', 90, 'mixed'],
  ['baal jhadne lage', 'Results', 76, 'mixed'],
  ['dandruff aur badh gaya', 'Results', 85, 'mixed'],
  ['kuch fark nahi pada', 'Results', 73, 'mixed'],
  ['smell acchi nahi thi', 'Scent', 88, 'mixed'],
  ['khushboo pasand nahi aayi', 'Scent', 72, 'mixed'],
  ['didi ne doosra bataya', 'Recommendation', 68, 'mixed'],
  ['bas aise hi', 'Results', 58, 'mixed', 'No clear reason'],
  ['dhakkan theek se band nahi hota', 'Availability', 66, 'mixed', 'Packaging'],
  ['wahi purana wala better tha', 'Recommendation', 78, 'mixed', 'Results'],
  ['costly and it dried my hair', 'Price', 93, 'multi', 'Price + Results'],
  ['never in stock, and too pricey anyway', 'Availability', 91, 'multi', 'Availability + Price'],
  ['bad smell, hair fall also', 'Scent', 88, 'multi', 'Scent + Results'],
  ['mehenga hai aur milta bhi nahi', 'Price', 86, 'multi', 'Price + Availability'],
  ['friend said it’s harsh and it was', 'Recommendation', 81, 'multi', 'Recommendation + Results'],
  ['bottle leaked so I bought a cheaper one', 'Packaging', 77, 'multi', 'Packaging + Price'],
  ['smell theek thi but result nahi', 'Scent', 74, 'multi', 'Results'],
  ['price, quality, everything', 'Price', 69, 'multi', 'Price + Results'],
  ['good but expensive', 'Price', 92, 'multi'],
  ['liked the smell, not the price', 'Price', 84, 'multi'],
  ['worked well but shops ran out', 'Availability', 87, 'multi'],
  ['nice bottle but gave me dandruff', 'Results', 83, 'multi'],
  ['accha tha par mehenga', 'Price', 79, 'multi'],
  ['fine at first, then hair fall', 'Results', 80, 'multi'],
].map(([text, suggested, confidence, type, correct]) => ({ text, suggested, confidence, type, correct: correct || suggested, wrong: Boolean(correct) }));

const LAB_DEFAULTS = { threshold: 80, reviewSeconds: 20, fixMinutes: 5, reviewMulti: false };
const LAB_MIN = 50, LAB_MAX = 100;

/* accepted: confidence is at or above the threshold (and no rule sends it to a person).
   Reviewers are assumed to fix every wrong suggestion they see, so only accepted ones can end up wrong. */
function simulate({ threshold, reviewSeconds, fixMinutes, reviewMulti }, rows = LAB_ROWS) {
  const isAccepted = r => r.confidence >= threshold && !(reviewMulti && r.type === 'multi');
  const accepted = rows.filter(isAccepted);
  const review = rows.filter(r => !isAccepted(r));
  const missed = accepted.filter(r => r.wrong);
  const reviewMinutes = review.length * reviewSeconds / 60;
  return {
    total: rows.length, accepted, review, missed,
    caught: review.filter(r => r.wrong),
    reviewMinutes, fixTotal: missed.length * fixMinutes,
    totalMinutes: reviewMinutes + missed.length * fixMinutes,
  };
}
/* One result per threshold, and the threshold with the lowest total (the lowest one, if several tie). */
function sweep(settings) {
  const points = [];
  for (let threshold = LAB_MIN; threshold <= LAB_MAX; threshold++) {
    const r = simulate({ ...settings, threshold });
    points.push({ threshold, review: r.review.length, missed: r.missed.length, totalMinutes: r.totalMinutes });
  }
  const best = points.reduce((low, p) => p.totalMinutes < low.totalMinutes - 1e-9 ? p : low);
  return { points, best };
}

if (typeof module !== 'undefined') module.exports = { LAB_ROWS, LAB_TYPES, LAB_DEFAULTS, LAB_MIN, LAB_MAX, simulate, sweep };
