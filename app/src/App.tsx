import { useState } from 'react';
import { StoreProvider, useStore } from '@/hooks/useStore';
import { Sidebar } from '@/sections/Sidebar';
import { Login } from '@/sections/Login';
import { Dashboard } from '@/sections/Dashboard';
import { Inventory } from '@/sections/Inventory';
import { Sales } from '@/sections/Sales';
import { Reports } from '@/sections/Reports';
import { Chatbot } from '@/sections/Chatbot';
import type { View } from '@/types';
import './App.css';

function AppContent() {
  const { isAuthenticated } = useStore();
  const [currentView, setCurrentView] = useState<View>('dashboard');

  if (!isAuthenticated) {
    return <Login />;
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard />;
      case 'inventory':
        return <Inventory />;
      case 'sales':
        return <Sales />;
      case 'reports':
        return <Reports />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar currentView={currentView} onViewChange={setCurrentView} />
      
      <main className="flex-1 lg:ml-0">
        {/* Mobile spacing for header */}
        <div className="h-16 lg:hidden" />
        
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
          {renderView()}
        </div>
      </main>

      {/* Chatbot */}
      <Chatbot />
    </div>
  );
}

function App() {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  );
}

export default App;
