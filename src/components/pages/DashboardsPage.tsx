import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  CreditCard,
  Download,
  Eye,
  FileText,
  FolderKanban,
  Heart,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  AIGeneratedDesign,
  AuditLog,
  Booking,
  Category,
  ContactMessage,
  Design,
  Designer,
  Payment,
  PaymentMethod,
  Project,
  ProjectStage,
  Quotation,
  Review,
  User,
  WebsiteSettings,
} from '../../types/roomify';
import {
  INTERIOR_STYLES,
  PROJECT_MILESTONES,
  calculateQuotationTotal,
  formatPKR,
} from '../../utils/roomify';
import { useRoomify } from '../../context/RoomifyContext';
import { DesignImage } from '../ui/DesignImage';
import { DesignCard } from '../ui/DesignCard';
import { ProtectedImage } from '../ui/ProtectedImage';
import { BeforeAfterSlider } from '../ui/BeforeAfterSlider';

interface AdminOverviewData {
  stats: {
    totalCustomers: number;
    totalDesigners: number;
    totalDesigns: number;
    totalBookings: number;
    activeProjects: number;
    completedProjects: number;
    pendingPayments: number;
    totalRevenue: number;
    aiUsage: number;
  };
  categoryPopularity: { name: string; designs: number; bookings: number }[];
  users: User[];
  designers: Designer[];
  categories: Category[];
  designs: Design[];
  bookings: Booking[];
  projects: Project[];
  payments: Payment[];
  reviews: Review[];
  contactMessages: ContactMessage[];
  auditLogs: AuditLog[];
  settings: WebsiteSettings;
}

