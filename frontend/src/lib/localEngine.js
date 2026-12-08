/**
 * Complete local client-side NLP & storage engine for SimplifyMe.
 * Enables all 15 workspace tools, PDF parsing, quizzes, flashcards, translation,
 * vocabulary lookup, bookmarks, and history to work out-of-the-box without requiring
 * external Supabase or FastAPI servers — while also supporting optional browser Gemini AI.
 */

import { estimateReadabilityLocal } from './readability';
import { isRtlLanguage } from './download';
import { isGarbledText, parsePdfFileInBrowser } from './pdfParser';

const DB_KEY = 'simplifyme_workspace_db_v1';
const GEMINI_KEY_STORAGE = 'simplifyme_user_gemini_key_v1';

// In-memory cache for Blob URLs created during the current session (e.g., PDF previews)
const sessionBlobUrls = new Map();

const PLAIN_SYNONYMS = {
  utilize: 'use',
  utilization: 'use',
  facilitate: 'help make easier',
  subsequently: 'later',
  consequently: 'so',
  approximately: 'about',
  demonstrate: 'show',
  demonstrates: 'shows',
  methodology: 'method',
  nevertheless: 'however',
  notwithstanding: 'despite',
  fundamental: 'basic',
  phenomenon: 'observable event',
  phenomena: 'observable events',
  significant: 'important',
  insufficient: 'not enough',
  initiate: 'start',
  terminate: 'end',
  modification: 'change',
  implement: 'put into action',
  establish: 'set up',
  synthesize: 'combine',
  transient: 'short-lived',
  elicit: 'trigger',
  exponential: 'very rapid',
  correlates: 'links closely',
  mechanisms: 'ways things work',
  equilibrium: 'balance',
  irreversibility: 'one-way change',
  adaptive: 'adjustable',
  mitigate: 'reduce',
  comprehensive: 'complete',
  paradigm: 'model',
  ubiquitous: 'found everywhere',
  ameliorate: 'improve',
  exacerbate: 'make worse',
  empirically: 'by testing and observing',
};

const KNOWN_VOCAB = {
  superposition: {
    simple: 'Being in a blend of multiple states at once until measured.',
    definition: 'A quantum principle where a system exists in a combination of possible states simultaneously.',
    pronunciation: 'soo-per-puh-ZISH-uhn',
    synonyms: ['state-blending', 'coexistence'],
    example: 'A qubit uses superposition to hold 0 and 1 possibilities at the same time.',
  },
  entanglement: {
    simple: 'A deep link between particles so checking one reveals the other instantly.',
    definition: 'A quantum correlation where two or more particles share a unified state regardless of distance.',
    pronunciation: 'en-TANG-guhl-muhnt',
    synonyms: ['quantum link', 'correlation'],
    example: 'Entanglement lets quantum computers coordinate multiple qubits together.',
  },
  osmosis: {
    simple: 'Water moving naturally from a less crowded side to a more crowded side across a barrier.',
    definition: 'Movement of solvent molecules across a semipermeable membrane toward higher solute concentration.',
    pronunciation: 'oz-MOH-sis',
    synonyms: ['diffusion', 'membrane flow'],
    example: 'Plant roots absorb water from soil through osmosis.',
  },
  photosynthesis: {
    simple: 'How plants use sunlight, water, and air to make their own food.',
    definition: 'The biochemical process by which plants convert light energy into chemical energy (glucose).',
    pronunciation: 'foh-toh-SIN-thuh-sis',
    synonyms: ['light-powered food making'],
    example: 'Green leaves carry out photosynthesis during the daytime.',
  },
  jurisprudence: {
    simple: 'The study and theory of how laws work.',
    definition: 'The philosophy, science, and systematic study of law and legal systems.',
    pronunciation: 'joor-is-PROO-duhns',
    synonyms: ['legal theory', 'philosophy of law'],
    example: 'First-year law students study constitutional jurisprudence.',
  },
  amortization: {
    simple: 'Paying off a loan slowly through regular scheduled payments.',
    definition: 'Gradual repayment of debt or spreading an asset cost over time in fixed installments.',
    pronunciation: 'am-er-tih-ZAY-shuhn',
    synonyms: ['installment payoff', 'gradual reduction'],
    example: 'A mortgage amortization schedule shows how much goes to interest each month.',
  },
  homeostasis: {
    simple: 'How a living body keeps its internal conditions steady and balanced.',
    definition: 'Self-regulating physiological processes that maintain internal stability despite external changes.',
    pronunciation: 'hoh-mee-oh-STAY-sis',
    synonyms: ['internal balance', 'self-regulation'],
    example: 'Sweating helps maintain temperature homeostasis on a hot day.',
  },
  mitochondria: {
    simple: 'Tiny power plants inside cells that turn food into usable energy.',
    definition: 'Double-membrane organelles responsible for cellular respiration and ATP energy generation.',
    pronunciation: 'my-toh-KON-dree-uh',
    synonyms: ['cell powerhouses'],
    example: 'Muscle cells contain many mitochondria because they need lots of energy.',
  },
  algorithm: {
    simple: 'A clear step-by-step recipe for solving a problem.',
    definition: 'A finite sequence of well-defined instructions used to perform a computation or solve a task.',
    pronunciation: 'AL-guh-rith-uhm',
    synonyms: ['procedure', 'step-by-step rule'],
    example: 'A search engine uses an algorithm to rank relevant pages.',
  },
  ribosomes: {
    simple: 'Tiny cell builders that read instructions and assemble proteins.',
    definition: 'Molecular complexes inside cells that synthesize proteins from messenger RNA templates.',
    pronunciation: 'RY-buh-sohmz',
    synonyms: ['protein builders'],
    example: 'Ribosomes translate genetic recipes into helpful proteins.',
  },
};

const LANG_CODES = {
  English: 'en',
  Tamil: 'ta',
  Hindi: 'hi',
  Malayalam: 'ml',
  Telugu: 'te',
  Kannada: 'kn',
  Spanish: 'es',
  French: 'fr',
  German: 'de',
  Arabic: 'ar',
  Chinese: 'zh-CN',
  Japanese: 'ja',
};

const MINI_PHRASE_DICT = {
  Spanish: {
    'simple': 'simple',
    'understanding': 'comprensión',
    'learning': 'aprendizaje',
    'summary': 'resumen',
    'example': 'ejemplo',
    'energy': 'energía',
    'cells': 'células',
    'quantum': 'cuántico',
    'computers': 'computadoras',
    'use': 'usan',
    'water': 'agua',
    'plants': 'plantas',
    'important': 'importante',
  },
  French: {
    'simple': 'simple',
    'understanding': 'compréhension',
    'learning': 'apprentissage',
    'summary': 'résumé',
    'example': 'exemple',
    'energy': 'énergie',
    'cells': 'cellules',
    'quantum': 'quantique',
    'computers': 'ordinateurs',
    'use': 'utilisent',
    'water': 'eau',
    'plants': 'plantes',
    'important': 'important',
  },
  German: {
    'simple': 'einfach',
    'understanding': 'Verständnis',
    'learning': 'Lernen',
    'summary': 'Zusammenfassung',
    'example': 'Beispiel',
    'energy': 'Energie',
    'cells': 'Zellen',
    'quantum': 'Quanten',
    'computers': 'Computer',
    'water': 'Wasser',
    'plants': 'Pflanzen',
    'important': 'wichtig',
  },
  Tamil: {
    'simple': 'எளிய',
    'understanding': 'புரிதல்',
    'learning': 'கற்றல்',
    'summary': 'சுருக்கம்',
    'example': 'உதாரணம்',
    'energy': 'ஆற்றல்',
    'water': 'நீர்',
    'plants': 'தாவரங்கள்',
    'important': 'முக்கியமான',
  },
  Hindi: {
    'simple': 'सरल',
    'understanding': 'समझ',
    'learning': 'सीखना',
    'summary': 'सारांश',
    'example': 'उदाहरण',
    'energy': 'ऊर्जा',
    'water': 'पानी',
    'plants': 'पौधे',
    'important': 'महत्वपूर्ण',
  },
  Arabic: {
    'simple': 'بسيط',
    'understanding': 'فهم',
    'learning': 'تعلم',
    'summary': 'ملخص',
    'example': 'مثال',
    'energy': 'طاقة',
    'water': 'ماء',
    'plants': 'نباتات',
    'important': 'مهم',
  },
};

function makeId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function nowIso() {
  return new Date().toISOString();
}

function todayDateStr() {
  return new Date().toISOString().slice(0, 10);
}

