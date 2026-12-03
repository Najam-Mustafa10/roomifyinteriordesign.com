import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AIGeneratedDesign,
  AIRecommendationCostItem,
  AIRecommendationResult,
  Booking,
  Category,
  ChatMessage,
  Design,
  Designer,
  NotificationItem,
  Payment,
  Project,
  Quotation,
  Review,
  User,
  WebsiteSettings,
} from '../types/roomify';

export type AppRoute =
  | { page: 'home' }
  | { page: 'designs'; category?: string }
  | { page: 'design-details'; slug: string }
  | { page: 'categories' }
  | { page: 'designers' }
  | { page: 'designer-profile'; id: string }
  | { page: 'ai-assistant' }
  | { page: 'booking'; designId?: string; designerId?: string; quotationId?: string }
  | { page: 'favorites' }
  | { page: 'dashboard'; tab?: string }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'privacy' }
  | { page: 'terms' };

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface AIHandoffPayload {
  aiDesignId?: string;
  originalPhotoUrl: string;
  redesignedPhotoUrl: string;
  roomCategory: string;
  interiorStyle: string;
  budgetPKR: number;
  roomDimensions: string;
  additionalRequirements: string;
  costBreakdown: AIRecommendationCostItem[];
}

export interface WorkspaceData {
  bookings: Booking[];
  quotations: Quotation[];
  projects: Project[];
  payments: Payment[];
  messages: ChatMessage[];
  notifications: NotificationItem[];
  savedDesigns: Design[];
  aiHistory: AIRecommendationResult[];
  aiGeneratedDesigns: AIGeneratedDesign[];
  designerProfile?: Designer;
}

interface RoomifyContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  user: User | null;
  token: string | null;
  authModalOpen: boolean;
  authModalMode: 'login' | 'register' | 'forgot';
  openAuthModal: (mode?: 'login' | 'register' | 'forgot') => void;
  closeAuthModal: () => void;
  login: (email: string, password: string) => Promise<boolean>;
  register: (payload: Record<string, unknown>) => Promise<boolean>;
  logout: () => void;
  refreshMe: () => Promise<void>;
  categories: Category[];
  featuredDesigns: Design[];
  budgetDesigns: Design[];
  recentDesigns: Design[];
  designers: Designer[];
  reviews: Review[];
  settings: WebsiteSettings;
  totalDesignCount: number;
  favoriteIds: string[];
  toggleFavorite: (designId: string) => Promise<void>;
  workspace: WorkspaceData;
  refreshWorkspace: () => Promise<void>;
  refreshBootstrap: () => Promise<void>;
  apiFetch: <T>(url: string, options?: RequestInit) => Promise<T>;
  toasts: ToastItem[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
  loadingBootstrap: boolean;
  pendingAiHandoff: AIHandoffPayload | null;
  setPendingAiHandoff: (payload: AIHandoffPayload | null) => void;
}

const DEFAULT_SETTINGS: WebsiteSettings = {
  businessName: 'Roomify',
  tagline: 'Transform Your Space, Elevate Your Lifestyle',
  city: 'Sahiwal, Punjab, Pakistan',
  phone: '03181824291',
  whatsapp: '923181824291',
  email: 'info@roomify.pk',
  businessHours: 'Mon–Sat: 9:00 AM – 7:00 PM PKT',
  advancePercentage: 40,
};

const EMPTY_WORKSPACE: WorkspaceData = {
  bookings: [],
  quotations: [],
  projects: [],
  payments: [],
  messages: [],
  notifications: [],
  savedDesigns: [],
  aiHistory: [],
  aiGeneratedDesigns: [],
};

const RoomifyContext = createContext<RoomifyContextValue | null>(null);

