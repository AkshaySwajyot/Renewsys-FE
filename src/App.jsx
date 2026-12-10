import React, { useEffect, useState,lazy,Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation, Link } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LoginForm from './components/LoginForm';
// import OperatorDashboard from './components/dashboards/OperatorDashboard';
import AVPDashboard from './components/dashboards/AVPDashboard';
import MasterDashboard from './components/dashboards/MasterDashboard';
import InspectionFormList from './components/InspectionFormList';
import FormDashboard from './components/dashboards/FormDashboard';
import PrintingInspectionForm from './components/forms/printing-inspection-form/PrintingInspectionForm';
import LineClearanceForm from './components/forms/line_clearance_form/LineClearanceForm';
import { AuthProvider, useAuth } from './components/context/AuthContext';
import { CalendarProvider } from './components/context/CalendarContext';
import QADashboard from './components/dashboards/QADashboard';
import Chatbot from './components/Chatbot';
import CoatingInspectionForm from './components/forms/fair-coating/CoatingInspectionForm';
import QualityInspectionForm from './components/forms/qulality _inspection_form/QualityInspectionForm';
import ProtectedRoute from './components/ProtectedRoute';
import CalendarLayout from './components/calendar/CalendarLayout';
import CalendarView from './components/calendar/CalendarView';
import './App.css';
import logo from './assets/Qsutra_RMS_White_Logo_Small.png';
import LogoManagement from './components/dashboards/admin/LogoManagement';
import LandingPage from './pages/LandingPage';
import { AuthProvider as MOCAuthProvider } from './MOC/auth/AuthContext';
import { NotificationProvider } from './components/NotificationManager';
import MOCLayout from './MOC/pages/Layout';
import MOCDashboard from './MOC/pages/Dashboard';
import MOCProfile from './MOC/pages/Profile';
import MOCSuperAdminDashboard from './MOC/pages/SuperAdminDashboard';
import MOCAdminDashboard from './MOC/pages/AdminDashboard';
import MOCInitiate from './MOC/pages/MOCInitiate';
import MOCReview from './MOC/pages/MOCReview';
import MOCApproval from './MOC/pages/MOCApproval';
import MOCExecution from './MOC/pages/MOCExecution';
import MOCVerification from './MOC/pages/MOCVerification';
import MOCTracking from './MOC/pages/MOCTracking';
import MOCAnnexureLanding from './MOC/pages/AnnexureLanding';
import MOCRequireAnnexureAccess from './MOC/auth/RequireAnnexureAccess';
import LandingPage1 from './pages/LandingPage1';
import Navbar from './components/Navbar';
import EightDLanding from './components/EightDLanding';
import RenewSysDash from './pages/RenewSysDash';
import Annexure1 from './components/comform/Annexure1';
import AnnexureLanding from './components/comform/AnnexureLandingHeat';
import IPDashboard from "./components/dashboards/IPDashboard"; 
import FGDashboard from "./components/dashboards/FGDashboard";
import PADashboard from "./components/dashboards/PADashboard";

// import FAIPreview from './components/comform/FAIPreview';

// import ConicalMixingDashboard from ""./components/comform/ConicalMixingDash";
import ConicalMixingDashboard from './components/comform/ConicalMixingDash';

import EVAEncapsulant from './components/comform/EVAEncapsulant';
import POEEncapsulant from './components/comform/POEEncapsulant';
import EPEEncapsulant from './components/comform/EPEEncapsulant';



const FAIDash = lazy(() => import("./components/comform/FAIDash"));
const FAIForm = lazy(() => import("./components/comform/FAIForm"));
const FAIPreview = lazy(() => import("./components/comform/FAIPreview"));


// ✅ NEW: Import line dashboards
// import BE1Dashboard from './components/dashboards/BE1Dashboard';
// import BE2Dashboard from './components/dashboards/BE2Dashboard';
// import BE6Dashboard from './components/dashboards/BE6Dashboard';

import OperatorDashboard from './components/comform/OperatorDashboard';

import ReminderPopup from './components/ReminderPopup';

// Import role utilities
import {
  getDashboardPath,
  getRoleDisplayName,
  isOperator,
  isQA,
  isAVP,
  isMaster,
  isManager,
  isAdmin,
  isSiteSupervisor,
  isOperatorPOE,
  isOperatorEPE,
  isOperatorBE,
   isQualityAnalyst,  
  isProductionSupervisor 
} from './components/utils/roleUtils';

