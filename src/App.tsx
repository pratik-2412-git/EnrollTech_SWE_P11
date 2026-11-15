import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { AuthScreen } from './components/AuthScreen';
import { DashboardView } from './components/DashboardView';
import { ApplicationFormView } from './components/ApplicationFormView';
import { DocumentUploadView } from './components/DocumentUploadView';
import { FeePaymentView } from './components/FeePaymentView';
import { SubmitReviewView } from './components/SubmitReviewView';
import { MeritListModal } from './components/MeritListModal';
import { DatabaseExplorer } from './components/DatabaseExplorer';
import { DocumentPreviewModal } from './components/DocumentPreviewModal';
import { ReceiptModal } from './components/ReceiptModal';
import { InvoiceModal } from './components/InvoiceModal';
import { AllotmentLetterModal } from './components/AllotmentLetterModal';
import { NotificationsView } from './components/NotificationsView';
import { SettingsView } from './components/SettingsView';
import { AdminPortalView } from './components/AdminPortalView';
import { User, Application, DocumentItem, PaymentRecord, MeritItem, NotificationItem } from './types';
import { Menu, Database, Award, Bell } from 'lucide-react';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [application, setApplication] = useState<Application | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [meritItem, setMeritItem] = useState<MeritItem | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Navigation State with session persistence
  const [currentView, setCurrentView] = useState<string>(() => {
    return localStorage.getItem('iem_current_view') || 'dashboard';
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const handleNavigate = (view: string) => {
    setCurrentView(view);
    localStorage.setItem('iem_current_view', view);
  };

  // Modals
  const [meritModalOpen, setMeritModalOpen] = useState(false);
  const [dbExplorerOpen, setDbExplorerOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [allotmentModalOpen, setAllotmentModalOpen] = useState(false);

  // Initial loading
  const [initialLoading, setInitialLoading] = useState(true);

  // Helper to get auth headers with stored token
  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('iem_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Safe JSON fetch helper
  const safeFetchJson = async <T,>(url: string, options?: RequestInit, fallback?: T): Promise<T> => {
    try {
      const mergedHeaders = {
        ...getAuthHeaders(),
        ...(options?.headers || {}),
      };
      const res = await fetch(url, { ...options, headers: mergedHeaders });
      if (!res.ok) return fallback as T;
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return await res.json();
      }
      return fallback as T;
    } catch (err) {
      console.warn(`Fetch error for ${url}:`, err);
      return fallback as T;
    }
  };

  const fetchAppData = async (appId: string) => {
    try {
      const [appRes, docsRes, paymentsRes, meritRes, notifsRes] = await Promise.all([
        safeFetchJson<Application | null>(`/api/applications/${appId}`, undefined, null),
        safeFetchJson<DocumentItem[]>(`/api/documents/${appId}`, undefined, []),
        safeFetchJson<PaymentRecord[]>(`/api/payments/${appId}`, undefined, []),
        safeFetchJson<MeritItem[]>(`/api/merit-list?search=${appId}`, undefined, []),
        safeFetchJson<NotificationItem[]>('/api/notifications', undefined, []),
      ]);

      if (appRes && appRes.id) setApplication(appRes);
      if (Array.isArray(docsRes)) setDocuments(docsRes);
      if (Array.isArray(paymentsRes)) setPayments(paymentsRes);
      if (Array.isArray(meritRes) && meritRes.length > 0) {
        setMeritItem(meritRes[0]);
      } else {
        setMeritItem(null);
      }
      if (Array.isArray(notifsRes)) setNotifications(notifsRes);
    } catch (err) {
      console.error('Failed to sync application data from DB:', err);
    }
  };

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const storedToken = localStorage.getItem('iem_token');
        const headers: Record<string, string> = {};
        if (storedToken) {
          headers['Authorization'] = `Bearer ${storedToken}`;
        }

        const data = await safeFetchJson<{ user: User | null; application: Application | null; token?: string } | null>(
          '/api/auth/me',
          { headers },
          null
        );

        if (data && data.user) {
          setUser(data.user);
          setApplication(data.application);
          if (data.token) {
            localStorage.setItem('iem_token', data.token);
          }
          if (data.application?.id) {
            await fetchAppData(data.application.id);
          }
        } else {
          setUser(null);
          setApplication(null);
          setDocuments([]);
          setPayments([]);
          setMeritItem(null);
          setNotifications([]);
        }
      } catch (e) {
        console.error('Auth verification error:', e);
      } finally {
        setInitialLoading(false);
      }
    };

    checkAuth();
  }, []);

  const handleLoginSuccess = async (loggedInUser: User, loggedInApp?: Application | null) => {
    setUser(loggedInUser);
    setApplication(loggedInApp || null);
    setDocuments([]);
    setPayments([]);
    setMeritItem(null);
    setNotifications([]);
    handleNavigate('dashboard');
    if (loggedInApp?.id) {
      await fetchAppData(loggedInApp.id);
    }
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem('iem_token');
      localStorage.removeItem('iem_current_view');
      await fetch('/api/auth/logout', { 
        method: 'POST',
        headers: getAuthHeaders(),
      });
    } catch (e) {}
    setUser(null);
    setApplication(null);
    setDocuments([]);
    setPayments([]);
    setMeritItem(null);
    setNotifications([]);
    setCurrentView('dashboard');
  };

  const handleSaveFormProgress = async (updated: Partial<Application>) => {
    if (!application) return;
    try {
      const res = await fetch(`/api/applications/${application.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        const saved = await res.json();
        setApplication(saved);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUploadDocument = async (
    type: string, 
    title: string, 
    fileName: string, 
    fileSize: string, 
    fileUrl?: string,
    fileData?: string,
    mimeType?: string,
    fileSizeBytes?: number
  ) => {
    if (!application) {
      throw new Error('Application profile not active. Please re-login.');
    }
    const res = await fetch('/api/documents', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({
        applicationId: application.id,
        type,
        title,
        fileName,
        fileSize,
        fileUrl,
        fileData,
        mimeType,
        fileSizeBytes,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to upload document.');
    }

    const newDoc = data.document || data;
    setDocuments(prev => [...prev.filter(d => d.type !== type), newDoc]);
  };

  const handleDeleteDocument = async (docId: string) => {
    try {
      const res = await fetch(`/api/documents/${docId}`, { 
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setDocuments(prev => prev.filter(d => d.id !== docId));
      }
    } catch (e) {
      console.error(e);
    }
  };

  // MVP Dummy Payment strictly at ₹0.00
  const handleProcessPayment = async (amount: number, method: string, details?: any) => {
    if (!application) throw new Error('No active application found');
    const res = await fetch('/api/payments', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({
        applicationId: application.id,
        amount: 0.00,
        paymentMethod: method,
        details,
      }),
    });
    if (!res.ok) throw new Error('Payment recording failed');
    const data = await res.json();
    const payment = data.payment || data;
    setPayments(prev => [...prev, payment]);
    await fetchAppData(application.id);
    return payment;
  };

  const handleSubmitApplication = async () => {
    if (!application) return;
    const res = await fetch(`/api/applications/${application.id}/submit`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ applicationId: application.id }),
    });
    if (res.ok) {
      const data = await res.json();
      const updated = data.application || data;
      setApplication(updated);
      await fetchAppData(application.id);
    }
  };

  const handleMarkNotificationRead = async (notifId: string) => {
    try {
      await fetch(`/api/notifications/${notifId}/read`, { 
        method: 'POST',
        headers: getAuthHeaders(),
      });
      setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, read: true } : n));
    } catch (e) {}
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      await fetch('/api/notifications/read-all', { 
        method: 'POST',
        headers: getAuthHeaders(),
      });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (e) {}
  };

  const handleUpdateUser = async (updated: Partial<User>) => {
    setUser(prev => prev ? { ...prev, ...updated } : null);
  };

  if (initialLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#fdfbf5] text-[#1e1c17] font-sans">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-2 border-[#33253c] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-mono text-xs text-[#4a454c] tracking-wider uppercase">Loading Admission Stack...</p>
        </div>
      </div>
    );
  }

  // 1. Not Authenticated: Render Dual-Role Auth Screen
  if (!user) {
    return (
      <>
        <AuthScreen 
          onLoginSuccess={handleLoginSuccess}
          onOpenDatabaseExplorer={() => setDbExplorerOpen(true)}
        />
        <DatabaseExplorer
          isOpen={dbExplorerOpen}
          onClose={() => setDbExplorerOpen(false)}
          onDbModified={() => {}}
        />
      </>
    );
  }

  // 2. Authenticated as Admin: Render Dedicated Admin Portal
  if (user.role === 'admin') {
    return (
      <>
        <AdminPortalView
          user={user}
          onLogout={handleLogout}
          onPreviewDocument={(doc) => setPreviewDoc(doc)}
          onOpenDatabaseExplorer={() => setDbExplorerOpen(true)}
        />
        <DocumentPreviewModal
          document={previewDoc}
          onClose={() => setPreviewDoc(null)}
        />
        <DatabaseExplorer
          isOpen={dbExplorerOpen}
          onClose={() => setDbExplorerOpen(false)}
          onDbModified={() => {}}
        />
      </>
    );
  }

  // 3. Authenticated as Student: Render Student Admission Portal
  const unreadNotifsCount = notifications.filter(n => !n.read).length;
  const paymentRecord = payments.find(p => p.status === 'paid' || p.status === 'success');
  const isPaid = Boolean(paymentRecord);

  return (
    <div className="min-h-screen bg-[#fdfbf5] text-[#1e1c17] flex flex-col md:flex-row font-sans selection:bg-[#e7dcea] selection:text-[#33253c]">
      {/* Left Sidebar */}
      <Sidebar
        currentView={currentView}
        setCurrentView={handleNavigate}
        user={user}
        application={application}
        unreadNotifsCount={unreadNotifsCount}
        onOpenMeritList={() => setMeritModalOpen(true)}
        onOpenDatabaseExplorer={() => setDbExplorerOpen(true)}
        onLogout={handleLogout}
        mobileOpen={mobileSidebarOpen}
        setMobileOpen={setMobileSidebarOpen}
      />

      {/* Main Content Area */}
      <main className="flex-1 md:ml-64 flex flex-col min-h-screen overflow-x-hidden bg-[#fdfbf5]">
        {/* Top App Bar */}
        <header className="sticky top-0 z-30 bg-[#fdfbf5] border-b border-[#ded9cf] px-4 md:px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3 md:gap-4">
            <button
              id="mobile-sidebar-toggle-btn"
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden p-2 text-[#4a454c] hover:text-[#1e1c17] hover:bg-[#f0eee6] rounded-lg border border-[#ded9cf]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex md:hidden items-center gap-2">
              <span className="font-headline font-semibold text-xs text-[#33253c]">IEM KOLKATA</span>
            </div>

            <div className="hidden sm:flex items-center gap-2.5">
              <div className="flex items-center gap-2 px-3 py-1 bg-[#f9f6ed] border border-[#ded9cf] rounded-full text-xs text-[#4a454c] font-medium">
                <div className="w-2 h-2 rounded-full bg-emerald-600"></div>
                <span>Admissions 2026-2027 Cycle</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              id="header-live-db-btn"
              onClick={() => setDbExplorerOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 bg-[#f9f6ed] hover:bg-[#f0eee6] border border-[#ded9cf] rounded-lg text-xs font-medium text-[#4a454c] hover:text-[#1e1c17] cursor-pointer"
              title="Inspect backend Relational Database"
            >
              <Database className="w-3.5 h-3.5 text-[#63603c]" />
              <span className="hidden xs:inline font-mono text-[11px] font-medium">Relational DB</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            </button>

            <button
              id="header-merit-list-btn"
              onClick={() => setMeritModalOpen(true)}
              className="flex items-center gap-2 px-3.5 py-1.5 bg-[#33253c] hover:bg-[#4a3b53] text-white rounded-lg text-xs font-semibold shadow-xs cursor-pointer"
            >
              <Award className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Merit List</span>
            </button>
          </div>
        </header>

        {/* Dynamic Page Views */}
        <div className="flex-1 p-4 md:p-8 lg:p-10">
          {currentView === 'dashboard' && (
            <DashboardView
              user={user}
              application={application}
              documents={documents}
              payments={payments}
              meritItem={meritItem}
              notifications={notifications}
              onNavigate={handleNavigate}
              onOpenReceipt={() => setReceiptModalOpen(true)}
              onOpenInvoice={() => setInvoiceModalOpen(true)}
              onOpenAllotmentLetter={() => setAllotmentModalOpen(true)}
            />
          )}

          {currentView === 'form' && (
            <ApplicationFormView
              application={application}
              onSaveProgress={handleSaveFormProgress}
              onNextStep={() => handleNavigate('documents')}
              onStepClick={(s) => {
                if (s === 1) handleNavigate('form');
                if (s === 2) handleNavigate('documents');
                if (s === 3) handleNavigate('payment');
                if (s === 4) handleNavigate('status');
              }}
            />
          )}

          {currentView === 'documents' && (
            <DocumentUploadView
              documents={documents}
              applicationId={application?.id || 'IEM-2026-001'}
              isPaid={isPaid}
              onUploadDocument={handleUploadDocument}
              onDeleteDocument={handleDeleteDocument}
              onPreviousStep={() => handleNavigate('form')}
              onSaveAndContinue={() => handleNavigate(isPaid ? 'status' : 'payment')}
              onPreviewDoc={(doc) => setPreviewDoc(doc)}
              onStepClick={(s) => {
                if (s === 1) handleNavigate('form');
                if (s === 2) handleNavigate('documents');
                if (s === 3) handleNavigate(isPaid ? 'status' : 'payment');
                if (s === 4) handleNavigate('status');
              }}
            />
          )}

          {currentView === 'payment' && (
            <FeePaymentView
              application={application}
              payments={payments}
              onProcessPayment={handleProcessPayment}
              onPreviousStep={() => handleNavigate('documents')}
              onContinueToSubmit={() => handleNavigate('status')}
              onViewInvoice={() => setInvoiceModalOpen(true)}
              onStepClick={(s) => {
                if (s === 1) handleNavigate('form');
                if (s === 2) handleNavigate('documents');
                if (s === 3) handleNavigate('payment');
                if (s === 4) handleNavigate('status');
              }}
            />
          )}

          {currentView === 'status' && (
            <SubmitReviewView
              application={application}
              documents={documents}
              payments={payments}
              onSubmitApplication={handleSubmitApplication}
              onPreviousStep={() => handleNavigate('payment')}
              onGoToDashboard={() => handleNavigate('dashboard')}
              onOpenReceipt={() => setReceiptModalOpen(true)}
              onStepClick={(s) => {
                if (s === 1) handleNavigate('form');
                if (s === 2) handleNavigate('documents');
                if (s === 3) handleNavigate('payment');
                if (s === 4) handleNavigate('status');
              }}
            />
          )}

          {currentView === 'notifications' && (
            <NotificationsView
              notifications={notifications}
              onMarkAsRead={handleMarkNotificationRead}
              onMarkAllRead={handleMarkAllNotificationsRead}
            />
          )}

          {currentView === 'settings' && (
            <SettingsView
              user={user}
              application={application}
              onUpdateUser={handleUpdateUser}
            />
          )}
        </div>
      </main>

      {/* Modals */}
      <MeritListModal
        isOpen={meritModalOpen}
        onClose={() => setMeritModalOpen(false)}
        user={user}
      />

      <DatabaseExplorer
        isOpen={dbExplorerOpen}
        onClose={() => setDbExplorerOpen(false)}
        onDbModified={() => {
          if (application?.id) fetchAppData(application.id);
        }}
      />

      <DocumentPreviewModal
        document={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />

      <ReceiptModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        application={application}
        user={user}
        payment={paymentRecord}
      />

      <InvoiceModal
        isOpen={invoiceModalOpen}
        onClose={() => setInvoiceModalOpen(false)}
        application={application}
        payment={paymentRecord}
      />

      <AllotmentLetterModal
        isOpen={allotmentModalOpen}
        onClose={() => setAllotmentModalOpen(false)}
        application={application}
        user={user}
        meritItem={meritItem}
      />
    </div>
  );
}

export default App;
