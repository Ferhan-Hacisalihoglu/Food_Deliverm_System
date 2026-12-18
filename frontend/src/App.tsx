import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { Toaster } from './components/Toaster';
import { AuthProvider, useAuth } from './context/AuthContext';
import { hasAnyPermission, hasPermission } from './lib/permissions';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { GoogleFinishPage } from './pages/GoogleFinishPage';
import { AddressesPage } from './pages/AddressesPage';
import { AdminComplaintsPage } from './pages/AdminComplaintsPage';
import { AdminRolesPage } from './pages/AdminRolesPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { CartPage } from './pages/CartPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MePage } from './pages/MePage';
import { OrdersPage } from './pages/OrdersPage';
import { RegisterPage } from './pages/RegisterPage';
import { RestaurantDetailPage } from './pages/RestaurantDetailPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { RiderPage } from './pages/RiderPage';
import { RoleSelectPage } from './pages/RoleSelectPage';
import { SellerMenuPage } from './pages/SellerMenuPage';
import { SellerOrdersPage } from './pages/SellerOrdersPage';
import { SellerPage } from './pages/SellerPage';

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-[420px] rounded-2xl bg-white p-8 text-center shadow-[0_12px_32px_rgba(15,23,42,0.08)]">
        <p className="text-sm text-slate-500">Loading...</p>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.role) return <Navigate to="/select-role" replace />;

  return <>{children}</>;
}

function RoleSelectRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role) return <Navigate to="/" replace />;

  return <>{children}</>;
}

function SellerRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  if (!hasPermission(user, 'seller')) return <Navigate to="/" replace />;

  return <>{children}</>;
}

function UserRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  if (!hasPermission(user, 'user')) return <Navigate to="/" replace />;

  return <>{children}</>;
}

function RiderRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  if (!hasPermission(user, 'rider')) return <Navigate to="/" replace />;

  return <>{children}</>;
}

function PermissionRoute({ permissions, children }: { permissions: string[]; children: ReactNode }) {
  const { user } = useAuth();

  if (!hasAnyPermission(user, permissions)) return <Navigate to="/" replace />;

  return <>{children}</>;
}

function AdminIndexRoute() {
  const { user } = useAuth();

  if (hasPermission(user, 'admin')) return <Navigate to="/admin/complaints" replace />;
  if (hasPermission(user, 'role')) return <Navigate to="/admin/roles" replace />;

  return <Navigate to="/" replace />;
}

function HomeRoute() {
  const { user } = useAuth();

  if (hasPermission(user, 'admin')) return <Navigate to="/admin/complaints" replace />;
  if (hasPermission(user, 'role')) return <Navigate to="/admin/roles" replace />;
  if (hasPermission(user, 'seller')) return <Navigate to="/seller" replace />;
  if (hasPermission(user, 'rider')) return <Navigate to="/rider" replace />;
  if (hasPermission(user, 'user')) return <HomePage />;

  return (
    <div className="mx-auto max-w-xl rounded-2xl bg-white p-8 text-center shadow-[0_12px_32px_rgba(15,23,42,0.08)]">
      <h1 className="mb-2 text-2xl font-bold text-slate-900">Welcome</h1>
      <p className="text-sm text-slate-500">There is no home page for your permissions yet.</p>
    </div>
  );
}

function GuestRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (user) return <Navigate to="/" replace />;

  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster />
        <Routes>
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<HomeRoute />} />
            <Route path="/me" element={<MePage />} />
            <Route path="/restaurants" element={<Navigate to="/" replace />} />
            <Route
              path="/cart"
              element={
                <UserRoute>
                  <CartPage />
                </UserRoute>
              }
            />
            <Route
              path="/orders"
              element={
                <UserRoute>
                  <OrdersPage />
                </UserRoute>
              }
            />
            <Route
              path="/addresses"
              element={
                <UserRoute>
                  <AddressesPage />
                </UserRoute>
              }
            />
            <Route
              path="/restaurants/:restaurantId"
              element={
                <UserRoute>
                  <RestaurantDetailPage />
                </UserRoute>
              }
            />
            <Route path="/seller" element={<SellerRoute><SellerPage /></SellerRoute>} />
            <Route
              path="/seller/orders"
              element={<SellerRoute><SellerOrdersPage /></SellerRoute>}
            />
            <Route
              path="/seller/restaurants/:restaurantId/menu"
              element={<SellerRoute><SellerMenuPage /></SellerRoute>}
            />
            <Route
              path="/rider"
              element={
                <RiderRoute>
                  <RiderPage />
                </RiderRoute>
              }
            />
            <Route path="/admin" element={<AdminIndexRoute />} />
            <Route
              path="/admin/complaints"
              element={
                <PermissionRoute permissions={['admin']}>
                  <AdminComplaintsPage />
                </PermissionRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <PermissionRoute permissions={['admin']}>
                  <AdminUsersPage />
                </PermissionRoute>
              }
            />
            <Route
              path="/admin/roles"
              element={
                <PermissionRoute permissions={['role']}>
                  <AdminRolesPage />
                </PermissionRoute>
              }
            />
          </Route>
          <Route
            path="/select-role"
            element={
              <RoleSelectRoute>
                <RoleSelectPage />
              </RoleSelectRoute>
            }
          />
          <Route path="/auth/google/finish" element={<GoogleFinishPage />} />
          <Route
            path="/login"
            element={
              <GuestRoute>
                <LoginPage />
              </GuestRoute>
            }
          />
          <Route
            path="/register"
            element={
              <GuestRoute>
                <RegisterPage />
              </GuestRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <GuestRoute>
                <ForgotPasswordPage />
              </GuestRoute>
            }
          />
          <Route
            path="/auth/reset-password"
            element={
              <GuestRoute>
                <ResetPasswordPage />
              </GuestRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
