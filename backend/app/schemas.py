"""Pydantic v2 request and response schemas for SimplifyMe API."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


ExplanationLevel = Literal[
    "Explain Like I'm 10",
    "Beginner",
    "Intermediate",
    "Advanced",
    "Expert",
]

QuestionType = Literal[
    "multiple_choice",
    "true_false",
    "short_answer",
    "fill_in_blank",
]

QuizDifficulty = Literal["Easy", "Medium", "Hard", "Custom"]


# ----------------------------------------------------------------------------
# Readability / Difficulty Estimator
# ----------------------------------------------------------------------------
class DifficultyEstimateRequest(BaseModel):
    text: str = Field(..., min_length=10, max_length=60000)


class DifficultyEstimateResponse(BaseModel):
    approximate_level: str
    reading_grade_estimate: float
    word_count: int
    sentence_count: int
    average_sentence_length: float
    complex_sentence_count: int
    complex_sentences_sample: List[str]
    difficult_vocabulary: List[str]
    suggestions: List[str]
    disclaimer: str = (
        "This reading difficulty estimate is approximate and intended as a helpful "
        "guide rather than a definitive linguistic measurement."
    )


# ----------------------------------------------------------------------------
# Text Simplifier & Summarizer
# ----------------------------------------------------------------------------
class SimplifyOptions(BaseModel):
    step_by_step: bool = True
    everyday_examples: bool = True
    explain_terminology: bool = True
    key_takeaways: bool = True
    real_world_applications: bool = False


class SimplifyRequest(BaseModel):
    text: str = Field(..., min_length=15, max_length=60000)
    level: ExplanationLevel = "Beginner"
    options: SimplifyOptions = Field(default_factory=SimplifyOptions)
    title: Optional[str] = Field(default=None, max_length=160)
    document_id: Optional[str] = None
    save_to_history: bool = True

    @field_validator("text")
    @classmethod
    def strip_text(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 15:
            raise ValueError("Please provide at least 15 characters of text to simplify.")
        return cleaned


class VocabularyTerm(BaseModel):
    term: str
    simple_meaning: str


class SimplifyResult(BaseModel):
    title: str
    simplified_explanation: str
    key_points: List[str] = Field(default_factory=list)
    difficult_vocabulary: List[VocabularyTerm] = Field(default_factory=list)
    examples: List[str] = Field(default_factory=list)
    important_concepts: List[str] = Field(default_factory=list)
    practical_applications: List[str] = Field(default_factory=list)
    step_by_step_breakdown: List[str] = Field(default_factory=list)
    source_notes: str = ""
    uncertainty_notes: str = ""


class SummarizeRequest(BaseModel):
    text: Optional[str] = Field(default=None, max_length=60000)
    document_id: Optional[str] = None
    page_range: Optional[str] = Field(default=None, max_length=60)
    style: Literal["concise", "bullet_points", "executive", "study_notes"] = "concise"
    level: ExplanationLevel = "Beginner"
    title: Optional[str] = Field(default=None, max_length=160)
    save_to_history: bool = True


class SummarizeResult(BaseModel):
    title: str
    summary: str
    key_points: List[str] = Field(default_factory=list)
    difficult_paragraphs_explained: List[Dict[str, str]] = Field(default_factory=list)
    takeaways: List[str] = Field(default_factory=list)
    uncertainty_notes: str = ""


# ----------------------------------------------------------------------------
# PDF & Document Q&A / Chapter Summaries
# ----------------------------------------------------------------------------
class AskDocumentRequest(BaseModel):
    document_id: str
    question: str = Field(..., min_length=3, max_length=1500)
    level: ExplanationLevel = "Beginner"
    save_to_history: bool = True


class AskDocumentResult(BaseModel):
    answer: str
    found_in_document: bool
    page_references: List[int] = Field(default_factory=list)
    supporting_quotes: List[str] = Field(default_factory=list)
    additional_explanation: str = ""
    uncertainty_notes: str = ""


class ChapterSummaryRequest(BaseModel):
    document_id: str
    chapter_title: Optional[str] = Field(default=None, max_length=200)
    start_page: Optional[int] = Field(default=None, ge=1)
    end_page: Optional[int] = Field(default=None, ge=1)
    level: ExplanationLevel = "Beginner"
    save_to_history: bool = True


class ChapterSummaryResult(BaseModel):
    chapter_title: str
    page_range: str
    overview: str
    main_concepts: List[str] = Field(default_factory=list)
    important_definitions: List[VocabularyTerm] = Field(default_factory=list)
    key_points: List[str] = Field(default_factory=list)
    important_examples: List[str] = Field(default_factory=list)
    revision_notes: List[str] = Field(default_factory=list)
    uncertainty_notes: str = ""


# ----------------------------------------------------------------------------
# Translation & Vocabulary
# ----------------------------------------------------------------------------
class TranslateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=30000)
    source_language: str = Field(default="Auto-detect", min_length=2, max_length=60)
    target_language: str = Field(..., min_length=2, max_length=60)
    preserve_tone: bool = True
    save_to_history: bool = True


class TranslateResult(BaseModel):
    detected_source_language: str
    target_language: str
    translated_text: str
    is_rtl: bool = False
    notes: str = ""


class VocabularyRequest(BaseModel):
    word: str = Field(..., min_length=1, max_length=120)
    context: Optional[str] = Field(default=None, max_length=2000)
    target_language: str = Field(default="English", max_length=60)
    save_word: bool = False


class VocabularyResult(BaseModel):
    word: str
    simple_meaning: str
    definition: str
    pronunciation: str
    example_sentence: str
    synonyms: List[str] = Field(default_factory=list)
    contextual_meaning: str = ""
    translation: str = ""
    target_language: str = "English"


# ----------------------------------------------------------------------------
# Quizzes & Flashcards
# ----------------------------------------------------------------------------
class GenerateQuizRequest(BaseModel):
    text: Optional[str] = Field(default=None, max_length=60000)
    document_id: Optional[str] = None
    title: Optional[str] = Field(default=None, max_length=160)
    difficulty: QuizDifficulty = "Medium"
    custom_focus: Optional[str] = Field(default=None, max_length=250)
    question_count: int = Field(default=5, ge=1, le=20)
    question_types: List[QuestionType] = Field(
        default_factory=lambda: ["multiple_choice", "true_false"]
    )


class QuizQuestion(BaseModel):
    id: int
    type: QuestionType
    question: str
    options: List[str] = Field(default_factory=list)
    correct_answer: str
    explanation: str
    source_reference: str = ""


class QuizSubmitRequest(BaseModel):
    answers: Dict[str, str]
    duration_seconds: int = Field(default=0, ge=0, le=7200)


class GenerateFlashcardsRequest(BaseModel):
    text: Optional[str] = Field(default=None, max_length=60000)
    document_id: Optional[str] = None
    simplification_id: Optional[str] = None
    deck_name: str = Field(default="Study Deck", min_length=1, max_length=120)
    card_count: int = Field(default=8, ge=2, le=25)


class FlashcardUpdateRequest(BaseModel):
    mastery_level: Literal["new", "learning", "mastered"]


class RevisionNoteCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=160)
    content_markdown: str = Field(..., min_length=2, max_length=20000)
    key_concepts: List[str] = Field(default_factory=list)
    document_id: Optional[str] = None


# ----------------------------------------------------------------------------
# Bookmarks, Profile & Settings
# ----------------------------------------------------------------------------
class BookmarkCreateRequest(BaseModel):
    item_type: Literal["simplification", "document", "quiz", "flashcard_deck", "vocabulary", "note"]
    item_id: str
    title: str = Field(..., min_length=1, max_length=200)
    summary: str = Field(default="", max_length=500)
    tool_type: str = Field(default="simplify", max_length=60)
    metadata_json: Dict[str, Any] = Field(default_factory=dict)


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=120)
    bio: Optional[str] = Field(default=None, max_length=500)
    preferred_language: Optional[str] = Field(default=None, max_length=60)
    default_explanation_level: Optional[ExplanationLevel] = None
    theme: Optional[Literal["light", "dark"]] = None
    font_size: Optional[Literal["small", "medium", "large", "xlarge"]] = None
    reduced_motion: Optional[bool] = None
    high_contrast: Optional[bool] = None
    tts_voice: Optional[str] = Field(default=None, max_length=150)
    tts_rate: Optional[float] = Field(default=None, ge=0.5, le=2.0)
    daily_goal_minutes: Optional[int] = Field(default=None, ge=5, le=240)
    save_history: Optional[bool] = None
    onboarding_completed: Optional[bool] = None