export const DashboardsPage: React.FC<{ initialTab?: string }> = ({ initialTab }) => {
  const {
    user,
    token,
    openAuthModal,
    logout,
    workspace,
    refreshWorkspace,
    refreshBootstrap,
    refreshMe,
    apiFetch,
    navigate,
    setPendingAiHandoff,
    showToast,
  } = useRoomify();

  const [tab, setTab] = useState(initialTab || 'overview');
  const [adminData, setAdminData] = useState<AdminOverviewData | null>(null);
  const [invoiceModal, setInvoiceModal] = useState<Payment | null>(null);
  const [inspectingAiDesign, setInspectingAiDesign] = useState<AIGeneratedDesign | null>(null);

  // Payment modal/form inside Dashboard
  const [payingProject, setPayingProject] = useState<Project | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Easypaisa');
  const [payRef, setPayRef] = useState('');

  // Designer quotation modal/form
  const [quotingBooking, setQuotingBooking] = useState<Booking | null>(null);
  const [qDesignFee, setQDesignFee] = useState('6000');
  const [qMaterial, setQMaterial] = useState('18000');
  const [qFurniture, setQFurniture] = useState('14000');
  const [qLabor, setQLabor] = useState('9000');
  const [qExtra, setQExtra] = useState('1000');
  const [qDuration, setQDuration] = useState('14 Days');
  const [qNotes, setQNotes] = useState('');

  // Designer project milestone updater
  const [updatingProject, setUpdatingProject] = useState<Project | null>(null);
  const [nextStage, setNextStage] = useState<ProjectStage>('Design Planning');
  const [stageNote, setStageNote] = useState('');

  // Chat state
  const [activeChatProjectId, setActiveChatProjectId] = useState<string>('');
  const [chatInput, setChatInput] = useState('');

  // Review state
  const [reviewDesignerId, setReviewDesignerId] = useState('');
  const [reviewRating, setReviewRating] = useState('5');
  const [reviewComment, setReviewComment] = useState('');

  // Profile Settings state
  const [profName, setProfName] = useState(user?.name || '');
  const [profPhone, setProfPhone] = useState(user?.phone || '');
  const [profCity, setProfCity] = useState(user?.city || 'Sahiwal');
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');

  // Admin add design form
  const [newDesignName, setNewDesignName] = useState('');
  const [newDesignCat, setNewDesignCat] = useState('cat-living-room');
  const [newDesignStyle, setNewDesignStyle] = useState('Modern');
  const [newDesignCost, setNewDesignCost] = useState('65000');

  // Admin website settings form
  const [setPhone, setSetPhone] = useState('03181824291');
  const [setEmail, setSetEmail] = useState('info@roomify.pk');
  const [setHours, setSetHours] = useState('Mon–Sat: 9:00 AM – 7:00 PM PKT');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (user) {
      setProfName(user.name);
      setProfPhone(user.phone);
      setProfCity(user.city);
    }
  }, [user]);

  useEffect(() => {
    if (!activeChatProjectId && workspace.projects.length > 0) {
      setActiveChatProjectId(workspace.projects[0].id);
    }
  }, [workspace.projects, activeChatProjectId]);

  const loadAdminOverview = async () => {
    if (user?.role !== 'admin') return;
    try {
      const data = await apiFetch<AdminOverviewData>('/api/admin/overview');
      setAdminData(data);
      setSetPhone(data.settings.phone);
      setSetEmail(data.settings.email);
      setSetHours(data.settings.businessHours);
    } catch {
      // handled silently
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAdminOverview();
    }
  }, [user]);

  // Automatic message polling every 8 seconds while in Messages tab
  useEffect(() => {
    if (!user || tab !== 'messages') return;
    const id = window.setInterval(() => {
      refreshWorkspace();
    }, 8000);
    return () => window.clearInterval(id);
  }, [user, tab, refreshWorkspace]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-[#12372A]">
          Sign In to Open Your Dashboard
        </h1>
        <p className="mt-3 text-sm text-[#222222]/75">
          Access Customer, Interior Designer, or Administrator dashboards using your Roomify account.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="mt-6 px-6 py-3 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const handleQuotationRespond = async (qId: string, action: 'accept' | 'revise') => {
    try {
      await apiFetch(`/api/quotations/${qId}/respond`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      await refreshWorkspace();
      showToast(
        action === 'accept'
          ? 'Quotation accepted and project initialized.'
          : 'Revision requested from designer.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  const handleBookingDecision = async (bookingId: string, status: 'Accepted' | 'Rejected') => {
    try {
      await apiFetch(`/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await refreshWorkspace();
      showToast(`Booking ${status.toLowerCase()}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  const handleSubmitQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quotingBooking) return;
    try {
      await apiFetch('/api/quotations', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: quotingBooking.id,
          breakdown: {
            designFee: Number(qDesignFee) || 0,
            materialCost: Number(qMaterial) || 0,
            furnitureCost: Number(qFurniture) || 0,
            laborCost: Number(qLabor) || 0,
            additionalCharges: Number(qExtra) || 0,
          },
          estimatedDuration: qDuration,
          notes: qNotes,
        }),
      });
      setQuotingBooking(null);
      await refreshWorkspace();
      showToast('Quotation sent to customer.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send quotation.', 'error');
    }
  };

  const handleProjectPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingProject) return;
    const remaining = Math.max(0, payingProject.approvedBudgetPKR - payingProject.paidAmountPKR);
    const amount = Number(payAmount) || remaining;
    try {
      await apiFetch('/api/payments', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: payingProject.bookingId,
          projectId: payingProject.id,
          amountPKR: amount,
          paymentType: amount >= remaining ? 'Remaining Payment' : 'Advance Payment',
          method: payMethod,
          transactionRef: payRef || `RMF-${Date.now().toString().slice(-6)}`,
        }),
      });
      setPayingProject(null);
      setPayAmount('');
      setPayRef('');
      await refreshWorkspace();
      showToast('Payment submitted.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Payment error.', 'error');
    }
  };

  const handleUpdateMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updatingProject) return;
    try {
      await apiFetch(`/api/projects/${updatingProject.id}/updates`, {
        method: 'POST',
        body: JSON.stringify({
          stage: nextStage,
          note: stageNote,
        }),
      });
      setUpdatingProject(null);
      setStageNote('');
      await refreshWorkspace();
      showToast(`Project updated to ${nextStage}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update milestone.', 'error');
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChatProjectId || !chatInput.trim()) return;
    try {
      await apiFetch('/api/messages', {
        method: 'POST',
        body: JSON.stringify({
          projectId: activeChatProjectId,
          text: chatInput,
        }),
      });
      setChatInput('');
      await refreshWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Message failed.', 'error');
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: profName,
          phone: profPhone,
          city: profCity,
          ...(newPass ? { currentPassword: currPass, newPassword: newPass } : {}),
        }),
      });
      setCurrPass('');
      setNewPass('');
      await refreshMe();
      showToast('Profile settings saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    }
  };

  const handleMarkNotificationsRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    await refreshWorkspace();
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          designerId: reviewDesignerId,
          rating: Number(reviewRating),
          comment: reviewComment,
        }),
      });
      setReviewComment('');
      await refreshBootstrap();
      showToast('Thank you! Your review has been published.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Review error.', 'error');
    }
  };

  // ---------------- SIDEBAR NAVIGATION ----------------
  const customerMenu = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'bookings', label: 'My Bookings & Quotes', icon: FileText },
    { id: 'projects', label: 'My Projects', icon: FolderKanban },
    { id: 'payments', label: 'Payment History', icon: CreditCard },
    { id: 'favorites', label: 'Saved Designs', icon: Heart },
    { id: 'ai', label: 'My AI Designs', icon: Sparkles },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const designerMenu = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'bookings', label: 'Booking Requests', icon: FileText },
    { id: 'projects', label: 'Active Projects', icon: FolderKanban },
    { id: 'payments', label: 'Earnings', icon: CreditCard },
    { id: 'messages', label: 'Customer Messages', icon: MessageSquare },
    { id: 'settings', label: 'Profile & Settings', icon: Settings },
  ];

  const adminMenu = [
    { id: 'overview', label: 'Analytics & Reports', icon: BarChart3 },
    { id: 'designers', label: 'Manage Designers', icon: Users },
    { id: 'designs', label: 'Manage Designs', icon: FolderKanban },
    { id: 'payments', label: 'Verify Payments', icon: CreditCard },
    { id: 'bookings', label: 'All Bookings', icon: FileText },
    { id: 'projects', label: 'All Projects', icon: ShieldCheck },
    { id: 'reviews', label: 'Moderate Reviews', icon: Star },
    { id: 'contact', label: 'Contact Messages', icon: MessageSquare },
    { id: 'settings', label: 'Website Settings', icon: Settings },
  ];

  const activeMenu =
    user.role === 'admin'
      ? adminMenu
      : user.role === 'designer'
        ? designerMenu
        : customerMenu;

  const totalPaid = workspace.payments
    .filter((p) => p.status === 'Paid')
    .reduce((s, p) => s + p.amountPKR, 0);
  const pendingBalance = workspace.projects.reduce(
    (s, p) => s + Math.max(0, p.approvedBudgetPKR - p.paidAmountPKR),
    0
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#12372A]/12 p-4 space-y-1">
          <div className="px-3 py-3 border-b border-[#12372A]/10 mb-2">
            <p className="text-xs font-semibold text-[#436850] capitalize">{user.role} Portal</p>
            <p className="font-display text-lg font-bold text-[#12372A] truncate">{user.name}</p>
            <p className="text-xs text-[#222222]/60 truncate">{user.email}</p>
          </div>

          {activeMenu.map((m) => {
            const Icon = m.icon;
            const active = tab === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setTab(m.id)}
                className={`w-full px-3.5 py-2.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#12372A] text-[#FBF7EF]'
                    : 'text-[#12372A] hover:bg-[#FBF7EF]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{m.label}</span>
              </button>
            );
          })}

          <div className="pt-2 border-t border-[#12372A]/10">
            <button
              type="button"
              onClick={logout}
              className="w-full px-3.5 py-2.5 rounded-xl text-left text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Viewport */}
        <div className="lg:col-span-9 space-y-6">
          {/* ---------------- ADMIN DASHBOARD ---------------- */}
          {user.role === 'admin' && adminData && (
            <>
              {tab === 'overview' && (
                <div className="space-y-6">
                  <h1 className="font-display text-3xl font-bold text-[#12372A]">
                    Administrator Overview
                  </h1>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {[
                      ['Total Revenue', formatPKR(adminData.stats.totalRevenue)],
                      ['Pending Payments', String(adminData.stats.pendingPayments)],
                      ['Total Bookings', String(adminData.stats.totalBookings)],
                      ['Active Projects', String(adminData.stats.activeProjects)],
                      ['Completed Projects', String(adminData.stats.completedProjects)],
                      ['Total Designs', String(adminData.stats.totalDesigns)],
                      ['Total Designers', String(adminData.stats.totalDesigners)],
                      ['Total Customers', String(adminData.stats.totalCustomers)],
                      ['AI Assistant Usage', `${adminData.stats.aiUsage} runs`],
                    ].map(([label, val]) => (
                      <div key={label} className="bg-white rounded-xl border border-[#12372A]/10 p-4">
                        <p className="text-xs text-[#436850]">{label}</p>
                        <p className="mt-1 font-display text-xl font-bold text-[#12372A] tabular-nums">
                          {val}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Category Popularity Chart */}
                  <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6">
                    <h2 className="font-display text-xl font-bold text-[#12372A] mb-4">
                      Catalog Distribution by Room Category
                    </h2>
                    <div className="space-y-2.5">
                      {adminData.categoryPopularity.map((c) => {
                        const width = Math.min(100, c.designs * 15);
                        return (
                          <div key={c.name} className="grid grid-cols-12 items-center gap-3 text-xs">
                            <span className="col-span-4 sm:col-span-3 font-medium text-[#12372A] truncate">
                              {c.name}
                            </span>
                            <div className="col-span-6 sm:col-span-7 h-3 rounded bg-[#FBF7EF] overflow-hidden">
                              <div
                                className="h-full bg-[#436850] rounded"
                                style={{ width: `${width}%` }}
                              />
                            </div>
                            <span className="col-span-2 text-right tabular-nums text-[#222222]/75">
                              {c.designs} designs
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Audit Logs */}
                  <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6">
                    <h2 className="font-display text-xl font-bold text-[#12372A] mb-4">
                      Administrative Audit Log
                    </h2>
                    <div className="divide-y divide-[#12372A]/10 text-xs">
                      {adminData.auditLogs.slice(0, 8).map((log) => (
                        <div key={log.id} className="py-2.5 flex justify-between gap-4">
                          <span>
                            <strong className="text-[#12372A]">{log.action}</strong> — {log.target}
                          </span>
                          <span className="text-[#222222]/55 shrink-0">{log.actorEmail}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'designers' && (
                <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6 space-y-4">
                  <h1 className="font-display text-2xl font-bold text-[#12372A]">
                    Manage Designers & Approvals
                  </h1>
                  <div className="divide-y divide-[#12372A]/10">
                    {adminData.designers.map((d) => (
                      <div key={d.id} className="py-3.5 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="font-semibold text-sm text-[#12372A]">
                            {d.name} · {d.location}
                          </p>
                          <p className="text-xs text-[#436850]">
                            Status: <strong>{d.approvalStatus}</strong> · Fee: {formatPKR(d.consultationFee)}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/admin/designers/${d.id}/approval`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: 'approved' }),
                              });
                              await loadAdminOverview();
                              await refreshBootstrap();
                              showToast(`${d.name} approved.`, 'success');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/admin/designers/${d.id}/approval`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: 'rejected' }),
                              });
                              await loadAdminOverview();
                              await refreshBootstrap();
                              showToast(`${d.name} hidden from marketplace.`, 'info');
                            }}
                            className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'designs' && (
                <div className="space-y-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await apiFetch('/api/admin/designs', {
                        method: 'POST',
                        body: JSON.stringify({
                          name: newDesignName,
                          categoryId: newDesignCat,
                          style: newDesignStyle,
                          estimatedCost: Number(newDesignCost),
                        }),
                      });
                      setNewDesignName('');
                      await loadAdminOverview();
                      await refreshBootstrap();
                      showToast('New design added to catalog.', 'success');
                    }}
                    className="bg-white rounded-2xl border border-[#12372A]/10 p-6 space-y-4"
                  >
                    <h2 className="font-display text-xl font-bold text-[#12372A]">
                      Add New Interior Design
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="text"
                        required
                        value={newDesignName}
                        onChange={(e) => setNewDesignName(e.target.value)}
                        placeholder="Design Title"
                        className="px-3 py-2 rounded-lg border border-[#12372A]/15 text-xs"
                      />
                      <select
                        value={newDesignCat}
                        onChange={(e) => setNewDesignCat(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-[#12372A]/15 text-xs bg-white"
                      >
                        {adminData.categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={newDesignStyle}
                        onChange={(e) => setNewDesignStyle(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-[#12372A]/15 text-xs bg-white"
                      >
                        {INTERIOR_STYLES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        required
                        value={newDesignCost}
                        onChange={(e) => setNewDesignCost(e.target.value)}
                        placeholder="PKR Cost"
                        className="px-3 py-2 rounded-lg border border-[#12372A]/15 text-xs tabular-nums"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Add Design
                    </button>
                  </form>

                  <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6">
                    <h2 className="font-display text-xl font-bold text-[#12372A] mb-4">
                      Catalog Records ({adminData.designs.length})
                    </h2>
                    <div className="divide-y divide-[#12372A]/10 max-h-[460px] overflow-y-auto">
                      {adminData.designs.map((d) => (
                        <div key={d.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                          <div>
                            <p className="font-semibold text-[#12372A]">{d.name}</p>
                            <p className="text-[#436850]">
                              {d.categoryName} · {d.style} · {formatPKR(d.estimatedCost)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/admin/designs/${d.id}`, { method: 'DELETE' });
                              await loadAdminOverview();
                              await refreshBootstrap();
                              showToast(`Deleted ${d.name}.`, 'info');
                            }}
                            aria-label={`Delete ${d.name}`}
                            className="p-1.5 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'payments' && (
                <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6 space-y-4">
                  <h1 className="font-display text-2xl font-bold text-[#12372A]">
                    Verify Payments & Refunds
                  </h1>
                  <div className="divide-y divide-[#12372A]/10">
                    {adminData.payments.map((p) => (
                      <div key={p.id} className="py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs">
                        <div>
                          <p className="font-semibold text-[#12372A]">
                            {p.invoiceNumber} · {p.customerName}
                          </p>
                          <p className="text-[#436850] tabular-nums">
                            {formatPKR(p.amountPKR)} · {p.method} · Ref: {p.transactionRef} · Status:{' '}
                            <strong>{p.status}</strong>
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/payments/${p.id}/verify`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: 'Paid' }),
                              });
                              await loadAdminOverview();
                              await refreshWorkspace();
                              showToast(`${p.invoiceNumber} verified as Paid.`, 'success');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#12372A] text-[#FBF7EF] font-semibold cursor-pointer"
                          >
                            Verify Paid
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/payments/${p.id}/verify`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: 'Refunded' }),
                              });
                              await loadAdminOverview();
                              await refreshWorkspace();
                              showToast(`${p.invoiceNumber} refunded.`, 'info');
                            }}
                            className="px-3 py-1.5 rounded-lg border border-[#12372A]/20 text-[#12372A] font-semibold cursor-pointer"
                          >
                            Refund
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'reviews' && (
                <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6 space-y-4">
                  <h1 className="font-display text-2xl font-bold text-[#12372A]">Moderate Reviews</h1>
                  <div className="divide-y divide-[#12372A]/10">
                    {adminData.reviews.map((r) => (
                      <div key={r.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                        <div>
                          <p className="font-semibold text-[#12372A]">
                            {r.customerName} ({r.rating}★) · {r.approved ? 'Visible' : 'Hidden'}
                          </p>
                          <p className="text-[#222222]/75 mt-1">{r.comment}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/admin/reviews/${r.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ approved: !r.approved }),
                            });
                            await loadAdminOverview();
                            await refreshBootstrap();
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[#12372A]/20 font-semibold text-[#12372A] shrink-0 cursor-pointer"
                        >
                          {r.approved ? 'Hide' : 'Approve'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'contact' && (
                <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6 space-y-4">
                  <h1 className="font-display text-2xl font-bold text-[#12372A]">
                    Customer Support Inquiries
                  </h1>
                  <div className="divide-y divide-[#12372A]/10">
                    {adminData.contactMessages.map((m) => (
                      <div key={m.id} className="py-3.5 flex items-start justify-between gap-4 text-xs">
                        <div>
                          <p className="font-semibold text-[#12372A]">
                            {m.subject} · {m.fullName} ({m.phone || m.email})
                          </p>
                          <p className="text-[#222222]/75 mt-1">{m.message}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/admin/contact/${m.id}`, { method: 'PATCH' });
                            await loadAdminOverview();
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[#12372A]/20 font-semibold text-[#12372A] shrink-0 cursor-pointer"
                        >
                          {m.status === 'Reviewed' ? 'Reviewed' : 'Mark Reviewed'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'settings' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await apiFetch('/api/admin/settings', {
                        method: 'PUT',
                        body: JSON.stringify({
                          phone: setPhone,
                          email: setEmail,
                          businessHours: setHours,
                        }),
                      });
                      await refreshBootstrap();
                      showToast('Website settings updated.', 'success');
                    }}
                    className="bg-white rounded-2xl border border-[#12372A]/10 p-6 space-y-4"
                  >
                    <h1 className="font-display text-2xl font-bold text-[#12372A]">
                      Website Settings (Sahiwal Studio)
                    </h1>
                    <div>
                      <label htmlFor="adm-phone" className="block text-xs font-semibold mb-1">
                        Contact Number
                      </label>
                      <input
                        id="adm-phone"
                        type="text"
                        value={setPhone}
                        onChange={(e) => setSetPhone(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="adm-email" className="block text-xs font-semibold mb-1">
                        Business Email
                      </label>
                      <input
                        id="adm-email"
                        type="email"
                        value={setEmail}
                        onChange={(e) => setSetEmail(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="adm-hours" className="block text-xs font-semibold mb-1">
                        Business Hours
                      </label>
                      <input
                        id="adm-hours"
                        type="text"
                        value={setHours}
                        onChange={(e) => setSetHours(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold cursor-pointer"
                    >
                      Save Website Settings
                    </button>
                  </form>

                  <form
                    onSubmit={handleProfileSave}
                    className="bg-white rounded-2xl border border-[#12372A]/10 p-6 space-y-4"
                  >
                    <h2 className="font-display text-2xl font-bold text-[#12372A]">
                      Admin Account & Password
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="sm:col-span-2">
                        <label htmlFor="adm-prof-name" className="block font-semibold mb-1">
                          Admin Name
                        </label>
                        <input
                          id="adm-prof-name"
                          type="text"
                          value={profName}
                          onChange={(e) => setProfName(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="adm-curr-pass" className="block font-semibold mb-1">
                          Current Password
                        </label>
                        <input
                          id="adm-curr-pass"
                          type="password"
                          value={currPass}
                          onChange={(e) => setCurrPass(e.target.value)}
                          placeholder="Current password"
                          className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="adm-new-pass" className="block font-semibold mb-1">
                          New Password (min 6 chars)
                        </label>
                        <input
                          id="adm-new-pass"
                          type="password"
                          value={newPass}
                          onChange={(e) => setNewPass(e.target.value)}
                          placeholder="New password"
                          className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold cursor-pointer"
                    >
                      Update Admin Password
                    </button>
                  </form>
                </div>
              )}
            </>
          )}

          {/* ---------------- CUSTOMER & DESIGNER SHARED / ROLE VIEWS ---------------- */}
          {(user.role !== 'admin' || tab === 'bookings' || tab === 'projects') && (
            <>
              {tab === 'overview' && user.role !== 'admin' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h1 className="font-display text-3xl font-bold text-[#12372A]">
                      {user.role === 'designer' ? 'Designer Studio Dashboard' : 'My Roomify Dashboard'}
                    </h1>
                    {user.role === 'customer' && (
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'booking' })}
                        className="px-4 py-2 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold cursor-pointer"
                      >
                        New Project Booking
                      </button>
                    )}
                  </div>

                  {/* 6 KPI Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {(user.role === 'customer'
                      ? [
                          ['Total Bookings', String(workspace.bookings.length)],
                          ['Active Projects', String(workspace.projects.filter((p) => p.progress < 100).length)],
                          ['Completed Projects', String(workspace.projects.filter((p) => p.progress === 100).length)],
                          ['Saved Designs', String(workspace.savedDesigns.length)],
                          ['Total Amount Paid', formatPKR(totalPaid)],
                          ['Pending Balance', formatPKR(pendingBalance)],
                        ]
                      : [
                          ['Total Projects', String(workspace.projects.length)],
                          ['Pending Requests', String(workspace.bookings.filter((b) => b.status === 'Pending Review').length)],
                          ['Active Projects', String(workspace.projects.filter((p) => p.progress < 100).length)],
                          ['Completed Projects', String(workspace.projects.filter((p) => p.progress === 100).length)],
                          ['Total Earnings', formatPKR(totalPaid)],
                          ['Average Rating', `${workspace.designerProfile?.rating.toFixed(1) || '4.9'} ★`],
                        ]
                    ).map(([label, val]) => (
                      <div key={label} className="bg-white rounded-xl border border-[#12372A]/10 p-4">
                        <p className="text-xs text-[#436850]">{label}</p>
                        <p className="mt-1 font-display text-xl font-bold text-[#12372A] tabular-nums">
                          {val}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Notifications */}
                  <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-display text-xl font-bold text-[#12372A]">
                        Recent Notifications
                      </h2>
                      <button
                        type="button"
                        onClick={handleMarkNotificationsRead}
                        className="text-xs font-semibold text-[#436850] hover:text-[#12372A] cursor-pointer"
                      >
                        Mark all read
                      </button>
                    </div>
                    {workspace.notifications.length === 0 ? (
                      <p className="text-xs text-[#222222]/60">No notifications yet.</p>
                    ) : (
                      <div className="divide-y divide-[#12372A]/10">
                        {workspace.notifications.slice(0, 5).map((n) => (
                          <div key={n.id} className="py-2.5 flex justify-between gap-4 text-xs">
                            <div>
                              <p className={`font-semibold ${n.read ? 'text-[#222222]/70' : 'text-[#12372A]'}`}>
                                {n.title}
                              </p>
                              <p className="text-[#222222]/70">{n.message}</p>
                            </div>
                            <span className="text-[11px] text-[#436850] shrink-0">
                              {n.read ? 'Read' : 'New'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Bookings & Quotations */}
              {tab === 'bookings' && (
                <div className="space-y-6">
                  <h1 className="font-display text-2xl font-bold text-[#12372A]">
                    Bookings & Itemized Quotations
                  </h1>
                  {workspace.bookings.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-[#12372A]/10 p-8 text-center">
                      <p className="text-sm text-[#222222]/70">No bookings recorded yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {workspace.bookings.map((b) => {
                        const quote = workspace.quotations.find((q) => q.bookingId === b.id);
                        return (
                          <div key={b.id} className="bg-white rounded-2xl border border-[#12372A]/10 p-5 space-y-3">
                            <div className="flex flex-wrap justify-between gap-2">
                              <div>
                                <p className="text-xs text-[#436850] font-semibold">
                                  {b.bookingCode} · {b.roomType} · {b.status}
                                </p>
                                <h2 className="font-display text-lg font-bold text-[#12372A]">
                                  {b.designName}
                                </h2>
                                <p className="text-xs text-[#222222]/70">
                                  Customer: {b.customerName} · Designer: {b.designerName} · Target:{' '}
                                  <span className="tabular-nums">{formatPKR(b.budgetPKR)}</span>
                                </p>
                                {(b.aiOriginalPhotoUrl || b.aiRedesignedPhotoUrl) && (
                                  <div className="mt-3 flex flex-wrap gap-3">
                                    {b.aiOriginalPhotoUrl && (
                                      <div className="space-y-1">
                                        <span className="text-[11px] font-medium text-[#436850]">Original Room</span>
                                        <div className="w-28 h-20 rounded-lg overflow-hidden border border-[#12372A]/15">
                                          <ProtectedImage
                                            src={b.aiOriginalPhotoUrl}
                                            alt={`${b.bookingCode} original room`}
                                          />
                                        </div>
                                      </div>
                                    )}
                                    {b.aiRedesignedPhotoUrl && (
                                      <div className="space-y-1">
                                        <span className="text-[11px] font-medium text-[#12372A]">AI Concept</span>
                                        <div className="w-28 h-20 rounded-lg overflow-hidden border border-[#C6A66B]">
                                          <ProtectedImage
                                            src={b.aiRedesignedPhotoUrl}
                                            alt={`${b.bookingCode} AI redesigned concept`}
                                          />
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              {user.role === 'designer' && b.status === 'Pending Review' && (
                                <div className="flex gap-2 items-start">
                                  <button
                                    type="button"
                                    onClick={() => handleBookingDecision(b.id, 'Accepted')}
                                    className="px-3 py-1.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold cursor-pointer"
                                  >
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleBookingDecision(b.id, 'Rejected')}
                                    className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-semibold cursor-pointer"
                                  >
                                    Decline
                                  </button>
                                </div>
                              )}

                              {user.role === 'designer' &&
                                (b.status === 'Accepted' || b.status === 'Pending Review') &&
                                !quote && (
                                  <button
                                    type="button"
                                    onClick={() => setQuotingBooking(b)}
                                    className="px-3.5 py-1.5 rounded-lg bg-[#C6A66B] text-[#12372A] text-xs font-semibold cursor-pointer self-start"
                                  >
                                    Submit Quotation
                                  </button>
                                )}
                            </div>

                            {quote && (
                              <div className="p-4 rounded-xl bg-[#FBF7EF] border border-[#12372A]/10 text-xs space-y-2">
                                <div className="flex justify-between font-semibold text-[#12372A]">
                                  <span>Quotation ({quote.status}) · {quote.estimatedDuration}</span>
                                  <span className="tabular-nums">{formatPKR(quote.totalCost)}</span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] text-[#222222]/75 tabular-nums">
                                  <span>Design: {formatPKR(quote.breakdown.designFee)}</span>
                                  <span>Materials: {formatPKR(quote.breakdown.materialCost)}</span>
                                  <span>Furniture: {formatPKR(quote.breakdown.furnitureCost)}</span>
                                  <span>Labor: {formatPKR(quote.breakdown.laborCost)}</span>
                                  <span>Other: {formatPKR(quote.breakdown.additionalCharges)}</span>
                                </div>
                                {quote.notes && <p className="text-[#222222]/75">{quote.notes}</p>}
                                {user.role === 'customer' && quote.status === 'Pending' && (
                                  <div className="pt-2 flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleQuotationRespond(quote.id, 'accept')}
                                      className="px-4 py-2 rounded-lg bg-[#12372A] text-[#FBF7EF] font-semibold cursor-pointer"
                                    >
                                      Accept Quotation & Start Project
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleQuotationRespond(quote.id, 'revise')}
                                      className="px-4 py-2 rounded-lg border border-[#12372A]/20 text-[#12372A] font-semibold cursor-pointer"
                                    >
                                      Request Revision
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Designer Submit Quotation Modal */}
                  {quotingBooking && (
                    <form
                      onSubmit={handleSubmitQuotation}
                      className="bg-white rounded-2xl border-2 border-[#C6A66B] p-6 space-y-4"
                    >
                      <h3 className="font-display text-xl font-bold text-[#12372A]">
                        Prepare Quotation for {quotingBooking.bookingCode}
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                        <div>
                          <label className="block font-semibold mb-1">Design Fee</label>
                          <input
                            type="number"
                            value={qDesignFee}
                            onChange={(e) => setQDesignFee(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-lg border border-[#12372A]/15 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Material Cost</label>
                          <input
                            type="number"
                            value={qMaterial}
                            onChange={(e) => setQMaterial(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-lg border border-[#12372A]/15 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Furniture Cost</label>
                          <input
                            type="number"
                            value={qFurniture}
                            onChange={(e) => setQFurniture(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-lg border border-[#12372A]/15 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Labor Cost</label>
                          <input
                            type="number"
                            value={qLabor}
                            onChange={(e) => setQLabor(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-lg border border-[#12372A]/15 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Additional</label>
                          <input
                            type="number"
                            value={qExtra}
                            onChange={(e) => setQExtra(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-lg border border-[#12372A]/15 tabular-nums"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block font-semibold mb-1">Estimated Duration</label>
                          <input
                            type="text"
                            value={qDuration}
                            onChange={(e) => setQDuration(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Computed Total</label>
                          <p className="py-2 font-bold text-sm text-[#12372A] tabular-nums">
                            {formatPKR(
                              calculateQuotationTotal({
                                designFee: Number(qDesignFee) || 0,
                                materialCost: Number(qMaterial) || 0,
                                furnitureCost: Number(qFurniture) || 0,
                                laborCost: Number(qLabor) || 0,
                                additionalCharges: Number(qExtra) || 0,
                              })
                            )}
                          </p>
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        value={qNotes}
                        onChange={(e) => setQNotes(e.target.value)}
                        placeholder="Scope notes, paint brands, wood species..."
                        className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold cursor-pointer"
                        >
                          Send Quotation
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuotingBooking(null)}
                          className="px-4 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* Projects & Progress Tracking */}
              {tab === 'projects' && (
                <div className="space-y-6">
                  <h1 className="font-display text-2xl font-bold text-[#12372A]">
                    Project Progress Tracking
                  </h1>
                  {workspace.projects.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-[#12372A]/10 p-8 text-center">
                      <p className="text-sm text-[#222222]/70">No active projects yet.</p>
                    </div>
                  ) : (
                    workspace.projects.map((p) => (
                      <div key={p.id} className="bg-white rounded-2xl border border-[#12372A]/10 p-6 space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0">
                              <DesignImage src={p.designImageUrl} alt={p.designName} />
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-[#436850]">
                                {p.bookingCode} · {p.currentStage} ({p.progress}%)
                              </p>
                              <h2 className="font-display text-xl font-bold text-[#12372A]">
                                {p.designName}
                              </h2>
                              <p className="text-xs text-[#222222]/70">
                                Designer: {p.designerName} · {p.projectAddress}, {p.city}
                              </p>
                            </div>
                          </div>

                          <div className="text-right text-xs tabular-nums">
                            <p>Budget: <strong>{formatPKR(p.approvedBudgetPKR)}</strong></p>
                            <p>Paid: <strong className="text-[#436850]">{formatPKR(p.paidAmountPKR)}</strong></p>
                            <p className="text-[#222222]/60">Payment: {p.paymentStatus}</p>
                          </div>
                        </div>

                        {(p.aiOriginalPhotoUrl || p.aiRedesignedPhotoUrl) && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                            {p.aiOriginalPhotoUrl && (
                              <div className="space-y-1">
                                <span className="text-[11px] font-medium text-[#436850]">Original Photo</span>
                                <div className="aspect-4/3 rounded-lg overflow-hidden border border-[#12372A]/12">
                                  <ProtectedImage src={p.aiOriginalPhotoUrl} alt="Original Room" />
                                </div>
                              </div>
                            )}
                            {p.aiRedesignedPhotoUrl && (
                              <div className="space-y-1">
                                <span className="text-[11px] font-medium text-[#12372A]">AI Redesigned Concept</span>
                                <div className="aspect-4/3 rounded-lg overflow-hidden border border-[#C6A66B]">
                                  <ProtectedImage src={p.aiRedesignedPhotoUrl} alt="AI Redesigned Concept" />
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Progress Bar & Milestones */}
                        <div>
                          <div className="h-2.5 w-full rounded-full bg-[#FBF7EF] border border-[#12372A]/10 overflow-hidden">
                            <div
                              className="h-full bg-[#12372A] transition-all duration-300"
                              style={{ width: `${p.progress}%` }}
                            />
                          </div>
                          <div className="mt-2 grid grid-cols-4 sm:grid-cols-8 gap-1 text-[10px] text-[#222222]/65">
                            {PROJECT_MILESTONES.map((m) => (
                              <div
                                key={m.stage}
                                className={p.progress >= m.progress ? 'text-[#12372A] font-semibold' : ''}
                              >
                                {m.progress}% {m.stage.split(' ')[0]}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-wrap gap-2.5">
                          {user.role === 'customer' && p.paidAmountPKR < p.approvedBudgetPKR && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayingProject(p);
                                setPayAmount(String(p.approvedBudgetPKR - p.paidAmountPKR));
                              }}
                              className="px-4 py-2 rounded-lg bg-[#C6A66B] text-[#12372A] text-xs font-semibold cursor-pointer"
                            >
                              Make Payment
                            </button>
                          )}
                          {(user.role === 'designer' || user.role === 'admin') && (
                            <button
                              type="button"
                              onClick={() => {
                                setUpdatingProject(p);
                                setNextStage(p.currentStage);
                              }}
                              className="px-4 py-2 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold cursor-pointer"
                            >
                              Update Milestone
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setActiveChatProjectId(p.id);
                              setTab('messages');
                            }}
                            className="px-4 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] cursor-pointer"
                          >
                            Message
                          </button>
                        </div>

                        {/* Timeline Updates */}
                        <div className="pt-3 border-t border-[#12372A]/10 space-y-2">
                          <h3 className="text-xs font-semibold text-[#12372A]">Progress Updates</h3>
                          {p.updates.slice(-3).reverse().map((u) => (
                            <div key={u.id} className="text-xs text-[#222222]/80 flex justify-between gap-4">
                              <span>
                                <strong>{u.stage} ({u.progress}%):</strong> {u.note}
                              </span>
                              <span className="text-[#222222]/50 shrink-0">{u.updatedBy}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}

                  {/* Customer Payment Form */}
                  {payingProject && (
                    <form
                      onSubmit={handleProjectPayment}
                      className="bg-white rounded-2xl border-2 border-[#C6A66B] p-6 space-y-4"
                    >
                      <h3 className="font-display text-xl font-bold text-[#12372A]">
                        Submit Payment for {payingProject.designName}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="block font-semibold mb-1">Amount (PKR)</label>
                          <input
                            type="number"
                            required
                            min={1000}
                            value={payAmount}
                            onChange={(e) => setPayAmount(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Payment Method</label>
                          <select
                            value={payMethod}
                            onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                            className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 bg-white"
                          >
                            <option value="Easypaisa">Easypaisa</option>
                            <option value="JazzCash">JazzCash</option>
                            <option value="Bank Transfer">Bank Transfer</option>
                            <option value="Debit/Credit Card">Debit/Credit Card</option>
                            <option value="Pay on Consultation">Pay on Consultation</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Transaction Reference</label>
                          <input
                            type="text"
                            required
                            value={payRef}
                            onChange={(e) => setPayRef(e.target.value)}
                            placeholder="e.g. JC-1104882"
                            className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold cursor-pointer"
                        >
                          Submit Payment
                        </button>
                        <button
                          type="button"
                          onClick={() => setPayingProject(null)}
                          className="px-4 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Designer Milestone Updater */}
                  {updatingProject && (
                    <form
                      onSubmit={handleUpdateMilestone}
                      className="bg-white rounded-2xl border-2 border-[#12372A] p-6 space-y-4"
                    >
                      <h3 className="font-display text-xl font-bold text-[#12372A]">
                        Update Milestone for {updatingProject.designName}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block font-semibold mb-1">Project Stage</label>
                          <select
                            value={nextStage}
                            onChange={(e) => setNextStage(e.target.value as ProjectStage)}
                            className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 bg-white"
                          >
                            {PROJECT_MILESTONES.map((m) => (
                              <option key={m.stage} value={m.stage}>
                                {m.stage} ({m.progress}%)
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Update Note *</label>
                          <input
                            type="text"
                            required
                            value={stageNote}
                            onChange={(e) => setStageNote(e.target.value)}
                            placeholder="Describe work completed on site..."
                            className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold cursor-pointer"
                        >
                          Save Progress Update
                        </button>
                        <button
                          type="button"
                          onClick={() => setUpdatingProject(null)}
                          className="px-4 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* Payments & Invoices (Customer/Designer) */}
              {tab === 'payments' && user.role !== 'admin' && (
                <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6 space-y-4">
                  <h1 className="font-display text-2xl font-bold text-[#12372A]">
                    {user.role === 'designer' ? 'Earnings & Payments' : 'Payment History & Invoices'}
                  </h1>
                  {workspace.payments.length === 0 ? (
                    <p className="text-xs text-[#222222]/65">No payment records yet.</p>
                  ) : (
                    <div className="divide-y divide-[#12372A]/10">
                      {workspace.payments.map((p) => (
                        <div key={p.id} className="py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs">
                          <div>
                            <p className="font-semibold text-[#12372A]">{p.invoiceNumber}</p>
                            <p className="text-[#436850] tabular-nums">
                              {formatPKR(p.amountPKR)} · {p.method} · {p.status}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setInvoiceModal(p)}
                            className="px-3.5 py-1.5 rounded-lg border border-[#12372A]/20 font-semibold text-[#12372A] cursor-pointer"
                          >
                            View Invoice
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Saved Designs */}
              {tab === 'favorites' && (
                <div className="space-y-4">
                  <h1 className="font-display text-2xl font-bold text-[#12372A]">Saved Designs</h1>
                  {workspace.savedDesigns.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-[#12372A]/10 p-8 text-center">
                      <p className="text-sm text-[#222222]/70">No saved designs yet.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {workspace.savedDesigns.map((d) => (
                        <DesignCard key={d.id} design={d} />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* My AI Designs & History */}
              {tab === 'ai' && (
                <div className="space-y-6">
                  <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6 space-y-5">
                    <div className="flex flex-wrap justify-between items-center gap-3">
                      <div>
                        <h1 className="font-display text-2xl font-bold text-[#12372A]">
                          My AI Room Redesigns
                        </h1>
                        <p className="text-xs text-[#436850] mt-0.5">
                          Compare before-and-after room transformations, download concepts, or hire a designer.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'ai-assistant' })}
                        className="px-4 py-2 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold cursor-pointer"
                      >
                        Redesign Another Room
                      </button>
                    </div>

                    {workspace.aiGeneratedDesigns.length === 0 ? (
                      <div className="rounded-xl bg-[#FBF7EF] border border-[#12372A]/10 p-6 text-center space-y-3">
                        <p className="text-sm text-[#12372A] font-medium">
                          You have not saved any AI-redesigned room photos yet.
                        </p>
                        <p className="text-xs text-[#222222]/70">
                          Upload your room photo in Roomify AI Studio to generate and save bespoke transformations.
                        </p>
                        <button
                          type="button"
                          onClick={() => navigate({ page: 'ai-assistant' })}
                          className="px-4 py-2 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold cursor-pointer"
                        >
                          Open Roomify AI Studio
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {workspace.aiGeneratedDesigns.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-2xl border border-[#12372A]/12 bg-[#FBF7EF]/50 p-4 space-y-3.5"
                          >
                            <div className="grid grid-cols-2 gap-2.5">
                              <div className="space-y-1">
                                <span className="text-[11px] font-medium text-[#436850]">Original</span>
                                <div className="aspect-4/3 rounded-lg overflow-hidden border border-[#12372A]/12">
                                  <ProtectedImage
                                    src={item.originalImage}
                                    alt={`${item.roomCategory} original`}
                                  />
                                </div>
                              </div>
                              <div className="space-y-1">
                                <span className="text-[11px] font-semibold text-[#12372A]">AI Redesigned</span>
                                <div className="aspect-4/3 rounded-lg overflow-hidden border border-[#C6A66B]">
                                  <ProtectedImage
                                    src={item.generatedImage}
                                    alt={`${item.interiorStyle} ${item.roomCategory} redesign`}
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="text-xs space-y-1">
                              <p className="font-display text-base font-bold text-[#12372A]">
                                {item.interiorStyle} {item.roomCategory}
                              </p>
                              <p className="text-[#436850] tabular-nums">
                                Budget: {formatPKR(item.budget)} · Est. {formatPKR(item.estimatedCost)} ·{' '}
                                {item.variationTier}
                              </p>
                              <p className="text-[#222222]/65">
                                {new Date(item.createdAt).toLocaleDateString()} · Status: {item.generationStatus}
                              </p>
                            </div>

                            <div className="flex flex-wrap gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setInspectingAiDesign(item)}
                                className="px-3 py-1.5 rounded-lg bg-white border border-[#12372A]/15 text-xs font-semibold text-[#12372A] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                Compare
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    let href = item.generatedImage;
                                    let revoke = false;
                                    if (href.startsWith('/api/')) {
                                      const res = await fetch(href, {
                                        headers: token ? { Authorization: `Bearer ${token}` } : {},
                                      });
                                      if (!res.ok) throw new Error('Download failed');
                                      href = URL.createObjectURL(await res.blob());
                                      revoke = true;
                                    }
                                    const a = document.createElement('a');
                                    a.href = href;
                                    a.download = `roomify-ai-${item.id}.png`;
                                    document.body.appendChild(a);
                                    a.click();
                                    a.remove();
                                    if (revoke) URL.revokeObjectURL(href);
                                  } catch {
                                    showToast('Could not download AI image.', 'error');
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg bg-white border border-[#12372A]/15 text-xs font-semibold text-[#12372A] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                Download
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPendingAiHandoff({
                                    aiDesignId: item.id,
                                    originalPhotoUrl: item.originalImage,
                                    redesignedPhotoUrl: item.generatedImage,
                                    roomCategory: item.roomCategory,
                                    interiorStyle: item.interiorStyle,
                                    budgetPKR: item.budget,
                                    roomDimensions:
                                      item.roomLength && item.roomWidth
                                        ? `${item.roomLength} × ${item.roomWidth} ${item.measurementUnit}`
                                        : '12 × 14 ft',
                                    additionalRequirements: item.customRequirements,
                                    costBreakdown: item.costBreakdown,
                                  });
                                  navigate({ page: 'booking' });
                                }}
                                className="px-3 py-1.5 rounded-lg bg-[#C6A66B] text-[#12372A] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                Hire Designer
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await apiFetch(`/api/ai/redesign/${item.id}`, { method: 'DELETE' });
                                  await refreshWorkspace();
                                  showToast('Saved AI design deleted.', 'info');
                                }}
                                aria-label={`Delete AI design ${item.id}`}
                                className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer ml-auto"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {workspace.aiHistory.length > 0 && (
                    <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6 space-y-3">
                      <h2 className="font-display text-xl font-bold text-[#12372A]">
                        Catalog Advisor History
                      </h2>
                      {workspace.aiHistory.map((a) => (
                        <div
                          key={a.id}
                          className="p-4 rounded-xl bg-[#FBF7EF] border border-[#12372A]/10 text-xs"
                        >
                          <p className="font-semibold text-[#12372A]">
                            {a.roomCategory} · {a.preferredStyle} · {formatPKR(a.budgetPKR)}
                          </p>
                          <p className="mt-1 text-[#222222]/80">{a.summary}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Messaging */}
              {tab === 'messages' && (
                <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6 space-y-4">
                  <h1 className="font-display text-2xl font-bold text-[#12372A]">
                    Project Messages
                  </h1>
                  {workspace.projects.length === 0 ? (
                    <p className="text-xs text-[#222222]/70">
                      Messages open automatically once a quotation is accepted and a project starts.
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-2">
                        {workspace.projects.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setActiveChatProjectId(p.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                              activeChatProjectId === p.id
                                ? 'bg-[#12372A] text-[#FBF7EF]'
                                : 'bg-[#FBF7EF] text-[#12372A]'
                            }`}
                          >
                            {p.designName} ({p.bookingCode})
                          </button>
                        ))}
                      </div>

                      <div className="h-72 overflow-y-auto rounded-xl bg-[#FBF7EF] border border-[#12372A]/10 p-4 space-y-3">
                        {workspace.messages
                          .filter((m) => m.projectId === activeChatProjectId)
                          .map((m) => {
                            const mine = m.senderId === user.id;
                            return (
                              <div
                                key={m.id}
                                className={`max-w-md rounded-xl p-3 text-xs ${
                                  mine
                                    ? 'ml-auto bg-[#12372A] text-[#FBF7EF]'
                                    : 'bg-white border border-[#12372A]/10 text-[#222222]'
                                }`}
                              >
                                <p className="font-semibold opacity-80 mb-1">
                                  {m.senderName} · {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                                <p>{m.text}</p>
                              </div>
                            );
                          })}
                      </div>

                      <form onSubmit={handleSendChat} className="flex gap-2">
                        <label htmlFor="chat-msg" className="sr-only">
                          Write a message
                        </label>
                        <input
                          id="chat-msg"
                          type="text"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          placeholder="Write a message to your project partner..."
                          className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          Send
                        </button>
                      </form>
                    </>
                  )}
                </div>
              )}

              {/* Customer Reviews */}
              {tab === 'reviews' && user.role === 'customer' && (
                <form
                  onSubmit={handleSubmitReview}
                  className="bg-white rounded-2xl border border-[#12372A]/10 p-6 space-y-4 max-w-xl"
                >
                  <h1 className="font-display text-2xl font-bold text-[#12372A]">
                    Submit Designer Review
                  </h1>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Select Designer</label>
                    <select
                      required
                      value={reviewDesignerId}
                      onChange={(e) => setReviewDesignerId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm bg-white"
                    >
                      <option value="">Choose a designer...</option>
                      {workspace.projects.map((p) => (
                        <option key={p.designerId} value={p.designerId}>
                          {p.designerName} ({p.designName})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Rating</label>
                    <select
                      value={reviewRating}
                      onChange={(e) => setReviewRating(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm bg-white"
                    >
                      <option value="5">5 Stars — Exceptional</option>
                      <option value="4">4 Stars — Very Good</option>
                      <option value="3">3 Stars — Good</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Review</label>
                    <textarea
                      rows={3}
                      required
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share your experience with punctuality, design quality, and budget..."
                      className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold cursor-pointer"
                  >
                    Submit Review
                  </button>
                </form>
              )}

              {/* Account Settings */}
              {tab === 'settings' && user.role !== 'admin' && (
                <form
                  onSubmit={handleProfileSave}
                  className="bg-white rounded-2xl border border-[#12372A]/10 p-6 space-y-4 max-w-xl"
                >
                  <h1 className="font-display text-2xl font-bold text-[#12372A]">
                    Profile & Security Settings
                  </h1>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold mb-1">Full Name</label>
                      <input
                        type="text"
                        value={profName}
                        onChange={(e) => setProfName(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Phone Number</label>
                      <input
                        type="text"
                        value={profPhone}
                        onChange={(e) => setProfPhone(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold mb-1">City</label>
                      <input
                        type="text"
                        value={profCity}
                        onChange={(e) => setProfCity(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Current Password (optional)</label>
                      <input
                        type="password"
                        value={currPass}
                        onChange={(e) => setCurrPass(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">New Password</label>
                      <input
                        type="password"
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold cursor-pointer"
                  >
                    Save Profile
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      {/* Downloadable / Printable Invoice Modal */}
      {invoiceModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-[#12372A]/15">
            <div className="flex items-center justify-between border-b border-[#12372A]/10 pb-3">
              <span className="font-display text-xl font-bold text-[#12372A]">Roomify Invoice</span>
              <span className="text-xs font-mono text-[#436850]">{invoiceModal.invoiceNumber}</span>
            </div>
            <div className="space-y-2 text-xs">
              <p><strong>Customer:</strong> {invoiceModal.customerName}</p>
              <p><strong>Payment Type:</strong> {invoiceModal.paymentType}</p>
              <p><strong>Method:</strong> {invoiceModal.method}</p>
              <p><strong>Reference:</strong> {invoiceModal.transactionRef}</p>
              <p><strong>Status:</strong> {invoiceModal.status}</p>
              <p className="text-base font-bold text-[#12372A] pt-2 tabular-nums">
                Total Paid: {formatPKR(invoiceModal.amountPKR)}
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setInvoiceModal(null)}
                className="flex-1 py-2.5 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Before/After Comparison Modal inside Dashboard */}
      {inspectingAiDesign && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Compare Saved AI Room Design"
        >
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 space-y-4 border border-[#12372A]/15 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#12372A]/10 pb-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#12372A]">
                  {inspectingAiDesign.interiorStyle} {inspectingAiDesign.roomCategory}
                </h2>
                <p className="text-xs text-[#436850] tabular-nums">
                  Budget {formatPKR(inspectingAiDesign.budget)} · Est. {formatPKR(inspectingAiDesign.estimatedCost)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectingAiDesign(null)}
                aria-label="Close comparison modal"
                className="p-1.5 rounded-lg hover:bg-[#FBF7EF] text-[#12372A] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <BeforeAfterSlider
              originalSrc={inspectingAiDesign.originalImage}
              redesignedSrc={inspectingAiDesign.generatedImage}
              title={`${inspectingAiDesign.interiorStyle} ${inspectingAiDesign.roomCategory}`}
            />
          </div>
        </div>
      )}
    </div>
  );
};
