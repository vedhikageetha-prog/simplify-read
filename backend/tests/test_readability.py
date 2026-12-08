"""Unit tests for the approximate difficulty estimator."""

from app.services.readability import count_syllables, estimate_difficulty


def test_syllable_counting():
    assert count_syllables("cat") == 1
    assert count_syllables("simple") >= 1
    assert count_syllables("photosynthesis") >= 4


def test_estimate_difficulty_distinguishes_simple_and_dense():
    simple = "The sun is warm. Dogs like to run in the park. Kids play games after school."
    dense = (
        "Notwithstanding the thermodynamic irreversibility inherent in macroscopic dissipative systems, "
        "electrochemical gradients across semipermeable phospholipid bilayers facilitate oxidative "
        "phosphorylation through chemiosmotic coupling mechanisms."
    )

    simple_res = estimate_difficulty(simple)
    dense_res = estimate_difficulty(dense)

    assert dense_res.reading_grade_estimate > simple_res.reading_grade_estimate
    assert len(dense_res.difficult_vocabulary) > 0
    assert "approximate" in dense_res.disclaimer.lower()