function parsePathToRoute(pathname: string, search: string): AppRoute {
  const params = new URLSearchParams(search);
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'home' };
  if (clean === '/designs') return { page: 'designs', category: params.get('category') || undefined };
  if (clean.startsWith('/designs/')) return { page: 'design-details', slug: clean.slice('/designs/'.length) };
  if (clean === '/categories') return { page: 'categories' };
  if (clean === '/designers') return { page: 'designers' };
  if (clean.startsWith('/designers/')) return { page: 'designer-profile', id: clean.slice('/designers/'.length) };
  if (clean === '/ai-assistant') return { page: 'ai-assistant' };
  if (clean === '/booking') {
    return {
      page: 'booking',
      designId: params.get('designId') || undefined,
      designerId: params.get('designerId') || undefined,
      quotationId: params.get('quotationId') || undefined,
    };
  }
  if (clean === '/favorites') return { page: 'favorites' };
  if (clean === '/dashboard') return { page: 'dashboard', tab: params.get('tab') || undefined };
  if (clean === '/about') return { page: 'about' };
  if (clean === '/contact') return { page: 'contact' };
  if (clean === '/privacy-policy') return { page: 'privacy' };
  if (clean === '/terms') return { page: 'terms' };
  return { page: 'home' };
}

function routeToUrl(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'designs':
      return route.category ? `/designs?category=${encodeURIComponent(route.category)}` : '/designs';
    case 'design-details':
      return `/designs/${encodeURIComponent(route.slug)}`;
    case 'categories':
      return '/categories';
    case 'designers':
      return '/designers';
    case 'designer-profile':
      return `/designers/${encodeURIComponent(route.id)}`;
    case 'ai-assistant':
      return '/ai-assistant';
    case 'booking': {
      const qs = new URLSearchParams();
      if (route.designId) qs.set('designId', route.designId);
      if (route.designerId) qs.set('designerId', route.designerId);
      if (route.quotationId) qs.set('quotationId', route.quotationId);
      const q = qs.toString();
      return q ? `/booking?${q}` : '/booking';
    }
    case 'favorites':
      return '/favorites';
    case 'dashboard':
      return route.tab ? `/dashboard?tab=${encodeURIComponent(route.tab)}` : '/dashboard';
    case 'about':
      return '/about';
    case 'contact':
      return '/contact';
    case 'privacy':
      return '/privacy-policy';
    case 'terms':
      return '/terms';
  }
}

