import React, { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Lock,
  LogOut,
  Package,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Shield,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import {
  isVerifiedCloudOwner,
  SiteConfigType,
  useSiteConfig,
} from '../context/SiteConfigContext';
import { auth, googleProvider } from '../firebase';
import { Category, Department, Product } from '../types/store';

interface AdminSession {
  token: string;
  username: string;
}

interface AdminStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminSession: AdminSession | null;
  onAdminSessionChange: (session: AdminSession | null) => void;
  onShowToast: (msg: string) => void;
}

type AdminTab = 'colors' | 'text' | 'media' | 'products';

const COLOR_LABELS: { key: keyof SiteConfigType['colors']; label: string }[] = [
  { key: 'pageBackground', label: 'Page Background' },
  { key: 'surfaceWarm', label: 'Warm Surface' },
  { key: 'surfaceSoft', label: 'Soft Panel Fill' },
  { key: 'surfaceCard', label: 'Product Card Surface' },
  { key: 'primaryAccent', label: 'Primary Accent (Buttons)' },
  { key: 'primaryDark', label: 'Dark Accent (Hover)' },
  { key: 'inkPrimary', label: 'Primary Ink Text' },
  { key: 'inkMuted', label: 'Muted Ink Text' },
  { key: 'borderColor', label: 'Border Color' },
  { key: 'logoAccent', label: 'Logo Accent Notch' },
  { key: 'footerBackground', label: 'Footer Background' },
  { key: 'buttonText', label: 'Button Text' },
];

function createEmptyProduct(): Product {
  const uid = `har-custom-${Date.now().toString().slice(-6)}`;
  return {
    id: uid,
    title: 'New Atelier Piece',
    department: 'Men',
    category: 'Jackets',
    price: 340,
    colorName: 'Espresso Brown',
    colorHex: '#3D2B22',
    colorOptions: ['#3D2B22', '#7E5A3E', '#1D2942'],
    colorVariants: [
      {
        name: 'Espresso Brown',
        hex: '#3D2B22',
        src: '/src/assets/images/har_item_jacket_brown_1797063568718.jpg',
        filter: '',
      },
      {
        name: 'Warm Camel',
        hex: '#7E5A3E',
        src: '/src/assets/images/har_item_bomber_tan_1797064243855.jpg',
        filter: '',
      },
      {
        name: 'Midnight Navy',
        hex: '#1D2942',
        src: '/src/assets/images/har_item_jacket_navy_1797063571478.jpg',
        filter: '',
      },
    ],
    material: '100% Virgin Wool',
    fitNotes: 'Tailored true-to-size cut.',
    careInstructions: 'Dry clean only.',
    description: 'Architectural garment finished with horn hardware and clean seams.',
    sizes: ['S', 'M', 'L', 'XL'],
    isBestSeller: false,
    primaryView: {
      src: '/src/assets/images/har_item_jacket_brown_1797063568718.jpg',
      mode: 'contain',
    },
    hoverView: {
      src: '/src/assets/images/har_item_jacket_brown_1797063568718.jpg',
      mode: 'zoom',
      scale: 1.38,
      origin: '50% 35%',
    },
  };
}

