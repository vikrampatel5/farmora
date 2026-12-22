import { lazy, Suspense } from 'react';
import { Navigate, useParams, type RouteObject } from 'react-router';
import HomePage from '@/pages/HomePage';
import ShopPage from '@/pages/ShopPage';
import NotFoundPage from '@/pages/NotFoundPage';
import { Layout, PageFallback } from './Layout';
import { RequireAuth } from './RequireAuth';
import { RouteError } from './RouteError';

// Home and shop ship in the main bundle; everything else loads on demand.
const ProductPage = lazy(() => import('@/pages/ProductPage'));
const CollectionsPage = lazy(() => import('@/pages/CollectionsPage'));
const DailyBasketPage = lazy(() => import('@/pages/DailyBasketPage'));
const RecipesPage = lazy(() => import('@/pages/RecipesPage'));
const RecipePage = lazy(() => import('@/pages/RecipePage'));
const FarmsPage = lazy(() => import('@/pages/FarmsPage'));
const FarmPage = lazy(() => import('@/pages/FarmPage'));
const HarvestPage = lazy(() => import('@/pages/HarvestPage'));
const BatchPage = lazy(() => import('@/pages/BatchPage'));
const SeasonsPage = lazy(() => import('@/pages/SeasonsPage'));
const SupportPage = lazy(() => import('@/pages/SupportPage'));
const PolicyPage = lazy(() => import('@/pages/PolicyPage'));
const WishlistPage = lazy(() => import('@/pages/WishlistPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const CheckoutPage = lazy(() => import('@/pages/CheckoutPage'));
const AccountLayout = lazy(() => import('@/pages/account/AccountLayout'));
const OverviewPage = lazy(() => import('@/pages/account/OverviewPage'));
const OrdersPage = lazy(() => import('@/pages/account/OrdersPage'));
const OrderDetailPage = lazy(() => import('@/pages/account/OrderDetailPage'));
const SubscriptionsPage = lazy(() => import('@/pages/account/SubscriptionsPage'));
const AddressesPage = lazy(() => import('@/pages/account/AddressesPage'));
const WalletPage = lazy(() => import('@/pages/account/WalletPage'));
const NotificationsPage = lazy(() => import('@/pages/account/NotificationsPage'));
const ListsPage = lazy(() => import('@/pages/account/ListsPage'));
const SupportTicketsPage = lazy(() => import('@/pages/account/SupportTicketsPage'));
const ProfilePage = lazy(() => import('@/pages/account/ProfilePage'));

const TrafficPage = lazy(() => import('@/features/analytics/TrafficPage'));

function RedirectParam({ to }: { to: (p: Record<string, string | undefined>) => string }) {
  return <Navigate to={to(useParams())} replace />;
}

export const routes: RouteObject[] = [
  // The owner's private dashboard: outside the shop layout, and never counted as a visit.
  { path: 'admin', element: <Navigate to="/admin/traffic" replace />, errorElement: <RouteError /> },
  {
    path: 'admin/traffic',
    element: (
      <Suspense fallback={<PageFallback />}>
        <TrafficPage />
      </Suspense>
    ),
    errorElement: <RouteError />,
  },
  {
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'shop', element: <ShopPage /> },
      { path: 'shop/:category', element: <ShopPage /> },
      { path: 'product/:slug', element: <ProductPage /> },
      { path: 'collections', element: <CollectionsPage /> },
      { path: 'daily-basket', element: <DailyBasketPage /> },
      { path: 'daily', element: <Navigate to="/daily-basket" replace /> },
      { path: 'recipes', element: <RecipesPage /> },
      { path: 'recipes/:slug', element: <RecipePage /> },
      { path: 'recipe/:slug', element: <RedirectParam to={(p) => `/recipes/${p.slug}`} /> },
      { path: 'farms', element: <FarmsPage /> },
      { path: 'farms/:slug', element: <FarmPage /> },
      { path: 'farm/:slug', element: <RedirectParam to={(p) => `/farms/${p.slug}`} /> },
      { path: 'harvest', element: <HarvestPage /> },
      { path: 'harvest/:batch', element: <BatchPage /> },
      { path: 'seasons', element: <SeasonsPage /> },
      { path: 'support', element: <SupportPage /> },
      { path: 'policy/:which', element: <PolicyPage /> },
      { path: 'wishlist', element: <WishlistPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <LoginPage initialMode="register" /> },
      {
        path: 'checkout',
        element: (
          <RequireAuth>
            <CheckoutPage />
          </RequireAuth>
        ),
      },
      {
        path: 'account',
        element: (
          <RequireAuth>
            <AccountLayout />
          </RequireAuth>
        ),
        children: [
          { index: true, element: <OverviewPage /> },
          { path: 'overview', element: <Navigate to="/account" replace /> },
          { path: 'orders', element: <OrdersPage /> },
          { path: 'orders/:id', element: <OrderDetailPage /> },
          { path: 'subscriptions', element: <SubscriptionsPage /> },
          { path: 'addresses', element: <AddressesPage /> },
          { path: 'wallet', element: <WalletPage /> },
          { path: 'notifications', element: <NotificationsPage /> },
          { path: 'lists', element: <ListsPage /> },
          { path: 'support', element: <SupportTicketsPage /> },
          { path: 'profile', element: <ProfilePage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
