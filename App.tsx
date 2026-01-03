import React, { useState } from 'react';
import Dashboard from './components/Dashboard';
import WeeklyReportView from './components/WeeklyReportView';
import LiveButton from './components/LiveButton';
import { ViewMode } from './types';
import { LayoutDashboard, FileText, Menu } from 'lucide-react';

const App: React.FC = () => {
  const [view, setView] = useState<ViewMode>(ViewMode.DASHBOARD);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Function passed to LiveButton to force dashboard refresh when a voice task is added
  const handleTaskAdded = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar Mobile Overlay */}
      {sidebarOpen && (
        <div 
            className="fixed inset-0 bg-black/20 z-20 lg:hidden"
            onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 lg:transform-none ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-emerald-500 bg-clip-text text-transparent">
                VoiceTask
            </h1>
            <p className="text-xs text-gray-500 mt-1">您的 AI 私人助理</p>
        </div>

        <nav className="mt-6 px-4 space-y-2">
            <button
                onClick={() => { setView(ViewMode.DASHBOARD); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                    view === ViewMode.DASHBOARD 
                    ? 'bg-indigo-50 text-indigo-600 font-medium' 
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
            >
                <LayoutDashboard size={20} />
                任务看板
            </button>
            <button
                onClick={() => { setView(ViewMode.REPORT); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                    view === ViewMode.REPORT 
                    ? 'bg-indigo-50 text-indigo-600 font-medium' 
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
            >
                <FileText size={20} />
                每周周报
            </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 lg:hidden">
            <div className="font-bold text-gray-800">VoiceTask</div>
            <button onClick={() => setSidebarOpen(true)} className="p-2 text-gray-600">
                <Menu />
            </button>
        </header>

        <div className="flex-1 overflow-auto p-4 lg:p-8 relative">
            <div className="max-w-7xl mx-auto h-full">
                {view === ViewMode.DASHBOARD && <Dashboard refreshTrigger={refreshTrigger} />}
                {view === ViewMode.REPORT && <WeeklyReportView />}
            </div>
        </div>
      </main>

      {/* Persistent Live Button */}
      <LiveButton onTaskAdded={handleTaskAdded} />
    </div>
  );
};

export default App;