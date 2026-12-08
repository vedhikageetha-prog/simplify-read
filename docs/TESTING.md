# SimplifyMe Testing Documentation

## Automated Test Suites

### 1. Backend Automated Tests (`pytest`)
Located in `backend/tests/`:
- `test_readability.py`: Verifies syllable counting, Flesch-Kincaid grade differentiation between plain and dense passages, and presence of the approximate-estimate disclaimer.
- `test_pdf_service.py`: Generates real PDFs in memory with PyMuPDF and verifies:
  - Valid PDF text + Table of Contents extraction + page range slicing.
  - Rejection of non-PDF files (`UNSUPPORTED_FORMAT`).
  - Rejection of corrupted PDFs (`CORRUPTED_PDF`).
  - Rejection of AES-encrypted password-protected PDFs (`PASSWORD_PROTECTED`).
  - Detection of scanned/empty-text pages and invocation of the OCR callback fallback.
- `test_ai_safety.py`: Verifies prompt-injection boundary escaping (`</UNTRUSTED_SOURCE_DATA>` neutralization), strict HTTP 503 error when `GEMINI_API_KEY` is missing (zero fake AI responses), filename path-traversal sanitization, control-character stripping, and sliding-window rate limiting (HTTP 429).
- `test_endpoints_auth.py`: Verifies `/`, `/api/health`, HTTP 401 enforcement across protected endpoints when unauthenticated, and request validation / response contract on `/api/difficulty`.

Run command:
```bash
cd backend
.venv\Scripts\pytest.exe tests -v
```

### 2. Frontend Automated Tests (`Vitest` + React Testing Library)
Located in `frontend/src/App.test.jsx`:
- Renders `LandingPage` hero, CTA buttons, and tests interactive 5-level demo tab switching.
- Verifies all 15 required workspace sidebar navigation items exist in `SIDEBAR_ITEMS`.
- Verifies `BeforeAfterCompare` tab switching between Split / Original / Simplified views.
- Verifies local readability estimator and `DifficultyEstimatorCard` rendering.
- Verifies RTL detection helper (`isRtlLanguage('Arabic') === true`).

Run commands:
```bash
cd frontend
npm test
npm run build
```

## Manual & Pre-Deployment Verification Checklist
- [ ] Register a new user -> confirm verification email flow -> sign in -> confirm `/app` loads.
- [ ] Trigger Forgot Password -> follow recovery link -> update password.
- [ ] Simplify dense text across all 5 levels -> verify Before/After comparison, TTS playback, Copy/Download, Bookmark, and cross-tool handoff to Translator / Quiz / Flashcards.
- [ ] Upload a standard PDF, a scanned PDF, and attempt an encrypted PDF -> verify clear messages and private preview via signed URL.
- [ ] Test Ask Your Document with a present fact (verify `[Page N]` citation) and an absent fact (verify clear "not provided" message).
- [ ] Test Quiz Generator in Test Mode (answers hidden until submit) and Practice Mode, verify automatic scoring and review of incorrect answers.
- [ ] Test mobile viewport (`375px`), tablet (`768px`), and desktop (`1280px`) with keyboard-only `Tab` navigation, High Contrast, Dark Mode, and Extra Large font size.
- [ ] Verify RLS isolation by testing two separate accounts and confirming Account B cannot query Account A's documents or history.