export const RoomifyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>(() =>
    parsePathToRoute(window.location.pathname, window.location.search)
  );
  // Session token stored exclusively in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'forgot'>('login');

  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredDesigns, setFeaturedDesigns] = useState<Design[]>([]);
  const [budgetDesigns, setBudgetDesigns] = useState<Design[]>([]);
  const [recentDesigns, setRecentDesigns] = useState<Design[]>([]);
  const [designers, setDesigners] = useState<Designer[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_SETTINGS);
  const [totalDesignCount, setTotalDesignCount] = useState(48);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceData>(EMPTY_WORKSPACE);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);
  const [pendingAiHandoff, setPendingAiHandoff] = useState<AIHandoffPayload | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const targetUrl = routeToUrl(next);
    window.history.pushState({}, '', targetUrl);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => {
      setRoute(parsePathToRoute(window.location.pathname, window.location.search));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const apiFetch = useCallback(
    async <T,>(url: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers || {});
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      headers.set('X-Requested-With', 'XMLHttpRequest');
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(url, { ...options, headers, credentials: 'same-origin' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [token]
  );

  const refreshBootstrap = useCallback(async () => {
    try {
      setLoadingBootstrap(true);
      const res = await fetch('/api/bootstrap', { credentials: 'same-origin' });
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
        setFeaturedDesigns(data.featuredDesigns || []);
        setBudgetDesigns(data.budgetDesigns || []);
        setRecentDesigns(data.recentDesigns || []);
        setDesigners(data.designers || []);
        setReviews(data.reviews || []);
        if (data.settings) setSettings(data.settings);
        if (typeof data.totalDesignCount === 'number') setTotalDesignCount(data.totalDesignCount);
      }
    } catch {
      // Handled smoothly
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  // Restore session from HttpOnly cookie across full page refreshes
  useEffect(() => {
    let active = true;
    fetch('/api/auth/session', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authenticated?: boolean; user?: User | null; favoriteIds?: string[] } | null) => {
        if (!active || !data?.authenticated || !data.user) return;
        setUser(data.user);
        setFavoriteIds(data.favoriteIds || []);
      })
      .catch(() => {
        // Not signed in yet
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshWorkspace = useCallback(async () => {
    if (!token && !user) {
      setWorkspace(EMPTY_WORKSPACE);
      return;
    }
    try {
      const data = await apiFetch<WorkspaceData>('/api/workspace');
      setWorkspace(data);
    } catch {
      // ignore if signed out
    }
  }, [apiFetch, token, user]);

  useEffect(() => {
    if (token || user) {
      refreshWorkspace();
    } else {
      setWorkspace(EMPTY_WORKSPACE);
    }
  }, [token, user, refreshWorkspace]);

  const refreshMe = useCallback(async () => {
    if (!token && !user) return;
    try {
      const data = await apiFetch<{ user: User; favoriteIds: string[] }>('/api/auth/me');
      setUser(data.user);
      setFavoriteIds(data.favoriteIds || []);
    } catch {
      setToken(null);
      setUser(null);
    }
  }, [apiFetch, token, user]);

  const openAuthModal = useCallback((mode: 'login' | 'register' | 'forgot' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const login = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Sign in failed.', 'error');
          return false;
        }
        setToken(data.token);
        setUser(data.user);
        setFavoriteIds(data.favoriteIds || []);
        setAuthModalOpen(false);
        showToast(`Welcome back, ${data.user.name}.`, 'success');
        return true;
      } catch {
        showToast('Network error while signing in.', 'error');
        return false;
      }
    },
    [showToast]
  );

  const register = useCallback(
    async (payload: Record<string, unknown>): Promise<boolean> => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Registration failed.', 'error');
          return false;
        }
        setToken(data.token);
        setUser(data.user);
        setFavoriteIds([]);
        setAuthModalOpen(false);
        showToast(
          data.pendingApproval
            ? 'Designer account created and awaiting Admin approval.'
            : `Welcome to Roomify, ${data.user.name}.`,
          'success'
        );
        return true;
      } catch {
        showToast('Network error during registration.', 'error');
        return false;
      }
    },
    [showToast]
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setFavoriteIds([]);
    setWorkspace(EMPTY_WORKSPACE);
    fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    }).catch(() => {});
    showToast('You have signed out.', 'info');
    if (route.page === 'dashboard' || route.page === 'favorites') {
      navigate({ page: 'home' });
    }
  }, [navigate, route.page, showToast]);

  const toggleFavorite = useCallback(
    async (designId: string) => {
      if (!user) {
        showToast('Please sign in to save favorite designs.', 'info');
        openAuthModal('login');
        return;
      }
      try {
        const data = await apiFetch<{ favoriteIds: string[]; saved: boolean }>(
          '/api/favorites/toggle',
          {
            method: 'POST',
            body: JSON.stringify({ designId }),
          }
        );
        setFavoriteIds(data.favoriteIds);
        await refreshWorkspace();
        showToast(data.saved ? 'Saved to your favorites.' : 'Removed from favorites.', 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to update favorites.', 'error');
      }
    },
    [apiFetch, openAuthModal, refreshWorkspace, showToast, token, user]
  );

  return (
    <RoomifyContext.Provider
      value={{
        route,
        navigate,
        user,
        token,
        authModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        logout,
        refreshMe,
        categories,
        featuredDesigns,
        budgetDesigns,
        recentDesigns,
        designers,
        reviews,
        settings,
        totalDesignCount,
        favoriteIds,
        toggleFavorite,
        workspace,
        refreshWorkspace,
        refreshBootstrap,
        apiFetch,
        toasts,
        showToast,
        dismissToast,
        loadingBootstrap,
        pendingAiHandoff,
        setPendingAiHandoff,
      }}
    >
      {children}
    </RoomifyContext.Provider>
  );
};

export function useRoomify() {
  const ctx = useContext(RoomifyContext);
  if (!ctx) throw new Error('useRoomify must be used inside RoomifyProvider');
  return ctx;
}
