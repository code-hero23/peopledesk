import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

// Redirects Admins away from Employee routes
export const EmployeeGuard = () => {
    const { user } = useSelector((state) => state.auth);
    const location = useLocation();

    if (user && user.role === 'ANALYZER') {
        return <Navigate to="/admin/call-reports" replace />;
    }

    if (user && ['ADMIN', 'BUSINESS_HEAD', 'HR', 'ACCOUNTS_MANAGER'].includes(user.role)) {
        return <Navigate to="/admin-dashboard" replace />;
    }

    if (user && user.role === 'FRONT_DESK_MANAGER' && location.pathname !== '/dashboard/visitors-record') {
        return <Navigate to="/dashboard/visitors-record" replace />;
    }

    if (user && (user.designation || '').toUpperCase().includes('CARPENTER MANAGEMENT') && location.pathname !== '/dashboard/carpenter-management') {
        return <Navigate to="/dashboard/carpenter-management" replace />;
    }

    return <Outlet />;
};

// Redirects Root URL based on Role
export const RootRedirect = () => {
    const { user } = useSelector((state) => state.auth);

    if (user && user.role === 'FRONT_DESK_MANAGER') {
        return <Navigate to="/dashboard/visitors-record" replace />;
    } else if (user && (user.designation || '').toUpperCase().includes('CARPENTER MANAGEMENT')) {
        return <Navigate to="/dashboard/carpenter-management" replace />;
    } else if (user && (['ADMIN', 'BUSINESS_HEAD', 'HR', 'AE_MANAGER'].includes(user.role) || (user.designation || '').toUpperCase().includes('AE MANAGER'))) {
        return <Navigate to="/admin-dashboard" replace />;
    } else if (user && user.role === 'ACCOUNTS_MANAGER') {
        return <Navigate to="/admin/vouchers" replace />;
    } else if (user && user.role === 'ANALYZER') {
        return <Navigate to="/admin/call-reports" replace />;
    }

    // Default to employee dashboard
    return <Navigate to="/dashboard" replace />;
};

// Guards AE Live Tracker: strictly hides & blocks regular Employee AEs.
// Only AE Managers, Admin, Super Admin, BH, and HR can access.
export const AELiveTrackerGuard = () => {
    const { user } = useSelector((state) => state.auth);

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    const role = (user?.role || '').toUpperCase();
    const designation = (user?.designation || '').toUpperCase();

    const isAuthorizedManager = [
        'ADMIN', 'SUPER_ADMIN', 'BUSINESS_HEAD', 'AE_MANAGER', 'HR'
    ].includes(role) ||
        designation === 'AE MANAGER' ||
        designation === 'AR MANAGER' ||
        designation.includes('AE MANAGER') ||
        designation.includes('AR MANAGER');

    if (!isAuthorizedManager) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
};

