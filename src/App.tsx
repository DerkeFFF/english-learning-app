import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { BackgroundOrbs } from './components/BackgroundOrbs';
import { ProgressProvider, useProgress } from './store/ProgressContext';
import { DashboardPage } from './pages/Dashboard';
import { ExamPage } from './pages/Exam';
import { GamesPage } from './pages/Games';
import { GrammarPage } from './pages/Grammar';
import { GrammarLessonPage } from './pages/GrammarLesson';
import { LearnPage } from './pages/Learn';
import { PlacementPage } from './pages/Placement';
import { PlanPage } from './pages/Plan';
import { SettingsPage } from './pages/Settings';
import { StudySessionPage } from './pages/StudySession';
import { VocabularyPage } from './pages/Vocabulary';
import { WelcomePage } from './pages/Welcome';

function OnboardingGate() {
  const { state } = useProgress();
  if (!state.onboarded) return <Navigate to="/welcome" replace />;
  return <AppShell />;
}

export function App() {
  return (
    <ProgressProvider>
      <HashRouter>
        <BackgroundOrbs />
        <Routes>
          <Route path="/welcome" element={<WelcomePage />} />
          <Route path="/placement" element={<PlacementPage />} />
          <Route element={<OnboardingGate />}>
            <Route index element={<DashboardPage />} />
            <Route path="learn" element={<LearnPage />} />
            <Route path="study" element={<StudySessionPage />} />
            <Route path="vocabulary" element={<VocabularyPage />} />
            <Route path="games" element={<GamesPage />} />
            <Route path="grammar" element={<GrammarPage />} />
            <Route path="grammar/:ruleId" element={<GrammarLessonPage />} />
            <Route path="exam" element={<ExamPage />} />
            <Route path="plan" element={<PlanPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </ProgressProvider>
  );
}

export default App;
