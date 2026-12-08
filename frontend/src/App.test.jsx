import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { PreferencesProvider } from './contexts/PreferencesContext';
import LandingPage from './pages/public/LandingPage';
import BeforeAfterCompare from './components/BeforeAfterCompare';
import DifficultyEstimatorCard from './components/DifficultyEstimatorCard';
import { SIDEBAR_ITEMS } from './components/DashboardLayout';
import { estimateReadabilityLocal } from './lib/readability';
import { isRtlLanguage } from './lib/download';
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
  });
});
