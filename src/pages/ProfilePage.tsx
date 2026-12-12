import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Eye,
  EyeOff,
  Heart,
  LogOut,
  MailCheck,
  MapPin,
  Package,
  RefreshCw,
  Shield,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AdminStudioModal } from '../components/AdminStudioModal';
import { ProductCard } from '../components/ProductCard';
import { useSiteConfig } from '../context/SiteConfigContext';
import { OrderRecord, PageRoute, Product, UserProfile } from '../types/store';

interface ProfilePageProps {
  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  orders: OrderRecord[];
  wishlistIds: string[];
  adminSession: { token: string; username: string } | null;
  onAdminSessionChange: (session: { token: string; username: string } | null) => void;
  onShowToast: (msg: string) => void;
  onSignInEmail: (email: string, password: string) => Promise<void>;
  onSignUpEmail: (payload: {
    displayName: string;
    email: string;
    password: string;
    preferredDepartment: 'All' | 'Men' | 'Women';
  }) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshUser: () => Promise<void>;
  onSignInGoogle: (signupDefaults?: {
    displayName?: string;
    preferredDepartment?: 'All' | 'Men' | 'Women';
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  onCancelOrder: (orderId: string) => Promise<void>;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product, size: string, quantity?: number, selectedColor?: string) => void;
  onSelectProduct: (product: Product, colorIdx?: number) => void;
  onNavigate: (page: PageRoute) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  authReady,
  firebaseUser,
  userProfile,
  orders,
  wishlistIds,
  adminSession,
  onAdminSessionChange,
  onShowToast,
  onSignInEmail,
  onSignUpEmail,
  onResetPassword,
  onResendVerification,
  onRefreshUser,
  onSignInGoogle,
  onSignOut,
  onUpdateProfile,
  onCancelOrder,
  onToggleWishlist,
  onQuickAdd,
  onSelectProduct,
  onNavigate,
}) => {
  const { siteConfig, products } = useSiteConfig();
  const [adminOpen, setAdminOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [signupName, setSignupName] = useState('');
  const [signupDept, setSignupDept] = useState<'All' | 'Men' | 'Women'>('All');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [preferredDepartment, setPreferredDepartment] = useState<'All' | 'Men' | 'Women'>('All');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setPhone(userProfile.phone || '');
      setShippingAddress(userProfile.shippingAddress || '');
      setCity(userProfile.city || '');
      setPostalCode(userProfile.postalCode || '');
      setPreferredDepartment(userProfile.preferredDepartment || 'All');
    } else if (firebaseUser) {
      setDisplayName(firebaseUser.displayName || 'Har Member');
    }
  }, [userProfile, firebaseUser]);

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));
  const lifetimeSpent = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + (o.total || 0), 0);

  const formatAuthError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('auth/operation-not-allowed')) {
      return 'Email/Password sign-in is not enabled yet in Firebase Console (Authentication -> Sign-in method -> Email/Password). You can also use Continue with Google below.';
    }
    if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
      return 'Invalid email or password. Please check your credentials and try again.';
    }
    if (raw.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists. Please sign in instead.';
    }
    if (raw.includes('auth/weak-password')) {
      return 'Password must be at least 6 characters.';
    }
    if (raw.includes('auth/invalid-email')) {
      return 'Please enter a valid email address.';
    }
    return raw || 'Authentication could not be completed.';
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    if (!email.trim() || !password) {
      setAuthError('Please enter your email and password.');
      return;
    }

    if (authTab === 'signup' && password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    setAuthLoading(true);
    try {
      if (authTab === 'signup') {
        await onSignUpEmail({
          displayName: signupName.trim().slice(0, 80) || 'Har Member',
          email: email.trim(),
          password,
          preferredDepartment: signupDept,
        });
      } else {
        await onSignInEmail(email.trim(), password);
      }
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setAuthError(null);
    setAuthNotice(null);
    if (!email.trim()) {
      setAuthError('Enter your email address first to receive a password reset link.');
      return;
    }
    setAuthLoading(true);
    try {
      await onResetPassword(email.trim());
      setAuthNotice(`Password reset link sent to ${email.trim()}.`);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      if (authTab === 'signup') {
        await onSignInGoogle({
          displayName: signupName.trim().slice(0, 80) || undefined,
          preferredDepartment: signupDept,
        });
      } else {
        await onSignInGoogle();
      }
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingProfile(true);
    setSavedBanner(false);
    try {
      await onUpdateProfile({
        displayName: displayName.trim().slice(0, 80),
        phone: phone.trim().slice(0, 32),
        shippingAddress: shippingAddress.trim().slice(0, 200),
        city: city.trim().slice(0, 80),
        postalCode: postalCode.trim().slice(0, 24),
        preferredDepartment,
      });
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    } finally {
      setSavingProfile(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center bg-[var(--har-surface)]">
        <p className="text-sm text-[var(--har-muted)]">Loading {siteConfig.brand.name} Profile...</p>
      </div>
    );
  }

  // LOGGED OUT STATE — Architectural Split Sign In / Sign Up
  if (!firebaseUser) {
    return (
      <section className="min-h-[85vh] bg-[var(--har-surface)] py-10 sm:py-16 px-5 flex items-center justify-center overflow-hidden">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-[var(--har-card)] border border-[var(--har-border)] shadow-[0_20px_50px_rgba(35,23,15,0.07)] overflow-hidden">
          {/* Left Editorial Wood Panel — Slide Left */}
          <motion.div
            initial={{ opacity: 0, x: -52 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 bg-[var(--har-accent-dark)] text-[var(--har-button-text)] flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[var(--har-accent)]"
          >
            <div className="aspect-[16/10] w-full overflow-hidden border-b border-[var(--har-accent)]">
              <img
                src={siteConfig.media.profileAuthBanner}
                alt={siteConfig.brand.collectionSubtitle}
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center opacity-90"
              />
            </div>

            <div className="p-7 sm:p-8 space-y-5 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <span className="text-[11px] font-mono tracking-[0.24em] uppercase text-[var(--har-logo-accent)] block">
                  {siteConfig.brand.name} Account
                </span>
                <h2 className="font-display text-3xl font-bold leading-tight">
                  Tailored Member Access
                </h2>
              </div>

              <ul className="space-y-3 text-xs text-[#F6EFE8]">
                <li className="flex items-center gap-3">
                  <ShoppingBag size={15} className="text-[#C8A98E] shrink-0" />
                  <span>Track active orders &amp; delivery updates</span>
                </li>
                <li className="flex items-center gap-3">
                  <Heart size={15} className="text-[#C8A98E] shrink-0" />
                  <span>Save wardrobe pieces across devices</span>
                </li>
                <li className="flex items-center gap-3">
                  <MapPin size={15} className="text-[#C8A98E] shrink-0" />
                  <span>Manage saved shipping details</span>
                </li>
              </ul>

              <div className="pt-4 border-t border-white/15">
                <button
                  type="button"
                  onClick={() => setAdminOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] bg-white/10 hover:bg-white/20 text-white border border-white/25 transition-colors cursor-pointer"
                >
                  <Shield size={14} /> Admin Access
                </button>
              </div>
            </div>
          </motion.div>

          {/* Right Auth Form — Slide Right */}
          <motion.div
            initial={{ opacity: 0, x: 52 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col"
          >
            <div className="grid grid-cols-2 border-b border-[#E6DACD]">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('signin');
                  setAuthError(null);
                  setAuthNotice(null);
                }}
                className={`py-4 text-sm font-semibold transition-colors cursor-pointer ${
                  authTab === 'signin'
                    ? 'bg-white text-[#23170F] border-b-2 border-[#6F4E37]'
                    : 'bg-[#FCF9F5] text-[#6B4F3B] hover:text-[#23170F]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('signup');
                  setAuthError(null);
                  setAuthNotice(null);
                }}
                className={`py-4 text-sm font-semibold transition-colors cursor-pointer ${
                  authTab === 'signup'
                    ? 'bg-white text-[#23170F] border-b-2 border-[#6F4E37]'
                    : 'bg-[#FCF9F5] text-[#6B4F3B] hover:text-[#23170F]'
                }`}
              >
                Sign Up
              </button>
            </div>

            <div className="p-7 sm:p-9 space-y-5 flex-1">
              <div>
                <span className="text-xs font-semibold text-[var(--har-accent)] block mb-1">
                  {siteConfig.brand.collectionSubtitle}
                </span>
                <h1 className="font-display text-3xl font-bold text-[var(--har-ink)]">
                  {authTab === 'signin' ? 'Welcome Back' : 'Create Your Account'}
                </h1>
              </div>

              <form onSubmit={handleEmailAuthSubmit} className="space-y-4">
                {authTab === 'signup' && (
                  <div>
                    <label
                      htmlFor="signup-name"
                      className="block text-xs font-semibold text-[#4A3222] mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="signup-name"
                      type="text"
                      required
                      maxLength={80}
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FCF9F5] border border-[#E6DACD] focus:border-[#6F4E37] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold text-[#4A3222] mb-1.5"
                  >
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FCF9F5] border border-[#E6DACD] focus:border-[#6F4E37] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold text-[#4A3222]"
                    >
                      Password
                    </label>
                    {authTab === 'signin' && (
                      <button
                        type="button"
                        onClick={handlePasswordReset}
                        className="text-xs text-[#6F4E37] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={authTab === 'signup' ? 'Minimum 6 characters' : 'Enter password'}
                      className="w-full px-3.5 py-2.5 pr-10 text-sm bg-[#FCF9F5] border border-[#E6DACD] focus:border-[#6F4E37] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B4F3B] hover:text-[#23170F] cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {authTab === 'signup' && (
                  <div>
                    <span className="block text-xs font-semibold text-[#4A3222] mb-1.5">
                      Preferred Department
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {(['All', 'Men', 'Women'] as const).map((dept) => (
                        <button
                          key={dept}
                          type="button"
                          onClick={() => setSignupDept(dept)}
                          className={`py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                            signupDept === dept
                              ? 'bg-[#6F4E37] text-white border-[#6F4E37]'
                              : 'bg-white text-[#23170F] border-[#E6DACD] hover:border-[#6F4E37]'
                          }`}
                        >
                          {dept}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {authError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3.5 py-2.5 leading-relaxed">
                    {authError}
                  </p>
                )}

                {authNotice && (
                  <p className="text-xs text-[#4A3222] bg-[#F6EFE8] border border-[#E6DACD] px-3.5 py-2.5">
                    {authNotice}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 px-6 text-sm font-semibold bg-[var(--har-accent)] text-[var(--har-button-text)] hover:bg-[var(--har-accent-dark)] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {authLoading
                    ? 'Please wait...'
                    : authTab === 'signin'
                      ? 'Sign In'
                      : 'Create Account'}
                </button>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#E6DACD]" />
                <span className="px-3 text-xs text-[#6B4F3B]">or</span>
                <div className="flex-grow border-t border-[#E6DACD]" />
              </div>

              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={authLoading}
                className="w-full py-3 px-6 text-sm font-semibold bg-[#FCF9F5] text-[#23170F] border border-[#E6DACD] hover:border-[#6F4E37] disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                Continue with Google
              </button>
            </div>
          </motion.div>
        </div>

        <AdminStudioModal
          isOpen={adminOpen}
          onClose={() => setAdminOpen(false)}
          adminSession={adminSession}
          onAdminSessionChange={onAdminSessionChange}
          onShowToast={onShowToast}
        />
      </section>
    );
  }

  // LOGGED IN STATE — Redesigned Member Dashboard
  const initials = (userProfile?.displayName || firebaseUser.displayName || 'H')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-[85vh] bg-[var(--har-surface)] py-10 lg:py-14 overflow-x-clip">
      <div className="max-w-[1440px] mx-auto px-5 lg:px-10 space-y-8">
        {!firebaseUser.emailVerified && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="bg-[var(--har-soft)] border border-[var(--har-accent)] px-5 py-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <MailCheck size={18} className="text-[var(--har-accent)] shrink-0" />
              <p className="text-xs sm:text-sm text-[var(--har-ink)]">
                Verify <span className="font-semibold">{firebaseUser.email}</span> to enable cloud order checkout.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onResendVerification();
                  setAuthNotice('Verification email sent.');
                }}
                className="px-3.5 py-1.5 text-xs font-semibold bg-[var(--har-accent)] text-[var(--har-button-text)] hover:bg-[var(--har-accent-dark)] transition-colors cursor-pointer"
              >
                Send Verification Link
              </button>
              <button
                type="button"
                onClick={onRefreshUser}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[var(--har-card)] border border-[var(--har-border)] text-[var(--har-ink)] hover:border-[var(--har-accent)] transition-colors cursor-pointer"
              >
                <RefreshCw size={12} /> Refresh
              </button>
            </div>
          </motion.div>
        )}

        {/* Elevated Wooden-Brown Member Banner Card — Slide Up */}
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="bg-[var(--har-accent-dark)] text-[var(--har-button-text)] border border-[var(--har-accent)] p-6 sm:p-8 lg:p-10 shadow-[0_16px_42px_rgba(35,23,15,0.12)]"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="flex items-center gap-5">
              {firebaseUser.photoURL ? (
                <img
                  src={firebaseUser.photoURL}
                  alt={userProfile?.displayName || firebaseUser.displayName || 'Member'}
                  referrerPolicy="no-referrer"
                  className="w-18 h-18 object-cover border-2 border-[#C8A98E]"
                />
              ) : (
                <div className="w-18 h-18 bg-[#6F4E37] border border-[#C8A98E] text-white flex items-center justify-center font-display text-3xl font-bold shrink-0">
                  {initials || <UserIcon size={26} />}
                </div>
              )}

              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono tracking-[0.2em] uppercase text-[#C8A98E] mb-1">
                  <ShieldCheck size={13} /> Har Member
                </span>
                <h1 className="font-display text-3xl lg:text-4xl font-bold text-white leading-tight">
                  {userProfile?.displayName || firebaseUser.displayName || 'Har Member'}
                </h1>
                <p className="text-sm text-[#E6DACD] mt-1">
                  {firebaseUser.email} <span aria-hidden="true">·</span>{' '}
                  {firebaseUser.emailVerified ? 'Verified Account' : 'Pending Verification'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5 bg-[#23170F]/35 border border-[#6F4E37] px-4 py-3">
                <div>
                  <span className="block text-[11px] text-[#C8A98E]">Orders</span>
                  <span className="font-mono text-lg font-bold text-white tabular-nums">
                    {orders.length}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-[#C8A98E]">Saved</span>
                  <span className="font-mono text-lg font-bold text-white tabular-nums">
                    {savedProducts.length}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-[#C8A98E]">Total Spent</span>
                  <span className="font-mono text-lg font-bold text-white tabular-nums">
                    ${lifetimeSpent}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-[#C8A98E]">Focus</span>
                  <span className="text-sm font-semibold text-white">{preferredDepartment}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setAdminOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] bg-[var(--har-accent)] text-white border border-[var(--har-logo-accent)] hover:bg-white hover:text-[#23170F] transition-colors cursor-pointer"
                >
                  <Shield size={14} /> Admin Access
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] bg-white text-[#23170F] hover:bg-[#F6EFE8] transition-colors cursor-pointer"
                >
                  <LogOut size={14} /> Sign Out
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Two-Column Personal Info & Order History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Form — Slide Left */}
          <motion.form
            initial={{ opacity: 0, x: -52 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.95, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={handleSaveProfile}
            className="lg:col-span-5 bg-white border border-[#E6DACD] p-6 lg:p-8 space-y-4"
          >
            <div className="pb-3.5 border-b border-[#E6DACD] flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#6F4E37] block">
                  Account
                </span>
                <h2 className="font-display text-2xl font-bold text-[#23170F]">
                  Personal &amp; Shipping Info
                </h2>
              </div>
              {savedBanner && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6F4E37] bg-[#F6EFE8] px-2.5 py-1 border border-[#E6DACD]">
                  <Check size={13} /> Saved
                </span>
              )}
            </div>

            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold text-[#4A3222] mb-1">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FCF9F5] border border-[#E6DACD] focus:border-[#6F4E37] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-email" className="block text-xs font-semibold text-[#4A3222] mb-1">
                Email
              </label>
              <input
                id="prof-email"
                type="email"
                disabled
                value={firebaseUser.email || ''}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F6EFE8] border border-[#E6DACD] text-[#6B4F3B]"
              />
            </div>

            <div>
              <label htmlFor="prof-phone" className="block text-xs font-semibold text-[#4A3222] mb-1">
                Phone
              </label>
              <input
                id="prof-phone"
                type="tel"
                maxLength={32}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 010-0000"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FCF9F5] border border-[#E6DACD] focus:border-[#6F4E37] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-address" className="block text-xs font-semibold text-[#4A3222] mb-1">
                Street Address
              </label>
              <input
                id="prof-address"
                type="text"
                maxLength={200}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Street and apartment"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FCF9F5] border border-[#E6DACD] focus:border-[#6F4E37] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-city" className="block text-xs font-semibold text-[#4A3222] mb-1">
                  City
                </label>
                <input
                  id="prof-city"
                  type="text"
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FCF9F5] border border-[#E6DACD] focus:border-[#6F4E37] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prof-postal" className="block text-xs font-semibold text-[#4A3222] mb-1">
                  Postal Code
                </label>
                <input
                  id="prof-postal"
                  type="text"
                  maxLength={24}
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FCF9F5] border border-[#E6DACD] focus:border-[#6F4E37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#4A3222] mb-1.5">
                Preferred Department
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['All', 'Men', 'Women'] as const).map((dept) => (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setPreferredDepartment(dept)}
                    className={`py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                      preferredDepartment === dept
                        ? 'bg-[#6F4E37] text-white border-[#6F4E37]'
                        : 'bg-white text-[#23170F] border-[#E6DACD] hover:border-[#6F4E37]'
                    }`}
                  >
                    {dept}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-3.5 px-6 text-sm font-semibold bg-[var(--har-accent)] text-[var(--har-button-text)] hover:bg-[var(--har-accent-dark)] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {savingProfile ? 'Saving...' : 'Save Profile Info'}
            </button>
          </motion.form>

          {/* Right Order History — Slide Right */}
          <motion.div
            initial={{ opacity: 0, x: 52 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.95, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 bg-white border border-[#E6DACD] p-6 lg:p-8 space-y-5"
          >
            <div className="pb-3.5 border-b border-[#E6DACD] flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#6F4E37] block">
                  Purchases
                </span>
                <h2 className="font-display text-2xl font-bold text-[#23170F]">
                  Order History
                </h2>
              </div>
              <span className="font-mono text-xs text-[#6B4F3B] tabular-nums">
                {orders.length} {orders.length === 1 ? 'Order' : 'Orders'}
              </span>
            </div>

            {orders.length === 0 ? (
              <div className="py-12 text-center bg-[#FCF9F5] border border-[#F6EFE8] px-4">
                <Package size={30} className="mx-auto text-[#C8A98E] mb-3" />
                <p className="text-sm text-[#6B4F3B] mb-5">No orders placed yet.</p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('women')}
                    className="px-4 py-2 text-xs font-semibold bg-[#6F4E37] text-white hover:bg-[#4A3222] transition-colors cursor-pointer"
                  >
                    Shop Woman
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('men')}
                    className="px-4 py-2 text-xs font-semibold border border-[#6F4E37] text-[#6F4E37] hover:bg-[#6F4E37] hover:text-white transition-colors cursor-pointer"
                  >
                    Shop Man
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div key={order.orderId} className="border border-[#E6DACD] p-4 space-y-3.5 bg-[#FCF9F5]">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E6DACD]">
                      <div>
                        <span className="font-mono text-xs font-semibold text-[#23170F] block">
                          {order.orderId}
                        </span>
                        <span className="text-xs text-[#6B4F3B]">
                          Ship to: {order.shippingAddress}
                        </span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-xs font-semibold capitalize px-2.5 py-1 bg-white border border-[#E6DACD] text-[#6F4E37]">
                          {order.status}
                        </span>
                        <span className="font-mono text-base font-bold text-[#4A3222] tabular-nums">
                          ${order.total}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {order.items.map((item, idx) => (
                        <div
                          key={`${order.orderId}-${idx}`}
                          className="flex items-center justify-between gap-3 text-xs text-[#4A3222]"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {item.image && (
                              <img
                                src={item.image}
                                alt={item.title}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="w-10 h-12 object-contain bg-white border border-[#E6DACD] p-0.5 shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-[#23170F] truncate">{item.title}</p>
                              <p className="text-[11px] text-[#6B4F3B]">
                                {item.color} · Size {item.size} × {item.quantity}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono font-semibold tabular-nums shrink-0">
                            ${item.price * item.quantity}
                          </span>
                        </div>
                      ))}
                    </div>

                    {order.status === 'processing' && (
                      <div className="pt-2 border-t border-[#E6DACD] flex justify-end">
                        <button
                          type="button"
                          onClick={() => onCancelOrder(order.orderId)}
                          className="text-xs text-[#6B4F3B] hover:text-[#23170F] underline cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>

        {/* Saved Pieces Section */}
        <section className="space-y-5 pt-2">
          <div className="pb-3 border-b border-[#E6DACD] flex items-center justify-between">
            <h2 className="font-display text-3xl font-bold text-[#23170F]">
              Saved Pieces
            </h2>
            <span className="font-mono text-xs text-[#6B4F3B] tabular-nums">
              {savedProducts.length}
            </span>
          </div>

          {savedProducts.length === 0 ? (
            <div className="bg-white border border-[#E6DACD] p-10 text-center">
              <p className="text-sm text-[#6B4F3B]">
                Save items using the heart icon on any product card.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
              {savedProducts.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  isWishlisted={true}
                  onToggleWishlist={onToggleWishlist}
                  onQuickAdd={onQuickAdd}
                  onSelectProduct={onSelectProduct}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <AdminStudioModal
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        adminSession={adminSession}
        onAdminSessionChange={onAdminSessionChange}
        onShowToast={onShowToast}
      />
    </div>
  );
};
