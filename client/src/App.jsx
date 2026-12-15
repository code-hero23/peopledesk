import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import Login from './pages/Login';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import Overview from './pages/employee/Overview';
import MyWorkLogs from './pages/employee/MyWorkLogs';
import MyRequests from './pages/employee/MyRequests';
import MyAttendance from './pages/employee/MyAttendance';
import MySalary from './pages/employee/MySalary';
import AdminDashboard from './pages/AdminDashboard';
import Approvals from './pages/admin/Approvals';
import ManageEmployees from './pages/admin/ManageEmployees';
import WorkLogs from './pages/admin/WorkLogs';
import Attendance from './pages/admin/Attendance';
import AttendanceVerification from './pages/admin/AttendanceVerification';
import VisitRequests from './pages/admin/VisitRequests';
import PopupManagement from './pages/admin/PopupManagement';
import PerformanceAnalytics from './pages/admin/PerformanceAnalytics';
import AnnouncementManagement from './pages/admin/AnnouncementManagement';
import SalarySettings from './pages/admin/SalarySettings';
import WFHRequestForm from './pages/employee/WFHRequestForm';
import WFHManagement from './pages/admin/WFHManagement';
import ExpenseHub from './pages/employee/ExpenseHub';
import ExpenseHubB from './pages/employee/ExpenseHubB';
import VoucherManagement from './pages/admin/VoucherManagement';
import CRECallReports from './pages/employee/CRECallReports';
import AdminCallReports from './pages/admin/AdminCallReports';
import PerformanceManagement from './pages/admin/PerformanceManagement';
import MyKPIScoreboard from './pages/employee/MyKPIScoreboard';
import VisitorRecordBook from './pages/employee/VisitorRecordBook';
import Helpdesk from './pages/employee/Helpdesk';
import HelpdeskManagement from './pages/admin/HelpdeskManagement';
import SeatingLayout from './pages/admin/SeatingLayout';
import OverviewDashboard from './pages/admin/OverviewDashboard';
import SiteAssignments from './pages/admin/SiteAssignments';
import MySiteAssignments from './pages/employee/MySiteAssignments';
import AELiveTracker from './pages/admin/AELiveTracker';
import MyLocationHistory from './pages/employee/MyLocationHistory';

import OSCDirectory from './pages/OSCDirectory';
import DecoraAI from './pages/DecoraAI';
import Layout from './components/MainLayout';
import PrivateRoute from './components/PrivateRoute';
import PWAFresher from './components/PWAFresher';
import SupportButton from './components/common/SupportButton';
import EmployeeAttendanceDetail from './pages/admin/EmployeeAttendanceDetail';
import CallSyncDeviceSetup from './components/CallSyncDeviceSetup';
import CarpenterManagement from './pages/employee/CarpenterManagement';
import { getCallLogPlugin } from './utils/capacitorPlugins';

import PublicEventHub from './pages/public/PublicEventHub';
import PublicGameRegistration from './pages/public/PublicGameRegistration';

import { EmployeeGuard, RootRedirect, AELiveTrackerGuard } from './components/RoleGuards';
import AELocationWatcher from './components/AELocationWatcher';