export const AdminStudioModal: React.FC<AdminStudioModalProps> = ({
  isOpen,
  onClose,
  adminSession,
  onAdminSessionChange,
  onShowToast,
}) => {
  const {
    siteConfig,
    products,
    hasServerOverrides,
    cloudSynced,
    saveOverrides,
    syncCurrentToCloud,
    resetOverrides,
  } = useSiteConfig();

  const [statusMode, setStatusMode] = useState<'loading' | 'setup_required' | 'env' | 'claimed'>(
    'loading'
  );
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('colors');
  const [draftConfig, setDraftConfig] = useState<SiteConfigType>(siteConfig);
  const [draftProducts, setDraftProducts] = useState<Product[]>(products);
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || '');
  const [saving, setSaving] = useState(false);
  const [cloudConnecting, setCloudConnecting] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraftConfig(JSON.parse(JSON.stringify(siteConfig)) as SiteConfigType);
    setDraftProducts(JSON.parse(JSON.stringify(products)) as Product[]);
    setSelectedProductId((curr) =>
      products.some((p) => p.id === curr) ? curr : products[0]?.id || ''
    );
    setAuthError(null);
    setEditorError(null);
    setSaveSuccess(false);
    setCloudReady(isVerifiedCloudOwner());

    const checkStatusAndSession = async () => {
      try {
        const res = await fetch('/api/admin/status');
        const data = (await res.json()) as { mode?: 'setup_required' | 'env' | 'claimed' };
        setStatusMode(data.mode || 'claimed');
      } catch {
        setStatusMode('claimed');
      }

      if (adminSession?.token) {
        try {
          const verifyRes = await fetch('/api/admin/verify', {
            headers: { Authorization: `Bearer ${adminSession.token}` },
          });
          if (!verifyRes.ok) {
            onAdminSessionChange(null);
          }
        } catch {
          onAdminSessionChange(null);
        }
      }
    };

    checkStatusAndSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: usernameInput.trim(),
          password: passwordInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'Unable to set up admin credentials.');
        if (res.status === 409) setStatusMode('claimed');
        return;
      }
      onAdminSessionChange({ token: data.token, username: data.username });
      setPasswordInput('');
      setConfirmPasswordInput('');
      setStatusMode('claimed');
      onShowToast('Admin access created and unlocked');
    } catch {
      setAuthError('Network error while setting up admin credentials.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: usernameInput.trim(),
          password: passwordInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.mode === 'setup_required') {
          setStatusMode('setup_required');
        }
        setAuthError(data?.error || 'Invalid credentials.');
        return;
      }
      onAdminSessionChange({ token: data.token, username: data.username });
      setPasswordInput('');
      onShowToast('Signed in to Admin Studio');
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSaveAll = async () => {
    if (!adminSession?.token) return;
    setSaving(true);
    setEditorError(null);
    setSaveSuccess(false);
    try {
      const { cloudSaved } = await saveOverrides(adminSession.token, draftConfig, draftProducts);
      setSaveSuccess(true);
      onShowToast(
        cloudSaved
          ? 'Published live to Dev & Shared App URL'
          : 'Saved locally — connect Google inside Admin Studio to sync Shared URL'
      );
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save storefront changes.';
      if (msg.toLowerCase().includes('session') || msg.toLowerCase().includes('authorization')) {
        onAdminSessionChange(null);
      }
      setEditorError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleConnectGoogleCloudSync = async () => {
    setCloudConnecting(true);
    setEditorError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      const verified = isVerifiedCloudOwner();
      setCloudReady(verified);
      if (!verified) {
        setEditorError(
          'Signed in, but only the verified store owner Google account can push updates to the Shared App URL.'
        );
        return;
      }
      if (adminSession?.token) {
        await saveOverrides(adminSession.token, draftConfig, draftProducts);
      } else {
        await syncCurrentToCloud(draftConfig, draftProducts);
      }
      onShowToast('Synced live to Shared App URL!');
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Google sign-in could not complete.');
    } finally {
      setCloudConnecting(false);
    }
  };

  const handleResetAll = async () => {
    if (!adminSession?.token) return;
    setSaving(true);
    setEditorError(null);
    try {
      await resetOverrides(adminSession.token);
      onShowToast('Restored default siteConfig.ts settings');
      onClose();
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Failed to reset defaults.');
    } finally {
      setSaving(false);
    }
  };

  const selectedProduct = draftProducts.find((p) => p.id === selectedProductId) || draftProducts[0];

  const updateSelectedProduct = (updater: (curr: Product) => Product) => {
    if (!selectedProduct) return;
    setDraftProducts((prev) => prev.map((p) => (p.id === selectedProduct.id ? updater(p) : p)));
  };

  const handleAddProduct = () => {
    const created = createEmptyProduct();
    setDraftProducts((prev) => [created, ...prev]);
    setSelectedProductId(created.id);
    setActiveTab('products');
  };

  const handleDeleteSelectedProduct = () => {
    if (!selectedProduct || draftProducts.length <= 1) return;
    const remaining = draftProducts.filter((p) => p.id !== selectedProduct.id);
    setDraftProducts(remaining);
    setSelectedProductId(remaining[0]?.id || '');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#23170F]/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl bg-white border border-[var(--har-border)] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
            role="dialog"
            aria-modal="true"
            aria-label="Admin Access Studio"
          >
            {/* Header Bar */}
            <div className="bg-[var(--har-accent-dark)] text-[var(--har-button-text)] px-6 py-4 flex items-center justify-between gap-4 border-b border-[var(--har-accent)]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[var(--har-accent)] border border-[var(--har-logo-accent)] flex items-center justify-center shrink-0">
                  <Shield size={18} />
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[var(--har-logo-accent)] block">
                    {siteConfig.brand.name} Control
                  </span>
                  <h2 className="font-display text-xl font-bold leading-tight">
                    Admin Access Studio
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {adminSession && (
                  <button
                    type="button"
                    onClick={() => {
                      onAdminSessionChange(null);
                      onShowToast('Signed out of Admin Studio');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/25 transition-colors cursor-pointer"
                  >
                    <LogOut size={13} /> Sign Out ({adminSession.username})
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Admin Studio"
                  className="p-2 text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Body */}
            {!adminSession ? (
              <div className="p-6 sm:p-10 bg-[var(--har-surface)] flex justify-center">
                <div className="w-full max-w-md bg-white border border-[var(--har-border)] p-6 sm:p-8 space-y-5">
                  <div className="flex items-center gap-3 pb-3 border-b border-[var(--har-border)]">
                    <Lock size={18} className="text-[var(--har-accent)] shrink-0" />
                    <div>
                      <h3 className="font-display text-2xl font-bold text-[var(--har-ink)]">
                        {statusMode === 'setup_required'
                          ? 'Set Up Admin Access'
                          : 'Admin Sign In'}
                      </h3>
                      <p className="text-xs text-[var(--har-muted)]">
                        {statusMode === 'setup_required'
                          ? 'Create your admin username and password once to lock and protect the storefront editor.'
                          : 'Enter your admin username and password to edit site colors, text, banners, and products.'}
                      </p>
                    </div>
                  </div>

                  {statusMode === 'loading' ? (
                    <p className="text-xs text-[var(--har-muted)] py-6 text-center">
                      Checking admin status...
                    </p>
                  ) : statusMode === 'setup_required' ? (
                    <form onSubmit={handleSetupSubmit} className="space-y-4">
                      <div>
                        <label
                          htmlFor="admin-setup-user"
                          className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1"
                        >
                          Admin Username
                        </label>
                        <input
                          id="admin-setup-user"
                          type="text"
                          required
                          minLength={2}
                          maxLength={64}
                          value={usernameInput}
                          onChange={(e) => setUsernameInput(e.target.value)}
                          placeholder="Choose admin username"
                          className="w-full px-3.5 py-2.5 text-sm bg-[var(--har-surface)] border border-[var(--har-border)] focus:border-[var(--har-accent)] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-setup-pass"
                          className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1"
                        >
                          Admin Password
                        </label>
                        <div className="relative">
                          <input
                            id="admin-setup-pass"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            maxLength={128}
                            value={passwordInput}
                            onChange={(e) => setPasswordInput(e.target.value)}
                            placeholder="Minimum 6 characters"
                            className="w-full px-3.5 py-2.5 pr-10 text-sm bg-[var(--har-surface)] border border-[var(--har-border)] focus:border-[var(--har-accent)] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((p) => !p)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--har-muted)] cursor-pointer"
                          >
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="admin-setup-confirm"
                          className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1"
                        >
                          Confirm Password
                        </label>
                        <input
                          id="admin-setup-confirm"
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          maxLength={128}
                          value={confirmPasswordInput}
                          onChange={(e) => setConfirmPasswordInput(e.target.value)}
                          placeholder="Repeat admin password"
                          className="w-full px-3.5 py-2.5 text-sm bg-[var(--har-surface)] border border-[var(--har-border)] focus:border-[var(--har-accent)] focus:outline-none"
                        />
                      </div>

                      {authError && (
                        <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">
                          {authError}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={authSubmitting}
                        className="w-full py-3 text-sm font-semibold bg-[var(--har-accent)] text-[var(--har-button-text)] hover:bg-[var(--har-accent-dark)] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        {authSubmitting ? 'Saving...' : 'Claim Admin Access'}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                      <div>
                        <label
                          htmlFor="admin-login-user"
                          className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1"
                        >
                          Username
                        </label>
                        <input
                          id="admin-login-user"
                          type="text"
                          required
                          maxLength={64}
                          value={usernameInput}
                          onChange={(e) => setUsernameInput(e.target.value)}
                          placeholder="Enter username"
                          className="w-full px-3.5 py-2.5 text-sm bg-[var(--har-surface)] border border-[var(--har-border)] focus:border-[var(--har-accent)] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-login-pass"
                          className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1"
                        >
                          Password
                        </label>
                        <div className="relative">
                          <input
                            id="admin-login-pass"
                            type={showPassword ? 'text' : 'password'}
                            required
                            maxLength={128}
                            value={passwordInput}
                            onChange={(e) => setPasswordInput(e.target.value)}
                            placeholder="Enter password"
                            className="w-full px-3.5 py-2.5 pr-10 text-sm bg-[var(--har-surface)] border border-[var(--har-border)] focus:border-[var(--har-accent)] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((p) => !p)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--har-muted)] cursor-pointer"
                          >
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>

                      {authError && (
                        <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">
                          {authError}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={authSubmitting}
                        className="w-full py-3 text-sm font-semibold bg-[var(--har-accent)] text-[var(--har-button-text)] hover:bg-[var(--har-accent-dark)] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        {authSubmitting ? 'Verifying...' : 'Unlock Admin Studio'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Navigation Tabs */}
                <div className="bg-[var(--har-surface)] border-b border-[var(--har-border)] px-6 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1 overflow-x-auto">
                    {(
                      [
                        { id: 'colors', label: 'Colors & Theme', icon: Palette },
                        { id: 'text', label: 'Text & Labels', icon: Type },
                        { id: 'media', label: 'Video & Banners', icon: ImageIcon },
                        { id: 'products', label: `Products (${draftProducts.length})`, icon: Package },
                      ] as const
                    ).map((tab) => {
                      const Icon = tab.icon;
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={`inline-flex items-center gap-2 px-4 py-3.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'border-[var(--har-accent)] text-[var(--har-ink)] bg-white'
                              : 'border-transparent text-[var(--har-muted)] hover:text-[var(--har-ink)]'
                          }`}
                        >
                          <Icon size={14} />
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 py-2">
                    {hasServerOverrides && (
                      <button
                        type="button"
                        onClick={handleResetAll}
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[var(--har-border)] bg-white text-[var(--har-muted)] hover:text-[var(--har-ink)] hover:border-[var(--har-accent)] transition-colors cursor-pointer"
                      >
                        <RotateCcw size={13} /> Reset Defaults
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveAll}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[var(--har-accent)] text-[var(--har-button-text)] hover:bg-[var(--har-accent-dark)] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {saveSuccess ? <Check size={14} /> : <Save size={14} />}
                      {saving ? 'Publishing...' : saveSuccess ? 'Saved Live' : 'Publish Changes'}
                    </button>
                  </div>
                </div>

                {/* Cloud Sync Status Banner for Shared App URL */}
                <div className="bg-white border-b border-[var(--har-border)] px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-[var(--har-ink)]">
                    <Cloud
                      size={15}
                      className={cloudReady ? 'text-emerald-700 shrink-0' : 'text-[var(--har-accent)] shrink-0'}
                    />
                    {cloudReady ? (
                      <span>
                        <strong>Live Cloud Sync Active:</strong> Changes pushed with{' '}
                        <em>Publish Changes</em> automatically update both Development and Shared App URLs
                        {cloudSynced ? ' (synced).' : '.'}
                      </span>
                    ) : (
                      <span>
                        <strong>Sync to Shared URL:</strong> Connect your store owner Google account so edits update{' '}
                        <span className="font-mono text-[11px]">ais-pre-...run.app</span> automatically.
                      </span>
                    )}
                  </div>

                  {!cloudReady && (
                    <button
                      type="button"
                      onClick={handleConnectGoogleCloudSync}
                      disabled={cloudConnecting}
                      className="px-3 py-1.5 text-xs font-semibold bg-[var(--har-surface)] border border-[var(--har-accent)] text-[var(--har-accent)] hover:bg-[var(--har-accent)] hover:text-white transition-colors cursor-pointer shrink-0"
                    >
                      {cloudConnecting ? 'Connecting...' : 'Connect Google & Sync Now'}
                    </button>
                  )}
                </div>

                {editorError && (
                  <div className="bg-red-50 border-b border-red-200 px-6 py-2.5 text-xs text-red-700">
                    {editorError}
                  </div>
                )}

                {/* Scrollable Editor Panels */}
                <div className="flex-1 overflow-y-auto p-6 bg-[var(--har-surface)]">
                  {activeTab === 'colors' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {COLOR_LABELS.map(({ key, label }) => (
                        <div
                          key={key}
                          className="bg-white border border-[var(--har-border)] p-4 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <label
                              htmlFor={`color-${key}`}
                              className="block text-xs font-semibold text-[var(--har-ink)] truncate"
                            >
                              {label}
                            </label>
                            <input
                              type="text"
                              value={draftConfig.colors[key]}
                              onChange={(e) =>
                                setDraftConfig((prev) => ({
                                  ...prev,
                                  colors: { ...prev.colors, [key]: e.target.value },
                                }))
                              }
                              className="mt-1 w-24 px-2 py-1 text-xs font-mono bg-[var(--har-surface)] border border-[var(--har-border)]"
                            />
                          </div>
                          <input
                            id={`color-${key}`}
                            type="color"
                            value={draftConfig.colors[key]}
                            onChange={(e) =>
                              setDraftConfig((prev) => ({
                                ...prev,
                                colors: { ...prev.colors, [key]: e.target.value },
                              }))
                            }
                            className="w-11 h-11 p-0.5 bg-white border border-[var(--har-border)] cursor-pointer shrink-0"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'text' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Brand & Hero */}
                      <div className="bg-white border border-[var(--har-border)] p-5 space-y-4">
                        <h3 className="font-display text-lg font-bold text-[var(--har-ink)] border-b border-[var(--har-border)] pb-2">
                          Brand &amp; Hero Text
                        </h3>
                        {(
                          [
                            ['Brand Name', 'name'],
                            ['Collection Subtitle', 'collectionSubtitle'],
                            ['Browser Tab Title', 'seoTitle'],
                            ['Copyright Label', 'copyrightText'],
                          ] as const
                        ).map(([label, field]) => (
                          <div key={field}>
                            <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                              {label}
                            </label>
                            <input
                              type="text"
                              value={draftConfig.brand[field]}
                              onChange={(e) =>
                                setDraftConfig((prev) => ({
                                  ...prev,
                                  brand: { ...prev.brand, [field]: e.target.value },
                                }))
                              }
                              className="w-full px-3 py-2 text-sm bg-[var(--har-surface)] border border-[var(--har-border)]"
                            />
                          </div>
                        ))}

                        <div className="grid grid-cols-2 gap-3 pt-2">
                          <div>
                            <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                              Hero Button 1
                            </label>
                            <input
                              type="text"
                              value={draftConfig.text.hero.shopWomenButton}
                              onChange={(e) =>
                                setDraftConfig((prev) => ({
                                  ...prev,
                                  text: {
                                    ...prev.text,
                                    hero: { ...prev.text.hero, shopWomenButton: e.target.value },
                                  },
                                }))
                              }
                              className="w-full px-3 py-2 text-sm bg-[var(--har-surface)] border border-[var(--har-border)]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                              Hero Button 2
                            </label>
                            <input
                              type="text"
                              value={draftConfig.text.hero.shopMenButton}
                              onChange={(e) =>
                                setDraftConfig((prev) => ({
                                  ...prev,
                                  text: {
                                    ...prev.text,
                                    hero: { ...prev.text.hero, shopMenButton: e.target.value },
                                  },
                                }))
                              }
                              className="w-full px-3 py-2 text-sm bg-[var(--har-surface)] border border-[var(--har-border)]"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Navigation & Bag */}
                      <div className="bg-white border border-[var(--har-border)] p-5 space-y-4">
                        <h3 className="font-display text-lg font-bold text-[var(--har-ink)] border-b border-[var(--har-border)] pb-2">
                          Navigation, Home &amp; Bag
                        </h3>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {(
                            ['home', 'jackets', 'shirts', 'pants', 'boots', 'profile', 'bag'] as const
                          ).map((key) => (
                            <div key={key}>
                              <label className="block text-[11px] font-semibold uppercase text-[var(--har-muted)] mb-1">
                                Nav: {key}
                              </label>
                              <input
                                type="text"
                                value={draftConfig.text.nav[key]}
                                onChange={(e) =>
                                  setDraftConfig((prev) => ({
                                    ...prev,
                                    text: {
                                      ...prev.text,
                                      nav: { ...prev.text.nav, [key]: e.target.value },
                                    },
                                  }))
                                }
                                className="w-full px-2.5 py-1.5 text-xs bg-[var(--har-surface)] border border-[var(--har-border)]"
                              />
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2">
                          <div>
                            <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                              Best Products Heading
                            </label>
                            <input
                              type="text"
                              value={draftConfig.text.home.bestProductsHeading}
                              onChange={(e) =>
                                setDraftConfig((prev) => ({
                                  ...prev,
                                  text: {
                                    ...prev.text,
                                    home: {
                                      ...prev.text.home,
                                      bestProductsHeading: e.target.value,
                                    },
                                  },
                                }))
                              }
                              className="w-full px-3 py-2 text-sm bg-[var(--har-surface)] border border-[var(--har-border)]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                              Banner CTA Label
                            </label>
                            <input
                              type="text"
                              value={draftConfig.text.home.categoryCtaLabel}
                              onChange={(e) =>
                                setDraftConfig((prev) => ({
                                  ...prev,
                                  text: {
                                    ...prev.text,
                                    home: {
                                      ...prev.text.home,
                                      categoryCtaLabel: e.target.value,
                                    },
                                  },
                                }))
                              }
                              className="w-full px-3 py-2 text-sm bg-[var(--har-surface)] border border-[var(--har-border)]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                              Free Shipping Over ($)
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={draftConfig.text.bag.freeShippingThreshold}
                              onChange={(e) =>
                                setDraftConfig((prev) => ({
                                  ...prev,
                                  text: {
                                    ...prev.text,
                                    bag: {
                                      ...prev.text.bag,
                                      freeShippingThreshold: Number(e.target.value) || 0,
                                    },
                                  },
                                }))
                              }
                              className="w-full px-3 py-2 text-sm bg-[var(--har-surface)] border border-[var(--har-border)]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                              Standard Shipping ($)
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={draftConfig.text.bag.standardShippingFee}
                              onChange={(e) =>
                                setDraftConfig((prev) => ({
                                  ...prev,
                                  text: {
                                    ...prev.text,
                                    bag: {
                                      ...prev.text.bag,
                                      standardShippingFee: Number(e.target.value) || 0,
                                    },
                                  },
                                }))
                              }
                              className="w-full px-3 py-2 text-sm bg-[var(--har-surface)] border border-[var(--har-border)]"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'media' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-white border border-[var(--har-border)] p-5 space-y-4">
                        <h3 className="font-display text-lg font-bold text-[var(--har-ink)] border-b border-[var(--har-border)] pb-2">
                          Homepage Video &amp; Profile Banner
                        </h3>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                            Homepage Video URL (.mp4)
                          </label>
                          <input
                            type="text"
                            value={draftConfig.media.heroVideo}
                            onChange={(e) =>
                              setDraftConfig((prev) => ({
                                ...prev,
                                media: { ...prev.media, heroVideo: e.target.value },
                              }))
                            }
                            className="w-full px-3 py-2 text-xs font-mono bg-[var(--har-surface)] border border-[var(--har-border)]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                            Video Poster Image URL
                          </label>
                          <input
                            type="text"
                            value={draftConfig.media.heroPoster}
                            onChange={(e) =>
                              setDraftConfig((prev) => ({
                                ...prev,
                                media: { ...prev.media, heroPoster: e.target.value },
                              }))
                            }
                            className="w-full px-3 py-2 text-xs font-mono bg-[var(--har-surface)] border border-[var(--har-border)]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                            Profile Auth Banner Image URL
                          </label>
                          <input
                            type="text"
                            value={draftConfig.media.profileAuthBanner}
                            onChange={(e) =>
                              setDraftConfig((prev) => ({
                                ...prev,
                                media: { ...prev.media, profileAuthBanner: e.target.value },
                              }))
                            }
                            className="w-full px-3 py-2 text-xs font-mono bg-[var(--har-surface)] border border-[var(--har-border)]"
                          />
                        </div>

                        {(['Women', 'Men'] as Department[]).map((dept) => (
                          <div key={dept}>
                            <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                              Shop {dept === 'Women' ? 'Woman' : 'Man'} Banner URL
                            </label>
                            <input
                              type="text"
                              value={draftConfig.media.departmentBanners[dept]}
                              onChange={(e) =>
                                setDraftConfig((prev) => ({
                                  ...prev,
                                  media: {
                                    ...prev.media,
                                    departmentBanners: {
                                      ...prev.media.departmentBanners,
                                      [dept]: e.target.value,
                                    },
                                  },
                                }))
                              }
                              className="w-full px-3 py-2 text-xs font-mono bg-[var(--har-surface)] border border-[var(--har-border)]"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="bg-white border border-[var(--har-border)] p-5 space-y-4">
                        <h3 className="font-display text-lg font-bold text-[var(--har-ink)] border-b border-[var(--har-border)] pb-2">
                          Category Section Banners
                        </h3>
                        {(['Jackets', 'Shirts', 'Pants', 'Boots'] as Category[]).map((cat) => (
                          <div key={cat} className="flex items-center gap-3">
                            <img
                              src={draftConfig.media.categoryBanners[cat]}
                              alt={cat}
                              className="w-20 h-12 object-cover border border-[var(--har-border)] shrink-0 bg-[var(--har-surface)]"
                            />
                            <div className="flex-1 min-w-0">
                              <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                                {cat} Banner URL
                              </label>
                              <input
                                type="text"
                                value={draftConfig.media.categoryBanners[cat]}
                                onChange={(e) =>
                                  setDraftConfig((prev) => ({
                                    ...prev,
                                    media: {
                                      ...prev.media,
                                      categoryBanners: {
                                        ...prev.media.categoryBanners,
                                        [cat]: e.target.value,
                                      },
                                    },
                                  }))
                                }
                                className="w-full px-3 py-1.5 text-xs font-mono bg-[var(--har-surface)] border border-[var(--har-border)]"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === 'products' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      {/* Left Product Selector List */}
                      <div className="lg:col-span-4 bg-white border border-[var(--har-border)] flex flex-col max-h-[540px]">
                        <div className="p-3 border-b border-[var(--har-border)] flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--har-ink)] uppercase tracking-wider">
                            Catalog ({draftProducts.length})
                          </span>
                          <button
                            type="button"
                            onClick={handleAddProduct}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[var(--har-accent)] text-[var(--har-button-text)] hover:bg-[var(--har-accent-dark)] cursor-pointer"
                          >
                            <Plus size={13} /> Add New
                          </button>
                        </div>

                        <div className="overflow-y-auto divide-y divide-[var(--har-soft)]">
                          {draftProducts.map((item) => {
                            const active = selectedProduct?.id === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setSelectedProductId(item.id)}
                                className={`w-full p-3 text-left flex items-center gap-3 transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[var(--har-soft)] border-l-4 border-[var(--har-accent)]'
                                    : 'hover:bg-[var(--har-surface)]'
                                }`}
                              >
                                <img
                                  src={item.primaryView.src}
                                  alt={item.title}
                                  className="w-10 h-12 object-contain bg-white border border-[var(--har-border)] p-0.5 shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold text-[var(--har-ink)] truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-[11px] text-[var(--har-muted)]">
                                    {item.category} · {item.department === 'Men' ? 'Man' : 'Woman'} · $
                                    {item.price}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right Selected Product Editor */}
                      {selectedProduct && (
                        <div className="lg:col-span-8 bg-white border border-[var(--har-border)] p-5 space-y-4">
                          <div className="flex items-center justify-between pb-3 border-b border-[var(--har-border)]">
                            <div>
                              <span className="font-mono text-[11px] text-[var(--har-muted)] block">
                                ID: {selectedProduct.id}
                              </span>
                              <h3 className="font-display text-xl font-bold text-[var(--har-ink)]">
                                {selectedProduct.title}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={handleDeleteSelectedProduct}
                              disabled={draftProducts.length <= 1}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 disabled:opacity-40 cursor-pointer"
                            >
                              <Trash2 size={13} /> Delete
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                                Product Title
                              </label>
                              <input
                                type="text"
                                value={selectedProduct.title}
                                onChange={(e) =>
                                  updateSelectedProduct((p) => ({ ...p, title: e.target.value }))
                                }
                                className="w-full px-3 py-2 text-sm bg-[var(--har-surface)] border border-[var(--har-border)]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                                Price (USD)
                              </label>
                              <input
                                type="number"
                                min={1}
                                value={selectedProduct.price}
                                onChange={(e) =>
                                  updateSelectedProduct((p) => ({
                                    ...p,
                                    price: Math.max(1, Number(e.target.value) || 0),
                                  }))
                                }
                                className="w-full px-3 py-2 text-sm bg-[var(--har-surface)] border border-[var(--har-border)]"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                                Department
                              </label>
                              <select
                                value={selectedProduct.department}
                                onChange={(e) =>
                                  updateSelectedProduct((p) => ({
                                    ...p,
                                    department: e.target.value as Department,
                                  }))
                                }
                                className="w-full px-3 py-2 text-sm bg-[var(--har-surface)] border border-[var(--har-border)]"
                              >
                                <option value="Men">Man</option>
                                <option value="Women">Woman</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                                Category
                              </label>
                              <select
                                value={selectedProduct.category}
                                onChange={(e) =>
                                  updateSelectedProduct((p) => ({
                                    ...p,
                                    category: e.target.value as Category,
                                  }))
                                }
                                className="w-full px-3 py-2 text-sm bg-[var(--har-surface)] border border-[var(--har-border)]"
                              >
                                <option value="Jackets">Jackets</option>
                                <option value="Shirts">Shirts</option>
                                <option value="Pants">Pants</option>
                                <option value="Boots">Boots</option>
                              </select>
                            </div>
                            <div className="flex items-end pb-1">
                              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--har-ink)] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(selectedProduct.isBestSeller)}
                                  onChange={(e) =>
                                    updateSelectedProduct((p) => ({
                                      ...p,
                                      isBestSeller: e.target.checked,
                                    }))
                                  }
                                  className="accent-[var(--har-accent)]"
                                />
                                Best Products Grid
                              </label>
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                              Description
                            </label>
                            <textarea
                              rows={2}
                              value={selectedProduct.description}
                              onChange={(e) =>
                                updateSelectedProduct((p) => ({
                                  ...p,
                                  description: e.target.value,
                                }))
                              }
                              className="w-full px-3 py-2 text-xs bg-[var(--har-surface)] border border-[var(--har-border)]"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                                Material
                              </label>
                              <input
                                type="text"
                                value={selectedProduct.material}
                                onChange={(e) =>
                                  updateSelectedProduct((p) => ({ ...p, material: e.target.value }))
                                }
                                className="w-full px-3 py-2 text-xs bg-[var(--har-surface)] border border-[var(--har-border)]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                                Sizes (comma separated)
                              </label>
                              <input
                                type="text"
                                value={selectedProduct.sizes.join(', ')}
                                onChange={(e) =>
                                  updateSelectedProduct((p) => ({
                                    ...p,
                                    sizes: e.target.value
                                      .split(',')
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  }))
                                }
                                className="w-full px-3 py-2 text-xs bg-[var(--har-surface)] border border-[var(--har-border)]"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                                Primary Studio Image URL
                              </label>
                              <input
                                type="text"
                                value={selectedProduct.primaryView.src}
                                onChange={(e) =>
                                  updateSelectedProduct((p) => ({
                                    ...p,
                                    primaryView: { ...p.primaryView, src: e.target.value },
                                  }))
                                }
                                className="w-full px-3 py-2 text-xs font-mono bg-[var(--har-surface)] border border-[var(--har-border)]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1">
                                Detail / Hover Image URL
                              </label>
                              <input
                                type="text"
                                value={selectedProduct.hoverView.src}
                                onChange={(e) =>
                                  updateSelectedProduct((p) => ({
                                    ...p,
                                    hoverView: { ...p.hoverView, src: e.target.value },
                                  }))
                                }
                                className="w-full px-3 py-2 text-xs font-mono bg-[var(--har-surface)] border border-[var(--har-border)]"
                              />
                            </div>
                          </div>

                          {/* Color Variants */}
                          <div className="pt-2 border-t border-[var(--har-border)] space-y-2.5">
                            <span className="block text-xs font-semibold text-[var(--har-ink)]">
                              Color Options (3 Swatches)
                            </span>
                            {selectedProduct.colorVariants.map((variant, vIdx) => (
                              <div
                                key={`${selectedProduct.id}-v-${vIdx}`}
                                className="grid grid-cols-12 gap-2 items-center bg-[var(--har-surface)] p-2 border border-[var(--har-border)]"
                              >
                                <input
                                  type="color"
                                  value={variant.hex}
                                  onChange={(e) =>
                                    updateSelectedProduct((p) => {
                                      const nextVars = p.colorVariants.map((cv, i) =>
                                        i === vIdx ? { ...cv, hex: e.target.value } : cv
                                      );
                                      return {
                                        ...p,
                                        colorHex: nextVars[0]?.hex || p.colorHex,
                                        colorOptions: nextVars.map((nv) => nv.hex),
                                        colorVariants: nextVars,
                                      };
                                    })
                                  }
                                  className="col-span-2 sm:col-span-1 h-8 w-full p-0.5 bg-white border border-[var(--har-border)] cursor-pointer"
                                />
                                <input
                                  type="text"
                                  value={variant.name}
                                  placeholder="Color name"
                                  onChange={(e) =>
                                    updateSelectedProduct((p) => {
                                      const nextVars = p.colorVariants.map((cv, i) =>
                                        i === vIdx ? { ...cv, name: e.target.value } : cv
                                      );
                                      return {
                                        ...p,
                                        colorName: nextVars[0]?.name || p.colorName,
                                        colorVariants: nextVars,
                                      };
                                    })
                                  }
                                  className="col-span-10 sm:col-span-4 px-2 py-1.5 text-xs bg-white border border-[var(--har-border)]"
                                />
                                <input
                                  type="text"
                                  value={variant.src || ''}
                                  placeholder="Color studio image URL"
                                  onChange={(e) =>
                                    updateSelectedProduct((p) => {
                                      const nextVars = p.colorVariants.map((cv, i) =>
                                        i === vIdx ? { ...cv, src: e.target.value } : cv
                                      );
                                      return { ...p, colorVariants: nextVars };
                                    })
                                  }
                                  className="col-span-12 sm:col-span-7 px-2 py-1.5 text-xs font-mono bg-white border border-[var(--har-border)]"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
