import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  FileText,
  Languages,
  HelpCircle,
  BookA,
  GraduationCap,
  Volume2,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  MessageSquareText,
  Layers,
  Eye,
} from 'lucide-react';
import PublicNavbar from '../../components/PublicNavbar';
import PublicFooter from '../../components/PublicFooter';
import { useAuth } from '../../contexts/AuthContext';

const DEMO_TOPICS = {
  quantum: {
    label: 'Quantum Computing',
    source:
      'Quantum computation leverages quantum-mechanical phenomena such as superposition and entanglement to perform operations on qubits, enabling exponential parallelism across high-dimensional Hilbert spaces for specific algorithmic classes.',
    levels: {
      "Explain Like I'm 10":
        'Normal computers use switches that are either ON or OFF (1 or 0). A quantum computer uses special tiny switches called qubits that can be a mix of ON and OFF at the same time—like a spinning coin before it lands. That lets it explore many puzzle paths at once!',
      Beginner:
        'Regular computers store information as bits (either 0 or 1). Quantum computers use qubits, which can hold a blend of 0 and 1 simultaneously (superposition) and link together (entanglement). This lets them solve certain hard math and science problems much faster.',
      Intermediate:
        'Unlike classical bits restricted to binary states, qubits exist in a coherent superposition of |0⟩ and |1⟩ and can become entangled so measuring one instantaneously correlates with another. Quantum algorithms exploit constructive interference to amplify correct answers.',
      Advanced:
        'Quantum processors manipulate entangled qubit registers within a complex tensor-product Hilbert space. By applying unitary gate sequences, algorithms amplify probability amplitudes of target solutions while canceling incorrect paths.',
      Expert:
        'Universal quantum computation executes unitary transformations across 2^n-dimensional state vectors via coherent superposition and multipartite entanglement, yielding asymptotic speedups for structured algebraic and simulation problems.',
    },
  },
  mrna: {
    label: 'mRNA Vaccines',
    source:
      'Messenger RNA therapeutics deliver lipid-nanoparticle-encapsulated nucleotide sequences encoding viral surface glycoproteins, instructing host ribosomes to transiently synthesize harmless antigens that elicit adaptive humoral and cellular immunity.',
    levels: {
      "Explain Like I'm 10":
        'Think of an mRNA vaccine like a temporary recipe card wrapped in a tiny bubble. Your cells read the recipe to build a harmless practice piece of a germ, your immune guards learn how to recognize it, and then your body throws the recipe card away.',
      Beginner:
        'mRNA vaccines carry a short genetic instruction—protected inside tiny fat droplets—that teaches your cells how to make a harmless protein from a virus. Your immune system practices fighting that protein so it is ready if the real virus appears, and the mRNA naturally breaks down afterward.',
      Intermediate:
        'Encapsulated in lipid nanoparticles for safe delivery, synthetic mRNA enters the cytoplasm where ribosomes translate it into a harmless viral surface protein (antigen). This triggers both antibody production and T-cell memory without using live virus.',
      Advanced:
        'LNP-formulated mRNA bypasses nuclear integration, utilizing host cytosolic ribosomes to express conformational viral glycoproteins. Antigen presentation on MHC molecules activates both B-cell humoral responses and CD8+ cytotoxic T-cell memory.',
      Expert:
        'Nucleoside-modified mRNA delivered via ionizable lipid nanoparticles achieves transient cytosolic translation of stabilized prefusion antigens, driving germinal center B-cell affinity maturation and durable CD4+/CD8+ T-cell immunity.',
    },
  },
};