import logoUrl from './assets/JSWSTEEL.NS-5d2dda26.png';

// Forum components
import GroupThreads from './components/forum/GroupManagementModal';

// Footer component
const Footer = () => {
  return null;
};

const InspectionFormLayout = ({ user, onLogout, children }) => {
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <div className="flex-grow">{children}</div>
      <Footer />
      {user && <Chatbot user={user} />}
    </div>
  );
};

const Layout = ({ children, user }) => {
  const location = useLocation();
  const isMocRoute = location.pathname.startsWith('/moc');
  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-grow">{children}</div>
      {!isMocRoute && <Footer />}
    </div>
  );
};

// Bridge: Provide MOC auth context and mount MOC routes under main Router
const MOCBridge = ({ user, onLogout }) => (
  <NotificationProvider>
    <MOCAuthProvider>
      <MOCLayout user={user} onLogout={onLogout} />
    </MOCAuthProvider>
  </NotificationProvider>
);

const isMocAllowed = (user) => {
  if (!user) return false;

  const userRole = typeof user?.role === 'object' ? user?.role?.name : user?.role;
  const userDepartment = typeof user?.department === 'object' ? user?.department?.name : user?.department;

  const normalizedRole = (userRole || '').toUpperCase().trim();
  const normalizedDepartment = (userDepartment || '').toUpperCase().trim();

  const isAdmin = normalizedRole === 'ADMIN' || normalizedRole === 'SUPERADMIN';
  const isInitiator = normalizedRole === 'INITIATOR';
  const isHOD = normalizedRole === 'HOD';
  const isPlantHOD = normalizedRole === 'PLANT_HOD';
  const isHeadOps = normalizedRole === 'HEAD_OPERATIONS';
  const isHeadMech = normalizedRole === 'HEAD_MECH_MAINTENANCE';
  const isOperationsDept = normalizedDepartment === 'OPERATIONS';



  return (
    isAdmin ||
    isInitiator ||
    isHOD ||
    isPlantHOD ||
    (isOperationsDept && (isHeadOps || isHeadMech))
  );
};

const AuthRouter = () => {
  const { user, isAuthenticated, logout, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (loading) return;

    if (isAuthenticated) {
      if (location.pathname === '/') {
        const dashboardPath = getDashboardPath(user);
        if (dashboardPath !== '/') {
          navigate(dashboardPath, { replace: true });
        }
      }
    } else {
      if (location.pathname !== '/') {
        navigate('/', { replace: true });
      }
    }
  }, [isAuthenticated, user, loading, navigate, location.pathname]);

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">Loading...</div>
      </Layout>
    );
  }

  return (
    <Routes>
      {/* Authentication Routes */}
      <Route
        path="/"
        element={
          <Layout>
            <LoginPage />
          </Layout>
        }
      />

      {/* Mount MOC at /moc protected by main auth */}
      <Route
        path="/moc/*"
        element={
          <ProtectedRoute requireAuth={true} isAllowed={isMocAllowed(user)}>
            <MOCBridge user={user} onLogout={logout} />
          </ProtectedRoute>
        }
      >
        <Route index element={<MOCDashboard />} />
        <Route path="profile" element={<MOCProfile />} />
        <Route path="superadmin" element={<MOCSuperAdminDashboard />} />
        <Route path="admin" element={<MOCAdminDashboard />} />
        <Route path="moc/initiate" element={<MOCInitiate />} />
        <Route path="moc/review/:id" element={<MOCReview />} />
        <Route path="moc/approval/:id" element={<MOCApproval />} />
        <Route path="moc/execution/:id" element={<MOCExecution />} />
        <Route path="moc/verification/:id" element={<MOCVerification />} />
        <Route path="moc/tracking" element={<MOCTracking />} />
        <Route
          path="annexure"
          element={
            <MOCRequireAnnexureAccess>
              <MOCAnnexureLanding />
            </MOCRequireAnnexureAccess>
          }
        />
        <Route
          path="annexure/:id"
          element={
            <MOCRequireAnnexureAccess>
              <MOCAnnexureLanding />
            </MOCRequireAnnexureAccess>
          }
        />
      </Route>

      <Route
        path="/forum"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <GroupThreads />
            </Navbar>
          </ProtectedRoute>
        }
      />

      {/* User Profile & Laptop Face Biometric Settings */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <MOCProfile user={user} />
            </Navbar>
          </ProtectedRoute>
        }
      />

      {/* ✅ NEW: LINE-BASED DASHBOARDS */}
      {/* // ✅ UPDATED: Site Supervisor Route - Redirect directly to OperatorDashboard */}
