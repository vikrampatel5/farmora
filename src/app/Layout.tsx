import { Suspense, useEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { AnnouncementBar } from '@/components/layout/AnnouncementBar';
import { DemoBanner } from '@/components/layout/DemoBanner';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { MobileNav } from '@/components/layout/MobileNav';
import { Spinner } from '@/components/ui/Spinner';
import { useDocumentLang } from '@/i18n';
import { PageViews } from '@/features/analytics/PageViews';
import { InstallPrompt, OfflineNotice } from '@/features/experience/AppChrome';
import { QuickView } from '@/features/catalog/QuickView';
import { SearchDialog } from '@/features/catalog/SearchDialog';
import { PinDialog } from '@/features/delivery/PinDialog';
import { WishlistDrawer } from '@/features/wishlist/WishlistDrawer';

function RouteFocus() {
  const { pathname } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    // Move focus to the main region on navigation so screen-reader users hear the new page.
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}

export function PageFallback() {
  return (
    <div className="grid min-h-[50vh] place-items-center text-forest">
      <Spinner size={28} label="Loading page" />
    </div>
  );
}

export function Layout() {
  useDocumentLang();
  return (
    <>
      <a
        href="#main"
        className="fixed top-2 left-2 z-[200] -translate-y-20 rounded-full bg-white px-4 py-2 font-semibold text-forest shadow-soft focus:translate-y-0"
      >
        Skip to content
      </a>
      <OfflineNotice />
      <AnnouncementBar />
      <DemoBanner />
      <Header />
      <main id="main" tabIndex={-1} className="min-h-[60vh] pb-20 outline-none md:pb-0">
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <MobileNav />
      <CartDrawer />
      <WishlistDrawer />
      <PinDialog />
      <SearchDialog />
      <QuickView />
      <InstallPrompt />
      <ScrollRestoration />
      <RouteFocus />
      <PageViews />
    </>
  );
}