const FEATURES = [
  {
    icon: Sparkles,
    title: '5-Level Text Simplifier',
    to: '/app/simplify',
    desc: 'Switch effortlessly between Explain Like I\'m 10, Beginner, Intermediate, Advanced, and Expert modes.',
  },
  {
    icon: FileText,
    title: 'Smart PDF Simplifier & OCR',
    to: '/app/pdf',
    desc: 'Upload PDFs, preview pages, select chapters, extract text (with OCR support for scanned files), and simplify.',
  },
  {
    icon: MessageSquareText,
    title: 'Ask Your Document',
    to: '/app/ask',
    desc: 'Ask questions in plain language and receive grounded answers with exact page references.',
  },
  {
    icon: Languages,
    title: 'Multilingual Translator',
    to: '/app/translate',
    desc: 'Translate explanations across 12+ languages including Tamil, Hindi, Malayalam, Telugu, Spanish, Arabic (RTL), and more.',
  },
  {
    icon: HelpCircle,
    title: 'AI Quiz Generator',
    to: '/app/quiz',
    desc: 'Practice with Multiple Choice, True/False, Short Answer, and Fill-in-the-Blank quizzes with instant feedback.',
  },
  {
    icon: Layers,
    title: 'Flashcards & Learning Mode',
    to: '/app/flashcards',
    desc: 'Turn any simplified passage or PDF into interactive flashcards, revision notes, and daily study goals.',
  },
  {
    icon: BookA,
    title: 'Vocabulary Helper',
    to: '/app/vocabulary',
    desc: 'Get plain meanings, pronunciation guides, examples, synonyms, and contextual definitions for tough terms.',
  },
  {
    icon: Volume2,
    title: 'Text-to-Speech Listening',
    to: '/app/simplify',
    desc: 'Listen to any explanation or translation with speed controls, voice options, and a readable transcript.',
  },
  {
    icon: Eye,
    title: 'Built for Accessibility',
    to: '/app/settings',
    desc: 'WCAG 2.2 AA focused with keyboard navigation, font scaling, high contrast, dark mode, and reduced motion.',
  },
];

const FAQS = [
  {
    q: 'Does SimplifyMe change the meaning or make up facts?',
    a: 'No. SimplifyMe uses strict grounding instructions so AI explanations preserve the original meaning, avoid inventing citations, and clearly tell you when source material is incomplete or missing an answer.',
  },
  {
    q: 'Are my uploaded PDFs kept private?',
    a: 'Yes. Uploaded PDFs are stored in private, user-scoped storage buckets protected by PostgreSQL Row Level Security (RLS) and short-lived signed URLs. Nobody else can access your files or history.',
  },
  {
    q: 'Can SimplifyMe handle scanned or password-protected PDFs?',
    a: 'Yes. SimplifyMe detects scanned pages and automatically applies AI OCR where supported. Password-protected or corrupted PDFs are detected cleanly with clear, helpful guidance.',
  },
  {
    q: 'Who is SimplifyMe built for?',
    a: 'Students, lifelong learners, researchers, educators, non-native speakers, older adults, and anyone who wants to understand dense articles, textbooks, manuals, or reports without jargon.',
  },
];

