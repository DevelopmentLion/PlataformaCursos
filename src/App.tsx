import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Header from './components/Header';
import Home from './pages/Home';
import CourseDetail from './pages/CourseDetail';
import Search from './pages/Search';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Cart from './pages/Cart';
import PaymentCheckout from './pages/PaymentCheckout';
import PaymentResult from './pages/PaymentResult';
import CreateCourse from './pages/CreateCourse';
import CourseContentManager from './pages/CourseContentManager';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import InstructorDashboard from './pages/InstructorDashboard';
import InstructorProfile from './pages/InstructorProfile';
import ResourceManager from './pages/ResourceManager';
import VerifyCertificate from './pages/VerifyCertificate';
import { DashboardRedirect, RoleRoute } from './components/RoleRoute';
import { COURSE_MANAGER_ROLES } from './utils/authRoutes';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#00FF00',
      light: '#00FF66',
      dark: '#00CC00',
      contrastText: '#000000',
    },
    secondary: {
      main: '#00E5FF',
      light: '#66F4FF',
      dark: '#00B8D4',
    },
    background: {
      default: '#0D0D0D',
      paper: '#1A1A1A',
    },
    text: {
      primary: '#FFFFFF',
      secondary: '#B0B0B0',
    },
  },
  typography: {
    fontFamily: '"Poppins", "Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontWeight: 800,
    },
    h2: {
      fontWeight: 800,
    },
    h3: {
      fontWeight: 700,
    },
    h4: {
      fontWeight: 700,
    },
    h5: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
    },
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <CartProvider>
          <Router>
            <Header />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/course" element={<CourseDetail />} />
              <Route path="/course/:id" element={<CourseDetail />} />
              <Route path="/search" element={<Search />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              {/* Verificador público: no requiere inicio de sesión ni registro */}
              <Route path="/verificar-certificado" element={<VerifyCertificate />} />
              <Route path="/verificar-certificado/:folio" element={<VerifyCertificate />} />
              <Route
                path="/dashboard"
                element={
                  <RoleRoute allowed={['student']}>
                    <Dashboard />
                  </RoleRoute>
                }
              />
              <Route path="/cart" element={<Cart />} />
              <Route path="/pago/resultado" element={<PaymentResult />} />
              <Route path="/pago/:orderId" element={<PaymentCheckout />} />
              {/* Compatibilidad: /admin lleva al panel que corresponde al rol */}
              <Route path="/admin" element={<DashboardRedirect />} />
              <Route
                path="/admin/super"
                element={
                  <RoleRoute allowed={['super_admin']}>
                    <SuperAdminDashboard />
                  </RoleRoute>
                }
              />
              <Route
                path="/admin/instructor"
                element={
                  <RoleRoute allowed={['instructor']}>
                    <InstructorDashboard />
                  </RoleRoute>
                }
              />
              <Route
                path="/admin/instructor/profile"
                element={
                  <RoleRoute allowed={['instructor']}>
                    <InstructorProfile />
                  </RoleRoute>
                }
              />
              <Route
                path="/admin/courses/create"
                element={
                  <RoleRoute allowed={COURSE_MANAGER_ROLES}>
                    <CreateCourse />
                  </RoleRoute>
                }
              />
              <Route
                path="/admin/courses/edit/:id"
                element={
                  <RoleRoute allowed={COURSE_MANAGER_ROLES}>
                    <CreateCourse />
                  </RoleRoute>
                }
              />
              <Route
                path="/admin/courses/:id/content"
                element={
                  <RoleRoute allowed={COURSE_MANAGER_ROLES}>
                    <CourseContentManager />
                  </RoleRoute>
                }
              />
              <Route
                path="/admin/courses/:id/resources"
                element={
                  <RoleRoute allowed={COURSE_MANAGER_ROLES}>
                    <ResourceManager />
                  </RoleRoute>
                }
              />
              {/* Gestión global de recursos (sin curso asociado) */}
              <Route
                path="/admin/resources"
                element={
                  <RoleRoute allowed={COURSE_MANAGER_ROLES}>
                    <ResourceManager />
                  </RoleRoute>
                }
              />
              <Route
                path="/resources"
                element={
                  <RoleRoute allowed={COURSE_MANAGER_ROLES}>
                    <ResourceManager />
                  </RoleRoute>
                }
              />
            </Routes>
          </Router>
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