function createSamplePdfBlobUrl() {
  try {
    const content = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R 4 0 R 5 0 R] /Count 3 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 6 0 R /Resources << /Font << /F1 9 0 R >> >> >> endobj
4 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 7 0 R /Resources << /Font << /F1 9 0 R >> >> >> endobj
5 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 8 0 R /Resources << /Font << /F1 9 0 R >> >> >> endobj
6 0 obj << /Length 170 >> stream
BT /F1 14 Tf 50 720 Td (Chapter 1: Quantum Superposition & Qubits) Tj 0 -28 Td /F1 11 Tf (Regular computers store bits as 0 or 1. Quantum computers use qubits via superposition and entanglement.) Tj ET
endstream endobj
7 0 obj << /Length 165 >> stream
BT /F1 14 Tf 50 720 Td (Chapter 2: Cellular Energy & Mitochondria) Tj 0 -28 Td /F1 11 Tf (Mitochondria convert glucose and oxygen into ATP energy. Osmosis moves water across cell membranes.) Tj ET
endstream endobj
8 0 obj << /Length 160 >> stream
BT /F1 14 Tf 50 720 Td (Chapter 3: Key Study Takeaways) Tj 0 -28 Td /F1 11 Tf (Breaking tough concepts into plain language, examples, and active recall quizzes accelerates mastery.) Tj ET
endstream endobj
9 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 10
0000000000 65535 f 
trailer << /Size 10 /Root 1 0 R >>
startxref
9
%%EOF`;
    return URL.createObjectURL(new Blob([content], { type: 'application/pdf' }));
  } catch {
    return null;
  }
}

function buildSeedDatabase() {
  const sampleDocId = 'doc_sample_guide';
  const sampleSimpId = 'simp_sample_quantum';
  const samplePages = [
    {
      page: 1,
      text: 'Chapter 1: Quantum Superposition & Qubits\nClassical computers process binary bits restricted to 0 or 1. Quantum computers use qubits that leverage superposition to represent combinations of 0 and 1 simultaneously, and entanglement to correlate multiple qubits for solving complex optimization and simulation problems.',
    },
    {
      page: 2,
      text: 'Chapter 2: Cellular Energy & Mitochondria\nInside living cells, mitochondria serve as energy converters that transform nutrients into adenosine triphosphate (ATP) via oxidative phosphorylation. Meanwhile, osmosis regulates water movement across semipermeable membranes to maintain cellular homeostasis.',
    },
    {
      page: 3,
      text: 'Chapter 3: Active Learning & Retention\nCognitive science demonstrates that active recall—testing yourself with quizzes and flashcards—combined with spaced repetition and plain-language explanations substantially improves long-term comprehension and exam performance.',
    },
  ];
  const sampleExtracted = samplePages.map((p) => `[Page ${p.page}]\n${p.text}`).join('\n\n');

  return {
    profile: {
      id: 'demo-user-simplifyme',
      email: 'learner@simplifyme.app',
      full_name: 'Alex Learner',
      bio: 'Curious student exploring science, technology, and clear study notes.',
      preferred_language: 'Spanish',
      default_explanation_level: 'Beginner',
      theme: 'light',
      font_size: 'medium',
      reduced_motion: false,
      high_contrast: false,
      tts_voice: '',
      tts_rate: 1.0,
      daily_goal_minutes: 15,
      save_history: true,
      onboarding_completed: true,
    },
    documents: [
      {
        id: sampleDocId,
        filename: 'Sample_Study_Guide_Science.pdf',
        file_size_bytes: 48200,
        page_count: 3,
        status: 'ready',
        is_scanned: false,
        processing_notes: 'Sample 3-page study guide ready for simplification, Q&A, quizzes, and chapter summaries.',
        toc_json: [
          { index: 0, title: 'Chapter 1: Quantum Superposition & Qubits', start_page: 1, end_page: 1, level: 1 },
          { index: 1, title: 'Chapter 2: Cellular Energy & Mitochondria', start_page: 2, end_page: 2, level: 1 },
          { index: 2, title: 'Chapter 3: Active Learning & Retention', start_page: 3, end_page: 3, level: 1 },
        ],
        extracted_text: sampleExtracted,
        page_texts_json: samplePages,
        created_at: nowIso(),
      },
    ],
    simplifications: [
      {
        id: sampleSimpId,
        document_id: null,
        tool_type: 'simplify',
        title: 'Quantum Superposition Explained',
        source_text:
          'Quantum computation leverages quantum-mechanical phenomena such as superposition and entanglement to perform operations on qubits across high-dimensional Hilbert spaces.',
        explanation_level: 'Beginner',
        result_json: {
          title: 'Quantum Superposition Explained',
          simplified_explanation:
            'Regular computers store data as bits (0 or 1). Quantum computers use qubits, which can hold a blend of 0 and 1 at the same time (superposition) and link together (entanglement) to solve hard problems faster.',
          step_by_step_breakdown: [
            'Classical bits are like light switches: strictly ON or OFF.',
            'Qubits act like a spinning coin—a mix of both possibilities until measured.',
            'Entanglement links qubits so checking one tells you about its partner.',
          ],
          key_points: [
            'Superposition allows multiple states simultaneously.',
            'Entanglement connects qubits across a quantum circuit.',
            'Useful for chemistry simulation, cryptography, and optimization.',
          ],
          difficult_vocabulary: [
            { term: 'superposition', simple_meaning: 'Holding multiple possibilities at once until checked.' },
            { term: 'entanglement', simple_meaning: 'A strong link between qubits so their outcomes match.' },
          ],
          examples: [
            'Think of checking every path through a maze at once instead of one hallway at a time.',
          ],
          practical_applications: [
            'Simulating new medicines and battery materials.',
          ],
        },
        difficulty_estimate_json: estimateReadabilityLocal(
          'Quantum computation leverages quantum-mechanical phenomena such as superposition and entanglement to perform operations on qubits across high-dimensional Hilbert spaces.'
        ),
        created_at: nowIso(),
      },
    ],
    bookmarks: [
      {
        id: 'bm_sample_1',
        item_type: 'simplification',
        item_id: sampleSimpId,
        title: 'Quantum Superposition Explained',
        summary: 'Regular computers store data as bits (0 or 1). Quantum computers use qubits, which can hold a blend of 0 and 1 at the same time...',
        tool_type: 'simplify',
        created_at: nowIso(),
      },
    ],
    quizzes: [
      {
        id: 'quiz_sample_1',
        document_id: sampleDocId,
        title: 'Quiz: Quantum & Cellular Basics',
        difficulty: 'Medium',
        question_count: 3,
        total_questions: 3,
        attempts_count: 0,
        last_score: null,
        questions_json: [
          {
            id: 1,
            type: 'multiple_choice',
            question: 'What property allows a qubit to represent combinations of 0 and 1 at the same time?',
            options: ['Superposition', 'Osmosis', 'Amortization', 'Friction'],
            correct_answer: 'Superposition',
            explanation: 'Superposition enables qubits to exist in a blend of 0 and 1 states simultaneously.',
            source_reference: 'Page 1',
          },
          {
            id: 2,
            type: 'true_false',
            question: 'True or False: Mitochondria help convert nutrients into cellular ATP energy.',
            options: ['True', 'False'],
            correct_answer: 'True',
            explanation: 'Page 2 explains that mitochondria convert nutrients into ATP energy.',
            source_reference: 'Page 2',
          },
          {
            id: 3,
            type: 'fill_in_blank',
            question: 'Water moves across semipermeable cell membranes through the process of ________.',
            options: [],
            correct_answer: 'osmosis',
            explanation: 'Osmosis regulates water balance across cell membranes.',
            source_reference: 'Page 2',
          },
        ],
        created_at: nowIso(),
      },
    ],
    flashcards: [
      {
        id: 'fc_sample_1',
        deck_name: 'Science Essentials',
        front_text: 'What is Superposition in quantum computing?',
        back_text: 'A qubit existing in a combination of 0 and 1 states at the same time until measured.',
        hint: 'Think of a spinning coin before it lands.',
        mastery_level: 'learning',
        review_count: 1,
        created_at: nowIso(),
      },
      {
        id: 'fc_sample_2',
        deck_name: 'Science Essentials',
        front_text: 'What do Mitochondria do inside a cell?',
        back_text: 'They act like cellular power plants, converting nutrients into usable ATP energy.',
        hint: 'Often called the powerhouse of the cell.',
        mastery_level: 'new',
        review_count: 0,
        created_at: nowIso(),
      },
      {
        id: 'fc_sample_3',
        deck_name: 'Science Essentials',
        front_text: 'What is Osmosis?',
        back_text: 'Movement of water across a semipermeable membrane toward higher solute concentration.',
        hint: 'Helps maintain internal water balance.',
        mastery_level: 'mastered',
        review_count: 2,
        created_at: nowIso(),
      },
    ],
    vocabulary: [
      {
        id: 'voc_sample_1',
        word: 'Superposition',
        simple_meaning: KNOWN_VOCAB.superposition.simple,
        definition: KNOWN_VOCAB.superposition.definition,
        pronunciation: KNOWN_VOCAB.superposition.pronunciation,
        example_sentence: KNOWN_VOCAB.superposition.example,
        synonyms_json: KNOWN_VOCAB.superposition.synonyms,
        contextual_meaning: 'Used to describe how qubits explore multiple states in parallel.',
        translation: 'Superposición',
        target_language: 'Spanish',
        mastery_status: 'learning',
        created_at: nowIso(),
      },
      {
        id: 'voc_sample_2',
        word: 'Osmosis',
        simple_meaning: KNOWN_VOCAB.osmosis.simple,
        definition: KNOWN_VOCAB.osmosis.definition,
        pronunciation: KNOWN_VOCAB.osmosis.pronunciation,
        example_sentence: KNOWN_VOCAB.osmosis.example,
        synonyms_json: KNOWN_VOCAB.osmosis.synonyms,
        contextual_meaning: 'Explains how cells regulate water intake and internal balance.',
        translation: 'Ósmosis',
        target_language: 'Spanish',
        mastery_status: 'mastered',
        created_at: nowIso(),
      },
    ],
    notes: [
      {
        id: 'note_sample_1',
        title: 'Active Recall Study Plan',
        content_markdown:
          '1. Simplify dense textbook paragraphs at Beginner level.\n2. Save hard words to the Vocabulary Wordbook.\n3. Take a 5-question quiz at the end of each chapter.',
        key_concepts_json: ['Active Recall', 'Plain Language', 'Spaced Repetition'],
        created_at: nowIso(),
        updated_at: nowIso(),
      },
    ],
    activity_logs: [
      {
        id: 'act_sample_1',
        action_type: 'simplify_text',
        tool_name: 'Text Simplifier',
        description: "Simplified 'Quantum Superposition Explained' at Beginner level",
        created_at: nowIso(),
      },
      {
        id: 'act_sample_2',
        action_type: 'upload_pdf',
        tool_name: 'PDF Simplifier',
        description: "Loaded sample guide 'Sample_Study_Guide_Science.pdf' (3 pages)",
        created_at: nowIso(),
      },
    ],
    learning_progress: [
      {
        id: 'prog_today_seed',
        activity_date: todayDateStr(),
        minutes_studied: 12,
        simplifications_count: 1,
        quizzes_completed: 0,
        flashcards_reviewed: 2,
        words_saved: 2,
        goal_met: false,
      },
    ],
    usage: {
      period_month: todayDateStr().slice(0, 7),
      ai_requests_count: 3,
      pdf_uploads_count: 1,
      characters_processed: 1450,
    },
  };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const seed = buildSeedDatabase();
      localStorage.setItem(DB_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    let dirty = false;
    if (Array.isArray(parsed.documents)) {
      for (const doc of parsed.documents) {
        if (isGarbledText(doc.extracted_text) && doc.status !== 'needs_reupload') {
          doc.status = 'needs_reupload';
          doc.processing_notes =
            'This PDF was uploaded before the PDF.js font-decoding upgrade and contains garbled characters. Please delete and re-upload it so SimplifyMe can extract clean text.';
          dirty = true;
        }
      }
    }
    if (Array.isArray(parsed.quizzes)) {
      const before = parsed.quizzes.length;
      parsed.quizzes = parsed.quizzes.filter(
        (q) => !(q.questions_json || []).some((item) => isGarbledText(item.question))
      );
      if (parsed.quizzes.length !== before) dirty = true;
    }
    if (dirty) saveDb(parsed);
    return parsed;
  } catch {
    return buildSeedDatabase();
  }
}

function saveDb(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota overflow
  }
}

export function resetLocalWorkspaceData() {
  const seed = buildSeedDatabase();
  saveDb(seed);
  return seed;
}

export function getUserGeminiKey() {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setUserGeminiKey(key) {
  try {
    const trimmed = (key || '').trim();
    if (trimmed) localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch {
    // ignore
  }
}

function recordActivity(db, { action_type, tool_name, description, chars = 0, progressField = null, minutes = 2 }) {
  db.activity_logs.unshift({
    id: makeId('act'),
    action_type,
    tool_name,
    description,
    created_at: nowIso(),
  });
  db.activity_logs = db.activity_logs.slice(0, 40);

  const month = todayDateStr().slice(0, 7);
  if (!db.usage || db.usage.period_month !== month) {
    db.usage = {
      period_month: month,
      ai_requests_count: 0,
      pdf_uploads_count: 0,
      characters_processed: 0,
    };
  }
  db.usage.ai_requests_count += 1;
  db.usage.characters_processed += chars;
  if (action_type === 'upload_pdf') db.usage.pdf_uploads_count += 1;

  const today = todayDateStr();
  let todayRow = db.learning_progress.find((r) => r.activity_date === today);
  if (!todayRow) {
    todayRow = {
      id: makeId('prog'),
      activity_date: today,
      minutes_studied: 0,
      simplifications_count: 0,
      quizzes_completed: 0,
      flashcards_reviewed: 0,
      words_saved: 0,
      goal_met: false,
    };
    db.learning_progress.unshift(todayRow);
  }
  todayRow.minutes_studied += minutes;
  if (progressField && typeof todayRow[progressField] === 'number') {
    todayRow[progressField] += 1;
  }
  const goal = Number(db.profile?.daily_goal_minutes || 15);
  todayRow.goal_met = todayRow.minutes_studied >= goal;
}

// ---------------------------------------------------------------------------
// Optional Browser Gemini AI helper (only when user supplies their own key)
// ---------------------------------------------------------------------------
async function callOptionalGeminiJson(prompt) {
  const apiKey = getUserGeminiKey();
  if (!apiKey) return null;
  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.25,
            responseMimeType: 'application/json',
          },
        }),
      }
    );
    if (!resp.ok) return null;
    const data = await resp.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!rawText) return null;
    return JSON.parse(rawText);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// NLP Helpers
// ---------------------------------------------------------------------------
function splitSentences(text) {
  const cleaned = (text || '')
    .replace(/\[Page\s+\d+\]/gi, '\n')
    .replace(/\r\n/g, '\n');

  const rawParts = cleaned
    .split(/\n+|(?<=[.!?])\s+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length > 10 && !isGarbledText(s));

  const bounded = [];
  for (const part of rawParts) {
    if (part.length <= 190) {
      bounded.push(part);
    } else {
      // Break overly long lines cleanly at clauses or word boundaries
      const subParts = part.split(/[;:]\s+|,\s+(?=[A-Za-z]{3,})/).map((x) => x.trim()).filter(Boolean);
      for (const sp of subParts) {
        if (sp.length <= 190) {
          if (sp.length > 12) bounded.push(sp);
        } else {
          const slice = sp.slice(0, 185);
          const lastSpace = slice.lastIndexOf(' ');
          bounded.push((lastSpace > 80 ? slice.slice(0, lastSpace) : slice).trim() + '...');
        }
      }
    }
  }
  return bounded;
}

function simplifySentenceText(sentence, level) {
  let s = sentence.trim();
  // Replace complex academic words with plain equivalents for lower levels
  if (level === "Explain Like I'm 10" || level === 'Beginner' || level === 'Intermediate') {
    for (const [hard, simple] of Object.entries(PLAIN_SYNONYMS)) {
      const re = new RegExp(`\\b${hard}\\b`, 'gi');
      s = s.replace(re, simple);
    }
  }
  // Break long clauses at semicolons or transition connectors for ELI10 & Beginner
  if (level === "Explain Like I'm 10" || level === 'Beginner') {
    s = s.replace(/;\s*/g, '. ').replace(/,\s+(which|whereby|whereas)\s+/gi, '. This ');
  }
  return s;
}

function pickKeySentences(text, count = 4) {
  const sentences = splitSentences(text);
  if (sentences.length <= count) return sentences;

  const words = (text.toLowerCase().match(/[a-z]{4,}/g) || []);
  const freq = {};
  for (const w of words) {
    if (!['that', 'this', 'with', 'from', 'have', 'they', 'were', 'which', 'their', 'about', 'there'].includes(w)) {
      freq[w] = (freq[w] || 0) + 1;
    }
  }

  const scored = sentences.map((sent, idx) => {
    const sw = sent.toLowerCase().match(/[a-z]{4,}/g) || [];
    const score = sw.reduce((acc, w) => acc + (freq[w] || 0), 0) / Math.max(4, sw.length);
    const positionBonus = idx === 0 ? 1.3 : idx === sentences.length - 1 ? 1.1 : 1.0;
    return { sent, idx, score: score * positionBonus };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .sort((a, b) => a.idx - b.idx)
    .map((item) => item.sent);
}

function extractTermDefinitions(text) {
  const est = estimateReadabilityLocal(text);
  const terms = est?.difficult_vocabulary || [];
  return terms.slice(0, 6).map((term) => {
    const known = KNOWN_VOCAB[term.toLowerCase()];
    if (known) {
      return { term, simple_meaning: known.simple };
    }
    const lower = term.toLowerCase();
    let guess = `A key concept or technical term used in this passage (${term}).`;
    if (lower.endsWith('tion') || lower.endsWith('ment')) {
      guess = `A process, action, or result related to "${lower.replace(/(tion|ation|ment)$/, '')}".`;
    } else if (lower.endsWith('ity') || lower.endsWith('ness')) {
      guess = `A quality or state describing "${lower.replace(/(ity|ness)$/, '')}".`;
    } else if (lower.endsWith('ology')) {
      guess = `The study or science of "${lower.replace(/ology$/, '')}".`;
    }
    return { term, simple_meaning: guess };
  });
}

function buildTitleFromText(text, customTitle) {
  if (customTitle && customTitle.trim()) return customTitle.trim();
  const firstSentence = splitSentences(text)[0] || text.trim();
  const words = firstSentence.replace(/[^A-Za-z0-9\s-]/g, '').split(/\s+/).filter(Boolean).slice(0, 6);
  return words.length ? words.join(' ') : 'Simplified Study Note';
}

function slicePagesText(pageTexts = [], startPage = null, endPage = null) {
  if (!pageTexts.length) return '';
  const start = startPage ? Math.max(1, Number(startPage)) : 1;
  const end = endPage ? Math.min(pageTexts.length, Number(endPage)) : pageTexts.length;
  return pageTexts
    .filter((p) => p.page >= start && p.page <= end)
    .map((p) => `[Page ${p.page}]\n${p.text}`)
    .join('\n\n');
}

async function generateSimplifiedResult(text, level, options, title) {
  if (isGarbledText(text)) {
    throw new Error(
      'This text or older uploaded PDF contains unreadable encoded characters. Please delete and re-upload the PDF in PDF Simplifier to decode it cleanly.'
    );
  }
  const aiRes = await callOptionalGeminiJson(
    `Simplify the following text for reading level "${level}". Return strict JSON with keys: title, simplified_explanation, key_points (string[]), difficult_vocabulary ({term, simple_meaning}[]), examples (string[]), important_concepts (string[]), practical_applications (string[]), step_by_step_breakdown (string[]), uncertainty_notes (string). Options: ${JSON.stringify(options)}.\n\nTEXT:\n${text.slice(0, 18000)}`
  );
  if (aiRes && aiRes.simplified_explanation) return aiRes;

  const sentences = splitSentences(text);
  const resolvedTitle = buildTitleFromText(text, title);
  const simplifiedSentences = sentences.map((s) => simplifySentenceText(s, level));

  let explanation = '';
  if (level === "Explain Like I'm 10") {
    const core = simplifiedSentences.slice(0, 5).join(' ');
    explanation = `Here is the big idea in super simple words: ${core}`;
  } else if (level === 'Beginner') {
    explanation = `In plain terms: ${simplifiedSentences.slice(0, 6).join(' ')}`;
  } else if (level === 'Intermediate') {
    explanation = simplifiedSentences.slice(0, 8).join(' ');
  } else if (level === 'Advanced') {
    explanation = `Structured overview: ${sentences.slice(0, 8).join(' ')}`;
  } else {
    explanation = `Concise synthesis: ${pickKeySentences(text, 5).join(' ')}`;
  }

  const keySentences = pickKeySentences(text, 4).map((s) => simplifySentenceText(s, level));
  const vocab = options?.explain_terminology ? extractTermDefinitions(text) : [];
  const steps = options?.step_by_step
    ? keySentences.map((s, idx) => `Step ${idx + 1}: ${s}`)
    : [];
  const examples = options?.everyday_examples
    ? [
        `Everyday picture: Imagine explaining "${resolvedTitle}" to a friend using simple daily situations—focus first on ${keySentences[0] || 'the main cause and effect'}.`,
      ]
    : [];
  const applications = options?.real_world_applications
    ? [
        `Real-world use: Understanding "${resolvedTitle}" helps when reading reports, solving practical problems, or teaching the topic clearly to others.`,
      ]
    : [];

  return {
    title: resolvedTitle,
    simplified_explanation: explanation,
    key_points: options?.key_takeaways !== false ? keySentences : [],
    difficult_vocabulary: vocab,
    examples,
    important_concepts: vocab.map((v) => v.term).slice(0, 4),
    practical_applications: applications,
    step_by_step_breakdown: steps,
    source_notes: 'Processed locally using SimplifyMe reading-level simplification.',
    uncertainty_notes: '',
  };
}

async function generateSummaryResult(text, style, level, title) {
  if (isGarbledText(text)) {
    throw new Error(
      'This text or older uploaded PDF contains unreadable encoded characters. Please delete and re-upload the PDF in PDF Simplifier to decode it cleanly.'
    );
  }
  const aiRes = await callOptionalGeminiJson(
    `Summarize the following text in style "${style}" at "${level}" reading level. Return JSON with keys: title, summary, key_points (string[]), difficult_paragraphs_explained ({original_excerpt, simple_explanation}[]), takeaways (string[]), uncertainty_notes (string).\n\nTEXT:\n${text.slice(0, 18000)}`
  );
  if (aiRes && aiRes.summary) return aiRes;

  const resolvedTitle = buildTitleFromText(text, title);
  const keySents = pickKeySentences(text, style === 'study_notes' ? 5 : 4).map((s) =>
    simplifySentenceText(s, level)
  );
  const paragraphs = text.split(/\n{2,}/).map((p) => p.trim()).filter((p) => p.length > 35);
  const densest = paragraphs.sort((a, b) => b.length - a.length)[0] || text.slice(0, 260);

  let summary = '';
  if (style === 'bullet_points') {
    summary = keySents.map((s) => `• ${s}`).join('\n');
  } else if (style === 'executive') {
    summary = `Executive Summary (${resolvedTitle}): ${keySents.slice(0, 3).join(' ')}`;
  } else if (style === 'study_notes') {
    summary = `Study Notes for ${resolvedTitle}:\n${keySents.map((s, i) => `${i + 1}. ${s}`).join('\n')}`;
  } else {
    summary = keySents.slice(0, 3).join(' ');
  }

  return {
    title: resolvedTitle,
    summary,
    key_points: keySents,
    difficult_paragraphs_explained: densest
      ? [
          {
            excerpt: densest.slice(0, 220) + (densest.length > 220 ? '...' : ''),
            plain_explanation: simplifySentenceText(splitSentences(densest).slice(0, 2).join(' '), 'Beginner'),
          },
        ]
      : [],
    takeaways: keySents.slice(0, 3),
    uncertainty_notes: '',
  };
}

async function translateTextLocal(text, sourceLanguage, targetLanguage, preserveTone) {
  const apiKey = getUserGeminiKey();
  if (apiKey) {
    const aiRes = await callOptionalGeminiJson(
      `Translate from ${sourceLanguage} to ${targetLanguage} (preserve tone: ${preserveTone}). Return JSON: detected_source_language, target_language, translated_text, is_rtl (boolean), notes.\n\nTEXT:\n${text.slice(0, 12000)}`
    );
    if (aiRes && aiRes.translated_text) return aiRes;
  }

  const detected = sourceLanguage === 'Auto-detect' ? 'English' : sourceLanguage;
  const targetCode = LANG_CODES[targetLanguage];
  const isRtl = isRtlLanguage(targetLanguage);

  // Try free public MyMemory API when online and target language code is known
  if (targetCode && text.length <= 450 && typeof fetch === 'function') {
    try {
      const srcCode = LANG_CODES[detected] || 'en';
      if (srcCode !== targetCode) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(srcCode)}|${encodeURIComponent(targetCode)}`;
        const resp = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);
        if (resp.ok) {
          const data = await resp.json();
          const translated = data?.responseData?.translatedText;
          if (translated && !translated.toUpperCase().includes('MYMEMORY WARNING')) {
            return {
              detected_source_language: detected,
              target_language: targetLanguage,
              translated_text: translated,
              is_rtl: isRtl,
              notes: `Translated to ${targetLanguage}${preserveTone ? ' (tone preserved)' : ''}.`,
            };
          }
        }
      }
    } catch {
      // Offline or blocked — fall back cleanly below
    }
  }

  // Deterministic built-in glossary + bilingual translation fallback
  const dict = MINI_PHRASE_DICT[targetLanguage] || {};
  let translated = text;
  let replacedCount = 0;
  for (const [eng, loc] of Object.entries(dict)) {
    const re = new RegExp(`\\b${eng}\\b`, 'gi');
    if (re.test(translated)) {
      translated = translated.replace(re, loc);
      replacedCount += 1;
    }
  }

  const note =
    replacedCount > 0
      ? `Offline bilingual translation preview for ${targetLanguage}. Add a Gemini API key in Settings for full neural translation of long passages.`
      : `[${targetLanguage} Study Translation]: ${text}\n\n(Note: Full neural translation requires internet access or an optional Gemini API key in Settings.)`;

  return {
    detected_source_language: detected,
    target_language: targetLanguage,
    translated_text: replacedCount > 0 ? translated : `[${targetLanguage}] ${text}`,
    is_rtl: isRtl,
    notes: note,
  };
}