<Route
  path="/dashboard/site-supervisor"
  element={
    <ProtectedRoute requireAuth={true} isAllowed={isSiteSupervisor(user?.role)}>
      <Navbar user={user} onLogout={logout}>
        <OperatorDashboard user={user} onLogout={logout} />
      </Navbar>
    </ProtectedRoute>
  }
/>

{/* // Add this import at the top with other lazy imports */}

{/* // Add this route in the Routes section (around line 400-450 in your App.js) */}
<Route
  path="/faidash"
  element={
    <ProtectedRoute requireAuth={true}>
      <Navbar user={user} onLogout={logout}>
        <Suspense fallback={<div className="p-6 text-center">Loading First Article Inspection...</div>}>
          <FAIDash />
        </Suspense>
      </Navbar>
    </ProtectedRoute>
  }
/>


<Route
  path="/fai-form"
  element={
    <ProtectedRoute requireAuth={true}>
      <Navbar user={user} onLogout={logout}>
        <Suspense fallback={<div className="p-6 text-center">Loading FAI Form...</div>}>
          <FAIForm />
        </Suspense>
      </Navbar>
    </ProtectedRoute>
  }
/>

<Route
  path="/fai-preview"
  element={
    <ProtectedRoute requireAuth={true}>
      <Navbar user={user} onLogout={logout}>
        <Suspense fallback={<div className="p-6 text-center">Loading FAI Preview...</div>}>
          <FAIPreview />
        </Suspense>
      </Navbar>
    </ProtectedRoute>
  }
