"""Approximate reading difficulty estimator using linguistic heuristics."""

import re
from typing import List
from app.schemas import DifficultyEstimateResponse

_VOWEL_GROUP_RE = re.compile(r"[aeiouy]+", re.IGNORECASE)
_WORD_RE = re.compile(r"[A-Za-z][A-Za-z'\-]*")
_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+|\n+")

COMMON_STOPWORDS = {
    "the", "and", "that", "have", "for", "not", "with", "you", "this", "but",
    "his", "from", "they", "say", "her", "she", "will", "one", "all", "would",
    "there", "their", "what", "out", "about", "who", "get", "which", "when",
    "make", "can", "like", "time", "just", "know", "take", "into", "year",
    "your", "good", "some", "could", "them", "see", "other", "than", "then",
    "now", "look", "only", "come", "its", "over", "think", "also", "back",
    "after", "use", "two", "how", "our", "work", "first", "well", "way",
    "even", "new", "want", "because", "any", "these", "give", "day", "most",
    "between", "through", "during", "before", "under", "around", "however",
    "another", "important", "different", "something", "everything", "sometimes",
}


def count_syllables(word: str) -> int:
    """Estimate syllable count in an English word."""
    w = word.lower().strip("'-")
    if len(w) <= 3:
        return 1
    if w.endswith("e") and not w.endswith(("le", "ye")):
        w = w[:-1]
    groups = _VOWEL_GROUP_RE.findall(w)
    return max(1, len(groups))


def estimate_difficulty(text: str) -> DifficultyEstimateResponse:
    """
    Compute an approximate readability estimate, highlight complex sentences,
    identify potentially difficult vocabulary, and return actionable suggestions.
    """
    cleaned = text.strip()
    sentences = [s.strip() for s in _SENTENCE_SPLIT_RE.split(cleaned) if len(s.strip()) > 2]
    if not sentences:
        sentences = [cleaned]

    words = _WORD_RE.findall(cleaned)
    word_count = max(1, len(words))
    sentence_count = max(1, len(sentences))

    total_syllables = sum(count_syllables(w) for w in words) if words else 1
    avg_sentence_len = round(word_count / sentence_count, 1)
    avg_syllables_per_word = total_syllables / word_count

    # Approximate Flesch-Kincaid Grade Level
    fk_grade = 0.39 * (word_count / sentence_count) + 11.8 * avg_syllables_per_word - 15.59
    fk_grade = round(max(1.0, min(18.0, fk_grade)), 1)

    if fk_grade <= 5.5:
        level = "Very Easy (Elementary)"
    elif fk_grade <= 8.5:
        level = "Accessible (Middle School)"
    elif fk_grade <= 11.5:
        level = "Moderate (High School)"
    elif fk_grade <= 14.5:
        level = "Challenging (College / Technical)"
    else:
        level = "Dense / Academic / Expert"

    complex_sentences: List[str] = []
    for sent in sentences:
        sent_words = _WORD_RE.findall(sent)
        if len(sent_words) >= 24 or (
            len(sent_words) >= 16 and sum(1 for w in sent_words if count_syllables(w) >= 3) >= 4
        ):
            snippet = sent if len(sent) <= 200 else sent[:197] + "..."
            complex_sentences.append(snippet)

    difficult_vocab_seen = {}
    for w in words:
        low = w.lower()
        if low in COMMON_STOPWORDS or len(low) < 7:
            continue
        syl = count_syllables(w)
        if syl >= 3 or len(low) >= 11:
            difficult_vocab_seen[low] = difficult_vocab_seen.get(low, 0) + 1

    difficult_vocabulary = [
        w for w, _ in sorted(difficult_vocab_seen.items(), key=lambda x: (-len(x[0]), -x[1]))[:12]
    ]

    suggestions: List[str] = []
    if avg_sentence_len > 20:
        suggestions.append(
            f"Average sentence length is {avg_sentence_len} words; breaking long sentences into 12–16 word statements will improve clarity."
        )
    if len(difficult_vocabulary) >= 5:
        suggestions.append(
            "Several multi-syllable or specialized terms appear; defining them inline or using the Vocabulary Helper can help readers."
        )
    if complex_sentences:
        suggestions.append(
            f"Found {len(complex_sentences)} dense sentence(s); try simplifying with 'Beginner' or 'Explain Like I'm 10' plus step-by-step mode."
        )
    if not suggestions:
        suggestions.append(
            "This passage already uses relatively approachable sentence lengths. You can still extract key takeaways or generate study flashcards."
        )

    return DifficultyEstimateResponse(
        approximate_level=level,
        reading_grade_estimate=fk_grade,
        word_count=len(words),
        sentence_count=len(sentences),
        average_sentence_length=avg_sentence_len,
        complex_sentence_count=len(complex_sentences),
        complex_sentences_sample=complex_sentences[:5],
        difficult_vocabulary=difficult_vocabulary,
        suggestions=suggestions,
    )