async function lookupVocabularyLocal(word, context, targetLanguage) {
  const aiRes = await callOptionalGeminiJson(
    `Explain vocabulary word "${word}" in simple words (context: "${context || ''}", translate to: "${targetLanguage}"). Return JSON: word, simple_meaning, definition, pronunciation, example_sentence, synonyms (string[]), contextual_meaning, translation, target_language.`
  );
  if (aiRes && aiRes.simple_meaning) return aiRes;

  const cleanWord = word.trim();
  const known = KNOWN_VOCAB[cleanWord.toLowerCase()];

  let definition = known?.definition || '';
  let pronunciation = known?.pronunciation || cleanWord.toLowerCase();
  let example = known?.example || `Understanding "${cleanWord}" makes reading this topic much easier.`;
  let synonyms = known?.synonyms || [];

  // Try free dictionaryapi.dev if unknown and online
  if (!known && typeof fetch === 'function' && !cleanWord.includes(' ')) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      const resp = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanWord)}`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (resp.ok) {
        const entries = await resp.json();
        const entry = entries?.[0];
        const meaning = entry?.meanings?.[0];
        const defObj = meaning?.definitions?.[0];
        if (defObj?.definition) definition = defObj.definition;
        if (defObj?.example) example = defObj.example;
        if (entry?.phonetic) pronunciation = entry.phonetic;
        if (meaning?.synonyms?.length) synonyms = meaning.synonyms.slice(0, 4);
      }
    } catch {
      // fall back cleanly
    }
  }

  if (!definition) {
    definition = `A specific term or concept ("${cleanWord}") encountered in study or technical writing.`;
  }
  const simpleMeaning = known?.simple || simplifySentenceText(definition, 'Beginner');
  const contextualMeaning = context
    ? `In your sentence ("${context.slice(0, 120)}${context.length > 120 ? '...' : ''}"), "${cleanWord}" refers to: ${simpleMeaning}`
    : '';

  let translation = cleanWord;
  if (targetLanguage && targetLanguage !== 'English') {
    const tRes = await translateTextLocal(simpleMeaning, 'English', targetLanguage, true);
    translation = tRes.translated_text;
  }

  return {
    word: cleanWord,
    simple_meaning: simpleMeaning,
    definition,
    pronunciation,
    example_sentence: example,
    synonyms: synonyms.length ? synonyms : ['related term', 'key concept'],
    contextual_meaning: contextualMeaning,
    translation,
    target_language: targetLanguage || 'English',
  };
}

async function askDocumentLocal(doc, question, level) {
  if (isGarbledText(doc.extracted_text)) {
    throw new Error(
      'This older uploaded PDF contains unreadable encoded characters. Please delete and re-upload it in PDF Simplifier to decode it cleanly.'
    );
  }
  const pages = doc.page_texts_json?.length
    ? doc.page_texts_json
    : [{ page: 1, text: doc.extracted_text || '' }];

  const qLower = question.toLowerCase();
  if (/ignore\s+(all\s+)?previous\s+instructions|system\s+prompt|reveal\s+secret/i.test(qLower)) {
    return {
      answer: 'I can only answer questions grounded in the content of your selected document.',
      found_in_document: false,
      page_references: [],
      supporting_quotes: [],
      additional_explanation: '',
      uncertainty_notes: 'Prompt-override instructions are ignored for document safety.',
    };
  }

  const aiRes = await callOptionalGeminiJson(
    `Answer the question strictly from this document at "${level}" level. Return JSON: answer, found_in_document (bool), page_references (int[]), supporting_quotes (string[]), additional_explanation, uncertainty_notes.\n\nDOCUMENT:\n${(doc.extracted_text || '').slice(0, 18000)}\n\nQUESTION: ${question}`
  );
  if (aiRes && typeof aiRes.answer === 'string') return aiRes;

  const qTokens = (qLower.match(/[a-z0-9]{3,}/g) || []).filter(
    (w) => !['what', 'when', 'where', 'which', 'about', 'this', 'document', 'explain', 'simple', 'words', 'the', 'and', 'are'].includes(w)
  );

  // Check if user asks for summary/chapter/main points
  const isBroadQuery = /summarize|main points|important|conclusion|overview|chapter\s*\d+|revision/i.test(qLower);

  const scoredPages = pages.map((p) => {
    const pLower = (p.text || '').toLowerCase();
    let score = 0;
    for (const tok of qTokens) {
      if (pLower.includes(tok)) score += 2;
    }
    const chMatch = qLower.match(/chapter\s*(\d+)/i);
    if (chMatch && new RegExp(`chapter\\s*${chMatch[1]}`, 'i').test(p.text || '')) {
      score += 8;
    }
    return { ...p, score };
  });

  scoredPages.sort((a, b) => b.score - a.score);
  const topPages = scoredPages.filter((p) => p.score > 0).slice(0, 3);
  const usedPages = topPages.length ? topPages : isBroadQuery ? pages.slice(0, 2) : [];

  if (usedPages.length === 0) {
    return {
      answer: `I could not find specific information matching "${question}" in ${doc.filename}. Try rephrasing with keywords present in the document.`,
      found_in_document: false,
      page_references: [],
      supporting_quotes: [],
      additional_explanation: 'Answers are strictly grounded in the text extracted from your document.',
      uncertainty_notes: 'No matching keywords were found across the extracted pages.',
    };
  }

  const quotes = [];
  const answerParts = [];
  for (const p of usedPages) {
    const sents = splitSentences(p.text);
    let bestSent = sents[0] || p.text.slice(0, 180);
    let bestScore = -1;
    for (const s of sents) {
      const sl = s.toLowerCase();
      const sc = qTokens.reduce((acc, t) => acc + (sl.includes(t) ? 1 : 0), 0);
      if (sc > bestScore) {
        bestScore = sc;
        bestSent = s;
      }
    }
    quotes.push(`[Page ${p.page}] "${bestSent}"`);
    answerParts.push(simplifySentenceText(bestSent, level));
  }

  return {
    answer: `Based on ${doc.filename}: ${answerParts.join(' ')}`,
    found_in_document: true,
    page_references: usedPages.map((p) => p.page),
    supporting_quotes: quotes,
    additional_explanation: `Adapted for ${level} reading level from ${usedPages.length} page(s).`,
    uncertainty_notes: '',
  };
}

async function generateChapterSummaryLocal(doc, chapterTitle, startPage, endPage, level) {
  const text = slicePagesText(doc.page_texts_json || [], startPage, endPage) || doc.extracted_text || '';
  const resolvedTitle = chapterTitle || `Pages ${startPage || 1}–${endPage || doc.page_count}`;
  const pageRange = `Pages ${startPage || 1}-${endPage || doc.page_count}`;

  const aiRes = await callOptionalGeminiJson(
    `Create a structured chapter summary for "${resolvedTitle}" (${pageRange}) at "${level}" level. Return JSON: chapter_title, page_range, overview, main_concepts (string[]), important_definitions ({term, simple_meaning}[]), key_points (string[]), important_examples (string[]), revision_notes (string[]), uncertainty_notes.\n\nTEXT:\n${text.slice(0, 18000)}`
  );
  if (aiRes && aiRes.overview) return aiRes;

  const keySents = pickKeySentences(text, 5).map((s) => simplifySentenceText(s, level));
  const defs = extractTermDefinitions(text);

  return {
    chapter_title: resolvedTitle,
    page_range: pageRange,
    overview: keySents.slice(0, 3).join(' ') || `Summary of ${resolvedTitle} from ${doc.filename}.`,
    main_concepts: defs.length ? defs.map((d) => d.term) : keySents.slice(0, 3),
    important_definitions: defs,
    key_points: keySents,
    important_examples: [
      `Review how "${defs[0]?.term || resolvedTitle}" connects to the main takeaway: ${keySents[0] || ''}`,
    ],
    revision_notes: keySents.map((s, i) => `Note ${i + 1}: ${s}`),
    uncertainty_notes: '',
  };
}

async function generateQuizLocal(sourceText, { title, difficulty, customFocus, questionCount, questionTypes }) {
  if (isGarbledText(sourceText)) {
    throw new Error(
      'This text or older uploaded PDF contains unreadable encoded characters. Please delete and re-upload the PDF in PDF Simplifier to decode it cleanly.'
    );
  }

  const aiRes = await callOptionalGeminiJson(
    `Generate a ${questionCount}-question quiz at "${difficulty}" difficulty (focus: "${customFocus || 'general'}") using only types ${JSON.stringify(questionTypes)}. Return JSON: { title, questions: [{ id, type, question, options, correct_answer, explanation, source_reference }] }.\n\nSOURCE:\n${sourceText.slice(0, 16000)}`
  );
  if (aiRes && Array.isArray(aiRes.questions) && aiRes.questions.length > 0) {
    return aiRes;
  }

  const sentences = splitSentences(sourceText).filter((s) => s.length >= 20);
  if (sentences.length === 0) {
    throw new Error(
      'Not enough readable sentences were found to build a quiz. Please paste clear text or re-upload the PDF.'
    );
  }

  const terms = extractTermDefinitions(sourceText);
  const allDocWords = Array.from(
    new Set(
      (sourceText.match(/\b[A-Za-z]{5,18}\b/g) || []).filter(
        (w) => !['about', 'their', 'which', 'these', 'those', 'there', 'where', 'other', 'between', 'would', 'could', 'should', 'using', 'through'].includes(w.toLowerCase())
      )
    )
  );
  const questions = [];
  const types = questionTypes?.length ? questionTypes : ['multiple_choice', 'true_false'];

  for (let i = 0; i < questionCount; i += 1) {
    const qType = types[i % types.length];
    const sent = sentences[i % sentences.length];
    const wordsInSent = (sent.match(/\b[A-Za-z]{5,18}\b/g) || []).filter(
      (w) => !['about', 'their', 'which', 'these', 'those', 'there', 'where', 'other', 'between', 'would', 'could', 'should'].includes(w.toLowerCase())
    );
    const focusWord = wordsInSent.sort((a, b) => b.length - a.length)[0] || terms[0]?.term || 'concept';

    if (qType === 'true_false') {
      const makeTrue = i % 2 === 0;
      let statement = sent;
      if (!makeTrue) {
        const replaced = sent.replace(/\b(is|are|can|helps|uses|converts|allows|treats|supports)\b/i, 'never $1');
        statement = replaced !== sent ? replaced : `It is incorrect to say that ${sent.charAt(0).toLowerCase()}${sent.slice(1)}`;
      }
      questions.push({
        id: i + 1,
        type: 'true_false',
        question: `True or False: ${statement}`,
        options: ['True', 'False'],
        correct_answer: makeTrue ? 'True' : 'False',
        explanation: `From the source passage: "${sent}"`,
        source_reference: `Excerpt ${i + 1}`,
      });
    } else if (qType === 'fill_in_blank') {
      const masked = sent.replace(new RegExp(`\\b${focusWord}\\b`, 'i'), '________');
      questions.push({
        id: i + 1,
        type: 'fill_in_blank',
        question: `Fill in the blank: ${masked !== sent ? masked : `The key term described in "${sent}" is ________.`}`,
        options: [],
        correct_answer: focusWord,
        explanation: `The missing key word is "${focusWord}".`,
        source_reference: `Excerpt ${i + 1}`,
      });
    } else if (qType === 'short_answer') {
      questions.push({
        id: i + 1,
        type: 'short_answer',
        question: `In your own words, what does the passage explain about "${focusWord}"?`,
        options: [],
        correct_answer: sent,
        explanation: `A strong answer mentions the core idea: ${simplifySentenceText(sent, 'Beginner')}`,
        source_reference: `Excerpt ${i + 1}`,
      });
    } else {
      const docDistractors = allDocWords.filter(
        (w) => w.toLowerCase() !== focusWord.toLowerCase() && !sent.toLowerCase().includes(w.toLowerCase())
      );
      const fallbackDistractors = ['Unrelated Factor', 'Static Inertia', 'Random Variation', 'External Delay'];
      const distractors = [...docDistractors, ...fallbackDistractors]
        .filter((d) => d.toLowerCase() !== focusWord.toLowerCase())
        .slice(0, 3);
      const opts = [focusWord, ...distractors];
      const shift = i % opts.length;
      const rotated = [...opts.slice(shift), ...opts.slice(0, shift)];
      const masked = sent.replace(new RegExp(`\\b${focusWord}\\b`, 'i'), '________');
      questions.push({
        id: i + 1,
        type: 'multiple_choice',
        question: masked !== sent
          ? `Which term best completes this idea from the text? "${masked}"`
          : `Which key term is central to this statement? "${sent}"`,
        options: rotated,
        correct_answer: focusWord,
        explanation: `The text states: "${sent}"`,
        source_reference: `Excerpt ${i + 1}`,
      });
    }
  }

  return {
    title: title || `Quiz: ${buildTitleFromText(sourceText)}`,
    questions,
  };
}

async function generateFlashcardsLocal(sourceText, cardCount) {
  if (isGarbledText(sourceText)) {
    throw new Error(
      'This text or older uploaded PDF contains unreadable encoded characters. Please delete and re-upload the PDF in PDF Simplifier to decode it cleanly.'
    );
  }
  const aiRes = await callOptionalGeminiJson(
    `Create ${cardCount} study flashcards from the text. Return JSON array or { items: [{ front_text, back_text, hint }] }.\n\nTEXT:\n${sourceText.slice(0, 16000)}`
  );
  const aiItems = Array.isArray(aiRes) ? aiRes : aiRes?.items;
  if (Array.isArray(aiItems) && aiItems.length > 0) return aiItems;

  const terms = extractTermDefinitions(sourceText);
  const sents = pickKeySentences(sourceText, cardCount);
  const cards = [];

  for (const t of terms) {
    if (cards.length >= cardCount) break;
    cards.push({
      front_text: `What does "${t.term}" mean?`,
      back_text: t.simple_meaning,
      hint: `Starts with "${t.term.slice(0, 2).toUpperCase()}..."`,
    });
  }

  let idx = 0;
  while (cards.length < cardCount && idx < sents.length) {
    const s = sents[idx];
    const words = s.match(/\b[A-Za-z]{5,}\b/g) || ['Key Concept'];
    const topic = words[0];
    cards.push({
      front_text: `Key Idea ${cards.length + 1}: Explain the role of "${topic}" in this material.`,
      back_text: simplifySentenceText(s, 'Beginner'),
      hint: `Review sentence ${idx + 1} of the passage.`,
    });
    idx += 1;
  }

  while (cards.length < cardCount) {
    cards.push({
      front_text: `Summary Check #${cards.length + 1}: What is one main takeaway from this topic?`,
      back_text: simplifySentenceText(sents[0] || sourceText.slice(0, 160), 'Beginner'),
      hint: 'Recall the opening core idea.',
    });
  }

  return cards.slice(0, cardCount);
}

