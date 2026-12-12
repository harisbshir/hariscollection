import React, { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AnimatePresence, motion } from 'motion/react';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { SiteConfigProvider, useSiteConfig } from './context/SiteConfigContext';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import { CategoryPage } from './pages/CategoryPage';
import { HomePage } from './pages/HomePage';
import { ProductPage } from './pages/ProductPage';
import { ProfilePage } from './pages/ProfilePage';
import { ShopDepartmentPage } from './pages/ShopDepartmentPage';
import {
  CartItem,
  Category,
  OrderRecord,
  PageRoute,
  Product,
  UserProfile,
} from './types/store';

function AppContent() {
  const { siteConfig } = useSiteConfig();
  const [currentPage, setCurrentPage] = useState<PageRoute>('home');
  const [activeNavSection, setActiveNavSection] = useState<'home' | Category | 'profile'>('home');

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  // Admin Bearer token kept strictly in JS memory (never localStorage/sessionStorage)
  const [adminSession, setAdminSession] = useState<{ token: string; username: string } | null>(
    null
  );
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('har_wishlist_guest');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('har_bag');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedProductColorIdx, setSelectedProductColorIdx] = useState<number>(0);
  const [previousPage, setPreviousPage] = useState<PageRoute>('home');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  useEffect(() => {
    try {
      localStorage.setItem('har_bag', JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    if (!firebaseUser) {
      try {
        localStorage.setItem('har_wishlist_guest', JSON.stringify(wishlistIds));
      } catch {
        // ignore
      }
    }
  }, [wishlistIds, firebaseUser]);

  const syncUserFromFirestore = async (user: User) => {
    try {
      const profileRef = doc(db, 'users', user.uid);
      const profileSnap = await getDoc(profileRef);

      if (profileSnap.exists()) {
        setUserProfile(profileSnap.data() as UserProfile);
      } else {
        const localSavedRaw = localStorage.getItem(`har_profile_draft_${user.uid}`);
        const localSaved = localSavedRaw ? JSON.parse(localSavedRaw) : {};

        const fallbackProfile: UserProfile = {
          uid: user.uid,
          displayName: (localSaved.displayName || user.displayName || 'Har Member').slice(0, 80),
          email: (user.email || 'member@har.store').slice(0, 160),
          photoURL: (user.photoURL || '').slice(0, 500),
          phone: (localSaved.phone || '').slice(0, 32),
          shippingAddress: (localSaved.shippingAddress || '').slice(0, 200),
          city: (localSaved.city || '').slice(0, 80),
          postalCode: (localSaved.postalCode || '').slice(0, 24),
          preferredDepartment: localSaved.preferredDepartment || 'All',
          role: 'customer',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        if (user.emailVerified) {
          await setDoc(profileRef, fallbackProfile);
        }
        setUserProfile(fallbackProfile);
      }

      const wishRef = doc(db, 'wishlists', user.uid);
      const wishSnap = await getDoc(wishRef);
      if (wishSnap.exists()) {
        const data = wishSnap.data();
        if (Array.isArray(data.productIds)) {
          setWishlistIds(data.productIds);
        }
      }

      const ordersQuery = query(
        collection(db, 'orders'),
        where('userId', '==', user.uid),
        limit(25)
      );
      const ordersSnap = await getDocs(ordersQuery);
      const fetchedOrders = ordersSnap.docs.map((d) => d.data() as OrderRecord);
      fetchedOrders.sort((a, b) => {
        const secA =
          a.createdAt && typeof a.createdAt === 'object' && 'seconds' in a.createdAt
            ? a.createdAt.seconds
            : 0;
        const secB =
          b.createdAt && typeof b.createdAt === 'object' && 'seconds' in b.createdAt
            ? b.createdAt.seconds
            : 0;
        return secB - secA;
      });
      setOrders(fetchedOrders);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        setOrders([]);
        setAuthReady(true);
        return;
      }

      try {
        await syncUserFromFirestore(user);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleNavigate = (page: PageRoute) => {
    setCurrentPage(page);
    if (page === 'home') setActiveNavSection('home');
    else if (page === 'profile') setActiveNavSection('profile');
    else if (page === 'jackets') setActiveNavSection('Jackets');
    else if (page === 'shirts') setActiveNavSection('Shirts');
    else if (page === 'pants') setActiveNavSection('Pants');
    else if (page === 'boots') setActiveNavSection('Boots');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectHome = () => {
    setCurrentPage('home');
    setActiveNavSection('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategorySection = (category: Category) => {
    setActiveNavSection(category);
    setCurrentPage(category.toLowerCase() as PageRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProfile = () => {
    setCurrentPage('profile');
    setActiveNavSection('profile');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProductPage = (product: Product, colorIdx = 0) => {
    if (currentPage !== 'product') {
      setPreviousPage(currentPage);
    }
    setSelectedProduct(product);
    setSelectedProductColorIdx(colorIdx);
    setActiveNavSection(product.category);
    setCurrentPage('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignInEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
    showToast('Signed in');
  };

  const handleSignUpEmail = async (payload: {
    displayName: string;
    email: string;
    password: string;
    preferredDepartment: 'All' | 'Men' | 'Women';
  }) => {
    const cred = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
    await updateProfile(cred.user, { displayName: payload.displayName });

    const draftProfile: UserProfile = {
      uid: cred.user.uid,
      displayName: payload.displayName,
      email: payload.email,
      photoURL: '',
      phone: '',
      shippingAddress: '',
      city: '',
      postalCode: '',
      preferredDepartment: payload.preferredDepartment,
      role: 'customer',
    };

    try {
      localStorage.setItem(`har_profile_draft_${cred.user.uid}`, JSON.stringify(draftProfile));
    } catch {
      // ignore
    }

    setUserProfile(draftProfile);

    try {
      await sendEmailVerification(cred.user);
    } catch {
      // ignore verification throttle
    }

    showToast('Account created — check your email to verify');
  };

  const handleResetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const handleResendVerification = async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
      showToast('Verification link sent');
    }
  };

  const handleRefreshUser = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    setFirebaseUser(refreshed);
    if (refreshed.emailVerified) {
      await syncUserFromFirestore(refreshed);
      showToast('Email verified');
    } else {
      showToast('Verification still pending');
    }
  };

  const handleSignInGoogle = async (signupDefaults?: {
    displayName?: string;
    preferredDepartment?: 'All' | 'Men' | 'Women';
  }) => {
    const credential = await signInWithPopup(auth, googleProvider);
    const user = credential.user;

    if (signupDefaults && (signupDefaults.displayName || signupDefaults.preferredDepartment)) {
      const profileRef = doc(db, 'users', user.uid);
      try {
        const snap = await getDoc(profileRef);
        if (!snap.exists()) {
          const created: UserProfile = {
            uid: user.uid,
            displayName: (
              signupDefaults.displayName ||
              user.displayName ||
              'Har Member'
            ).slice(0, 80),
            email: (user.email || 'member@har.store').slice(0, 160),
            photoURL: (user.photoURL || '').slice(0, 500),
            phone: '',
            shippingAddress: '',
            city: '',
            postalCode: '',
            preferredDepartment: signupDefaults.preferredDepartment || 'All',
            role: 'customer',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(profileRef, created);
          setUserProfile(created);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('Signed out');
  };

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    if (!firebaseUser) return;
    const base: UserProfile = userProfile || {
      uid: firebaseUser.uid,
      displayName: firebaseUser.displayName || 'Har Member',
      email: firebaseUser.email || 'member@har.store',
      preferredDepartment: 'All',
      role: 'customer',
    };

    const nextState: UserProfile = {
      ...base,
      displayName: (updates.displayName ?? base.displayName).slice(0, 80),
      email: base.email,
      photoURL: (base.photoURL || '').slice(0, 500),
      phone: (updates.phone ?? base.phone ?? '').slice(0, 32),
      shippingAddress: (updates.shippingAddress ?? base.shippingAddress ?? '').slice(0, 200),
      city: (updates.city ?? base.city ?? '').slice(0, 80),
      postalCode: (updates.postalCode ?? base.postalCode ?? '').slice(0, 24),
      preferredDepartment: updates.preferredDepartment ?? base.preferredDepartment,
      role: 'customer',
    };

    try {
      localStorage.setItem(`har_profile_draft_${firebaseUser.uid}`, JSON.stringify(nextState));
    } catch {
      // ignore
    }

    if (!firebaseUser.emailVerified) {
      setUserProfile(nextState);
      showToast('Saved locally — verify email to sync cloud');
      return;
    }

    const profileRef = doc(db, 'users', firebaseUser.uid);
    try {
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        await updateDoc(profileRef, {
          displayName: nextState.displayName,
          email: nextState.email,
          photoURL: nextState.photoURL,
          phone: nextState.phone,
          shippingAddress: nextState.shippingAddress,
          city: nextState.city,
          postalCode: nextState.postalCode,
          preferredDepartment: nextState.preferredDepartment,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(profileRef, {
          ...nextState,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setUserProfile(nextState);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    }
  };

  const handleToggleWishlist = async (productId: string) => {
    const next = wishlistIds.includes(productId)
      ? wishlistIds.filter((id) => id !== productId)
      : [...wishlistIds, productId].slice(0, 50);

    setWishlistIds(next);

    if (firebaseUser && firebaseUser.emailVerified) {
      const wishRef = doc(db, 'wishlists', firebaseUser.uid);
      try {
        await setDoc(wishRef, {
          userId: firebaseUser.uid,
          productIds: next,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `wishlists/${firebaseUser.uid}`);
      }
    }
  };

  const handleAddToCart = (
    product: Product,
    size: string,
    quantity = 1,
    selectedColor?: string
  ) => {
    const chosenColor = selectedColor || product.colorName;
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.product.id === product.id &&
          item.size === size &&
          (item.selectedColor || item.product.colorName) === chosenColor
      );
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx
            ? { ...item, quantity: Math.min(item.quantity + quantity, 20) }
            : item
        );
      }
      return [
        ...prev,
        { product, size, selectedColor: chosenColor, quantity: Math.min(quantity, 20) },
      ];
    });
    showToast(`Added ${product.title} (${size}) to Bag`);
  };

  const handleUpdateCartQty = (
    productId: string,
    size: string,
    delta: number,
    color?: string
  ) => {
    setCart((prev) =>
      prev
        .map((item) => {
          const itemColor = item.selectedColor || item.product.colorName;
          const matches =
            item.product.id === productId &&
            item.size === size &&
            (!color || itemColor === color);
          return matches
            ? { ...item, quantity: Math.min(Math.max(item.quantity + delta, 0), 20) }
            : item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (productId: string, size: string, color?: string) => {
    setCart((prev) =>
      prev.filter((item) => {
        const itemColor = item.selectedColor || item.product.colorName;
        return !(
          item.product.id === productId &&
          item.size === size &&
          (!color || itemColor === color)
        );
      })
    );
  };

  const handlePlaceOrder = async (shippingAddress: string): Promise<string | null> => {
    if (!firebaseUser || !firebaseUser.emailVerified || cart.length === 0) return null;

    const orderId = `HAR-${Date.now()}`;
    const items = cart.slice(0, 20).map((c) => ({
      productId: c.product.id.slice(0, 64),
      title: c.product.title.slice(0, 120),
      size: c.size.slice(0, 16),
      color: (c.selectedColor || c.product.colorName).slice(0, 40),
      price: c.product.price,
      quantity: c.quantity,
      image: c.product.primaryView.src.slice(0, 300),
    }));

    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const shippingFee =
      subtotal >= siteConfig.text.bag.freeShippingThreshold
        ? 0
        : siteConfig.text.bag.standardShippingFee;
    const total = subtotal + shippingFee;

    const orderDoc = {
      orderId,
      userId: firebaseUser.uid,
      customerName: (userProfile?.displayName || firebaseUser.displayName || 'Har Customer').slice(
        0,
        80
      ),
      customerEmail: (firebaseUser.email || 'member@har.store').slice(0, 160),
      shippingAddress: shippingAddress.slice(0, 240),
      items,
      subtotal,
      shippingFee,
      total,
      status: 'processing' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'orders', orderId), orderDoc);
      setOrders((prev) => [
        { ...orderDoc, createdAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 } },
        ...prev,
      ]);
      setCart([]);
      return orderId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      setOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? { ...o, status: 'cancelled' } : o))
      );
      showToast(`Order ${orderId} cancelled`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--har-bg)] text-[var(--har-ink)]">
      <Navbar
        currentPage={currentPage}
        activeNavSection={activeNavSection}
        onSelectHome={handleSelectHome}
        onSelectCategorySection={handleSelectCategorySection}
        onSelectProfile={handleSelectProfile}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentPage}-${currentPage === 'product' ? selectedProduct?.id : ''}`}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
          >
            {currentPage === 'home' && (
              <HomePage
                onNavigate={handleNavigate}
                wishlistIds={wishlistIds}
                onToggleWishlist={handleToggleWishlist}
                onQuickAdd={handleAddToCart}
                onSelectProduct={handleOpenProductPage}
              />
            )}

            {(currentPage === 'jackets' ||
              currentPage === 'shirts' ||
              currentPage === 'pants' ||
              currentPage === 'boots') && (
              <CategoryPage
                key={currentPage}
                category={
                  (currentPage.charAt(0).toUpperCase() + currentPage.slice(1)) as Category
                }
                wishlistIds={wishlistIds}
                onToggleWishlist={handleToggleWishlist}
                onQuickAdd={handleAddToCart}
                onSelectProduct={handleOpenProductPage}
              />
            )}

            {currentPage === 'men' && (
              <ShopDepartmentPage
                key="men"
                department="Men"
                wishlistIds={wishlistIds}
                onToggleWishlist={handleToggleWishlist}
                onQuickAdd={handleAddToCart}
                onSelectProduct={handleOpenProductPage}
              />
            )}

            {currentPage === 'women' && (
              <ShopDepartmentPage
                key="women"
                department="Women"
                wishlistIds={wishlistIds}
                onToggleWishlist={handleToggleWishlist}
                onQuickAdd={handleAddToCart}
                onSelectProduct={handleOpenProductPage}
              />
            )}

            {currentPage === 'product' && selectedProduct && (
              <ProductPage
                key={`${selectedProduct.id}-${selectedProductColorIdx}`}
                product={selectedProduct}
                initialColorIdx={selectedProductColorIdx}
                wishlistIds={wishlistIds}
                onBack={() => handleNavigate(previousPage)}
                onNavigate={handleNavigate}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onSelectProduct={handleOpenProductPage}
              />
            )}

            {currentPage === 'profile' && (
              <ProfilePage
                authReady={authReady}
                firebaseUser={firebaseUser}
                userProfile={userProfile}
                orders={orders}
                wishlistIds={wishlistIds}
                adminSession={adminSession}
                onAdminSessionChange={setAdminSession}
                onShowToast={showToast}
                onSignInEmail={handleSignInEmail}
                onSignUpEmail={handleSignUpEmail}
                onResetPassword={handleResetPassword}
                onResendVerification={handleResendVerification}
                onRefreshUser={handleRefreshUser}
                onSignInGoogle={handleSignInGoogle}
                onSignOut={handleSignOut}
                onUpdateProfile={handleUpdateProfile}
                onCancelOrder={handleCancelOrder}
                onToggleWishlist={handleToggleWishlist}
                onQuickAdd={handleAddToCart}
                onSelectProduct={handleOpenProductPage}
                onNavigate={handleNavigate}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onNavigate={handleNavigate} />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onPlaceOrder={handlePlaceOrder}
        userProfile={userProfile}
        isAuthenticated={Boolean(firebaseUser)}
        isEmailVerified={Boolean(firebaseUser?.emailVerified)}
        onNavigate={handleNavigate}
      />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-6 right-6 z-50 bg-[var(--har-ink)] text-[var(--har-button-text)] px-5 py-3 text-xs font-semibold border border-[var(--har-accent)]"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SiteConfigProvider>
        <AppContent />
      </SiteConfigProvider>
    </ErrorBoundary>
  );
}
