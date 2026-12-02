import React from 'react';
import { X } from 'lucide-react';
import { RoomifyProvider, useRoomify } from './context/RoomifyContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HomePage } from './components/pages/HomePage';
import { DesignsPage } from './components/pages/DesignsPage';
import { DesignDetailsPage } from './components/pages/DesignDetailsPage';
import { DesignersPage } from './components/pages/DesignersPage';
import { DesignerProfilePage } from './components/pages/DesignerProfilePage';
import { AIAssistantPage } from './components/pages/AIAssistantPage';
import { BookingFlowPage } from './components/pages/BookingFlowPage';
import { DashboardsPage } from './components/pages/DashboardsPage';
import {
  AboutPage,
  AuthModal,
  CategoriesPage,
  ContactPage,
  FavoritesPage,
  LegalPage,
} from './components/pages/InfoAndAuthPages';

const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useRoomify();
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm w-full px-4 sm:px-0">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`rounded-xl px-4 py-3 text-xs font-medium shadow-lg border flex items-center justify-between gap-3 ${
            t.type === 'error'
              ? 'bg-red-950 text-red-50 border-red-700'
              : t.type === 'success'
                ? 'bg-[#12372A] text-[#FBF7EF] border-[#C6A66B]/40'
                : 'bg-white text-[#12372A] border-[#12372A]/20'
          }`}
        >
          <span>{t.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
};

const RoomifyShell: React.FC = () => {
  const { route } = useRoomify();

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return <HomePage />;
      case 'designs':
        return <DesignsPage />;
      case 'design-details':
        return <DesignDetailsPage slug={route.slug} />;
      case 'categories':
        return <CategoriesPage />;
      case 'designers':
        return <DesignersPage />;
      case 'designer-profile':
        return <DesignerProfilePage id={route.id} />;
      case 'ai-assistant':
        return <AIAssistantPage />;
      case 'booking':
        return (
          <BookingFlowPage
            initialDesignId={route.designId}
            initialDesignerId={route.designerId}
          />
        );
      case 'favorites':
        return <FavoritesPage />;
      case 'dashboard':
        return <DashboardsPage initialTab={route.tab} />;
      case 'about':
        return <AboutPage />;
      case 'contact':
        return <ContactPage />;
      case 'privacy':
        return <LegalPage kind="privacy" />;
      case 'terms':
        return <LegalPage kind="terms" />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF7EF] text-[#222222]">
      <Navbar />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <AuthModal />
      <ToastStack />
    </div>
  );
};

export default function App() {
  return (
    <RoomifyProvider>
      <RoomifyShell />
    </RoomifyProvider>
  );
}