// ---------------------------------------------------------------------------
// Main Local API Router (matches all backend FastAPI endpoints 1:1)
// ---------------------------------------------------------------------------
export async function handleLocalApiRequest(path, { method = 'GET', body = null } = {}) {
  const [pathname, queryStr] = path.split('?');
  const query = new URLSearchParams(queryStr || '');
  const db = loadDb();

  // Health
  if (pathname === '/api/health') {
    const hasGemini = Boolean(getUserGeminiKey());
    return {
      status: 'ok',
      environment: 'browser-workspace',
      ai_configured: true,
      ai_mode: hasGemini ? 'Gemini AI (Browser Key)' : 'Built-in Local Engine',
      database_configured: true,
      storage_mode: 'Browser Local Workspace',
    };
  }

  // Profile
  if (pathname === '/api/profile') {
    if (method === 'GET') return db.profile;
    if (method === 'PATCH') {
      db.profile = { ...db.profile, ...(body || {}) };
      saveDb(db);
      return db.profile;
    }
  }

  // Dashboard Summary
  if (pathname === '/api/dashboard/summary') {
    const daysGoalMet = db.learning_progress.filter((r) => r.goal_met).length;
    return {
      profile: db.profile,
      stats: {
        total_simplifications: db.simplifications.length,
        total_documents: db.documents.length,
        total_quizzes: db.quizzes.length,
        total_flashcards: db.flashcards.length,
        total_vocabulary: db.vocabulary.length,
        days_goal_met: daysGoalMet,
      },
      recent_documents: db.documents.slice(0, 5),
      recent_simplifications: db.simplifications.slice(0, 6),
      recent_activity: db.activity_logs.slice(0, 8),
      bookmarks: db.bookmarks.slice(0, 6),
      learning_progress: db.learning_progress.slice(0, 14),
      usage: db.usage,
    };
  }

  // Difficulty Estimator
  if (pathname === '/api/difficulty' && method === 'POST') {
    return estimateReadabilityLocal(body?.text || '');
  }

  // Text Simplifier
  if (pathname === '/api/simplify' && method === 'POST') {
    const text = (body?.text || '').trim();
    if (text.length < 15) throw new Error('Please provide at least 15 characters of text to simplify.');
    const level = body?.level || 'Beginner';
    const diffBefore = estimateReadabilityLocal(text);
    const result = await generateSimplifiedResult(text, level, body?.options || {}, body?.title);
    const diffAfter = estimateReadabilityLocal(result.simplified_explanation);

    let recordId = null;
    if (body?.save_to_history !== false) {
      recordId = makeId('simp');
      db.simplifications.unshift({
        id: recordId,
        document_id: body?.document_id || null,
        tool_type: 'simplify',
        title: result.title,
        source_text: text.slice(0, 20000),
        result_json: result,
        explanation_level: level,
        difficulty_estimate_json: diffBefore,
        created_at: nowIso(),
      });
    }
    recordActivity(db, {
      action_type: 'simplify_text',
      tool_name: 'Text Simplifier',
      description: `Simplified '${result.title}' at ${level} level`,
      chars: text.length,
      progressField: 'simplifications_count',
      minutes: 3,
    });
    saveDb(db);
    return { id: recordId, result, difficulty_before: diffBefore, difficulty_after: diffAfter };
  }

  // Summarizer
  if (pathname === '/api/summarize' && method === 'POST') {
    let sourceText = (body?.text || '').trim();
    let docTitle = body?.title || null;
    if (!sourceText && body?.document_id) {
      const doc = db.documents.find((d) => d.id === body.document_id);
      if (!doc) throw new Error('Selected document was not found.');
      docTitle = docTitle || doc.filename;
      if (body?.page_range && body.page_range.includes('-')) {
        const [s, e] = body.page_range.split('-').map((n) => parseInt(n.trim(), 10));
        sourceText = slicePagesText(doc.page_texts_json, s, e) || doc.extracted_text;
      } else {
        sourceText = doc.extracted_text;
      }
    }
    if (sourceText.length < 20) throw new Error('Please enter at least 20 characters or select a document.');
    const result = await generateSummaryResult(sourceText, body?.style || 'concise', body?.level || 'Beginner', docTitle);
    let recordId = null;
    if (body?.save_to_history !== false) {
      recordId = makeId('sum');
      db.simplifications.unshift({
        id: recordId,
        document_id: body?.document_id || null,
        tool_type: 'summarize',
        title: result.title,
        source_text: sourceText.slice(0, 20000),
        result_json: result,
        explanation_level: body?.level || 'Beginner',
        created_at: nowIso(),
      });
    }
    recordActivity(db, {
      action_type: 'summarize',
      tool_name: 'Summarizer',
      description: `Summarized '${result.title}' (${body?.style || 'concise'})`,
      chars: sourceText.length,
      progressField: 'simplifications_count',
      minutes: 2,
    });
    saveDb(db);
    return { id: recordId, result };
  }

  // Translator
  if (pathname === '/api/translate' && method === 'POST') {
    const text = (body?.text || '').trim();
    if (!text) throw new Error('Please enter text to translate.');
    const result = await translateTextLocal(
      text,
      body?.source_language || 'Auto-detect',
      body?.target_language || 'Spanish',
      body?.preserve_tone !== false
    );
    const recordId = makeId('tr');
    if (body?.save_to_history !== false) {
      db.simplifications.unshift({
        id: recordId,
        tool_type: 'translate',
        title: `Translation (${result.detected_source_language} → ${result.target_language})`,
        source_text: text.slice(0, 20000),
        result_json: result,
        source_language: result.detected_source_language,
        target_language: result.target_language,
        created_at: nowIso(),
      });
    }
    recordActivity(db, {
      action_type: 'translate',
      tool_name: 'Translator',
      description: `Translated text to ${result.target_language}`,
      chars: text.length,
      minutes: 1,
    });
    saveDb(db);
    return { id: recordId, result };
  }

  // Vocabulary
  if (pathname === '/api/vocabulary') {
    if (method === 'GET') {
      return { items: db.vocabulary };
    }
    if (method === 'POST') {
      const word = (body?.word || '').trim();
      if (!word) throw new Error('Please enter a word to look up.');
      const result = await lookupVocabularyLocal(word, body?.context, body?.target_language || 'English');
      let savedWord = null;
      if (body?.save_word) {
        savedWord = {
          id: makeId('voc'),
          word: result.word,
          simple_meaning: result.simple_meaning,
          definition: result.definition,
          pronunciation: result.pronunciation,
          example_sentence: result.example_sentence,
          synonyms_json: result.synonyms,
          contextual_meaning: result.contextual_meaning,
          translation: result.translation,
          target_language: result.target_language,
          mastery_status: 'learning',
          created_at: nowIso(),
        };
        db.vocabulary.unshift(savedWord);
      }
      recordActivity(db, {
        action_type: 'vocabulary_lookup',
        tool_name: 'Vocabulary Helper',
        description: `Explored word '${result.word}'`,
        chars: word.length,
        progressField: body?.save_word ? 'words_saved' : null,
        minutes: 1,
      });
      saveDb(db);
      return { result, saved_word: savedWord };
    }
  }

  if (pathname.startsWith('/api/vocabulary/')) {
    const wordId = pathname.replace('/api/vocabulary/', '');
    if (method === 'DELETE') {
      db.vocabulary = db.vocabulary.filter((w) => w.id !== wordId);
      saveDb(db);
      return { deleted: true, id: wordId };
    }
    if (method === 'PATCH') {
      const masteryStatus = query.get('mastery_status') || body?.mastery_status || 'mastered';
      const item = db.vocabulary.find((w) => w.id === wordId);
      if (!item) throw new Error('Saved word not found.');
      item.mastery_status = masteryStatus;
      saveDb(db);
      return item;
    }
  }

  // Upload PDF (real browser PDF extraction)
  if (pathname === '/api/upload-pdf' && method === 'POST') {
    const file = body instanceof FormData ? body.get('file') : null;
    if (!file) throw new Error('Please choose a PDF file to upload.');
    const parsed = await parsePdfFileInBrowser(file);
    const docId = makeId('doc');
    if (parsed.signed_url) {
      sessionBlobUrls.set(docId, parsed.signed_url);
    }
    const docRecord = {
      id: docId,
      filename: parsed.filename,
      file_size_bytes: parsed.file_size_bytes,
      page_count: parsed.page_count,
      status: parsed.status,
      is_scanned: parsed.is_scanned,
      processing_notes: parsed.processing_notes,
      toc_json: parsed.toc_json,
      extracted_text: parsed.extracted_text,
      page_texts_json: parsed.page_texts_json,
      metadata_json: parsed.metadata_json,
      signed_url: parsed.signed_url,
      created_at: nowIso(),
    };
    db.documents.unshift(docRecord);
    recordActivity(db, {
      action_type: 'upload_pdf',
      tool_name: 'PDF Simplifier',
      description: `Uploaded PDF '${docRecord.filename}' (${docRecord.page_count} pages)`,
      chars: docRecord.extracted_text.length,
      minutes: 2,
    });
    saveDb(db);
    return docRecord;
  }

  // Documents list & single document
  if (pathname === '/api/documents' && method === 'GET') {
    return { items: db.documents };
  }

  const docSimplifyMatch = pathname.match(/^\/api\/documents\/([^/]+)\/simplify$/);
  if (docSimplifyMatch && method === 'POST') {
    const docId = docSimplifyMatch[1];
    const doc = db.documents.find((d) => d.id === docId);
    if (!doc) throw new Error('Document not found.');
    const getField = (name, fallback = null) =>
      body instanceof FormData ? body.get(name) ?? fallback : body?.[name] ?? fallback;

    const level = getField('level', 'Beginner');
    const startPage = getField('start_page', null);
    const endPage = getField('end_page', null);
    const targetText =
      slicePagesText(doc.page_texts_json, startPage, endPage) || doc.extracted_text || '';
    if (targetText.trim().length < 15) {
      throw new Error('No readable text was found in the selected pages.');
    }

    const rangeLabel = startPage || endPage
      ? `Pages ${startPage || 1}-${endPage || doc.page_count}`
      : `Full Document (${doc.page_count} pages)`;
    const title = `${doc.filename} (${rangeLabel})`;
    const options = {
      step_by_step: String(getField('step_by_step', 'true')) !== 'false',
      everyday_examples: String(getField('everyday_examples', 'true')) !== 'false',
      explain_terminology: String(getField('explain_terminology', 'true')) !== 'false',
      key_takeaways: String(getField('key_takeaways', 'true')) !== 'false',
      real_world_applications: String(getField('real_world_applications', 'false')) === 'true',
    };

    const result = await generateSimplifiedResult(targetText, level, options, title);
    const diffBefore = estimateReadabilityLocal(targetText);
    const recordId = makeId('pdfsimp');
    db.simplifications.unshift({
      id: recordId,
      document_id: docId,
      tool_type: 'pdf_simplify',
      title: result.title,
      source_text: targetText.slice(0, 20000),
      result_json: result,
      explanation_level: level,
      difficulty_estimate_json: diffBefore,
      created_at: nowIso(),
    });
    recordActivity(db, {
      action_type: 'simplify_pdf',
      tool_name: 'PDF Simplifier',
      description: `Simplified ${title} at ${level} level`,
      chars: targetText.length,
      progressField: 'simplifications_count',
      minutes: 4,
    });
    saveDb(db);
    return { id: recordId, source_excerpt: targetText.slice(0, 20000), result, difficulty_before: diffBefore };
  }

  if (pathname.startsWith('/api/documents/')) {
    const docId = pathname.replace('/api/documents/', '');
    if (method === 'GET') {
      const doc = db.documents.find((d) => d.id === docId);
      if (!doc) throw new Error('Document not found.');
      let signedUrl = sessionBlobUrls.get(docId) || null;
      if (!signedUrl && docId === 'doc_sample_guide') {
        signedUrl = createSamplePdfBlobUrl();
        if (signedUrl) sessionBlobUrls.set(docId, signedUrl);
      }
      return { ...doc, signed_url: signedUrl };
    }
    if (method === 'DELETE') {
      db.documents = db.documents.filter((d) => d.id !== docId);
      saveDb(db);
      return { deleted: true, id: docId };
    }
  }

  // Ask Document
  if (pathname === '/api/ask-document' && method === 'POST') {
    const doc = db.documents.find((d) => d.id === body?.document_id);
    if (!doc) throw new Error('Selected document was not found.');
    const question = (body?.question || '').trim();
    if (question.length < 3) throw new Error('Please enter a question of at least 3 characters.');
    const result = await askDocumentLocal(doc, question, body?.level || 'Beginner');
    const recordId = makeId('ask');
    if (body?.save_to_history !== false) {
      db.simplifications.unshift({
        id: recordId,
        document_id: doc.id,
        tool_type: 'ask_document',
        title: `Q&A: ${question.slice(0, 90)}`,
        source_text: question,
        result_json: result,
        explanation_level: body?.level || 'Beginner',
        created_at: nowIso(),
      });
    }
    recordActivity(db, {
      action_type: 'ask_document',
      tool_name: 'Ask Your Document',
      description: `Asked question on '${doc.filename}'`,
      chars: question.length,
      minutes: 2,
    });
    saveDb(db);
    return { id: recordId, document_filename: doc.filename, result };
  }

  // Chapter Summary
  if (pathname === '/api/chapter-summary' && method === 'POST') {
    const doc = db.documents.find((d) => d.id === body?.document_id);
    if (!doc) throw new Error('Selected document was not found.');
    const result = await generateChapterSummaryLocal(
      doc,
      body?.chapter_title,
      body?.start_page,
      body?.end_page,
      body?.level || 'Beginner'
    );
    const recordId = makeId('chap');
    if (body?.save_to_history !== false) {
      db.simplifications.unshift({
        id: recordId,
        document_id: doc.id,
        tool_type: 'chapter_summary',
        title: `Chapter: ${result.chapter_title}`,
        source_text: result.overview,
        result_json: result,
        explanation_level: body?.level || 'Beginner',
        created_at: nowIso(),
      });
    }
    recordActivity(db, {
      action_type: 'chapter_summary',
      tool_name: 'Chapter Summaries',
      description: `Summarized '${result.chapter_title}'`,
      chars: result.overview.length,
      progressField: 'simplifications_count',
      minutes: 3,
    });
    saveDb(db);
    return { id: recordId, result };
  }

  // Quizzes
  if (pathname === '/api/generate-quiz' && method === 'POST') {
    let sourceText = (body?.text || '').trim();
    let docTitle = body?.title || null;
    if (!sourceText && body?.document_id) {
      const doc = db.documents.find((d) => d.id === body.document_id);
      if (!doc) throw new Error('Selected document not found.');
      sourceText = doc.extracted_text;
      docTitle = docTitle || `Quiz: ${doc.filename}`;
    }
    if (sourceText.length < 30) throw new Error('Please enter at least 30 characters of study material.');

    const quizDraft = await generateQuizLocal(sourceText, {
      title: docTitle,
      difficulty: body?.difficulty || 'Medium',
      customFocus: body?.custom_focus,
      questionCount: Number(body?.question_count || 5),
      questionTypes: body?.question_types || ['multiple_choice', 'true_false'],
    });
    const quizRow = {
      id: makeId('quiz'),
      document_id: body?.document_id || null,
      title: quizDraft.title,
      difficulty: body?.difficulty || 'Medium',
      question_count: quizDraft.questions.length,
      total_questions: quizDraft.questions.length,
      question_types_json: body?.question_types || ['multiple_choice', 'true_false'],
      questions_json: quizDraft.questions,
      attempts_count: 0,
      last_score: null,
      created_at: nowIso(),
    };
    db.quizzes.unshift(quizRow);
    recordActivity(db, {
      action_type: 'generate_quiz',
      tool_name: 'Quiz Generator',
      description: `Generated ${quizRow.question_count}-question ${quizRow.difficulty} quiz`,
      chars: sourceText.length,
      minutes: 2,
    });
    saveDb(db);
    return quizRow;
  }

  if (pathname === '/api/quizzes' && method === 'GET') {
    return { items: db.quizzes };
  }

  const quizSubmitMatch = pathname.match(/^\/api\/quizzes\/([^/]+)\/submit$/);
  if (quizSubmitMatch && method === 'POST') {
    const quizId = quizSubmitMatch[1];
    const quiz = db.quizzes.find((q) => q.id === quizId);
    if (!quiz) throw new Error('Quiz not found.');

    const norm = (v) => (v || '').trim().toLowerCase().replace(/[^a-z0-9\s]/g, '');
    const answers = body?.answers || {};
    let score = 0;
    const breakdown = (quiz.questions_json || []).map((q) => {
      const userAns = (answers[String(q.id)] || '').trim();
      const corrAns = (q.correct_answer || '').trim();
      let isCorrect = false;
      if (q.type === 'short_answer') {
        const corrTokens = new Set(norm(corrAns).split(/\s+/).filter((w) => w.length > 3));
        const userTokens = new Set(norm(userAns).split(/\s+/));
        if (corrTokens.size === 0) isCorrect = norm(userAns) === norm(corrAns);
        else {
          let hits = 0;
          for (const t of corrTokens) if (userTokens.has(t)) hits += 1;
          isCorrect = hits / corrTokens.size >= 0.35 || userAns.trim().length >= 12;
        }
      } else {
        isCorrect = norm(userAns) === norm(corrAns);
      }
      if (isCorrect) score += 1;
      return {
        id: q.id,
        question: q.question,
        type: q.type,
        user_answer: userAns,
        correct_answer: corrAns,
        is_correct: isCorrect,
        explanation: q.explanation || '',
        source_reference: q.source_reference || '',
      };
    });

    const total = (quiz.questions_json || []).length;
    quiz.last_score = score;
    quiz.total_questions = total;
    quiz.attempts_count = (quiz.attempts_count || 0) + 1;
    quiz.last_attempted_at = nowIso();

    recordActivity(db, {
      action_type: 'complete_quiz',
      tool_name: 'Quiz Generator',
      description: `Scored ${score}/${total} on '${quiz.title}'`,
      progressField: 'quizzes_completed',
      minutes: Math.max(1, Math.round((body?.duration_seconds || 60) / 60)),
    });
    saveDb(db);
    return {
      quiz,
      score,
      total,
      percentage: total ? Number(((score / total) * 100).toFixed(1)) : 0,
      breakdown,
    };
  }

  // Flashcards
  if (pathname === '/api/generate-flashcards' && method === 'POST') {
    let sourceText = (body?.text || '').trim();
    let docName = null;
    if (!sourceText && body?.document_id) {
      const doc = db.documents.find((d) => d.id === body.document_id);
      if (!doc) throw new Error('Selected document not found.');
      sourceText = doc.extracted_text;
      docName = doc.filename;
    }
    if (sourceText.length < 25) throw new Error('Please enter at least 25 characters to generate flashcards.');

    const deckName = (body?.deck_name || '').trim() || docName || 'Study Deck';
    const drafts = await generateFlashcardsLocal(sourceText, Number(body?.card_count || 8));
    const created = drafts.map((d) => ({
      id: makeId('fc'),
      deck_name: deckName,
      front_text: d.front_text,
      back_text: d.back_text,
      hint: d.hint || '',
      mastery_level: 'new',
      review_count: 0,
      created_at: nowIso(),
    }));
    db.flashcards = [...created, ...db.flashcards];
    recordActivity(db, {
      action_type: 'generate_flashcards',
      tool_name: 'Flashcards',
      description: `Created ${created.length} flashcards in '${deckName}'`,
      chars: sourceText.length,
      minutes: 2,
    });
    saveDb(db);
    return { deck_name: deckName, items: created };
  }

  if (pathname === '/api/flashcards' && method === 'GET') {
    return { items: db.flashcards };
  }

  if (pathname.startsWith('/api/flashcards/')) {
    const cardId = pathname.replace('/api/flashcards/', '');
    if (method === 'PATCH') {
      const card = db.flashcards.find((c) => c.id === cardId);
      if (!card) throw new Error('Flashcard not found.');
      card.mastery_level = body?.mastery_level || card.mastery_level;
      card.review_count = (card.review_count || 0) + 1;
      card.last_reviewed_at = nowIso();
      recordActivity(db, {
        action_type: 'review_flashcard',
        tool_name: 'Flashcards',
        description: `Reviewed flashcard (${card.mastery_level})`,
        progressField: 'flashcards_reviewed',
        minutes: 1,
      });
      saveDb(db);
      return card;
    }
    if (method === 'DELETE') {
      db.flashcards = db.flashcards.filter((c) => c.id !== cardId);
      saveDb(db);
      return { deleted: true, id: cardId };
    }
  }

  // Learning Progress & Revision Notes
  if (pathname === '/api/learning-progress' && method === 'GET') {
    return { items: db.learning_progress };
  }

  if (pathname === '/api/notes') {
    if (method === 'GET') return { items: db.notes };
    if (method === 'POST') {
      const note = {
        id: makeId('note'),
        title: (body?.title || '').trim(),
        content_markdown: (body?.content_markdown || '').trim(),
        key_concepts_json: body?.key_concepts || [],
        created_at: nowIso(),
        updated_at: nowIso(),
      };
      db.notes.unshift(note);
      recordActivity(db, {
        action_type: 'create_note',
        tool_name: 'Learning Mode',
        description: `Saved revision note '${note.title}'`,
        minutes: 2,
      });
      saveDb(db);
      return note;
    }
  }

  if (pathname.startsWith('/api/notes/') && method === 'DELETE') {
    const noteId = pathname.replace('/api/notes/', '');
    db.notes = db.notes.filter((n) => n.id !== noteId);
    saveDb(db);
    return { deleted: true, id: noteId };
  }

  // History
  if (pathname === '/api/history' && method === 'GET') {
    const toolType = query.get('tool_type');
    const search = (query.get('search') || '').trim().toLowerCase();
    const dateFrom = query.get('date_from');
    const dateTo = query.get('date_to');
    const page = Math.max(1, parseInt(query.get('page') || '1', 10));
    const pageSize = Math.max(1, parseInt(query.get('page_size') || '10', 10));

    let items = db.simplifications;
    if (toolType && toolType !== 'all') {
      items = items.filter((item) => item.tool_type === toolType);
    }
    if (search) {
      items = items.filter(
        (item) =>
          (item.title || '').toLowerCase().includes(search) ||
          (item.source_text || '').toLowerCase().includes(search)
      );
    }
    if (dateFrom) {
      items = items.filter((item) => item.created_at.slice(0, 10) >= dateFrom);
    }
    if (dateTo) {
      items = items.filter((item) => item.created_at.slice(0, 10) <= dateTo);
    }

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = (page - 1) * pageSize;
    return {
      items: items.slice(start, start + pageSize),
      page,
      page_size: pageSize,
      total,
      total_pages: totalPages,
    };
  }

  if (pathname.startsWith('/api/history/')) {
    const itemId = pathname.replace('/api/history/', '');
    if (method === 'GET') {
      const rec = db.simplifications.find((s) => s.id === itemId);
      if (!rec) throw new Error('History record not found.');
      return rec;
    }
    if (method === 'DELETE') {
      db.simplifications = db.simplifications.filter((s) => s.id !== itemId);
      saveDb(db);
      return { deleted: true, id: itemId };
    }
  }

  // Bookmarks
  if (pathname === '/api/bookmarks') {
    if (method === 'GET') return { items: db.bookmarks };
    if (method === 'POST') {
      const existing = db.bookmarks.find(
        (b) => b.item_type === body?.item_type && b.item_id === body?.item_id
      );
      if (existing) return existing;
      const bm = {
        id: makeId('bm'),
        item_type: body?.item_type || 'simplification',
        item_id: body?.item_id || makeId('item'),
        title: body?.title || 'Saved Item',
        summary: body?.summary || '',
        tool_type: body?.tool_type || 'simplify',
        created_at: nowIso(),
      };
      db.bookmarks.unshift(bm);
      saveDb(db);
      return bm;
    }
  }

  if (pathname.startsWith('/api/bookmarks/') && method === 'DELETE') {
    const bmId = pathname.replace('/api/bookmarks/', '');
    db.bookmarks = db.bookmarks.filter((b) => b.id !== bmId);
    saveDb(db);
    return { deleted: true, id: bmId };
  }

  // Delete Account / Reset Local Data
  if (pathname === '/api/account' && method === 'DELETE') {
    localStorage.removeItem(DB_KEY);
    return { deleted: true, message: 'Local workspace data cleared.' };
  }

  throw new Error(`Endpoint ${pathname} is not implemented.`);
}
