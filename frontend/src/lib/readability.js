const STOPWORDS = new Set([
  'the', 'and', 'that', 'have', 'for', 'not', 'with', 'you', 'this', 'but',
  'his', 'from', 'they', 'will', 'one', 'all', 'would', 'there', 'their',
  'what', 'about', 'which', 'when', 'make', 'like', 'time', 'just', 'know',
  'into', 'your', 'some', 'could', 'them', 'other', 'than', 'then', 'only',
  'because', 'these', 'between', 'through', 'during', 'before', 'however',
  'important', 'different', 'something', 'everything',
]);

function countSyllables(word) {
  let w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (w.length <= 3) return 1;
  if (w.endsWith('e') && !w.endsWith('le') && !w.endsWith('ye')) {
    w = w.slice(0, -1);
  }
  const matches = w.match(/[aeiouy]+/g);
  return Math.max(1, matches ? matches.length : 1);
}

export function estimateReadabilityLocal(text) {
  const cleaned = (text || '').trim();
  if (cleaned.length < 15) return null;

  const sentences = cleaned
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
  const words = cleaned.match(/[A-Za-z][A-Za-z'-]*/g) || [];
  const wordCount = Math.max(1, words.length);
  const sentenceCount = Math.max(1, sentences.length);
  const totalSyllables = words.reduce((sum, w) => sum + countSyllables(w), 0) || 1;
  const avgSentenceLen = +(wordCount / sentenceCount).toFixed(1);
  const grade = +(
    Math.max(1, Math.min(18, 0.39 * (wordCount / sentenceCount) + 11.8 * (totalSyllables / wordCount) - 15.59))
  ).toFixed(1);

  let level = 'Accessible (Middle School)';
  if (grade <= 5.5) level = 'Very Easy (Elementary)';
  else if (grade <= 8.5) level = 'Accessible (Middle School)';
  else if (grade <= 11.5) level = 'Moderate (High School)';
  else if (grade <= 14.5) level = 'Challenging (College / Technical)';
  else level = 'Dense / Academic / Expert';

  const complexSentences = sentences.filter((s) => {
    const sw = s.match(/[A-Za-z][A-Za-z'-]*/g) || [];
    return sw.length >= 24 || (sw.length >= 16 && sw.filter((w) => countSyllables(w) >= 3).length >= 4);
  });

  const vocabCounts = {};
  for (const w of words) {
    const low = w.toLowerCase();
    if (STOPWORDS.has(low) || low.length < 7) continue;
    if (countSyllables(w) >= 3 || low.length >= 11) {
      vocabCounts[low] = (vocabCounts[low] || 0) + 1;
    }
  }
  const difficultVocabulary = Object.entries(vocabCounts)
    .sort((a, b) => b[0].length - a[0].length || b[1] - a[1])
    .slice(0, 10)
    .map(([w]) => w);

  const suggestions = [];
  if (avgSentenceLen > 20) {
    suggestions.push(`Average sentence length is ${avgSentenceLen} words; shorter sentences improve comprehension.`);
  }
  if (difficultVocabulary.length >= 4) {
    suggestions.push('Contains multi-syllable or specialized terms; enabling "Explain technical terminology" is recommended.');
  }
  if (complexSentences.length > 0) {
    suggestions.push(`Detected ${complexSentences.length} dense sentence(s); try Beginner or ELI10 mode.`);
  }
  if (!suggestions.length) {
    suggestions.push('This text has manageable sentence length; you can summarize or generate practice flashcards.');
  }

  return {
    approximate_level: level,
    reading_grade_estimate: grade,
    word_count: words.length,
    sentence_count: sentences.length,
    average_sentence_length: avgSentenceLen,
    complex_sentence_count: complexSentences.length,
    complex_sentences_sample: complexSentences.slice(0, 4).map((s) => (s.length > 180 ? `${s.slice(0, 177)}...` : s)),
    difficult_vocabulary: difficultVocabulary,
    suggestions,
    disclaimer: 'Approximate reading difficulty estimate for guidance only — not a definitive scientific score.',
  };
}