/>

      <Route
        path="/dashboard/be1"
        element={
          <ProtectedRoute requireAuth={true} isAllowed={isOperatorPOE(user?.role)}>
            <Navbar user={user} onLogout={logout}>
              <OperatorDashboard user={user} onLogout={logout} />
            </Navbar>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/be2"
        element={
          <ProtectedRoute requireAuth={true} isAllowed={isOperatorEPE(user?.role)}>
            <Navbar user={user} onLogout={logout}>
              <OperatorDashboard user={user} onLogout={logout} />
            </Navbar>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/be6"
        element={
          <ProtectedRoute requireAuth={true} isAllowed={isOperatorBE(user?.role)}>
            <Navbar user={user} onLogout={logout}>
              <OperatorDashboard user={user} onLogout={logout} />
            </Navbar>
          </ProtectedRoute>
        }
      />

      {/* OLD DEPARTMENT DASHBOARDS (COMMENTED OUT) */}
      
      <Route
        path=""
        element={
          <ProtectedRoute requireAuth={true}>
            <IPDashboard user={user} onLogout={logout} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/fg"
        element={
          <ProtectedRoute requireAuth={true}>
            <FGDashboard user={user} onLogout={logout} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/pa"
        element={
          <ProtectedRoute requireAuth={true}>
            <PADashboard user={user} onLogout={logout} />
          </ProtectedRoute>
        }
      />

      {/* // Add import */}

{/* // Add this route (replace the individual ones) */}
<Route
  path="/conical-mixing/dashboard"
  element={
    <ProtectedRoute requireAuth={true} 
      isAllowed={isQualityAnalyst(user?.role) || isProductionSupervisor(user?.role)}>
      <Navbar user={user} onLogout={logout}>
        <ConicalMixingDashboard user={user} />
      </Navbar>
    </ProtectedRoute>
  }
/>

{/* // Also add placeholder routes for the form links */}
<Route
  path="/forms/conical-mixing/:type"
  element={
    <ProtectedRoute requireAuth={true}>
      <Navbar user={user} onLogout={logout}>
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-4">Conical Mixing Form - Coming Soon</h2>
          <p>This form implementation is in development.</p>
        </div>
      </Navbar>
    </ProtectedRoute>
  }
/>
     

{/* Conical Mixing Forms */}
<Route
  path="/forms/conical-mixing/eva"
  element={
    <ProtectedRoute requireAuth={true}>
      <Navbar user={user} onLogout={logout}>
        <EVAEncapsulant />
      </Navbar>
    </ProtectedRoute>
  }
/>

<Route
  path="/forms/conical-mixing/poe"
  element={
    <ProtectedRoute requireAuth={true}>
      <Navbar user={user} onLogout={logout}>
        <POEEncapsulant />
      </Navbar>
    </ProtectedRoute>
  }
/>

<Route
  path="/forms/conical-mixing/epe"
  element={
    <ProtectedRoute requireAuth={true}>
      <Navbar user={user} onLogout={logout}>
        <EPEEncapsulant />
      </Navbar>
    </ProtectedRoute>
  }
/>

      {/* Main Admin Dashboard */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute requireAuth={true}>
            <FormDashboard user={user} onLogout={logout} />
          </ProtectedRoute>
        }
      />

      {/* Calendar Route */}
      <Route
        path="/calendar"
        element={
          <ProtectedRoute requireAuth={true}>
            <CalendarProvider>
              <CalendarLayout user={user} onLogout={logout}>
                <CalendarView />
              </CalendarLayout>
            </CalendarProvider>
          </ProtectedRoute>
        }
      />

      {/* 8D Problem Solving Route */}
      <Route
        path="/forms/8d"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <div className="flex flex-col h-screen">
                <main className="flex-1 overflow-y-auto bg-gray-50 shadow-inner px-6 pb-12">
                  <LandingPage1 />
                </main>
              </div>
            </Navbar>
          </ProtectedRoute>
        }
      />

      {/* Legacy role-based routes (COMMENTED OUT) */}
      
      <Route
        path="/operator"
        element={
          isOperator(user?.role) ? (
            <Layout user={user}>
              <OperatorDashboard user={user} onLogout={logout} />
            </Layout>
          ) : (
            <Navigate to="/" replace />
          )
        }
      />

      <Route
        path="/qa"
        element={
          isQA(user?.role) ? (
            <Layout user={user}>
              <QADashboard user={user} onLogout={logout} />
            </Layout>
          ) : (
            <Navigate to="/" replace />
          )
        }
      />

      <Route
        path="/avp"
        element={
          isAVP(user?.role) ? (
            <Layout user={user}>
              <AVPDashboard user={user} onLogout={logout} />
            </Layout>
          ) : (
            <Navigate to="/" replace />
          )
        }
      />

      <Route path="/master" element={
          isMaster(user?.role) ? (
            <Layout user={user}>
              <MasterDashboard user={user} onLogout={logout} />
            </Layout>
          ) : <Navigate to="/" replace />
        } />

      <Route
        path="/manager"
        element={
          isManager(user?.role) ? (
            <Layout user={user}>
              <MasterDashboard user={user} onLogout={logout} />
            </Layout>
          ) : (
            <Navigate to="/" replace />
          )
        }
      />

      <Route
        path="/admin"
        element={
          isAdmin(user?.role) ? (
            <Layout user={user}>
              <MasterDashboard user={user} onLogout={logout} />
            </Layout>
          ) : (
            <Navigate to="/" replace />
          )
        }
      />
      

      {/* Form Lists */}
      <Route
        path="/forms/:formType"
        element={
          <ProtectedRoute requireAuth={true}>
            <InspectionFormList user={user} onLogout={logout} />
          </ProtectedRoute>
        }
      />

      {/* Coating Inspection Forms */}
      <Route
        path="/forms/coating/new"
        element={
          <ProtectedRoute requireAuth={true}>
            <InspectionFormLayout user={user} onLogout={logout}>
              <Navbar user={user} onLogout={logout}>
                <CoatingInspectionForm isNew={true} />
              </Navbar>
            </InspectionFormLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/forms/coating/:id"
        element={
          <ProtectedRoute requireAuth={true}>
            <InspectionFormLayout user={user} onLogout={logout}>
              <Navbar user={user} onLogout={logout}>
                <CoatingInspectionForm />
              </Navbar>
            </InspectionFormLayout>
          </ProtectedRoute>
        }
      />

      {/* Printing Forms */}
      <Route
        path="/forms/printing/new"
        element={
          <ProtectedRoute requireAuth={true}>
            <InspectionFormLayout user={user} onLogout={logout}>
              <PrintingInspectionForm isNew={true} />
            </InspectionFormLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/forms/printing/:id"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <PrintingInspectionForm />
            </Navbar>
          </ProtectedRoute>
        }
      />

      {/* Line Clearance Forms */}
      <Route
        path="/forms/clearance/new"
        element={
          <ProtectedRoute requireAuth={true}>
            <InspectionFormLayout user={user} onLogout={logout}>
              <LineClearanceForm isNew={true} />
            </InspectionFormLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/forms/clearance/:id"
        element={
          <ProtectedRoute requireAuth={true}>
            <InspectionFormLayout user={user} onLogout={logout}>
              <LineClearanceForm />
            </InspectionFormLayout>
          </ProtectedRoute>
        }
      />

      {/* RenewSys Routes */}
      <Route
        path="/dashboard/renewsys"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <RenewSysDash />
            </Navbar>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/ttf-production"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <Annexure1 />
            </Navbar>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/form"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <AnnexureLanding />
            </Navbar>
          </ProtectedRoute>
        }
      />

      {/* Quality Inspection Forms */}
      <Route
        path="/forms/quality/new"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <QualityInspectionForm isNew={true} />
            </Navbar>
          </ProtectedRoute>
        }
      />
      <Route
        path="/forms/quality/:id"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <QualityInspectionForm />
            </Navbar>
          </ProtectedRoute>
        }
      />

      {/* Legacy Routes */}
      <Route
        path="/line-clearance-form"
        element={
          <ProtectedRoute requireAuth={true}>
            <InspectionFormLayout user={user} onLogout={logout}>
              <LineClearanceForm isNew={true} />
            </InspectionFormLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/line-clearance-form/:id"
        element={
          <ProtectedRoute requireAuth={true}>
            <InspectionFormLayout user={user} onLogout={logout}>
              <LineClearanceForm />
            </InspectionFormLayout>
          </ProtectedRoute>
        }
      />

      {/* 8D Problem Solving Route */}
      <Route
        path="/eightdflow"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <EightDLanding />
            </Navbar>
          </ProtectedRoute>
        }
      />

      {/* Test & Heat Landing */}
      <Route
        path="/forms/just-landing"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <div className="flex flex-col h-screen">
                <main className="flex-1 overflow-y-auto bg-gray-50 shadow-inner px-6 pb-12">
                  <LandingPage />
                </main>
              </div>
            </Navbar>
          </ProtectedRoute>
        }
      />

      {/* ✅ Placeholder routes for new forms (prevent 404) */}
      <Route
        path="/forms/poe-encapsulation"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <div className="p-6 text-center text-gray-600">
                <h2 className="text-xl font-semibold mb-2">POE Encapsulation Form</h2>
                <p>Form implementation coming soon...</p>
              </div>
            </Navbar>
          </ProtectedRoute>
        }
      />
      <Route
        path="/forms/epe-encapsulation"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <div className="p-6 text-center text-gray-600">
                <h2 className="text-xl font-semibold mb-2">EPE Encapsulation Form</h2>
                <p>Form implementation coming soon...</p>
              </div>
            </Navbar>
          </ProtectedRoute>
        }
      />
      <Route
        path="/forms/backsheet-inspection"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <div className="p-6 text-center text-gray-600">
                <h2 className="text-xl font-semibold mb-2">Back Sheet Inspection Form</h2>
                <p>Form implementation coming soon...</p>
              </div>
            </Navbar>
          </ProtectedRoute>
        }
      />
      <Route
        path="/forms/goods-inward"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <div className="p-6 text-center text-gray-600">
                <h2 className="text-xl font-semibold mb-2">Finished Goods Inward Form</h2>
                <p>Form implementation coming soon...</p>
              </div>
            </Navbar>
          </ProtectedRoute>
        }
      />
      <Route
        path="/forms/internal-audit"
        element={
          <ProtectedRoute requireAuth={true}>
            <Navbar user={user} onLogout={logout}>
              <div className="p-6 text-center text-gray-600">
                <h2 className="text-xl font-semibold mb-2">Process Audit Form</h2>
                <p>Form implementation coming soon...</p>
              </div>
            </Navbar>
          </ProtectedRoute>
        }
      />

      {/* Catch-all route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

// Login Page
const LoginPage = () => {
  const { login } = useAuth();

  const handleLogin = (userData) => {
    login(userData);
  };

  return <LoginForm onLogin={handleLogin} />;
};

// Main app with auth context provider
const App = () => {
  return (
    <AuthProvider>
      <Router>
        <ReminderPopup />
        <AuthRouter />
      </Router>
    </AuthProvider>
  );
};

export default App;