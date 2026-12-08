import React from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { PreferencesProvider } from './contexts/PreferencesContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/DashboardLayout';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import AboutPage from './pages/public/AboutPage';
import ContactPage from './pages/public/ContactPage';
import PrivacyPage from './pages/public/PrivacyPage';
import TermsPage from './pages/public/TermsPage';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

// Protected Workspace Pages (All 15 Sidebar Items)
import DashboardPage from './pages/app/DashboardPage';
import TextSimplifierPage from './pages/app/TextSimplifierPage';
import PdfSimplifierPage from './pages/app/PdfSimplifierPage';
import SummarizerPage from './pages/app/SummarizerPage';
import TranslatorPage from './pages/app/TranslatorPage';
import AskDocumentPage from './pages/app/AskDocumentPage';
import QuizGeneratorPage from './pages/app/QuizGeneratorPage';
import VocabularyPage from './pages/app/VocabularyPage';
import ChapterSummariesPage from './pages/app/ChapterSummariesPage';
import LearningModePage from './pages/app/LearningModePage';
import FlashcardsPage from './pages/app/FlashcardsPage';
import BookmarksPage from './pages/app/BookmarksPage';
import HistoryPage from './pages/app/HistoryPage';
import SettingsPage from './pages/app/SettingsPage';
import HelpSupportPage from './pages/app/HelpSupportPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/help" element={<HelpSupportPage />} />

      {/* Auth Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Protected Workspace Routes */}
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="simplify" element={<TextSimplifierPage />} />
        <Route path="pdf" element={<PdfSimplifierPage />} />
        <Route path="summarize" element={<SummarizerPage />} />
        <Route path="translate" element={<TranslatorPage />} />
        <Route path="ask" element={<AskDocumentPage />} />
        <Route path="quiz" element={<QuizGeneratorPage />} />
        <Route path="vocabulary" element={<VocabularyPage />} />
        <Route path="chapters" element={<ChapterSummariesPage />} />
        <Route path="learn" element={<LearningModePage />} />
        <Route path="flashcards" element={<FlashcardsPage />} />
        <Route path="bookmarks" element={<BookmarksPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="help" element={<HelpSupportPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  const useHash =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'file:' ||
      window.location.hostname.endsWith('github.io') ||
      import.meta.env.VITE_USE_HASH_ROUTER === 'true');
  const Router = useHash ? HashRouter : BrowserRouter;

  return (
    <Router>
      <AuthProvider>
        <PreferencesProvider>
          <AppRoutes />
        </PreferencesProvider>
      </AuthProvider>
    </Router>
  );
}