export default function LandingPage() {
  const { user, enterDemoMode } = useAuth();
  const navigate = useNavigate();
  const [demoTopic, setDemoTopic] = useState('quantum');
  const [demoLevel, setDemoLevel] = useState("Explain Like I'm 10");
  const [openFaq, setOpenFaq] = useState(0);

  const topic = DEMO_TOPICS[demoTopic];

  const openWorkspaceTool = (to = '/app', state = null) => {
    if (!user) enterDemoMode();
    navigate(to, state ? { state } : undefined);
  };

  return (
    <div className="min-h-screen bg-surface-bg text-ink-main dark:bg-slate-950 dark:text-slate-100">
      <a href="#landing-main" className="skip-link">
        Skip to main content
      </a>
      <PublicNavbar />

      <main id="landing-main">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-surface-border bg-gradient-to-b from-white via-surface-bg to-surface-bg py-12 sm:py-24 dark:border-slate-800 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[44rem] max-w-full -translate-x-1/2 rounded-full bg-gradient-to-r from-brand-primary/15 via-brand-blue/15 to-purple-400/15 blur-3xl" />
          <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-primary/20 bg-brand-light px-4 py-1.5 text-xs font-semibold text-brand-primary dark:bg-brand-primary/20">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Understand Anything, Easily.
            </span>

            <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-extrabold tracking-tight text-ink-main sm:text-5xl lg:text-6xl dark:text-white">
              Complex Information.{' '}
              <span className="bg-gradient-to-r from-brand-primary to-brand-blue bg-clip-text text-transparent">
                Simple Understanding.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg dark:text-slate-300">
              Transform complicated documents, difficult topics and unfamiliar concepts into clear explanations you can understand.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
              <button
                type="button"
                onClick={() => openWorkspaceTool('/app')}
                className="btn-primary w-full px-7 py-3.5 text-base sm:w-auto"
              >
                Start Learning Free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                className="btn-secondary w-full px-7 py-3.5 text-base sm:w-auto"
              >
                Explore Features
              </button>
            </div>

            {/* Interactive Simplification Demonstration */}
            <div className="mx-auto mt-14 max-w-5xl text-left">
              <div className="card overflow-hidden p-5 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-border pb-4 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                      Interactive Preview Demo
                    </p>
                    <h2 className="text-lg font-bold text-ink-main dark:text-white">
                      See How SimplifyMe Adapts to Any Reading Level
                    </h2>
                  </div>

                  <div className="flex flex-wrap gap-2" role="group" aria-label="Choose sample topic">
                    {Object.entries(DEMO_TOPICS).map(([key, item]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setDemoTopic(key)}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                          demoTopic === key
                            ? 'bg-brand-primary text-white'
                            : 'border border-surface-border bg-surface-bg text-ink-main hover:border-brand-primary/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5 grid gap-6 lg:grid-cols-2">
                  <div className="rounded-2xl border border-surface-border bg-surface-bg/70 p-5 dark:border-slate-700 dark:bg-slate-800/60">
                    <span className="inline-block rounded-md bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                      Original Dense Text
                    </span>
                    <p className="mt-3 text-sm leading-relaxed text-ink-main dark:text-slate-200">
                      {topic.source}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-brand-primary/25 bg-brand-light/40 p-5 dark:border-brand-primary/30 dark:bg-brand-primary/10">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-block rounded-md bg-brand-primary px-2.5 py-0.5 text-[11px] font-bold uppercase text-white">
                        {demoLevel}
                      </span>
                      <span className="text-[11px] font-medium text-ink-secondary dark:text-slate-400">
                        Sample preview output
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-ink-main dark:text-slate-100">
                      {topic.levels[demoLevel]}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2" role="tablist" aria-label="Explanation difficulty levels">
                    {Object.keys(topic.levels).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        role="tab"
                        aria-selected={demoLevel === lvl}
                        onClick={() => setDemoLevel(lvl)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                          demoLevel === lvl
                            ? 'bg-ink-main text-white dark:bg-brand-primary'
                            : 'border border-surface-border bg-white text-ink-secondary hover:text-ink-main dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openWorkspaceTool('/app/simplify', {
                        prefillText: topic.source,
                        autoRun: true,
                      })
                    }
                    className="text-xs font-bold text-brand-primary hover:underline"
                  >
                    Try with your own text or PDF &rarr;
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                Complete Learning Suite
              </p>
              <h2 className="mt-2 text-3xl font-extrabold text-ink-main sm:text-4xl dark:text-white">
                Everything You Need to Understand &amp; Remember
              </h2>
              <p className="mt-3 text-sm text-ink-secondary sm:text-base dark:text-slate-400">
                Every tool works together — simplify a PDF, ask follow-up questions, translate key ideas,
                listen aloud, and test yourself with quizzes and flashcards.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, desc, to }) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => openWorkspaceTool(to)}
                  className="card p-6 text-left transition hover:-translate-y-0.5 hover:border-brand-primary/40 hover:shadow-soft"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-primary to-brand-blue text-white shadow-sm">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-ink-main dark:text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary dark:text-slate-400">
                    {desc}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand-primary">
                    Open tool <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-y border-surface-border bg-white py-16 sm:py-20 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                How It Works
              </p>
              <h2 className="mt-2 text-3xl font-extrabold text-ink-main dark:text-white">
                From Confusing to Clear in Three Simple Steps
              </h2>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'Paste Text or Upload a PDF',
                  desc: 'Drop in an article, textbook chapter, legal notice, or research PDF. Your documents stay completely private.',
                },
                {
                  step: '02',
                  title: 'Choose Your Explanation Level',
                  desc: 'Pick from 5 comprehension levels plus options for step-by-step breakdowns, examples, and terminology.',
                },
                {
                  step: '03',
                  title: 'Study, Listen & Test Yourself',
                  desc: 'Compare before-and-after text, listen via Text-to-Speech, translate, or generate quizzes and flashcards.',
                },
              ].map((item) => (
                <div key={item.step} className="rounded-2xl border border-surface-border bg-surface-bg/70 p-6 dark:border-slate-800 dark:bg-slate-900">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary text-sm font-extrabold text-white">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-ink-main dark:text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary dark:text-slate-400">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits & Supported Tools */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                Why Learners Trust SimplifyMe
              </p>
              <h2 className="mt-2 text-3xl font-extrabold text-ink-main dark:text-white">
                Meaning-Preserving Clarity Without Guesswork
              </h2>
              <ul className="mt-6 space-y-4">
                {[
                  'Preserves the exact meaning of your source text without fabricating facts.',
                  'Clearly flags when a document does not contain the answer to your question.',
                  'Protects your privacy with encrypted authentication and strict data ownership.',
                  'Welcoming design tailored for children, students, professionals, educators, and older adults.',
                ].map((benefit) => (
                  <li key={benefit} className="flex items-start gap-3 text-sm text-ink-main dark:text-slate-200">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-status-success" aria-hidden="true" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-6 sm:p-8">
              <div className="flex items-center gap-2 text-sm font-bold text-ink-main dark:text-white">
                <ShieldCheck className="h-5 w-5 text-brand-primary" aria-hidden="true" />
                Included Learning Tools
              </div>
              <div className="mt-5 grid grid-cols-1 gap-3 text-xs font-semibold sm:grid-cols-2">
                {[
                  ['Text Simplifier', '/app/simplify'],
                  ['PDF Simplifier & OCR', '/app/pdf'],
                  ['Smart Summarizer', '/app/summarize'],
                  ['Ask Your Document', '/app/ask'],
                  ['Chapter Summaries', '/app/chapters'],
                  ['12+ Language Translator', '/app/translate'],
                  ['AI Quiz Generator', '/app/quiz'],
                  ['Vocabulary Helper', '/app/vocabulary'],
                  ['Interactive Flashcards', '/app/flashcards'],
                  ['Learning Mode & Goals', '/app/learn'],
                  ['Difficulty Estimator', '/app/simplify'],
                  ['Text-to-Speech Reader', '/app/simplify'],
                ].map(([tool, to]) => (
                  <button
                    key={tool}
                    type="button"
                    onClick={() => openWorkspaceTool(to)}
                    className="flex items-center gap-2 rounded-xl border border-surface-border bg-surface-bg px-3 py-2.5 text-left text-ink-main transition hover:border-brand-primary/50 hover:text-brand-primary dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <GraduationCap className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                    <span>{tool}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Sample Testimonials Section (Clearly labeled as sample content) */}
        <section className="border-y border-surface-border bg-white py-16 sm:py-20 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                Sample Illustrative Testimonials
              </span>
              <h2 className="mt-3 text-3xl font-extrabold text-ink-main dark:text-white">
                How Different Learners Use SimplifyMe
              </h2>
              <p className="mt-2 text-xs text-ink-secondary dark:text-slate-400">
                Note: The scenarios below are illustrative examples demonstrating typical user workflows until verified user reviews are published.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                {
                  name: 'Sample Student Persona',
                  role: 'Undergraduate Biology Student',
                  quote:
                    '"Breaking dense journal PDFs into chapter summaries and practicing with auto-generated flashcards saves hours before exams."',
                },
                {
                  name: 'Sample Multilingual Learner',
                  role: 'Engineering Graduate',
                  quote:
                    '"Simplifying complex definitions first and then translating technical terms into Tamil helps me grasp concepts twice as fast."',
                },
                {
                  name: 'Sample Educator Persona',
                  role: 'Community Workshop Instructor',
                  quote:
                    '"The large font controls, high-contrast mode, and Text-to-Speech player make study handouts approachable for every learner."',
                },
              ].map((t) => (
                <blockquote key={t.name} className="card p-6">
                  <p className="text-sm leading-relaxed text-ink-main dark:text-slate-200">{t.quote}</p>
                  <footer className="mt-4 border-t border-surface-border pt-3 dark:border-slate-800">
                    <p className="text-sm font-bold text-ink-main dark:text-white">{t.name}</p>
                    <p className="text-xs text-ink-secondary dark:text-slate-400">{t.role}</p>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-center text-3xl font-extrabold text-ink-main dark:text-white">
              Frequently Asked Questions
            </h2>
            <div className="mt-8 space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="card overflow-hidden">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-ink-main dark:text-white"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-ink-secondary transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-surface-border px-5 py-4 text-sm leading-relaxed text-ink-secondary dark:border-slate-800 dark:text-slate-300">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="pb-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl bg-gradient-to-r from-brand-primary to-brand-blue p-8 text-center text-white shadow-soft sm:p-12">
              <h2 className="text-2xl font-extrabold sm:text-3xl">
                Ready to Understand Anything, Easily?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm text-white/90 sm:text-base">
                Create your free SimplifyMe account and unlock AI simplification, private PDF Q&amp;A,
                translation, quizzes, flashcards, and accessible audio learning.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => openWorkspaceTool('/app')}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-brand-primary shadow-sm transition hover:bg-surface-bg"
                >
                  Start Learning Free
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

