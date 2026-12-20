import { AdminView } from './components/AdminView';
import { HomeView } from './components/HomeView';
import { ToolsDirectoryView } from './components/ToolsDirectoryView';
import { StudioProvider, useStudio } from './context/StudioContext';

function AppRouter() {
  const { route } = useStudio();

  if (route.view === 'admin') {
    return <AdminView />;
  }

  if (route.view === 'tools' || route.view === 'tool-detail') {
    return <ToolsDirectoryView />;
  }

  return <HomeView />;
}

export default function App() {
  return (
    <StudioProvider>
      <AppRouter />
    </StudioProvider>
  );
}
