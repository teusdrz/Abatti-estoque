import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router';
import { Toaster } from 'sonner';
import { ApiError } from '@/api/client';
import { AppShell } from '@/components/layout/AppShell';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { ForcePasswordPage } from '@/features/auth/ForcePasswordPage';
import { GuestOnly, RequireAdmin, RequireAuth } from '@/features/auth/guards';
import { LoginPage } from '@/features/auth/LoginPage';
import { CategoriesPage } from '@/features/categories/CategoriesPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { PriceTablePage } from '@/features/prices/PriceTablePage';
import { ProductDetailDrawer } from '@/features/products/ProductDetailDrawer';
import { ProductFormPage } from '@/features/products/ProductFormPage';
import { ProductsPage } from '@/features/products/ProductsPage';
import { UsersPage } from '@/features/users/UsersPage';
import { NotFoundPage } from '@/features/NotFoundPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (count, err) => !(err instanceof ApiError && err.status < 500) && count < 2,
    },
  },
});

function Root() {
  return (
    <AuthProvider>
      <Outlet />
      <Toaster position="top-center" toastOptions={{ className: 'font-sans' }} />
    </AuthProvider>
  );
}

const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { element: <GuestOnly />, children: [{ path: '/login', element: <LoginPage /> }] },
      { path: '/trocar-senha', element: <ForcePasswordPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppShell />,
            children: [
              { index: true, element: <DashboardPage /> },
              {
                path: 'produtos',
                element: <ProductsPage />,
                children: [{ path: ':id', element: <ProductDetailDrawer /> }],
              },
              { path: 'produtos/novo', element: <ProductFormPage /> },
              { path: 'produtos/:id/editar', element: <ProductFormPage /> },
              { path: 'valores', element: <PriceTablePage /> },
              { path: 'categorias', element: <CategoriesPage /> },
              { element: <RequireAdmin />, children: [{ path: 'usuarios', element: <UsersPage /> }] },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
]);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
