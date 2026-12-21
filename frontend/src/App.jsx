import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import AppLayout from './components/layout/AppLayout';

// Every other page is its own chunk. The landing page ships in the main bundle so it shows without a loader.
import Home from './pages/Home';
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const PublicProject = lazy(() => import('./pages/PublicProject'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Clients = lazy(() => import('./pages/Clients'));
const ClientDetail = lazy(() => import('./pages/ClientDetail'));
const Projects = lazy(() => import('./pages/Projects'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const Tasks = lazy(() => import('./pages/Tasks'));
const Invoices = lazy(() => import('./pages/Invoices'));
const InvoiceDetail = lazy(() => import('./pages/InvoiceDetail'));
const Settings = lazy(() => import('./pages/Settings'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Pricing = lazy(() => import('./pages/Pricing'));
const Contact = lazy(() => import('./pages/Contact'));
const InfoPage = lazy(() => import('./pages/InfoPage'));
const AdminPayments = lazy(() => import('./pages/AdminPayments'));

const infoPages = ['privacy', 'terms', 'refunds', 'security', 'about'];

const appRoutes = [
  { path: '/dashboard', title: 'Dashboard', element: <Dashboard /> },
  { path: '/clients', title: 'Clients', element: <Clients /> },
  { path: '/clients/:id', title: 'Client Details', element: <ClientDetail /> },
  { path: '/projects', title: 'Projects', element: <Projects /> },
  { path: '/projects/:id', title: 'Project Details', element: <ProjectDetail /> },
  { path: '/tasks', title: 'Tasks', element: <Tasks /> },
  { path: '/invoices', title: 'Invoices', element: <Invoices /> },
  { path: '/invoices/:id', title: 'Invoice Details', element: <InvoiceDetail /> },
  { path: '/settings', title: 'Settings', element: <Settings /> },
  { path: '/admin/payments', title: 'Payments', element: <AdminPayments /> },
];

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center" role="status" aria-label="Loading">
      <Loader2 size={28} className="text-violet-500 animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/p/:token" element={<PublicProject />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/contact" element={<Contact />} />
        {infoPages.map((page) => (
          <Route key={page} path={`/${page}`} element={<InfoPage page={page} />} />
        ))}

        {appRoutes.map(({ path, title, element }) => (
          <Route key={path} element={<AppLayout title={title} />}>
            <Route path={path} element={<Suspense fallback={<PageLoader />}>{element}</Suspense>} />
          </Route>
        ))}

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
