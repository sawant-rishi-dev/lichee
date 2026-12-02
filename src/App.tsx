import { useEffect, useState } from 'react';
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom';
import { ThemeStimulusProvider, useThemeStimulus } from '@/context/ThemeStimulusContext';
import { LicheeDataProvider } from '@/context/LicheeDataContext';
import { AppShell } from '@/components/AppShell';
import { QuickActionOverlay } from '@/components/QuickActionOverlay';
import { GlobalQuickLogModal } from '@/components/GlobalQuickLogModal';
import { NotesModal } from '@/components/NotesModal';
import { RitualModal } from '@/components/RitualModal';
import { MyDayPage } from '@/pages/MyDayPage';
import { HealthPage } from '@/pages/HealthPage';
import { NutritionPage } from '@/pages/NutritionPage';
import { FitnessPage } from '@/pages/FitnessPage';
import { AcademicsPage } from '@/pages/AcademicsPage';
import { TasksPage } from '@/pages/TasksPage';
import { MoneyPage } from '@/pages/MoneyPage';
import { CalendarInsightsPage } from '@/pages/CalendarInsightsPage';

function LicheeRouter() {
  const { stimulusMode } = useThemeStimulus();
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [ritualOpen, setRitualOpen] = useState<'morning_boot' | 'evening_shutdown' | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickLogOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (stimulusMode === 'quick_action') {
    return (
      <>
        <QuickActionOverlay onOpenCheckIn={() => setRitualOpen('morning_boot')} />
        <RitualModal type={ritualOpen} onClose={() => setRitualOpen(null)} />
      </>
    );
  }

  return (
    <>
      <AppShell onOpenQuickLog={() => setQuickLogOpen(true)} onOpenNotes={() => setNotesOpen(true)}>
        <Routes>
          <Route path="/" element={<MyDayPage onOpenRitual={setRitualOpen} />} />
          <Route path="/health" element={<HealthPage />} />
          <Route path="/nutrition" element={<NutritionPage />} />
          <Route path="/fitness" element={<FitnessPage />} />
          <Route path="/academics" element={<AcademicsPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/money" element={<MoneyPage />} />
          <Route path="/calendar" element={<CalendarInsightsPage />} />
        </Routes>
      </AppShell>

      <GlobalQuickLogModal open={quickLogOpen} onClose={() => setQuickLogOpen(false)} />
      <NotesModal open={notesOpen} onClose={() => setNotesOpen(false)} />
      <RitualModal type={ritualOpen} onClose={() => setRitualOpen(null)} />
    </>
  );
}

export function App() {
  const Router = window.location.protocol === 'file:' ? HashRouter : BrowserRouter;
  return (
    <ThemeStimulusProvider>
      <LicheeDataProvider>
        <Router>
          <LicheeRouter />
        </Router>
      </LicheeDataProvider>
    </ThemeStimulusProvider>
  );
}

export default App;
