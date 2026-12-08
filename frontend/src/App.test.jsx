import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { PreferencesProvider } from './contexts/PreferencesContext';
import { AppRoutes } from './App';
import LandingPage from './pages/public/LandingPage';
import BeforeAfterCompare from './components/BeforeAfterCompare';
import DifficultyEstimatorCard from './components/DifficultyEstimatorCard';
import { SIDEBAR_ITEMS } from './components/DashboardLayout';
import { estimateReadabilityLocal } from './lib/readability';
import { isRtlLanguage } from './lib/download';
import { isGarbledText } from './lib/pdfParser';
import { handleLocalApiRequest, resetLocalWorkspaceData } from './lib/localEngine';

describe('SimplifyMe Frontend Core', () => {
  it('renders landing page hero, interactive demo, and switches explanation levels', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <PreferencesProvider>
            <LandingPage />
          </PreferencesProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Complex Information\./i)).toBeInTheDocument();
    expect(screen.getAllByText(/Start Learning Free/i).length).toBeGreaterThanOrEqual(2);

    const expertTab = screen.getByRole('tab', { name: 'Expert' });
    fireEvent.click(expertTab);
    expect(expertTab).toHaveAttribute('aria-selected', 'true');
  });

  it('defines all 15 required workspace sidebar navigation items', () => {
    expect(SIDEBAR_ITEMS).toHaveLength(15);
    const labels = SIDEBAR_ITEMS.map((item) => item.label);
    expect(labels).toContain('Dashboard');
    expect(labels).toContain('Text Simplifier');
    expect(labels).toContain('PDF Simplifier');
    expect(labels).toContain('Ask Your Document');
    expect(labels).toContain('Help and Support');
  });

  it('switches Before & After Comparison modes cleanly', () => {
    render(
      <BeforeAfterCompare
        originalText="Complex thermodynamic equilibrium sentence."
        simplifiedText="Simple heat balance sentence."
      />
    );
    expect(screen.getByText(/Original Source/i)).toBeInTheDocument();
    expect(screen.getByText(/Simplified Version/i)).toBeInTheDocument();

    const originalTab = screen.getByRole('tab', { name: /Original/i });
    fireEvent.click(originalTab);
    expect(originalTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByText(/Simplified Version/i)).not.toBeInTheDocument();
  });

  it('computes approximate local readability estimates and renders card with disclaimer', () => {
    const res = estimateReadabilityLocal(
      'Notwithstanding thermodynamic irreversibility, electrochemical gradients facilitate oxidative phosphorylation.'
    );
    expect(res).not.toBeNull();
    expect(res.word_count).toBeGreaterThan(5);
    expect(res.disclaimer.toLowerCase()).toContain('approximate');

    render(<DifficultyEstimatorCard estimate={res} />);
    expect(screen.getByRole('heading', { name: /Reading Difficulty Estimate/i })).toBeInTheDocument();
    expect(screen.getByText(/not a definitive scientific score/i)).toBeInTheDocument();
  });

  it('detects right-to-left languages accurately', () => {
    expect(isRtlLanguage('Arabic')).toBe(true);
    expect(isRtlLanguage('Tamil')).toBe(false);
  });

  it('powers all workspace tools cleanly via localEngine fallback', async () => {
    resetLocalWorkspaceData();

    const health = await handleLocalApiRequest('/api/health');
    expect(health.status).toBe('ok');
    expect(health.ai_configured).toBe(true);

    const simp = await handleLocalApiRequest('/api/simplify', {
      method: 'POST',
      body: {
        text: 'Photosynthesis utilizes sunlight to synthesize glucose and oxygen inside plant chloroplasts.',
        level: 'Beginner',
        options: { step_by_step: true, everyday_examples: true, explain_terminology: true, key_takeaways: true },
      },
    });
    expect(simp.result.simplified_explanation.length).toBeGreaterThan(20);
    expect(simp.result.key_points.length).toBeGreaterThan(0);

    const docs = await handleLocalApiRequest('/api/documents');
    expect(docs.items.length).toBeGreaterThan(0);
    const docId = docs.items[0].id;

    const ask = await handleLocalApiRequest('/api/ask-document', {
      method: 'POST',
      body: { document_id: docId, question: 'What is superposition?', level: 'Beginner' },
    });
    expect(ask.result.found_in_document).toBe(true);
    expect(ask.result.page_references).toContain(1);

    const quiz = await handleLocalApiRequest('/api/generate-quiz', {
      method: 'POST',
      body: {
        text: 'Mitochondria convert glucose into ATP energy. Osmosis regulates water balance across cell membranes.',
        difficulty: 'Easy',
        question_count: 3,
        question_types: ['multiple_choice', 'true_false'],
      },
    });
    expect(quiz.questions_json).toHaveLength(3);

    const graded = await handleLocalApiRequest(`/api/quizzes/${quiz.id}/submit`, {
      method: 'POST',
      body: {
        answers: { '1': quiz.questions_json[0].correct_answer },
        duration_seconds: 25,
      },
    });
    expect(graded.score).toBeGreaterThanOrEqual(1);

    const translated = await handleLocalApiRequest('/api/translate', {
      method: 'POST',
      body: { text: 'Water is important for plants.', source_language: 'English', target_language: 'Spanish' },
    });
    expect(translated.result.translated_text.length).toBeGreaterThan(5);

    const vocab = await handleLocalApiRequest('/api/vocabulary', {
      method: 'POST',
      body: { word: 'Osmosis', target_language: 'Spanish', save_word: true },
    });
    expect(vocab.result.simple_meaning).toBeTruthy();

    const cards = await handleLocalApiRequest('/api/generate-flashcards', {
      method: 'POST',
      body: {
        text: 'Mitochondria convert nutrients into ATP energy while ribosomes assemble proteins.',
        deck_name: 'Bio Test',
        card_count: 3,
      },
    });
    expect(cards.items).toHaveLength(3);
  });

  it('mounts every protected workspace route seamlessly in local demo mode', async () => {
    resetLocalWorkspaceData();
    const routes = [
      ['/app', /Welcome back/i],
      ['/app/simplify', /Text Simplifier/i],
      ['/app/pdf', /PDF Simplifier/i],
      ['/app/summarize', /Smart Summarizer/i],
      ['/app/translate', /AI Translator/i],
      ['/app/ask', /Ask Your Document/i],
      ['/app/quiz', /AI Quiz Generator/i],
      ['/app/vocabulary', /Vocabulary Helper/i],
      ['/app/chapters', /Chapter Summaries/i],
      ['/app/learn', /Learning Mode/i],
      ['/app/flashcards', /Flashcards/i],
      ['/app/bookmarks', /Bookmarks/i],
      ['/app/history', /History/i],
      ['/app/settings', /Profile & Settings/i],
      ['/app/help', /Help & Support/i],
    ];

    for (const [route, headingRegex] of routes) {
      const { unmount } = render(
        <MemoryRouter initialEntries={[route]}>
          <AuthProvider>
            <PreferencesProvider>
              <AppRoutes />
            </PreferencesProvider>
          </AuthProvider>
        </MemoryRouter>
      );
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: headingRegex })).toBeInTheDocument();
      });
      unmount();
    }
  });

  it('detects garbled PDF font encoding and keeps quiz questions concise', async () => {
    expect(
      isGarbledText('&85(6<1&y,17(5121%2$5\',1+ 7KHS%&VRI+RPHRSDWK\\)URPWKHU\\EHJLQQLQJ')
    ).toBe(true);
    expect(
      isGarbledText('Homeopathy is a holistic system of medicine based on individualized patient assessment.')
    ).toBe(false);

    await expect(
      handleLocalApiRequest('/api/generate-quiz', {
        method: 'POST',
        body: {
          text: '&85(6<1&y,17(5121%2$5\',1+ 7KHS%&VRI+RPHRSDWK\\)URPWKHU\\EHJLQQLQJ',
          question_count: 3,
        },
      })
    ).rejects.toThrow(/unreadable encoded characters/i);
  });
});