function App() {
  const [isAEManagerApp, setIsAEManagerApp] = useState(false);
  const [isDriverApp, setIsDriverApp] = useState(import.meta.env.VITE_APP_FLAVOR === 'driver');
  const [flavorChecked, setFlavorChecked] = useState(!Capacitor.isNativePlatform() || import.meta.env.VITE_APP_FLAVOR === 'driver');

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    if (import.meta.env.VITE_APP_FLAVOR === 'driver') {
      setIsDriverApp(true);
      setFlavorChecked(true);
      return;
    }
    const detectFlavor = async () => {
      try {
        const plugin = getCallLogPlugin();
        if (plugin && plugin.getAppInfo) {
          const info = await plugin.getAppInfo();
          if (info?.isAEManager || (info?.packageName && info.packageName.toLowerCase().includes('aemanager'))) {
            setIsAEManagerApp(true);
          }
          if (info?.isDriver || (info?.packageName && info.packageName.toLowerCase().includes('driver'))) {
            setIsDriverApp(true);
          }
        }
      } catch (e) {
        console.warn('Could not detect app flavor:', e);
      } finally {
        setFlavorChecked(true);
      }
    };
    detectFlavor();
  }, []);

  if (Capacitor.isNativePlatform() && !flavorChecked) {
    return null;
  }

  // Native Call Sync APK (com.peopledesk.app) always opens directly into the Call Sync Device Activation screen
  if (Capacitor.isNativePlatform() && !isAEManagerApp && !isDriverApp) {
    return (
      <>
        <ToastContainer position="top-right" autoClose={3000} />
        <CallSyncDeviceSetup />
      </>
    );
  }

  return (
    <>
      <PWAFresher />
      <ToastContainer position="top-right" autoClose={3000} />
      <Router>
        <AELocationWatcher />
        <Routes>
          {/* Public Zero-Login Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/call-sync-setup" element={<CallSyncDeviceSetup />} />
          <Route path="/games-hub" element={<PublicEventHub />} />
          <Route path="/events-hub" element={<PublicEventHub />} />
          <Route path="/register" element={<PublicGameRegistration />} />
          <Route path="/register/:id" element={<PublicGameRegistration />} />

          <Route path="" element={<PrivateRoute />}>
            <Route element={<Layout />}>

              {/* Employee Routes - Protected from Admins */}
              <Route element={<EmployeeGuard />}>
                <Route path="/dashboard" element={<Overview />} />
                <Route path="/dashboard/worklogs" element={<MyWorkLogs />} />
                <Route path="/dashboard/requests" element={<MyRequests />} />
                <Route path="/dashboard/site-assignments" element={<MySiteAssignments />} />
                <Route element={<AELiveTrackerGuard />}>
                  <Route path="/dashboard/my-location-history" element={<MyLocationHistory />} />
                </Route>
                <Route path="/dashboard/attendance" element={<MyAttendance />} />
                <Route path="/dashboard/salary" element={<MySalary />} />
                <Route path="/dashboard/wfh" element={<WFHRequestForm />} />
                <Route path="/dashboard/expenses" element={<ExpenseHubB />} />
                <Route path="/dashboard/expenses-b" element={<Navigate to="/dashboard/expenses" replace />} />
                <Route path="/dashboard/call-reports" element={<CRECallReports />} />
                <Route path="/dashboard/visitors-record" element={<VisitorRecordBook />} />
                <Route path="/dashboard/kpi-scoreboard" element={<MyKPIScoreboard />} />
                <Route path="/dashboard/carpenter-management" element={<CarpenterManagement />} />
                <Route path="/dashboard/helpdesk" element={<Helpdesk />} />
                <Route path="/seating" element={<SeatingLayout />} />
              </Route>

              {/* Admin Routes */}
              <Route path="/admin-dashboard" element={<AdminDashboard />} />
              <Route path="/admin/overview" element={<OverviewDashboard />} />
              <Route element={<AELiveTrackerGuard />}>
                <Route path="/admin/live-tracker" element={<AELiveTracker />} />
              </Route>
              <Route path="/admin/approvals" element={<Approvals />} />
              <Route path="/admin/expenses" element={<ExpenseHubB />} />
              <Route path="/admin/expenses-b" element={<Navigate to="/admin/expenses" replace />} />
              <Route path="/admin/vouchers" element={<ExpenseHubB />} />
              <Route path="/admin/visit-requests" element={<VisitRequests />} />
              <Route path="/admin/site-assignments" element={<SiteAssignments />} />
              <Route path="/admin/carpenter-management" element={<CarpenterManagement />} />
              <Route path="/admin/ae-manager" element={<Navigate to="/admin/site-assignments" replace />} />
              <Route path="/ae-manager" element={<Navigate to="/admin/site-assignments" replace />} />
              <Route path="/admin/visitors-record" element={<VisitorRecordBook />} />
              <Route path="/admin/employees" element={<ManageEmployees />} />
              <Route path="/admin/employees/:id/attendance" element={<EmployeeAttendanceDetail />} />
              <Route path="/admin/worklogs" element={<WorkLogs />} />
              <Route path="/admin/attendance" element={<Attendance />} />
              <Route path="/admin/attendance-verification" element={<AttendanceVerification />} />
              <Route path="/admin/factory-staff-verification" element={<AttendanceVerification mode="factory-staff" />} />
              <Route path="/admin/driver-verification" element={<AttendanceVerification mode="factory-staff" />} />
              <Route path="/admin/popup-management" element={<PopupManagement />} />
              <Route path="/admin/analytics" element={<PerformanceAnalytics />} />
              <Route path="/admin/announcements" element={<AnnouncementManagement />} />
              <Route path="/admin/salary-settings" element={<SalarySettings />} />
              {/* <Route path="/admin/wfh" element={<WFHManagement />} /> */}
              <Route path="/admin/call-reports" element={<AdminCallReports />} />
              <Route path="/admin/performance" element={<PerformanceManagement />} />
              <Route path="/admin/helpdesk" element={<HelpdeskManagement />} />
              <Route path="/admin/seating" element={<SeatingLayout />} />

              <Route path="/osc-directory" element={<OSCDirectory />} />
              <Route path="/decora-ai" element={<DecoraAI />} />
            </Route>

            {/* Smart Root Redirect */}
            <Route path="/" element={<RootRedirect />} />
          </Route>
        </Routes>
      </Router>
    </>
  );
}

export default App;
