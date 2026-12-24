import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { toast } from 'react-toastify';
import {
    Hammer,
    BarChart3,
    Plus,
    Search,
    Calendar,
    Edit3,
    Pencil,
    PenTool,
    Trash2,
    Camera,
    CheckCircle2,
    AlertCircle,
    RefreshCw,
    X,
    ZoomIn,
    HardHat,
    Phone,
    TrendingUp,
    MapPin,
    FileText,
    Eye,
    Clock,
    AlertTriangle,
    Download,
    Wallet,
    IndianRupee,
    Receipt,
    Building2,
    UserCheck,
    FileSpreadsheet,
    Link2,
    ArrowUpRight,
    ExternalLink,
    UploadCloud,
    FolderSync,
    Check,
    Sparkles,
    Users,
    ArrowRightLeft,
    History,
    BellRing,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';
import {
    getCarpenterRecords,
    createCarpenterRecord,
    updateCarpenterRecord,
    deleteCarpenterRecord,
    reset as resetCarpenter
} from '../../features/carpenter/carpenterSlice';

const STATUS_OPTIONS = [ 
    { value: 'ALL', label: 'All Projects' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'ASSIGNED', label: 'Assigned' },
    { value: 'COMPLETED', label: 'Completed' },
    { value: 'ON_HOLD', label: 'On Hold' }
];

const CARPENTER_HUB_STATUSES = [
    'On process-90%',
    'On process-50%',
    'Snag work',
    'Completed',
    'Pending',
    'Hold'
];

const CarpenterManagement = () => {
    const dispatch = useDispatch();
    const { user } = useSelector((state) => state.auth);

    // ==========================================
    // TOP-LEVEL TAB STATE: ASSIGN_SITE vs CARPENTER_HUB vs CARPENTER_PAYMENTS
    // ==========================================
    const [activeTab, setActiveTab] = useState('ASSIGN_SITE'); // 'ASSIGN_SITE' | 'CARPENTER_HUB' | 'CARPENTER_PAYMENTS'

    // ==========================================
    // TAB 1: ASSIGN SITE (SITE ASSIGNMENT & WORK LOGS)
    // ==========================================
    const [assignments, setAssignments] = useState([]);
    const [stats, setStats] = useState({
        total: 0,
        inProgress: 0,
        completed: 0,
        assigned: 0,
        onHold: 0,
        avgProgress: 0
    });
    const [loadingAssignments, setLoadingAssignments] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');

    // Modals for Assign Site
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [editingAssignment, setEditingAssignment] = useState(null);
    const [isSubmittingAssign, setIsSubmittingAssign] = useState(false);
    const [assignForm, setAssignForm] = useState({
        clientName: '',
        aeName: '',
        siteAddress: '',
        carpenterName: '',
        carpenterPhone: '',
        startDate: new Date().toISOString().split('T')[0],
        initialProgress: 0,
        status: 'IN_PROGRESS',
        carpenterRecordId: null,
        workOrderValue: ''
    });
    const [isCustomAssignAE, setIsCustomAssignAE] = useState(false);

    // AE List from backend
    const [systemAEList, setSystemAEList] = useState([]);

    // Daily Work Log Modal
    const [showDailyLogModal, setShowDailyLogModal] = useState(false);
    const [targetAssignmentForLog, setTargetAssignmentForLog] = useState(null);
    const [editingDailyLog, setEditingDailyLog] = useState(null);
    const [isSubmittingLog, setIsSubmittingLog] = useState(false);
    const [dailyLogForm, setDailyLogForm] = useState({
        logDate: new Date().toISOString().split('T')[0],
        workDoneText: '',
        progressPercentage: 0,
        carpentersCount: 1,
        laboursCount: 0,
        remarks: '',
        carpenterNames: '',
        markCompleted: false
    });
    const [selectedPhotoFiles, setSelectedPhotoFiles] = useState([]);
    const [previewUrls, setPreviewUrls] = useState([]);
    const fileInputRef = useRef(null);

    // Recent Work Log Alerts (Admin & Chief Executive Operator / COO)
    const [recentLogs, setRecentLogs] = useState([]);
    const [loadingRecentLogs, setLoadingRecentLogs] = useState(false);

    // Dismissed reminder alerts (once viewed, disappear from the log)
    const [dismissedAlertIds, setDismissedAlertIds] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('dismissed_carpenter_work_alerts') || '[]');
        } catch {
            return [];
        }
    });

    const handleDismissAlert = (logId) => {
        setDismissedAlertIds((prev) => {
            const next = [...new Set([...prev, logId])];
            try {
                localStorage.setItem('dismissed_carpenter_work_alerts', JSON.stringify(next));
            } catch (e) {
                console.warn(e);
            }
            return next;
        });
    };

    const handleClearAllAlerts = () => {
        const allIds = recentLogs.map((l) => l.id);
        setDismissedAlertIds((prev) => {
            const next = [...new Set([...prev, ...allIds])];
            try {
                localStorage.setItem('dismissed_carpenter_work_alerts', JSON.stringify(next));
            } catch (e) {
                console.warn(e);
            }
            return next;
        });
        toast.info('All work log alerts cleared');
    };

    // Carpenter Payment History State
    const [paymentHistorySearch, setPaymentHistorySearch] = useState('');
    const [selectedPaymentCarpenter, setSelectedPaymentCarpenter] = useState('ALL');
    const [showRecordAdvanceModal, setShowRecordAdvanceModal] = useState(false);
    const [isSubmittingAdvancePayment, setIsSubmittingAdvancePayment] = useState(false);
    const [advancePaymentForm, setAdvancePaymentForm] = useState({
        carpenterRecordId: null,
        assignmentId: null,
        carpenterName: '',
        aeName: '',
        clientName: '',
        siteName: '',
        clientSiteName: '',
        currentAdvance: 0,
        currentCookscapeRate: 0,
        additionalPayment: '',
        paymentDate: new Date().toISOString().split('T')[0],
        paymentMode: 'Bank Transfer',
        paymentNotes: ''
    });

    // Change Carpenter Modal (Transitions & Planning)
    const [showChangeCarpenterModal, setShowChangeCarpenterModal] = useState(false);
    const [isSubmittingCarpenterChange, setIsSubmittingCarpenterChange] = useState(false);
    const [changeCarpenterForm, setChangeCarpenterForm] = useState({
        newCarpenterName: '',
        newCarpenterPhone: '',
        handoverDate: new Date().toISOString().split('T')[0],
        handoverReason: ''
    });

    // View Details Modal
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [activeAssignmentDetails, setActiveAssignmentDetails] = useState(null);
    const [detailsLogs, setDetailsLogs] = useState([]);
    const [loadingDetails, setLoadingDetails] = useState(false);

    // Lightbox Modal for Photo Zoom
    const [activeLightboxImg, setActiveLightboxImg] = useState(null);

    // ==========================================
    // SYSTEM PROJECTS & EXCEL IMPORT STATE
    // ==========================================
    const [systemProjects, setSystemProjects] = useState([]);
    const [showUploadProjectModal, setShowUploadProjectModal] = useState(false);
    const [uploadFile, setUploadFile] = useState(null);
    const [previewRows, setPreviewRows] = useState([]);
    const [isUploadingProjects, setIsUploadingProjects] = useState(false);
    const [isSyncingProjects, setIsSyncingProjects] = useState(false);
    const [uploadDragActive, setUploadDragActive] = useState(false);
    const [uploadErrorMsg, setUploadErrorMsg] = useState('');
    const [isClearingData, setIsClearingData] = useState(false);

    // ==========================================
    // TAB 2: CARPENTER HUB (FINANCIAL & WORK ORDERS)
    // ==========================================
    const {
        records: carpenterRecords = [],
        loading: carpenterLoading,
        error: carpenterError
    } = useSelector((state) => state.carpenter);

    const [hubSearchTerm, setHubSearchTerm] = useState('');
    const [hubSelectedStatus, setHubSelectedStatus] = useState('ALL');
    const [hubSelectedAE, setHubSelectedAE] = useState('ALL');
    const [isExportingHub, setIsExportingHub] = useState(false);

    // Modal: Add / Edit Carpenter Hub Record
    const [showHubModal, setShowHubModal] = useState(false);
    const [isRefreshingAll, setIsRefreshingAll] = useState(false);
    const [alertsSectionClosed, setAlertsSectionClosed] = useState(() => {
        try {
            return localStorage.getItem('carpenter_alerts_section_closed') === 'true';
        } catch {
            return false;
        }
    });
    const handleCloseAlertsSection = () => {
        setAlertsSectionClosed(true);
        try {
            localStorage.setItem('carpenter_alerts_section_closed', 'true');
        } catch (e) {
            console.warn(e);
        }
    };
    const handleReopenAlertsSection = () => {
        setAlertsSectionClosed(false);
        try {
            localStorage.setItem('carpenter_alerts_section_closed', 'false');
        } catch (e) {
            console.warn(e);
        }
    };
    const [selectedHubIds, setSelectedHubIds] = useState([]);
    const [isBulkDeletingHub, setIsBulkDeletingHub] = useState(false);
    const [adjustments, setAdjustments] = useState([]);
    const [adjustmentsLoading, setAdjustmentsLoading] = useState(false);
    const [adjustmentTypeFilter, setAdjustmentTypeFilter] = useState('ALL');
    const [carpenterPaySearch, setCarpenterPaySearch] = useState('');
    const [paymentHistoryView, setPaymentHistoryView] = useState('ALL'); // 'ALL' | 'RECENT_PAY' | 'WEEKLY_SHEET' | 'REQUEST' | 'PAID'
    const getMondayISO = (dateInput = new Date()) => {
        const d = new Date(dateInput);
        const day = d.getDay();
        const diff = day === 0 ? -6 : 1 - day;
        d.setDate(d.getDate() + diff);
        const yr = d.getFullYear();
        const mo = String(d.getMonth() + 1).padStart(2, '0');
        const dt = String(d.getDate()).padStart(2, '0');
        return `${yr}-${mo}-${dt}`;
    };
    const [selectedWeekStart, setSelectedWeekStart] = useState(() => getMondayISO(new Date()));
    const [showProjectSpendModal, setShowProjectSpendModal] = useState(false);
    const [projectSpendSearch, setProjectSpendSearch] = useState('');
    const [projectSpendCarpenterFilter, setProjectSpendCarpenterFilter] = useState('ALL');
    const [expandedSpendProjectId, setExpandedSpendProjectId] = useState(null);
    const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
    const [approvingAdjustment, setApprovingAdjustment] = useState(null);
    const [approvePaymentMethod, setApprovePaymentMethod] = useState('UPI / GPay');
    const [isSubmittingAdjustment, setIsSubmittingAdjustment] = useState(false);
    const [adjustmentForm, setAdjustmentForm] = useState({
        carpenterRecordId: '',
        type: 'PAYMENT',
        employeeCount: '1',
        reason: '',
        amount: '',
        paymentMethod: 'UPI / GPay'
    });
    const [adjustmentProgressPct, setAdjustmentProgressPct] = useState(0);
    const [editingHubRecord, setEditingHubRecord] = useState(null);
    const [pendingLinkAssignmentId, setPendingLinkAssignmentId] = useState(null);
    const [isSubmittingHub, setIsSubmittingHub] = useState(false);
    const [isCustomHubAE, setIsCustomHubAE] = useState(false);
    const [hubFormData, setHubFormData] = useState({
        aeName: '',
        clientName: '',
        siteName: '',
        carpenterName: '',
        workOrderValue: '',
        leoSirRate: '',
        cookscapeRate: '',
        additionalWorkPayment: '',
        reworkPayment: '',
        advance: '',
        remarks: '',
        status: 'On process-90%'
    });

    const baseUrl = useMemo(() => import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api', []);
    const authHeaders = useMemo(() => ({
        headers: { Authorization: `Bearer ${user?.token}` }
    }), [user?.token]);

    // Close the topmost open modal when pressing Escape
    useEffect(() => {
        const handleEscClose = (e) => {
            if (e.key !== 'Escape') return;
            if (activeLightboxImg) { setActiveLightboxImg(null); return; }
            if (showChangeCarpenterModal) { setShowChangeCarpenterModal(false); return; }
            if (showDailyLogModal) { setShowDailyLogModal(false); return; }
            if (showAdjustmentModal) { setShowAdjustmentModal(false); return; }
            if (approvingAdjustment) { setApprovingAdjustment(null); return; }
            if (showProjectSpendModal) { setShowProjectSpendModal(false); return; }
            if (showHubModal) { setShowHubModal(false); return; }
            if (showUploadProjectModal) { setShowUploadProjectModal(false); return; }
            if (showRecordAdvanceModal) { setShowRecordAdvanceModal(false); return; }
            if (showAssignModal) { setShowAssignModal(false); return; }
            if (showDetailsModal) { setShowDetailsModal(false); }
        };
        window.addEventListener('keydown', handleEscClose);
        return () => window.removeEventListener('keydown', handleEscClose);
    }, [
        activeLightboxImg,
        showChangeCarpenterModal,
        showDailyLogModal,
        showAdjustmentModal,
        approvingAdjustment,
        showProjectSpendModal,
        showHubModal,
        showUploadProjectModal,
        showRecordAdvanceModal,
        showAssignModal,
        showDetailsModal
    ]);

    // =========================================================================
    // 3 USER PERSONAS PERMISSIONS
    // 1. Admin: CRUD assign site, CRUD carpenter hub, view all financial columns
    // 2. Chief Executive Operator (COO, CEO, BH, Chief Operational Officer): CRUD assign site, CRUD carpenter hub, view all financial columns
    // 3. Vendor Management (VENDOR-MANAGEMENT): CRUD assign site, HIDE financial hub columns
    // =========================================================================
    const userRole = (user?.role || '').toUpperCase();
    const userDesig = (user?.designation || '').toUpperCase().trim();
    const userEmail = (user?.email || '').toLowerCase();

    // User 1: Admin
    const isAdmin = userRole === 'ADMIN' || userRole === 'SUPER_ADMIN';

    // User 2: Chief Executive Operator (COO, CEO, Business Head, Chief Operational Officer, Executive Operator)
    const isChiefExecutive = userRole === 'BUSINESS_HEAD' ||
        ['COO', 'CEO', 'BH'].includes(userDesig) ||
        userDesig.includes('CHIEF') ||
        userDesig.includes('EXECUTIVE') ||
        userDesig.includes('OPERAT') ||
        userEmail === 'designs.cookscape@gmail.com' ||
        userEmail === 'bh@cookscape.com';

    // User 3: Vendor Management
    const isVendorManagement = userDesig.includes('VENDOR') && userRole !== 'WALL2WALL_EMPLOYEE';

    // Functional capability gates:
    // User 1, 2, and 3 all have CRUD on Assign Site
    const isCarpenterManager = (user?.designation || '').toUpperCase().includes('CARPENTER MANAGEMENT');
    const canCrudAssignSite = isAdmin || isChiefExecutive || isVendorManagement || isCarpenterManager;
    // Only User 1 (Admin) & User 2 (Chief Executive Operator) have CRUD on Carpenter Hub
    const canCrudCarpenterHub = isAdmin || isChiefExecutive;
    const canAccessAdditionalRework = canCrudCarpenterHub || isCarpenterManager;
    // Hub financials column is visible only to Admin & Chief Executive Operator; HIDDEN for Vendor Management
    const canViewHubFinancials = isAdmin || isChiefExecutive;
    // Live site work logged alerts visible to Admin & Chief Executive Operator (COO)
    const canViewAlerts = isAdmin || isChiefExecutive;
    const canManage = canCrudAssignSite;

    // Fetch Recent Work Logs for Admin & COO Alerts
    const fetchRecentWorkLogs = async () => {
        if (!isAdmin && !isChiefExecutive) return;
        setLoadingRecentLogs(true);
        try {
            const res = await axios.get(`${baseUrl}/carpenter-management/recent-logs`, authHeaders);
            setRecentLogs(Array.isArray(res.data?.logs) ? res.data.logs : []);
        } catch (err) {
            console.warn('Could not fetch recent work logs for alerts:', err.message);
        } finally {
            setLoadingRecentLogs(false);
        }
    };

    // Fetch AE list from site-assignments
    const fetchAEList = async () => {
        try {
            const res = await axios.get(`${baseUrl}/site-assignments/ae-list`, authHeaders);
            if (Array.isArray(res.data)) {
                setSystemAEList(res.data);
            }
        } catch (err) {
            console.warn('Could not fetch AE list:', err.message);
        }
    };

    // Fetch system projects
    const fetchSystemProjects = async () => {
        try {
            const res = await axios.get(`${baseUrl}/projects`, authHeaders);
            const projs = Array.isArray(res.data) ? res.data : (res.data?.projects || []);
            setSystemProjects(projs);
        } catch (err) {
            console.warn('Could not fetch system projects:', err.message);
        }
    };

    // Fetch Site Assignments Data
    const fetchSiteAssignments = async () => {
        setLoadingAssignments(true);
        try {
            const params = new URLSearchParams();
            if (searchTerm.trim()) params.append('search', searchTerm.trim());
            if (statusFilter !== 'ALL') params.append('status', statusFilter);

            const [assignRes, statsRes] = await Promise.all([
                axios.get(`${baseUrl}/carpenter-management/assignments?${params.toString()}`, authHeaders),
                axios.get(`${baseUrl}/carpenter-management/stats`, authHeaders)
            ]);

            setAssignments(Array.isArray(assignRes.data) ? assignRes.data : []);
            if (statsRes.data) setStats(statsRes.data);
        } catch (error) {
            console.error('Failed to load carpenter site assignments:', error);
            toast.error(error.response?.data?.message || 'Failed to load carpenter site assignments');
        } finally {
            setLoadingAssignments(false);
        }
    };

    // Initial Fetch & Active Tab effects
    useEffect(() => {
        if (user?.token) {
            fetchSiteAssignments();
            if (canAccessAdditionalRework) {
                dispatch(getCarpenterRecords());
                fetchAdjustments();
            }
            if (canViewAlerts) {
                fetchRecentWorkLogs();
            }
            fetchAEList();
            fetchSystemProjects();
        }
        return () => {
            dispatch(resetCarpenter());
        };
    }, [user?.token, canCrudCarpenterHub, canViewAlerts]);

    useEffect(() => {
        if (canCrudCarpenterHub && activeTab === 'ASSIGN_SITE') {
            setActiveTab('CARPENTER_HUB');
            return;
        }
        if (!canCrudCarpenterHub && (activeTab === 'CARPENTER_HUB' || activeTab === 'CARPENTER_PAYMENTS')) {
            setActiveTab('ASSIGN_SITE');
            return;
        }
        if (!canAccessAdditionalRework && activeTab === 'ADDITIONAL_REWORK') {
            setActiveTab('ASSIGN_SITE');
            return;
        }
        if (user?.token && activeTab === 'ASSIGN_SITE') {
            fetchSiteAssignments();
        } else if (user?.token && activeTab === 'CARPENTER_HUB' && canCrudCarpenterHub) {
            dispatch(getCarpenterRecords());
        } else if (user?.token && activeTab === 'CARPENTER_PAYMENTS' && canCrudCarpenterHub) {
            dispatch(getCarpenterRecords());
            fetchSiteAssignments();
            fetchAdjustments();
        } else if (user?.token && activeTab === 'ADDITIONAL_REWORK' && canAccessAdditionalRework) {
            dispatch(getCarpenterRecords());
            fetchAdjustments();
        }
    }, [activeTab, statusFilter, canCrudCarpenterHub]);

    // Debounced search for Assign Site
    useEffect(() => {
        const handler = setTimeout(() => {
            if (user?.token && activeTab === 'ASSIGN_SITE') fetchSiteAssignments();
        }, 300);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    // Handle Carpenter Hub errors
    useEffect(() => {
        if (carpenterError) {
            toast.error(typeof carpenterError === 'string' ? carpenterError : 'Carpenter Hub operation failed');
        }
    }, [carpenterError]);

    // ==========================================
    // ASSIGN SITE HANDLERS
    // ==========================================
    const handleOpenAssignModal = (assignment = null) => {
        setIsCustomAssignAE(false);
        if (assignment) {
            setEditingAssignment(assignment);
            const name = assignment.clientName || assignment.siteName || '';
            const hubRec = findLinkedHubRecord(assignment);
            setAssignForm({
                clientName: name,
                aeName: assignment.aeName || '',
                siteAddress: assignment.siteAddress || '',
                carpenterName: assignment.carpenterName || '',
                carpenterPhone: (assignment.carpenterPhone || '').replace(/\D/g, '').slice(0, 10),
                startDate: assignment.startDate ? assignment.startDate.split('T')[0] : new Date().toISOString().split('T')[0],
                initialProgress: assignment.progressPercentage || 0,
                status: assignment.status || 'IN_PROGRESS',
                carpenterRecordId: assignment.carpenterRecordId || null,
                workOrderValue: hubRec ? hubRec.workOrderValue || '' : ''
            });
        } else {
            setEditingAssignment(null);
            setAssignForm({
                clientName: '',
                aeName: '',
                siteAddress: '',
                carpenterName: '',
                carpenterPhone: '',
                startDate: new Date().toISOString().split('T')[0],
                initialProgress: 0,
                status: 'IN_PROGRESS',
                carpenterRecordId: null,
                workOrderValue: ''
            });
        }
        setShowAssignModal(true);
    };

    const handleAssignSubmit = async (e) => {
        e.preventDefault();
        const trimmedClient = assignForm.clientName.trim();
        const trimmedAE = assignForm.aeName.trim();
        const trimmedLocation = assignForm.siteAddress.trim();
        const trimmedCarpenter = assignForm.carpenterName.trim();
        const cleanPhone = (assignForm.carpenterPhone || '').trim().replace(/\D/g, '');

        if (!trimmedClient) {
            toast.error('Client Name is required');
            return;
        }
        if (!trimmedAE) {
            toast.error('AE Name is required');
            return;
        }
        if (!trimmedLocation) {
            toast.error('Site Location is required');
            return;
        }
        if (!trimmedCarpenter) {
            toast.error('Carpenter Name is required');
            return;
        }
        if (cleanPhone && !/^\d{10}$/.test(cleanPhone)) {
            toast.error('Carpenter Phone Number must be 10 digits if provided (e.g. 9876543210)');
            return;
        }

        setIsSubmittingAssign(true);
        try {
            const payload = {
                siteName: trimmedClient,
                clientName: trimmedClient,
                aeName: trimmedAE,
                siteAddress: trimmedLocation,
                carpenterName: trimmedCarpenter,
                carpenterPhone: cleanPhone,
                startDate: assignForm.startDate || new Date().toISOString().split('T')[0],
                initialProgress: editingAssignment ? (assignForm.initialProgress || 0) : 0,
                status: editingAssignment ? (assignForm.status || 'IN_PROGRESS') : 'IN_PROGRESS',
                carpenterRecordId: assignForm.carpenterRecordId || null,
                workOrderValue: assignForm.workOrderValue ? parseFloat(assignForm.workOrderValue) : null
            };

            if (editingAssignment) {
                await axios.put(`${baseUrl}/carpenter-management/assignments/${editingAssignment.id}`, payload, authHeaders);
                toast.success('Carpenter assignment updated successfully');
            } else {
                await axios.post(`${baseUrl}/carpenter-management/assignments`, payload, authHeaders);
                toast.success('Carpenter assigned to site successfully');
            }

            setShowAssignModal(false);
            fetchSiteAssignments();
            if (canAccessAdditionalRework) {
                dispatch(getCarpenterRecords());
                fetchAdjustments();
            }
        } catch (error) {
            console.error('Assignment submit error:', error);
            toast.error(error.response?.data?.message || 'Failed to save carpenter assignment');
        } finally {
            setIsSubmittingAssign(false);
        }
    };

    const handleDeleteAssignment = async (id, name) => {
        if (!window.confirm(`Are you sure you want to delete assignment "${name}"? All daily work logs and progress records will be permanently removed.`)) {
            return;
        }
        try {
            await axios.delete(`${baseUrl}/carpenter-management/assignments/${id}`, authHeaders);
            toast.success('Assignment deleted successfully');
            fetchSiteAssignments();
            if (activeAssignmentDetails?.id === id) {
                setShowDetailsModal(false);
            }
        } catch (error) {
            console.error('Delete error:', error);
            toast.error(error.response?.data?.message || 'Failed to delete assignment');
        }
    };

    // Daily Work Log Handlers (Create & In-line Edit)
    const handleOpenDailyLogModal = (assignment, existingLog = null) => {
        setTargetAssignmentForLog(assignment);
        const currentProg = assignment?.progressPercentage || 0;
        if (existingLog) {
            setEditingDailyLog(existingLog);
            setDailyLogForm({
                logDate: existingLog.logDate ? existingLog.logDate.split('T')[0] : new Date().toISOString().split('T')[0],
                workDoneText: existingLog.workDoneText || '',
                progressPercentage: existingLog.progressPercentage !== undefined ? existingLog.progressPercentage : currentProg,
                carpentersCount: existingLog.carpentersCount || 1,
                laboursCount: existingLog.laboursCount || 0,
                remarks: existingLog.remarks || existingLog.blockersOrIssues || '',
                carpenterNames: existingLog.carpenterNames || assignment?.carpenterName || '',
                markCompleted: (existingLog.progressPercentage !== undefined ? existingLog.progressPercentage : currentProg) >= 100
            });
            const photos = Array.isArray(existingLog.photoUrls) ? existingLog.photoUrls : [];
            setPreviewUrls(photos);
            setSelectedPhotoFiles([]);
        } else {
            setEditingDailyLog(null);
            setDailyLogForm({
                logDate: new Date().toISOString().split('T')[0],
                workDoneText: '',
                progressPercentage: currentProg,
                carpentersCount: 1,
                laboursCount: 0,
                remarks: '',
                carpenterNames: assignment?.carpenterName || '',
                markCompleted: currentProg >= 100
            });
            setSelectedPhotoFiles([]);
            setPreviewUrls([]);
        }
        setShowDailyLogModal(true);
    };

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        const existingServerUrls = previewUrls.filter(u => typeof u === 'string' && !u.startsWith('blob:'));
        const maxNew = Math.max(0, 20 - existingServerUrls.length);
        const updatedFiles = [...selectedPhotoFiles, ...files].slice(0, maxNew);
        setSelectedPhotoFiles(updatedFiles);
        const blobUrls = updatedFiles.map(f => URL.createObjectURL(f));
        setPreviewUrls([...existingServerUrls, ...blobUrls]);
        if (e.target) e.target.value = '';
    };

    const handleRemoveSelectedPhoto = (index) => {
        const targetUrl = previewUrls[index];
        const updatedUrls = previewUrls.filter((_, i) => i !== index);
        setPreviewUrls(updatedUrls);
        if (typeof targetUrl === 'string' && targetUrl.startsWith('blob:')) {
            const blobIndexBefore = previewUrls
                .slice(0, index)
                .filter(u => typeof u === 'string' && u.startsWith('blob:')).length;
            setSelectedPhotoFiles(prev => prev.filter((_, i) => i !== blobIndexBefore));
        }
    };

    const handleDailyLogSubmit = async (e) => {
        e.preventDefault();
        const numCarpenters = parseInt(dailyLogForm.carpentersCount, 10);
        if (isNaN(numCarpenters) || numCarpenters < 1) {
            toast.error('Carpenters Count is mandatory and must be at least 1');
            return;
        }

        const currentProg = targetAssignmentForLog?.progressPercentage || 0;
        if (!editingDailyLog && dailyLogForm.progressPercentage < currentProg) {
            toast.error(`Overall project progress cannot be reversed below current progress (${currentProg}%)`);
            return;
        }

        setIsSubmittingLog(true);
        try {
            const formData = new FormData();
            formData.append('logDate', dailyLogForm.logDate);
            formData.append('progressPercentage', dailyLogForm.progressPercentage);
            formData.append('carpentersCount', numCarpenters);
            formData.append('laboursCount', parseInt(dailyLogForm.laboursCount, 10) || 0);
            formData.append('remarks', (dailyLogForm.remarks || '').trim());
            formData.append('blockersOrIssues', (dailyLogForm.remarks || '').trim());
            formData.append('workDoneText', (dailyLogForm.remarks || '').trim() || `Progress updated to ${dailyLogForm.progressPercentage}%`);
            formData.append('carpenterNames', targetAssignmentForLog?.carpenterName || dailyLogForm.carpenterNames || '');
            formData.append('markCompleted', dailyLogForm.markCompleted);

            selectedPhotoFiles.forEach((file) => {
                formData.append('photos', file);
            });

            if (editingDailyLog) {
                const existingPhotos = previewUrls.filter(u => typeof u === 'string' && !u.startsWith('blob:'));
                formData.append('existingPhotos', JSON.stringify(existingPhotos));

                await axios.put(
                    `${baseUrl}/carpenter-management/daily-logs/${editingDailyLog.id}`,
                    formData,
                    {
                        headers: {
                            Authorization: `Bearer ${user?.token}`,
                            'Content-Type': 'multipart/form-data'
                        }
                    }
                );
                toast.success('Daily work log updated successfully!');
            } else {
                await axios.post(
                    `${baseUrl}/carpenter-management/assignments/${targetAssignmentForLog.id}/daily-logs`,
                    formData,
                    {
                        headers: {
                            Authorization: `Bearer ${user?.token}`,
                            'Content-Type': 'multipart/form-data'
                        }
                    }
                );
                toast.success(`Today's work logged! Project progress updated to ${dailyLogForm.progressPercentage}%`);
            }

            setShowDailyLogModal(false);
            setEditingDailyLog(null);
            const refreshTasks = [fetchSiteAssignments()];
            if (canAccessAdditionalRework) {
                refreshTasks.push(dispatch(getCarpenterRecords()).unwrap().catch(() => {}));
                refreshTasks.push(fetchAdjustments());
            }
            if (canViewAlerts) {
                refreshTasks.push(fetchRecentWorkLogs());
            }
            await Promise.allSettled(refreshTasks);

            const targetId = targetAssignmentForLog?.id || activeAssignmentDetails?.id;
            if (targetId && showDetailsModal) {
                openDetailsModal(targetId);
            }
        } catch (error) {
            console.error('Daily log submit error:', error);
            toast.error(error.response?.data?.message || 'Failed to submit daily work log');
        } finally {
            setIsSubmittingLog(false);
        }
    };

    const handleDeleteDailyLog = async (logId) => {
        if (!window.confirm('Are you sure you want to delete this work log? Project progress will be recalculated.')) {
            return;
        }
        try {
            await axios.delete(`${baseUrl}/carpenter-management/daily-logs/${logId}`, authHeaders);
            toast.success('Daily work log deleted');
            if (activeAssignmentDetails?.id) {
                openDetailsModal(activeAssignmentDetails.id);
            }
            fetchSiteAssignments();
            if (canAccessAdditionalRework) {
                dispatch(getCarpenterRecords());
                fetchAdjustments();
            }
        } catch (error) {
            console.error('Delete work log error:', error);
            toast.error(error.response?.data?.message || 'Failed to delete work log');
        }
    };

    // Carpenter Handover & Transition Handlers
    const handleOpenChangeCarpenterModal = (assignment = null) => {
        if (assignment && assignment.id) {
            setActiveAssignmentDetails(assignment);
        }
        setChangeCarpenterForm({
            newCarpenterName: '',
            newCarpenterPhone: '',
            handoverDate: new Date().toISOString().split('T')[0],
            handoverReason: ''
        });
        setShowChangeCarpenterModal(true);
    };

    const handleOpenChangeCarpenter = handleOpenChangeCarpenterModal;

    const handleChangeCarpenterSubmit = async (e) => {
        e.preventDefault();
        if (!activeAssignmentDetails?.id) {
            toast.error('No site assignment selected');
            return;
        }
        const name = changeCarpenterForm.newCarpenterName.trim();
        const phone = changeCarpenterForm.newCarpenterPhone.trim().replace(/\D/g, '');
        if (!name) {
            toast.error('New Carpenter Name is required');
            return;
        }
        if (phone && !/^\d{10}$/.test(phone)) {
            toast.error('New Carpenter Phone Number must be 10 digits if provided');
            return;
        }

        setIsSubmittingCarpenterChange(true);
        try {
            let successMsg = 'Carpenter changed successfully!';
            try {
                const res = await axios.post(
                    `${baseUrl}/carpenter-management/assignments/${activeAssignmentDetails.id}/change-carpenter`,
                    {
                        newCarpenterName: name,
                        newCarpenterPhone: phone,
                        handoverDate: changeCarpenterForm.handoverDate,
                        handoverReason: changeCarpenterForm.handoverReason.trim() || 'Site carpenter handover'
                    },
                    authHeaders
                );
                if (res.data?.message) successMsg = res.data.message;
            } catch (postErr) {
                // Fallback to PUT /assignments/:id if the live backend hasn't reloaded /change-carpenter route yet
                if (postErr.response?.status === 404) {
                    await axios.put(
                        `${baseUrl}/carpenter-management/assignments/${activeAssignmentDetails.id}`,
                        {
                            carpenterName: name,
                            carpenterPhone: phone,
                            handoverReason: changeCarpenterForm.handoverReason.trim() || 'Site carpenter handover'
                        },
                        authHeaders
                    );
                    successMsg = `Carpenter updated to ${name}!`;
                } else {
                    throw postErr;
                }
            }
            toast.success(successMsg);
            setShowChangeCarpenterModal(false);
            if (showDetailsModal) {
                openDetailsModal(activeAssignmentDetails.id);
            }
            fetchSiteAssignments();
            if (canAccessAdditionalRework) {
                dispatch(getCarpenterRecords());
                fetchAdjustments();
            }
        } catch (error) {
            console.error('Change carpenter error:', error);
            toast.error(error.response?.data?.message || 'Failed to change carpenter');
        } finally {
            setIsSubmittingCarpenterChange(false);
        }
    };

    const openDetailsModal = async (assignmentId) => {
        setLoadingDetails(true);
        setShowDetailsModal(true);
        try {
            const res = await axios.get(`${baseUrl}/carpenter-management/assignments/${assignmentId}`, authHeaders);
            setActiveAssignmentDetails(res.data.assignment);
            setDetailsLogs(res.data.dailyLogs || []);
        } catch (error) {
            console.error('Details fetch error:', error);
            toast.error(error.response?.data?.message || 'Failed to load details');
            setShowDetailsModal(false);
        } finally {
            setLoadingDetails(false);
        }
    };

    const getProgressColor = (progress) => {
        if (progress >= 100) return 'bg-emerald-500';
        if (progress >= 75) return 'bg-teal-500';
        if (progress >= 50) return 'bg-blue-500';
        if (progress >= 25) return 'bg-amber-500';
        return 'bg-rose-500';
    };

    const renderStatusBadge = (status) => {
        switch (status) {
            case 'COMPLETED':
                return <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-100 text-emerald-950 border border-emerald-400">Completed</span>;
            case 'IN_PROGRESS':
                return <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-blue-100 text-blue-950 border border-blue-400">In Progress</span>;
            case 'ASSIGNED':
                return <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-100 text-amber-950 border border-amber-400">Assigned</span>;
            case 'ON_HOLD':
                return <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-rose-100 text-rose-950 border border-rose-400">On Hold</span>;
            default:
                return <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-slate-200 text-slate-950 border border-slate-300">{status}</span>;
        }
    };

    // ==========================================
    // CARPENTER HUB LOGIC (PREVIOUS FLOW RESTORED)
    // ==========================================
    // All available AEs merged from system users, carpenter records, assignments and fallbacks
    const availableAENames = useMemo(() => {
        const set = new Set();
        (systemAEList || []).forEach(ae => {
            if (ae.name && ae.name.trim()) set.add(ae.name.trim());
        });
        (carpenterRecords || []).forEach(r => {
            if (r.aeName && r.aeName.trim()) set.add(r.aeName.trim());
        });
        (assignments || []).forEach(a => {
            if (a.aeName && a.aeName.trim()) set.add(a.aeName.trim());
        });
        ['Sabarish', 'Prem', 'Balaji', 'Rajesh', 'Vijay', 'Naveen', 'Karthik', 'Suresh'].forEach(name => set.add(name));
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [systemAEList, carpenterRecords, assignments]);

    const modalHubAEOptions = useMemo(() => {
        const set = new Set(availableAENames);
        if (hubFormData.aeName && hubFormData.aeName.trim()) {
            set.add(hubFormData.aeName.trim());
        }
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [availableAENames, hubFormData.aeName]);

    const modalAssignAEOptions = useMemo(() => {
        const set = new Set(availableAENames);
        if (assignForm.aeName && assignForm.aeName.trim()) {
            set.add(assignForm.aeName.trim());
        }
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [availableAENames, assignForm.aeName]);

    const distinctAEs = useMemo(() => {
        const set = new Set();
        (carpenterRecords || []).forEach(r => {
            if (r.aeName && r.aeName.trim()) {
                set.add(r.aeName.trim());
            }
        });
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [carpenterRecords]);

    const filteredHubRecords = useMemo(() => {
        return (carpenterRecords || []).filter((r) => {
            const matchesSearch =
                (r.aeName || '').toLowerCase().includes(hubSearchTerm.toLowerCase()) ||
                (r.clientName || '').toLowerCase().includes(hubSearchTerm.toLowerCase()) ||
                (r.siteName || '').toLowerCase().includes(hubSearchTerm.toLowerCase()) ||
                (r.carpenterName || '').toLowerCase().includes(hubSearchTerm.toLowerCase()) ||
                (r.status || '').toLowerCase().includes(hubSearchTerm.toLowerCase()) ||
                (r.remarks || '').toLowerCase().includes(hubSearchTerm.toLowerCase());

            const matchesStatus =
                hubSelectedStatus === 'ALL' ||
                (r.status || '').toLowerCase() === hubSelectedStatus.toLowerCase();

            const matchesAE =
                hubSelectedAE === 'ALL' ||
                (r.aeName || '').trim().toLowerCase() === hubSelectedAE.toLowerCase();

            return matchesSearch && matchesStatus && matchesAE;
        });
    }, [carpenterRecords, hubSearchTerm, hubSelectedStatus, hubSelectedAE]);

    // Original AE colored pill styling from VoucherManagement
    const getAEPillStyle = (aeName) => {
        const lower = (aeName || '').toLowerCase().trim();
        if (lower === 'balaji') return 'bg-orange-100 text-orange-950 border-orange-300';
        if (lower === 'rajesh') return 'bg-purple-100 text-purple-950 border-purple-300';
        if (lower === 'vijay') return 'bg-cyan-100 text-cyan-950 border-cyan-300';
        if (lower === 'naveen') return 'bg-emerald-100 text-emerald-950 border-emerald-300';
        if (lower === 'karthik') return 'bg-indigo-100 text-indigo-950 border-indigo-300';
        if (lower === 'suresh') return 'bg-pink-100 text-pink-950 border-pink-300';
        if (lower === 'sabarish') return 'bg-amber-100 text-amber-950 border-amber-300';
        if (lower === 'prem') return 'bg-sky-100 text-sky-950 border-sky-300';
        return 'bg-blue-100 text-blue-950 border-blue-300';
    };

    // Helper to find connected Carpenter Hub record for an assignment
    const findLinkedHubRecord = (assignment) => {
        if (!assignment) return null;
        if (assignment.carpenterRecordId) {
            const matchById = (carpenterRecords || []).find(r => r.id === assignment.carpenterRecordId);
            if (matchById) return matchById;
        }
        const aName = (assignment.siteName || assignment.clientName || '').toLowerCase().trim();
        const aCarpenter = (assignment.carpenterName || '').toLowerCase().trim();
        const histNames = (Array.isArray(assignment.carpentersHistory) ? assignment.carpentersHistory : [])
            .map(h => (h.carpenterName || '').toLowerCase().trim())
            .filter(Boolean);
        return (carpenterRecords || []).find(r => {
            const rClient = (r.clientName || '').toLowerCase().trim();
            const rSite = (r.siteName || '').toLowerCase().trim();
            const rCarpenter = (r.carpenterName || '').toLowerCase().trim();
            const nameMatch = aName && (rClient.includes(aName) || aName.includes(rClient) || rSite.includes(aName) || aName.includes(rSite));
            const carpMatch = (aCarpenter && rCarpenter && (aCarpenter.includes(rCarpenter) || rCarpenter.includes(aCarpenter))) ||
                (rCarpenter && histNames.some(hn => hn.includes(rCarpenter) || rCarpenter.includes(hn)));
            return (nameMatch && carpMatch) || (nameMatch && !aCarpenter) || (carpMatch && !aName);
        });
    };

    // Helper to find connected Assignment for a Carpenter Hub record
    const findLinkedAssignment = (hubRecord) => {
        if (!hubRecord) return null;
        const matchById = (assignments || []).find(a => a.carpenterRecordId === hubRecord.id);
        if (matchById) return matchById;

        const rClient = (hubRecord.clientName || '').toLowerCase().trim();
        const rSite = (hubRecord.siteName || '').toLowerCase().trim();
        const rCarpenter = (hubRecord.carpenterName || '').toLowerCase().trim();

        return (assignments || []).find(a => {
            const aName = (a.siteName || a.clientName || '').toLowerCase().trim();
            const aCarpenter = (a.carpenterName || '').toLowerCase().trim();
            const histNames = (Array.isArray(a.carpentersHistory) ? a.carpentersHistory : [])
                .map(h => (h.carpenterName || '').toLowerCase().trim())
                .filter(Boolean);
            const nameMatch = (rClient && aName.includes(rClient)) || (rSite && aName.includes(rSite)) || (aName && (rClient.includes(aName) || rSite.includes(aName)));
            const carpMatch = (rCarpenter && aCarpenter && (rCarpenter.includes(aCarpenter) || aCarpenter.includes(rCarpenter))) ||
                (rCarpenter && histNames.some(hn => hn.includes(rCarpenter) || rCarpenter.includes(hn)));
            return (nameMatch && carpMatch) || (nameMatch && !rCarpenter) || (carpMatch && !rClient && !rSite);
        });
    };

    const unlinkedHubAssignments = useMemo(() => {
        return (assignments || [])
            .filter((a) => !findLinkedHubRecord(a))
            .filter((a) => {
                if (hubSelectedAE !== 'ALL' && (a.aeName || '').toLowerCase() !== hubSelectedAE.toLowerCase()) return false;
                if (hubSearchTerm.trim()) {
                    const q = hubSearchTerm.trim().toLowerCase();
                    const txt = `${a.aeName || ''} ${a.clientName || ''} ${a.siteName || ''} ${a.siteAddress || ''} ${a.carpenterName || ''}`.toLowerCase();
                    if (!txt.includes(q)) return false;
                }
                return true;
            });
    }, [assignments, carpenterRecords, hubSelectedAE, hubSearchTerm]);

    const combinedHubItems = useMemo(() => {
        return [
            ...unlinkedHubAssignments.map((site) => ({ kind: 'UNLINKED', site })),
            ...filteredHubRecords.map((item) => ({ kind: 'HUB', item }))
        ];
    }, [filteredHubRecords, unlinkedHubAssignments]);

    useEffect(() => {
        if (!showAdjustmentModal || !adjustmentForm.carpenterRecordId) {
            setAdjustmentProgressPct(0);
            return;
        }
        const selRec = (carpenterRecords || []).find((r) => String(r.id) === String(adjustmentForm.carpenterRecordId));
        if (!selRec) {
            setAdjustmentProgressPct(0);
            return;
        }
        const linkedAssign = findLinkedAssignment(selRec);
        const pct = linkedAssign != null
            ? (Number(linkedAssign.progressPercentage) || 0)
            : ((selRec.status || '').toLowerCase().includes('completed') ? 100 : 0);
        setAdjustmentProgressPct(Math.min(100, Math.max(0, pct)));
    }, [showAdjustmentModal, adjustmentForm.carpenterRecordId, carpenterRecords, assignments]);

    const getCarpenterTenurePayments = (hubRecord, assignment) => {
        const totalAdvance = Number(hubRecord?.advance) || 0;
        const hist = Array.isArray(assignment?.carpentersHistory) ? assignment.carpentersHistory : [];
        const past = hist.filter(h => h.endDate || h.status === 'RELIEVED' || h.status === 'INACTIVE');
        if (past.length === 0) {
            return { pastWithPaid: [], currentPaid: totalAdvance };
        }

        const recPayments = (adjustments || [])
            .filter(a => a.carpenterRecordId === hubRecord?.id && a.type === 'PAYMENT' && a.status === 'APPROVED')
            .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));

        const totalAdjPaid = recPayments.reduce((s, a) => s + (Number(a.amount) || 0), 0);
        const baselineAdvance = Math.max(0, totalAdvance - totalAdjPaid);

        let prevCutoff = 0;
        let allocatedToPast = 0;
        const pastWithPaid = past.map((ph, idx) => {
            const endTs = ph.endDate ? new Date(ph.endDate).getTime() : 0;
            const tenurePayments = endTs
                ? recPayments.filter(a => {
                    const ts = new Date(a.createdAt || 0).getTime();
                    return ts > prevCutoff && ts <= endTs;
                })
                : [];
            const adjSum = tenurePayments.reduce((s, a) => s + (Number(a.amount) || 0), 0);
            const computed = (idx === 0 ? baselineAdvance : 0) + adjSum;
            const paidAmount = ph.paidAmount != null && !isNaN(Number(ph.paidAmount))
                ? Number(ph.paidAmount)
                : Math.min(Math.max(0, totalAdvance - allocatedToPast), computed);
            allocatedToPast += paidAmount;
            if (endTs) prevCutoff = endTs;
            return {
                ...ph,
                paidAmount,
                tenurePayments
            };
        });

        const currentPaid = Math.max(0, totalAdvance - allocatedToPast);
        return { pastWithPaid, currentPaid };
    };

    const visibleRecentLogs = useMemo(() => {
        return (recentLogs || []).filter(l => !dismissedAlertIds.includes(l.id));
    }, [recentLogs, dismissedAlertIds]);

    // ==========================================
    // CARPENTER-WISE PAYMENT HISTORY LEDGER
    // ==========================================
    const carpenterPaymentLedger = useMemo(() => {
        const carpenterMap = {};

        // 1. Process from carpenterRecords (primary financial hub records)
        (carpenterRecords || []).forEach(r => {
            const matchingAssign = findLinkedAssignment(r);
            const rawName = (matchingAssign?.carpenterName || r.carpenterName || '').trim();
            if (!rawName || rawName === 'To Be Assigned') return;
            const key = rawName.toLowerCase();
            if (!carpenterMap[key]) {
                carpenterMap[key] = {
                    carpenterName: rawName,
                    carpenterPhone: '',
                    sites: [],
                    totalWO: 0,
                    totalLeo: 0,
                    totalCS: 0,
                    totalAdvance: 0,
                    totalBalance: 0
                };
            }

            const wo = Number(r.workOrderValue) || 0;
            const leo = (r.leoSirRate != null && !isNaN(Number(r.leoSirRate)) && Number(r.leoSirRate) > 0)
                ? Number(r.leoSirRate)
                : (wo * 0.09);
            const cs = Number(r.cookscapeRate) || 0;
            const addWork = Number(r.additionalWorkPayment) || 0;
            const rework = Number(r.reworkPayment) || 0;
            const adv = Number(r.advance) || 0;
            const bal = cs + addWork - rework - adv;

            if (matchingAssign?.carpenterPhone && !carpenterMap[key].carpenterPhone) {
                carpenterMap[key].carpenterPhone = matchingAssign.carpenterPhone;
            }

            const { pastWithPaid, currentPaid } = getCarpenterTenurePayments(r, matchingAssign);
            const prevEntry = pastWithPaid.length > 0 ? pastWithPaid[pastWithPaid.length - 1] : null;
            const prevCarpenter = prevEntry?.carpenterName || null;

            carpenterMap[key].totalWO += wo;
            carpenterMap[key].totalLeo += leo;
            carpenterMap[key].totalCS += cs;
            carpenterMap[key].totalAdvance += adv;
            carpenterMap[key].totalBalance += bal;

            carpenterMap[key].sites.push({
                id: r.id,
                recordId: r.id,
                assignmentId: matchingAssign?.id || null,
                clientName: r.clientName,
                siteName: r.siteName,
                aeName: r.aeName || matchingAssign?.aeName || '—',
                workOrderValue: wo,
                leoSirRate: leo,
                cookscapeRate: cs,
                additionalWorkPayment: addWork,
                reworkPayment: rework,
                advance: adv,
                balance: bal,
                prevCarpenter,
                pastCarpentersPaid: pastWithPaid,
                currentCarpenterPaid: currentPaid,
                progressPercentage: matchingAssign != null ? (matchingAssign.progressPercentage || 0) : ((r.status || '').toLowerCase().includes('completed') ? 100 : 0),
                status: r.status || matchingAssign?.status || 'Active',
                remarks: r.remarks || ''
            });
        });

        return Object.values(carpenterMap).sort((a, b) => b.totalCS - a.totalCS);
    }, [carpenterRecords, assignments, adjustments]);

    const distinctPaymentCarpenters = useMemo(() => {
        return carpenterPaymentLedger.map(c => c.carpenterName);
    }, [carpenterPaymentLedger]);

    const filteredCarpenterPaymentLedger = useMemo(() => {
        return carpenterPaymentLedger.filter(c => {
            const matchesCarpenter = selectedPaymentCarpenter === 'ALL' || c.carpenterName.toLowerCase() === selectedPaymentCarpenter.toLowerCase();
            const term = paymentHistorySearch.toLowerCase().trim();
            if (!term) return matchesCarpenter;
            const matchesSearch = c.carpenterName.toLowerCase().includes(term) ||
                (c.carpenterPhone && c.carpenterPhone.includes(term)) ||
                c.sites.some(s => (s.clientName || '').toLowerCase().includes(term) || (s.siteName || '').toLowerCase().includes(term) || (s.aeName || '').toLowerCase().includes(term));
            return matchesCarpenter && matchesSearch;
        });
    }, [carpenterPaymentLedger, selectedPaymentCarpenter, paymentHistorySearch]);

    const paymentLedgerTotals = useMemo(() => {
        let totalContracts = 0;
        let totalAdvances = 0;
        let totalBalances = 0;
        let totalSites = 0;
        filteredCarpenterPaymentLedger.forEach(c => {
            totalContracts += c.totalCS;
            totalAdvances += c.totalAdvance;
            totalBalances += c.totalBalance;
            totalSites += c.sites.length;
        });
        return { totalContracts, totalAdvances, totalBalances, totalSites };
    }, [filteredCarpenterPaymentLedger]);

    // Recent Pay & Weekly Payment Sheet Data (Admin & COO)
    const recentPaidPayments = useMemo(() => {
        const term = paymentHistorySearch.trim().toLowerCase();
        return (adjustments || [])
            .filter((a) => a.status === 'APPROVED' && (a.type === 'PAYMENT' || (a.type === 'ADDITIONAL' && a.paymentMethod)))
            .map((a) => {
                const linkedRec = (carpenterRecords || []).find((r) => r.id === a.carpenterRecordId);
                const linkedAssign = linkedRec ? findLinkedAssignment(linkedRec) : null;
                const liveCarpenter = linkedAssign?.carpenterName || a.carpenterRecord?.carpenterName || '—';
                const paidAt = a.updatedAt || a.createdAt;
                return {
                    ...a,
                    liveCarpenter,
                    aeName: linkedRec?.aeName || a.carpenterRecord?.aeName || '—',
                    paidAt
                };
            })
            .filter((a) => {
                if (selectedPaymentCarpenter !== 'ALL') {
                    if ((a.liveCarpenter || '').toLowerCase() !== selectedPaymentCarpenter.toLowerCase()) return false;
                }
                if (term) {
                    const txt = `${a.liveCarpenter} ${a.carpenterRecord?.clientName || ''} ${a.carpenterRecord?.siteName || ''} ${a.aeName || ''} ${a.reason || ''} ${a.paymentMethod || ''}`.toLowerCase();
                    if (!txt.includes(term)) return false;
                }
                return true;
            })
            .sort((a, b) => new Date(b.paidAt || 0) - new Date(a.paidAt || 0));
    }, [adjustments, carpenterRecords, assignments, selectedPaymentCarpenter, paymentHistorySearch]);

    const weeklySheetData = useMemo(() => {
        const startParts = (selectedWeekStart || getMondayISO()).split('-').map(Number);
        const startDate = new Date(startParts[0], (startParts[1] || 1) - 1, startParts[2] || 1, 0, 0, 0, 0);
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + 6);
        endDate.setHours(23, 59, 59, 999);

        const overallPayByCarp = {};
        (carpenterPaymentLedger || []).forEach((c) => {
            const k = (c.carpenterName || '').trim().toLowerCase();
            if (k) overallPayByCarp[k] = Number(c.totalAdvance) || 0;
        });
        const allTimePaidByCarp = {};
        recentPaidPayments.forEach((p) => {
            const k = (p.liveCarpenter || '').trim().toLowerCase();
            if (k) allTimePaidByCarp[k] = (allTimePaidByCarp[k] || 0) + (Number(p.amount) || 0);
        });
        const getOverallPaid = (name) => {
            const k = (name || '').trim().toLowerCase();
            return Math.max(overallPayByCarp[k] || 0, allTimePaidByCarp[k] || 0);
        };

        const rawRows = recentPaidPayments.filter((p) => {
            if (!p.paidAt) return false;
            const t = new Date(p.paidAt).getTime();
            return t >= startDate.getTime() && t <= endDate.getTime();
        });

        let totalAmount = 0;
        const carpMap = {};
        const modeMap = {};
        const rows = rawRows.map((p) => {
            const amt = Number(p.amount) || 0;
            totalAmount += amt;
            const cDisplay = (p.liveCarpenter || 'Unknown').trim();
            const cKey = cDisplay.toLowerCase();
            if (!carpMap[cKey]) {
                carpMap[cKey] = {
                    carpenterName: cDisplay,
                    txCount: 0,
                    siteKeys: new Set(),
                    totalPaid: 0,
                    overallPaid: getOverallPaid(cDisplay)
                };
            }
            carpMap[cKey].txCount += 1;
            carpMap[cKey].siteKeys.add(p.carpenterRecordId || p.carpenterRecord?.siteName || p.id);
            carpMap[cKey].totalPaid += amt;

            const mode = p.paymentMethod || 'Unspecified';
            modeMap[mode] = (modeMap[mode] || 0) + amt;

            return {
                ...p,
                overallCarpenterPay: getOverallPaid(cDisplay)
            };
        });

        const carpenterSummaries = Object.values(carpMap)
            .map((c) => ({
                carpenterName: c.carpenterName,
                txCount: c.txCount,
                sitesCount: c.siteKeys.size,
                totalPaid: c.totalPaid,
                overallPaid: c.overallPaid
            }))
            .sort((a, b) => b.totalPaid - a.totalPaid);

        return {
            startDate,
            endDate,
            rows,
            totalAmount,
            paymentCount: rows.length,
            uniqueCarpenters: carpenterSummaries.length,
            carpenterSummaries,
            modeMap
        };
    }, [recentPaidPayments, selectedWeekStart, carpenterPaymentLedger]);

    // Fetch Carpenter Management's most recent input (daily log remarks / % or adjustment request) for pre-filling Payment / Rework / Additional
    const getRecentInputPrefill = (recordId, adjType) => {
        if (!recordId) return { reason: '', summary: '', employeeCount: '1' };
        const rec = (carpenterRecords || []).find((r) => String(r.id) === String(recordId));
        if (!rec) return { reason: '', summary: '', employeeCount: '1' };
        const linkedAssign = findLinkedAssignment(rec);
        const latestLog = linkedAssign
            ? (recentLogs || []).find((l) => String(l.assignmentId) === String(linkedAssign.id))
            : null;
        const latestSameTypeAdj = (adjustments || [])
            .filter((a) => String(a.carpenterRecordId) === String(recordId) && a.type === adjType)
            .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))[0];

        const latestWorkNote = (
            latestLog?.remarks ||
            latestLog?.workDoneText ||
            linkedAssign?.latestWorkDone ||
            ''
        ).trim();
        const latestProg = latestLog?.progressPercentage ?? linkedAssign?.progressPercentage;

        // Clean work update note from Hub remarks if no linkedAssign log text
        const hubWorkNotes = (rec.remarks || '')
            .split('|')
            .map((s) => s.trim())
            .filter((s) => s && !(s.startsWith('[') && s.includes('Paid')));
        const latestHubWork = hubWorkNotes.length > 0 ? hubWorkNotes[hubWorkNotes.length - 1] : '';

        if (adjType === 'REWORK' || adjType === 'ADDITIONAL') {
            if (latestSameTypeAdj?.reason) {
                return {
                    reason: latestSameTypeAdj.reason,
                    summary: `Recent ${adjType === 'REWORK' ? 'Rework' : 'Additional'} input: "${latestSameTypeAdj.reason}"`,
                    employeeCount: String(latestSameTypeAdj.employeeCount || 1)
                };
            }
            const fallbackNote = latestWorkNote || latestHubWork || '';
            return {
                reason: fallbackNote,
                summary: fallbackNote ? `Latest Carpenter Log: "${fallbackNote}"` : '',
                employeeCount: '1'
            };
        }

        // PAYMENT (Release Payment / Repayment)
        if (latestWorkNote) {
            const formatted = latestProg != null && !latestWorkNote.includes(`${latestProg}%`)
                ? `${latestProg}% completed — ${latestWorkNote}`
                : latestWorkNote;
            return {
                reason: formatted,
                summary: `Latest Carpenter Progress (${latestProg ?? 0}%): "${latestWorkNote}"`,
                employeeCount: '1'
            };
        }
        if (latestProg != null && latestProg > 0) {
            return {
                reason: `${latestProg}% work completed`,
                summary: `Latest Carpenter Progress: ${latestProg}%`,
                employeeCount: '1'
            };
        }
        if (latestHubWork) {
            return {
                reason: latestHubWork,
                summary: `Latest Site Note: "${latestHubWork}"`,
                employeeCount: '1'
            };
        }
        return { reason: '', summary: '', employeeCount: '1' };
    };

    const handleOpenRecordAdvance = (siteItem, carpenterName) => {
        const curAdv = Number(siteItem.advance) || 0;
        const curCS = Number(siteItem.cookscapeRate) || 0;
        const numericRecId = typeof siteItem.recordId === 'number'
            ? siteItem.recordId
            : (typeof siteItem.id === 'number' ? siteItem.id : null);
        setAdvancePaymentForm({
            carpenterRecordId: numericRecId,
            assignmentId: siteItem.assignmentId || null,
            carpenterName: carpenterName || siteItem.carpenterName || '',
            aeName: siteItem.aeName && siteItem.aeName !== '—' ? siteItem.aeName : '',
            clientName: siteItem.clientName || siteItem.siteName || '',
            siteName: siteItem.siteAddress || siteItem.siteName || siteItem.clientName || '',
            clientSiteName: `${siteItem.clientName || ''}${siteItem.siteName && siteItem.siteName !== siteItem.clientName ? ` - ${siteItem.siteName}` : ''}`.trim(),
            currentAdvance: curAdv,
            currentCookscapeRate: curCS,
            currentAdditionalWork: Number(siteItem.additionalWorkPayment) || 0,
            currentRework: Number(siteItem.reworkPayment) || 0,
            additionalPayment: '',
            paymentDate: new Date().toISOString().split('T')[0],
            paymentMode: 'Bank Transfer',
            paymentNotes: ''
        });
        setShowRecordAdvanceModal(true);
    };

    const handleSaveAdvancePayment = async (e) => {
        e.preventDefault();
        const payNum = parseFloat(advancePaymentForm.additionalPayment) || 0;
        if (payNum <= 0) {
            toast.error('Please enter a valid payment amount greater than 0');
            return;
        }

        const recId = advancePaymentForm.carpenterRecordId;
        const assignId = advancePaymentForm.assignmentId;
        if (!recId && !assignId) {
            toast.error('Please select a carpenter site to record advance payment.');
            return;
        }

        try {
            setIsSubmittingAdvancePayment(true);
            const appendRemark = `[${advancePaymentForm.paymentDate}: Paid ₹${payNum.toLocaleString('en-IN')} via ${advancePaymentForm.paymentMode}${advancePaymentForm.paymentNotes ? ` - ${advancePaymentForm.paymentNotes}` : ''}]`;

            const targetRec = recId ? (carpenterRecords || []).find(r => r.id === recId) : null;

            if (targetRec) {
                const currentAdv = Number(targetRec.advance) || 0;
                const newAdv = currentAdv + payNum;
                const csRate = Number(targetRec.cookscapeRate) || 0;
                const addWork = Number(targetRec.additionalWorkPayment) || 0;
                const rework = Number(targetRec.reworkPayment) || 0;
                const newBalance = csRate + addWork - rework - newAdv;
                const updatedRemarks = targetRec.remarks ? `${targetRec.remarks} | ${appendRemark}` : appendRemark;

                const payload = {
                    aeName: targetRec.aeName || '',
                    clientName: targetRec.clientName || '',
                    siteName: targetRec.siteName || '',
                    carpenterName: targetRec.carpenterName || advancePaymentForm.carpenterName,
                    workOrderValue: Number(targetRec.workOrderValue) || 0,
                    leoSirRate: Number(targetRec.leoSirRate) || 0,
                    cookscapeRate: csRate,
                    additionalWorkPayment: addWork,
                    reworkPayment: rework,
                    advance: newAdv,
                    balance: newBalance,
                    status: targetRec.status || 'On process-90%',
                    remarks: updatedRemarks
                };

                await dispatch(updateCarpenterRecord({ id: targetRec.id, data: payload })).unwrap();
            } else {
                // Site exists only in Assign Site — auto-create Carpenter Hub ledger record and link it!
                const created = await dispatch(createCarpenterRecord({
                    aeName: advancePaymentForm.aeName || '',
                    clientName: advancePaymentForm.clientName || advancePaymentForm.clientSiteName || 'Site Project',
                    siteName: advancePaymentForm.siteName || advancePaymentForm.clientName || 'Site',
                    carpenterName: advancePaymentForm.carpenterName || 'Carpenter',
                    workOrderValue: 0,
                    leoSirRate: 0,
                    cookscapeRate: 0,
                    advance: payNum,
                    balance: -payNum,
                    status: 'On process-90%',
                    remarks: appendRemark
                })).unwrap();

                if (assignId && created?.id) {
                    try {
                        await axios.put(
                            `${baseUrl}/carpenter-management/assignments/${assignId}`,
                            { carpenterRecordId: created.id },
                            authHeaders
                        );
                    } catch (linkErr) {
                        console.warn('Could not link created hub record back to assignment:', linkErr.message);
                    }
                }
            }

            toast.success(`Advance payment of ₹${payNum.toLocaleString('en-IN')} recorded for ${advancePaymentForm.carpenterName}!`);
            setShowRecordAdvanceModal(false);
            dispatch(getCarpenterRecords());
            fetchSiteAssignments();
        } catch (err) {
            toast.error(typeof err === 'string' ? err : (err?.message || 'Failed to record advance payment'));
        } finally {
            setIsSubmittingAdvancePayment(false);
        }
    };

    const liveHubCalculations = useMemo(() => {
        const wo = parseFloat(hubFormData.workOrderValue) || 0;
        const cs = parseFloat(hubFormData.cookscapeRate) || 0;
        const addWork = parseFloat(hubFormData.additionalWorkPayment) || 0;
        const rework = parseFloat(hubFormData.reworkPayment) || 0;
        const adv = parseFloat(hubFormData.advance) || 0;
        // Exact formula: Leo sir Rate is 0.09 (9%) of Work Order value as currency value
        const leo = hubFormData.leoSirRate !== undefined && hubFormData.leoSirRate !== '' && parseFloat(hubFormData.leoSirRate) > 0
            ? parseFloat(hubFormData.leoSirRate)
            : (wo * 0.09);
        // Balance is Cookscape Rate + Additional Work - Rework - Advance
        const bal = cs + addWork - rework - adv;
        return { leo, bal };
    }, [hubFormData.workOrderValue, hubFormData.cookscapeRate, hubFormData.additionalWorkPayment, hubFormData.reworkPayment, hubFormData.advance, hubFormData.leoSirRate]);

    const fetchAdjustments = async () => {
        try {
            setAdjustmentsLoading(true);
            const res = await axios.get(`${baseUrl}/carpenter/adjustments`, authHeaders);
            setAdjustments(res.data || []);
        } catch (err) {
            console.error('Failed to fetch adjustments:', err);
        } finally {
            setAdjustmentsLoading(false);
        }
    };

    const handleAdjustmentSubmit = async (e) => {
        e.preventDefault();
        try {
            setIsSubmittingAdjustment(true);
            const safeType = !canCrudCarpenterHub && adjustmentForm.type === 'PAYMENT' ? 'ADDITIONAL' : adjustmentForm.type;
            const payload = {
                ...adjustmentForm,
                type: safeType,
                paymentMethod: canCrudCarpenterHub ? adjustmentForm.paymentMethod : null
            };
            await axios.post(`${baseUrl}/carpenter/adjustments`, payload, authHeaders);

            if (canCrudCarpenterHub && adjustmentForm.carpenterRecordId) {
                const selRec = (carpenterRecords || []).find((r) => String(r.id) === String(adjustmentForm.carpenterRecordId));
                const linkedAssign = selRec ? findLinkedAssignment(selRec) : null;
                const currentPct = linkedAssign != null ? (Number(linkedAssign.progressPercentage) || 0) : 0;
                const nextPct = Math.min(100, Math.max(0, Number(adjustmentProgressPct) || 0));
                if (linkedAssign && nextPct !== currentPct) {
                    try {
                        await axios.put(
                            `${baseUrl}/carpenter-management/assignments/${linkedAssign.id}`,
                            { progressPercentage: nextPct },
                            authHeaders
                        );
                    } catch (progErr) {
                        console.warn('Could not sync updated progress percentage:', progErr.message);
                    }
                }
            }

            toast.success(
                safeType === 'PAYMENT'
                    ? 'Payment released & recorded'
                    : safeType === 'ADDITIONAL'
                    ? 'Additional Work request submitted'
                    : 'Rework request submitted'
            );
            setShowAdjustmentModal(false);
            setAdjustmentForm({
                carpenterRecordId: '',
                type: canCrudCarpenterHub ? 'PAYMENT' : 'ADDITIONAL',
                employeeCount: '1',
                reason: '',
                amount: '',
                paymentMethod: 'UPI / GPay'
            });
            fetchAdjustments();
            dispatch(getCarpenterRecords());
            fetchSiteAssignments();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to save adjustment');
        } finally {
            setIsSubmittingAdjustment(false);
        }
    };

    const handleApproveAdjustment = async (id, paymentMethod = null) => {
        try {
            await axios.put(`${baseUrl}/carpenter/adjustments/${id}/approve`, { paymentMethod }, authHeaders);
            toast.success('Approved & payment recorded');
            setApprovingAdjustment(null);
            fetchAdjustments();
            dispatch(getCarpenterRecords());
            fetchSiteAssignments();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to approve adjustment');
        }
    };

    const handleRejectAdjustment = async (id) => {
        try {
            await axios.put(`${baseUrl}/carpenter/adjustments/${id}/reject`, {}, authHeaders);
            toast.success('Adjustment rejected');
            fetchAdjustments();
            dispatch(getCarpenterRecords());
            fetchSiteAssignments();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to reject adjustment');
        }
    };

    const handleDeleteAdjustment = async (id) => {
        if (!window.confirm('Delete this adjustment entry? The site balance will be recalculated.')) return;
        try {
            await axios.delete(`${baseUrl}/carpenter/adjustments/${id}`, authHeaders);
            toast.success('Adjustment deleted');
            fetchAdjustments();
            dispatch(getCarpenterRecords());
            fetchSiteAssignments();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to delete adjustment');
        }
    };

    const projectSpendRows = useMemo(() => {
        const searchLower = projectSpendSearch.trim().toLowerCase();
        return (carpenterRecords || [])
            .map((r) => {
                const wo = Number(r.workOrderValue) || 0;
                const cs = Number(r.cookscapeRate) || 0;
                const addWork = Number(r.additionalWorkPayment) || 0;
                const rework = Number(r.reworkPayment) || 0;
                const adv = Number(r.advance) || 0;
                const bal = cs + addWork - rework - adv;
                const recAdjustments = (adjustments || []).filter((a) => a.carpenterRecordId === r.id);
                const pendingAmt = recAdjustments
                    .filter((a) => a.status === 'PENDING' && a.type === 'PAYMENT')
                    .reduce((s, a) => s + (Number(a.amount) || 0), 0);
                const approvedPaymentsCount = recAdjustments.filter((a) => a.status === 'APPROVED' && a.type === 'PAYMENT').length;
                return {
                    ...r,
                    workOrderValue: wo,
                    cookscapeRate: cs,
                    additionalWorkPayment: addWork,
                    reworkPayment: rework,
                    advance: adv,
                    balance: bal,
                    pendingAmt,
                    approvedPaymentsCount,
                    recAdjustments
                };
            })
            .filter((r) => {
                if (projectSpendCarpenterFilter !== 'ALL') {
                    if ((r.carpenterName || '').toLowerCase() !== projectSpendCarpenterFilter.toLowerCase()) return false;
                }
                if (searchLower) {
                    const text = `${r.clientName || ''} ${r.siteName || ''} ${r.carpenterName || ''} ${r.aeName || ''}`.toLowerCase();
                    if (!text.includes(searchLower)) return false;
                }
                return true;
            });
    }, [carpenterRecords, adjustments, projectSpendSearch, projectSpendCarpenterFilter]);

    const handleExportProjectSpend = () => {
        if (projectSpendRows.length === 0) {
            toast.info('No project spend data to export');
            return;
        }
        const rows = projectSpendRows.map((r, idx) => ({
            '#': idx + 1,
            'Client Name': r.clientName || '',
            'Site Name': r.siteName || '',
            'Carpenter': r.carpenterName || '',
            'AE Name': r.aeName || '',
            'Paid Entries': r.approvedPaymentsCount,
            'Total Spent So Far (₹)': r.advance
        }));
        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Project Spend');
        XLSX.writeFile(wb, `Project_Spend_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
        toast.success('Project spend report exported');
    };

    const handleExportAdjustmentsList = (list, filenamePrefix = 'Carpenter_Payments') => {
        if (!list || list.length === 0) {
            toast.info('No records to export');
            return;
        }
        const rows = list.map((adj, idx) => ({
            '#': idx + 1,
            'Date': adj.createdAt ? new Date(adj.createdAt).toLocaleDateString('en-IN') : '',
            'Type': adj.type === 'ADDITIONAL' ? 'Additional Payment' : adj.type === 'PAYMENT' ? 'Payment' : 'Rework Payment',
            'Client': adj.carpenterRecord?.clientName || '',
            'Site': adj.carpenterRecord?.siteName || '',
            'Carpenter': adj.carpenterRecord?.carpenterName || '',
            'Employees': adj.type === 'ADDITIONAL' ? adj.employeeCount : '',
            'Reason / Description': adj.reason || '',
            'Paid Through': adj.status === 'APPROVED' && adj.paymentMethod ? adj.paymentMethod : '—',
            'Status': adj.status || 'APPROVED',
            'Amount (₹)': adj.amount || 0,
            'Requested By': adj.requestedBy || '',
            'Reviewed By': adj.approvedBy || ''
        }));
        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Payments');
        XLSX.writeFile(wb, `${filenamePrefix}_${new Date().toISOString().split('T')[0]}.xlsx`);
        toast.success('Exported to Excel');
    };

    const handleExportWeeklyPaymentSheet = () => {
        if (weeklySheetData.rows.length === 0) {
            toast.info('No weekly payments found for the selected week');
            return;
        }
        const weekRangeStr = `${weeklySheetData.startDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} to ${weeklySheetData.endDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`;
        const aoa = [
            [`WEEKLY CARPENTER PAYMENT SHEET (${weekRangeStr})`],
            ['#', 'Date', 'Carpenter Name', 'Client Name', 'Paid / Approved By', 'Amount Paid (₹)', 'Overall Carpenter Pay (₹)'],
            ...weeklySheetData.rows.map((p, idx) => [
                idx + 1,
                p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '',
                p.liveCarpenter || '',
                p.carpenterRecord?.clientName || '',
                p.approvedBy || p.requestedBy || '',
                Number(p.amount) || 0,
                Number(p.overallCarpenterPay) || 0
            ]),
            ['', '', '', '', 'WEEKLY TOTAL PAID (₹)', weeklySheetData.totalAmount, ''],
            [],
            ['CARPENTER-WISE WEEKLY & OVERALL SUMMARY'],
            ['#', 'Carpenter Name', 'Sites', 'Transactions', 'Weekly Paid (₹)', 'Overall Carpenter Pay (₹)'],
            ...weeklySheetData.carpenterSummaries.map((c, idx) => [
                idx + 1,
                c.carpenterName,
                c.sitesCount,
                c.txCount,
                Number(c.totalPaid) || 0,
                Number(c.overallPaid) || 0
            ])
        ];
        const ws = XLSX.utils.aoa_to_sheet(aoa);
        ws['!cols'] = [
            { wch: 6 }, { wch: 15 }, { wch: 22 }, { wch: 24 }, { wch: 20 }, { wch: 18 }, { wch: 24 }
        ];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Weekly Payment Sheet');
        const endIso = `${weeklySheetData.endDate.getFullYear()}-${String(weeklySheetData.endDate.getMonth() + 1).padStart(2, '0')}-${String(weeklySheetData.endDate.getDate()).padStart(2, '0')}`;
        XLSX.writeFile(wb, `Weekly_Payment_Sheet_${selectedWeekStart}_to_${endIso}.xlsx`);
        toast.success('Weekly payment sheet exported!');
    };

    const handleExportPaymentLedger = () => {
        if (filteredCarpenterPaymentLedger.length === 0) {
            toast.info('No ledger records to export');
            return;
        }
        const rows = [];
        filteredCarpenterPaymentLedger.forEach((c) => {
            c.sites.forEach((s) => {
                rows.push({
                    'Carpenter': c.carpenterName,
                    'Client': s.clientName || '',
                    'Site': s.siteName || '',
                    'AE Name': s.aeName || '',
                    'Work Order Value': s.workOrderValue || 0,
                    'Leo Sir Rate (9%)': s.leoSirRate || 0,
                    'Cookscape Rate': s.cookscapeRate || 0,
                    'Additional Work (+)': s.additionalWorkPayment || 0,
                    'Rework (−)': s.reworkPayment || 0,
                    'Advance Paid': s.advance || 0,
                    'Balance': s.balance || 0,
                    'Status': s.status || ''
                });
            });
        });
        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Carpenter Ledger');
        XLSX.writeFile(wb, `Carpenter_Ledger_${new Date().toISOString().split('T')[0]}.xlsx`);
        toast.success('Carpenter ledger exported');
    };

    const handleExportCarpenterSummarySheet = () => {
        if (!canCrudCarpenterHub) {
            toast.error('Only Admin and COO can download this sheet');
            return;
        }
        if (!weeklySheetData?.rows || weeklySheetData.rows.length === 0) {
            toast.info('No weekly payments found for the selected week');
            return;
        }

        const weekStart = weeklySheetData.startDate;
        const weekEnd = weeklySheetData.endDate;
        const monthShort = weekEnd.toLocaleString('en-US', { month: 'short' }).toUpperCase();
        const dd = String(weekEnd.getDate()).padStart(2, '0');
        const mm = String(weekEnd.getMonth() + 1).padStart(2, '0');
        const yyyy = weekEnd.getFullYear();
        const weekRangeStr = `${weekStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} to ${weekEnd.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`;
        const headerDate = `${monthShort} ${dd}.${mm}.${yyyy} (${weekRangeStr})`;

        // Group weekly payments by Carpenter -> Site
        const carpGroupsMap = {};
        weeklySheetData.rows.forEach((p) => {
            const cDisplay = (p.liveCarpenter || 'Unknown').trim();
            const cKey = cDisplay.toLowerCase();
            if (!carpGroupsMap[cKey]) {
                carpGroupsMap[cKey] = {
                    carpenterName: cDisplay,
                    totalPaid: 0,
                    sitesMap: {}
                };
            }
            const siteDisplay = (p.carpenterRecord?.clientName || p.carpenterRecord?.siteName || '—').trim();
            const sKey = p.carpenterRecordId ? `rec:${p.carpenterRecordId}` : `site:${siteDisplay.toLowerCase()}`;
            if (!carpGroupsMap[cKey].sitesMap[sKey]) {
                carpGroupsMap[cKey].sitesMap[sKey] = {
                    siteName: siteDisplay,
                    paid: 0
                };
            }
            const amt = Number(p.amount) || 0;
            carpGroupsMap[cKey].sitesMap[sKey].paid += amt;
            carpGroupsMap[cKey].totalPaid += amt;
        });

        const groupedCarpenters = Object.values(carpGroupsMap);

        const aoa = [
            [headerDate, '', '', '', ''],
            ['s.no', 'Carpenter Name', 'Site name', 'Site value', 'Payment']
        ];

        let grandTotal = 0;
        groupedCarpenters.forEach((c, cIdx) => {
            const sites = Object.values(c.sitesMap);
            if (sites.length === 0) return;
            grandTotal += c.totalPaid;

            sites.forEach((s, sIdx) => {
                aoa.push([
                    sIdx === 0 ? cIdx + 1 : '',
                    sIdx === 0 ? c.carpenterName : '',
                    s.siteName,
                    s.paid > 0 ? s.paid : '',
                    sIdx === 0 ? c.totalPaid : ''
                ]);
            });

            aoa.push(['', '', '', '', '']);
        });

        aoa.push(['', '', '', 'Total', grandTotal]);

        const ws = XLSX.utils.aoa_to_sheet(aoa);
        ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 4 } }];
        ws['!cols'] = [
            { wch: 8 },
            { wch: 22 },
            { wch: 28 },
            { wch: 16 },
            { wch: 18 }
        ];

        for (let r = 2; r < aoa.length; r++) {
            for (const cIdx of [3, 4]) {
                const addr = XLSX.utils.encode_cell({ r, c: cIdx });
                const cell = ws[addr];
                if (cell && typeof cell.v === 'number') {
                    cell.z = '₹ #,##0.00';
                }
            }
        }

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Weekly Carpenter Summary');
        const endIso = `${weekEnd.getFullYear()}-${String(weekEnd.getMonth() + 1).padStart(2, '0')}-${String(weekEnd.getDate()).padStart(2, '0')}`;
        XLSX.writeFile(wb, `Carpenter_Weekly_Payment_Summary_${selectedWeekStart}_to_${endIso}.xlsx`);
        toast.success('Weekly Carpenter Summary Sheet downloaded!');
    };

    const handleToggleHubSelect = (id) => {
        setSelectedHubIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleToggleHubSelectAll = () => {
        if (selectedHubIds.length === filteredHubRecords.length && filteredHubRecords.length > 0) {
            setSelectedHubIds([]);
        } else {
            setSelectedHubIds(filteredHubRecords.map((r) => r.id));
        }
    };

    const handleBulkDeleteHub = async () => {
        if (selectedHubIds.length === 0) return;
        if (!window.confirm(`Are you sure you want to delete ${selectedHubIds.length} selected Carpenter Hub record(s)?`)) {
            return;
        }
        try {
            setIsBulkDeletingHub(true);
            await axios.post(`${baseUrl}/carpenter/bulk-delete`, { ids: selectedHubIds }, authHeaders);
            toast.success(`${selectedHubIds.length} record(s) deleted successfully`);
            setSelectedHubIds([]);
            dispatch(fetchCarpenterRecords());
        } catch (err) {
            toast.error(err.response?.data?.message || 'Bulk delete failed');
        } finally {
            setIsBulkDeletingHub(false);
        }
    };

    const handleOpenHubAdd = () => {
        setEditingHubRecord(null);
        setPendingLinkAssignmentId(null);
        setIsCustomHubAE(false);
        setHubFormData({
            aeName: '',
            clientName: '',
            siteName: '',
            carpenterName: '',
            workOrderValue: '',
            leoSirRate: '',
            cookscapeRate: '',
            additionalWorkPayment: '',
            reworkPayment: '',
            advance: '',
            remarks: '',
            status: 'On process-90%'
        });
        setShowHubModal(true);
    };

    const handleOpenHubEdit = (record) => {
        setEditingHubRecord(record);
        setPendingLinkAssignmentId(null);
        setIsCustomHubAE(false);
        const woVal = record.workOrderValue ?? '';
        const leoVal = record.leoSirRate ?? (woVal ? (Number(woVal) * 0.09) : '');
        setHubFormData({
            aeName: record.aeName || '',
            clientName: record.clientName || '',
            siteName: record.siteName || '',
            carpenterName: record.carpenterName || '',
            workOrderValue: woVal,
            leoSirRate: leoVal,
            cookscapeRate: record.cookscapeRate ?? '',
            additionalWorkPayment: record.additionalWorkPayment ?? '',
            reworkPayment: record.reworkPayment ?? '',
            advance: record.advance ?? '',
            remarks: record.remarks || '',
            status: record.status || 'On process-90%'
        });
        setShowHubModal(true);
    };

    const handleHubSubmit = async (e) => {
        e.preventDefault();
        try {
            setIsSubmittingHub(true);
            const woVal = parseFloat(hubFormData.workOrderValue) || 0;
            const csVal = parseFloat(hubFormData.cookscapeRate) || 0;
            const addWorkVal = parseFloat(hubFormData.additionalWorkPayment) || 0;
            const reworkVal = parseFloat(hubFormData.reworkPayment) || 0;
            const advVal = parseFloat(hubFormData.advance) || 0;
            const computedLeo = hubFormData.leoSirRate !== undefined && hubFormData.leoSirRate !== '' && parseFloat(hubFormData.leoSirRate) > 0
                ? parseFloat(hubFormData.leoSirRate)
                : (woVal * 0.09);
            const computedBal = csVal + addWorkVal - reworkVal - advVal;

            const payload = {
                ...hubFormData,
                workOrderValue: woVal,
                leoSirRate: computedLeo,
                cookscapeRate: csVal,
                additionalWorkPayment: addWorkVal,
                reworkPayment: reworkVal,
                advance: advVal,
                balance: computedBal
            };

            if (editingHubRecord) {
                await dispatch(updateCarpenterRecord({ id: editingHubRecord.id, data: payload })).unwrap();
                toast.success('Carpenter Hub record updated successfully');
            } else {
                const created = await dispatch(createCarpenterRecord(payload)).unwrap();
                if (pendingLinkAssignmentId && created?.id) {
                    try {
                        await axios.put(
                            `${baseUrl}/carpenter-management/assignments/${pendingLinkAssignmentId}`,
                            { carpenterRecordId: created.id },
                            authHeaders
                        );
                    } catch (linkErr) {
                        console.warn('Could not link hub record to assignment:', linkErr.message);
                    }
                }
                toast.success('Carpenter Hub record created successfully');
            }
            setShowHubModal(false);
            setEditingHubRecord(null);
            setPendingLinkAssignmentId(null);
            dispatch(getCarpenterRecords());
            fetchSiteAssignments();
        } catch (err) {
            toast.error(typeof err === 'string' ? err : (err?.message || 'Failed to save carpenter record'));
        } finally {
            setIsSubmittingHub(false);
        }
    };

    const handleHubDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this carpenter record?')) {
            try {
                await dispatch(deleteCarpenterRecord(id)).unwrap();
                toast.success('Record deleted successfully');
                dispatch(getCarpenterRecords());
            } catch (err) {
                toast.error(err || 'Failed to delete record');
            }
        }
    };

    const handleHubExport = async () => {
        try {
            setIsExportingHub(true);
            const response = await axios.get(`${baseUrl}/carpenter/export`, {
                headers: { Authorization: `Bearer ${user?.token}` },
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `CarpenterRecords_${new Date().toISOString().split('T')[0]}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            toast.success('Carpenter records exported successfully');
        } catch (error) {
            console.error('Export failed:', error);
            toast.error('Failed to export carpenter records');
        } finally {
            setIsExportingHub(false);
        }
    };

    const formatCurrency = (val) => {
        const num = Number(val) || 0;
        if (num < 0) {
            return `-₹${Math.abs(num).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
        }
        return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
    };

    // ==========================================
    // PROJECT EXCEL IMPORT & SYNC HANDLERS
    // ==========================================
    const handleParseExcelFile = (file) => {
        if (!file) return;
        setUploadErrorMsg('');
        setUploadFile(file);

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
                    setUploadErrorMsg('No sheets found in the uploaded file');
                    return;
                }
                const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                const matrix = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });

                if (!matrix || matrix.length === 0) {
                    setUploadErrorMsg('Uploaded sheet is empty. Please add rows matching the Carpenter sheet format.');
                    return;
                }

                const normalizeKey = (k) => String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
                const knownHeaderTokens = new Set([
                    'aename', 'ae', 'clientname', 'client', 'customer', 'customername',
                    'sitename', 'site', 'projectname', 'project', 'carpentername', 'carpenter',
                    'workordervalue', 'workorder', 'wovalue', 'projectvalue', 'leosirrate',
                    'cookscaperate', 'advance', 'balance', 'remarks'
                ]);

                let headerRowIdx = 0;
                for (let r = 0; r < Math.min(10, matrix.length); r++) {
                    const rowCells = Array.isArray(matrix[r]) ? matrix[r] : [];
                    const matches = rowCells.filter(cell => knownHeaderTokens.has(normalizeKey(cell))).length;
                    if (matches >= 2) {
                        headerRowIdx = r;
                        break;
                    }
                }

                const headerRow = Array.isArray(matrix[headerRowIdx]) ? matrix[headerRowIdx] : [];
                const normalizedHeaders = headerRow.map(h => normalizeKey(h));
                const hasExplicitStatusCol = normalizedHeaders.some(k => k === 'status' || k === 'projectstatus');
                const balanceColIdx = normalizedHeaders.indexOf('balance');
                const remarksColIdx = normalizedHeaders.indexOf('remarks');

                const rawJson = [];
                for (let r = headerRowIdx + 1; r < matrix.length; r++) {
                    const cells = Array.isArray(matrix[r]) ? matrix[r] : [];
                    if (cells.every(c => String(c ?? '').trim() === '')) continue;
                    const obj = {};
                    for (let c = 0; c < Math.max(headerRow.length, cells.length); c++) {
                        const key = normalizedHeaders[c];
                        if (key) {
                            obj[key] = cells[c];
                        } else if (!hasExplicitStatusCol && ((balanceColIdx !== -1 && c === balanceColIdx + 1) || (remarksColIdx !== -1 && c === remarksColIdx - 1))) {
                            obj.status = cells[c];
                        }
                    }
                    rawJson.push(obj);
                }

                if (rawJson.length === 0) {
                    setUploadErrorMsg('No project rows found below the header row.');
                    return;
                }

                const parseMoney = (v) => (typeof v === 'number' ? v : parseFloat(String(v).replace(/[^0-9.-]/g, '')) || 0);

                const parsed = rawJson
                    .map((n, idx) => {
                        const client = String(n.clientname || n.client || n.customer || n.customername || '').trim();
                        const site = String(n.sitename || n.site || n.projectname || n.project || '').trim();
                        const rawVal = n.workordervalue ?? n.workorder ?? n.wovalue ?? n.projectvalue ?? n.value ?? n.amount ?? n.ordervalue ?? 0;
                        const ae = String(n.aename || n.ae || n.manager || n.applicationengineer || n.engineer || '').trim();
                        const carpenter = String(n.carpentername || n.carpenter || n.contractor || '').trim() || 'To Be Assigned';
                        const location = String(n.siteaddress || n.address || n.location || '').trim();
                        const rawLeo = n.leosirrate ?? n.leosir ?? n.leorate ?? n.leo ?? null;
                        const rawCS = n.cookscaperate ?? n.cookscape ?? n.csrate ?? n.labourrate ?? n.carpenterrate ?? null;
                        const rawAdv = n.advance ?? n.advancepaid ?? n.advanceamount ?? 0;
                        const status = String(n.status || n.projectstatus || 'On process-90%').trim();
                        const remarks = String(n.remarks || n.notes || '').trim();

                        if ([client, site, ae, carpenter].some(v => v.toLowerCase() === 'total')) return null;

                        const finalClient = client || site;
                        const finalSite = site || client;
                        const valNum = parseMoney(rawVal);
                        const leoNum = rawLeo !== null && rawLeo !== undefined && String(rawLeo).trim() !== ''
                            ? (parseMoney(rawLeo) || (valNum * 0.09))
                            : (valNum * 0.09);
                        const csNum = rawCS !== null && rawCS !== undefined && String(rawCS).trim() !== ''
                            ? (parseMoney(rawCS) || leoNum)
                            : leoNum;
                        const advNum = parseMoney(rawAdv);

                        return {
                            id: idx + 1,
                            clientName: finalClient,
                            siteName: finalSite,
                            projectValue: valNum,
                            leoSirRate: leoNum,
                            cookscapeRate: csNum,
                            advance: advNum,
                            balance: csNum - advNum,
                            aeName: ae || 'Balaji',
                            carpenterName: carpenter,
                            location: location || finalSite,
                            status: status || 'On process-90%',
                            remarks,
                            isValid: Boolean(finalClient || finalSite)
                        };
                    })
                    .filter(Boolean);

                setPreviewRows(parsed);
            } catch (err) {
                console.error('File parse error:', err);
                setUploadErrorMsg('Failed to parse Excel/CSV file: ' + err.message);
            }
        };
        reader.readAsArrayBuffer(file);
    };

    const handleImportProjectsSubmit = async () => {
        if (!uploadFile && (!previewRows || previewRows.length === 0)) {
            toast.error('Please choose an Excel or CSV file first');
            return;
        }

        setIsUploadingProjects(true);
        try {
            let res;
            if (uploadFile) {
                const formData = new FormData();
                formData.append('file', uploadFile);
                res = await axios.post(`${baseUrl}/carpenter-management/import-projects`, formData, {
                    headers: {
                        ...authHeaders.headers,
                        'Content-Type': 'multipart/form-data'
                    }
                });
            } else {
                res = await axios.post(`${baseUrl}/carpenter-management/import-projects`, { rows: previewRows }, authHeaders);
            }

            toast.success(res.data?.message || 'Projects successfully imported and reflected in Carpenter Manager!');
            setShowUploadProjectModal(false);
            setUploadFile(null);
            setPreviewRows([]);
            fetchSiteAssignments();
            dispatch(getCarpenterRecords());
            fetchSystemProjects();
        } catch (err) {
            console.error('Import projects failed:', err);
            toast.error(err.response?.data?.message || 'Failed to import project details');
        } finally {
            setIsUploadingProjects(false);
        }
    };

    const handleSyncSystemProjects = async () => {
        setIsSyncingProjects(true);
        try {
            const res = await axios.post(`${baseUrl}/carpenter-management/sync-system-projects`, {}, authHeaders);
            toast.success(res.data?.message || 'System projects synchronized successfully!');
            fetchSiteAssignments();
            dispatch(getCarpenterRecords());
            fetchSystemProjects();
        } catch (err) {
            console.error('Sync failed:', err);
            toast.error(err.response?.data?.message || 'Failed to sync system projects');
        } finally {
            setIsSyncingProjects(false);
        }
    };

    const handleDownloadSampleTemplate = () => {
        try {
            const sheetRows = [
                ['', '', '', '', 'On Going Site', '', '', '', '', '', '', ''],
                ['', 'AE NAME', 'Client Name', 'Site Name', 'Carpenter Name', 'Work Order value', 'Leo sir Rate', 'Cookscape Rate', 'Advance', 'Balance', '', 'Remarks'],
                [1, 'Sabarish', 'Abirami Ashok kumar', 'Villa, CMN luxury Garden, Noombal', 'Allen', 700000, 63000, 67000, 83000, -16000, 'Snag work', 'Buncker Cart work=13k'],
                [2, 'Prem', 'Rajendra Govindha Swamy', 'Mugalivakkam', 'Santhosh', 575000, 51750, 52800, 43800, 9000, 'On process-90%', '']
            ];

            const worksheet = XLSX.utils.aoa_to_sheet(sheetRows);
            worksheet['!cols'] = [
                { wch: 6 },
                { wch: 16 },
                { wch: 24 },
                { wch: 30 },
                { wch: 22 },
                { wch: 18 },
                { wch: 16 },
                { wch: 16 },
                { wch: 15 },
                { wch: 18 },
                { wch: 16 },
                { wch: 24 }
            ];
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
            XLSX.writeFile(workbook, 'Carpenter_Project_Import_Template.xlsx');
            toast.success('Sample project template downloaded!');
        } catch (err) {
            console.error('Template download error:', err);
            toast.error('Could not generate sample template: ' + err.message);
        }
    };

    const [isLoadingSample, setIsLoadingSample] = useState(false);
    const handleLoadSheetSample = async () => {
        setIsLoadingSample(true);
        try {
            const res = await axios.post(`${baseUrl}/carpenter-management/seed-sheet-data`, {}, authHeaders);
            toast.success(res.data?.message || 'Loaded spreadsheet data successfully!');
            fetchSiteAssignments();
            dispatch(getCarpenterRecords());
        } catch (err) {
            console.error('Load sample error:', err);
            toast.error(err.response?.data?.message || 'Failed to load sample data');
        } finally {
            setIsLoadingSample(false);
        }
    };

    const handleClearAllData = async () => {
        if (!window.confirm('Are you sure you want to clear all carpenter records, assignments, and daily work logs? This gives you a completely clean, fresh slate for production.')) {
            return;
        }
        setIsClearingData(true);
        try {
            const res = await axios.post(`${baseUrl}/carpenter-management/clear-all-data`, {}, authHeaders);
            toast.success(res.data?.message || 'All carpenter records cleared for fresh work!');
            fetchSiteAssignments();
            dispatch(getCarpenterRecords());
            fetchSystemProjects();
            setShowUploadProjectModal(false);
        } catch (err) {
            console.error('Clear data error:', err);
            toast.error(err.response?.data?.message || 'Failed to clear data');
        } finally {
            setIsClearingData(false);
        }
    };

    const previewMetrics = useMemo(() => {
        const totalRows = previewRows.length;
        const validRows = previewRows.filter(r => r.isValid).length;
        const totalValue = previewRows.reduce((acc, r) => acc + (r.projectValue || 0), 0);
        const totalLeoRate = totalValue * 0.09;
        return { totalRows, validRows, totalValue, totalLeoRate };
    }, [previewRows]);

    return (
        <div className="min-h-screen bg-slate-50/60 px-2 sm:px-3 pt-2 pb-24 sm:pb-28 space-y-3">
            {/* Top Banner */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white px-4 py-3 rounded-xl shadow-sm border border-slate-200/80">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-500 flex items-center justify-center text-white shadow-md shadow-amber-500/20 flex-shrink-0">
                        <Hammer size={20} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-lg sm:text-xl font-black text-black tracking-tight whitespace-nowrap">Carpenter Manager</h1>
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 border border-amber-300 whitespace-nowrap">
                                {isAdmin ? 'Admin' : isChiefExecutive ? 'Chief Operational Officer' : 'Vendor Management'}
                            </span>
                        </div>
                        <p className="text-xs text-slate-600 font-semibold truncate">
                            {activeTab === 'ASSIGN_SITE'
                                ? 'Assign carpenters to client sites and track daily work done until completion'
                                : 'Financial hub: client work orders, Cookscape rates, advances, and balances'}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap lg:flex-nowrap items-center justify-end gap-2 flex-shrink-0">
                    <button
                        type="button"
                        disabled={isRefreshingAll}
                        onClick={async () => {
                            try {
                                setIsRefreshingAll(true);
                                const tasks = [fetchSiteAssignments(), fetchSystemProjects(), fetchAEList()];
                                if (canAccessAdditionalRework) {
                                    tasks.push(dispatch(getCarpenterRecords()).unwrap());
                                    tasks.push(fetchAdjustments());
                                }
                                if (canViewAlerts) {
                                    tasks.push(fetchRecentWorkLogs());
                                }
                                await Promise.allSettled(tasks);
                                toast.success('Data refreshed');
                            } finally {
                                setIsRefreshingAll(false);
                            }
                        }}
                        title="Refresh Data"
                        className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors disabled:opacity-60 flex-shrink-0"
                    >
                        <RefreshCw size={15} className={isRefreshingAll || loadingAssignments || carpenterLoading ? 'animate-spin' : ''} />
                    </button>

                    {canViewAlerts && alertsSectionClosed && (visibleRecentLogs.length > 0 || (canCrudCarpenterHub && adjustments.filter(a => a.status === 'PENDING').length > 0)) && (
                        <button
                            type="button"
                            onClick={handleReopenAlertsSection}
                            title="Show closed alerts & pending requests"
                            className="inline-flex items-center gap-1 px-2.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-xs font-black transition-colors flex-shrink-0"
                        >
                            <BellRing size={14} />
                            <span>{visibleRecentLogs.length + (canCrudCarpenterHub ? adjustments.filter(a => a.status === 'PENDING').length : 0)}</span>
                        </button>
                    )}

                    {/* Financial Project Imports: Admin & Chief Executive Operator Only */}
                    {canCrudCarpenterHub && (
                        <button
                            type="button"
                            onClick={() => {
                                setUploadFile(null);
                                setPreviewRows([]);
                                setUploadErrorMsg('');
                                setShowUploadProjectModal(true);
                            }}
                            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/90 rounded-lg text-xs font-bold shadow-xs transition-all whitespace-nowrap"
                            title="Upload Excel/CSV sheet with client, project, and value to reflect in Carpenter Hub & Assign Site"
                        >
                            <UploadCloud size={15} className="text-emerald-600" />
                            <span>Upload Project Sheet</span>
                        </button>
                    )}

                    {/* Action buttons: Assign Site for User 1, 2, 3; Add Hub Record for User 1 & 2; Record Advance */}
                    {activeTab === 'ASSIGN_SITE' ? (
                        canCrudAssignSite && (
                            <button
                                type="button"
                                onClick={() => handleOpenAssignModal()}
                                className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 text-white text-xs font-bold rounded-lg shadow-sm shadow-amber-500/20 transition-all whitespace-nowrap"
                            >
                                <Plus size={15} />
                                <span>Assign Site</span>
                            </button>
                        )
                    ) : activeTab === 'CARPENTER_HUB' ? (
                        canCrudCarpenterHub && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => handleOpenAssignModal()}
                                    className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-all whitespace-nowrap"
                                >
                                    <HardHat size={15} />
                                    <span>Assign Site</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleOpenHubAdd}
                                    className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 text-white text-xs font-bold rounded-lg shadow-sm shadow-amber-500/20 transition-all whitespace-nowrap"
                                >
                                    <Plus size={15} />
                                    <span>Add Site</span>
                                </button>
                            </>
                        )
                    ) : (
                        canCrudCarpenterHub && (
                            <button
                                type="button"
                                onClick={() => {
                                    if (filteredCarpenterPaymentLedger.length > 0 && filteredCarpenterPaymentLedger[0].sites.length > 0) {
                                        const c = filteredCarpenterPaymentLedger[0];
                                        handleOpenRecordAdvance(c.sites[0], c.carpenterName);
                                    } else {
                                        toast.info('Select a carpenter site below to record an advance payment.');
                                    }
                                }}
                                className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 text-white text-xs font-bold rounded-lg shadow-sm shadow-amber-500/20 transition-all whitespace-nowrap"
                            >
                                <Plus size={15} />
                                <span>Record Advance</span>
                            </button>
                        )
                    )}
                </div>
            </div>

            {/* ========================================================= */}
            {/* TABS: ASSIGN SITE & CARPENTER HUB (HUB FOR USER 1 & 2)    */}
            {/* ========================================================= */}
            <div className="flex items-center gap-3 border-b-2 border-slate-200 pb-2">
                {!canCrudCarpenterHub && (
                    <button
                        type="button"
                        onClick={() => setActiveTab('ASSIGN_SITE')}
                        className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
                            activeTab === 'ASSIGN_SITE'
                                ? 'bg-amber-600 text-white shadow-md shadow-amber-500/20'
                                : 'bg-white text-slate-800 hover:bg-slate-100 border-2 border-slate-300 shadow-xs'
                        }`}
                    >
                        <HardHat size={15} />
                        <span>Assign Site</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            activeTab === 'ASSIGN_SITE' ? 'bg-amber-700/60 text-white' : 'bg-slate-200 text-slate-900'
                        }`}>
                            {stats.total}
                        </span>
                    </button>
                )}

                {canCrudCarpenterHub && (
                    <button
                        type="button"
                        onClick={() => setActiveTab('CARPENTER_HUB')}
                        className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
                            activeTab === 'CARPENTER_HUB'
                                ? 'bg-amber-600 text-white shadow-md shadow-amber-500/20'
                                : 'bg-white text-slate-800 hover:bg-slate-100 border-2 border-slate-300 shadow-xs'
                        }`}
                    >
                        <Wallet size={15} />
                        <span>On Going Site</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            activeTab === 'CARPENTER_HUB' ? 'bg-amber-700/60 text-white' : 'bg-slate-200 text-slate-900'
                        }`}>
                            {carpenterRecords.length}
                        </span>
                    </button>
                )}

                {canCrudCarpenterHub && (
                    <button
                        type="button"
                        onClick={() => setActiveTab('CARPENTER_PAYMENTS')}
                        className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
                            activeTab === 'CARPENTER_PAYMENTS'
                                ? 'bg-amber-600 text-white shadow-md shadow-amber-500/20'
                                : 'bg-white text-slate-800 hover:bg-slate-100 border-2 border-slate-300 shadow-xs'
                        }`}
                    >
                        <Receipt size={15} />
                        <span>Payment Details</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            activeTab === 'CARPENTER_PAYMENTS' ? 'bg-amber-700/60 text-white' : 'bg-slate-200 text-slate-900'
                        }`}>
                            {carpenterPaymentLedger.length} Carpenters
                        </span>
                    </button>
                )}
                {isCarpenterManager && !canCrudCarpenterHub && (
                    <button
                        type="button"
                        onClick={() => setActiveTab('ADDITIONAL_REWORK')}
                        className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
                            activeTab === 'ADDITIONAL_REWORK'
                                ? 'bg-amber-600 text-white shadow-md shadow-amber-500/20'
                                : 'bg-white text-slate-800 hover:bg-slate-100 border-2 border-slate-300 shadow-xs'
                        }`}
                    >
                        <Wallet size={15} />
                        <span>Payments</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            activeTab === 'ADDITIONAL_REWORK' ? 'bg-amber-700/60 text-white' : 'bg-slate-200 text-slate-900'
                        }`}>
                            {adjustments.filter(a => a.type === 'ADDITIONAL' || a.type === 'REWORK').length}
                        </span>
                    </button>
                )}
            </div>

            {/* ========================================================= */}
            {/* TAB CONTENT 1: ASSIGN SITE                                */}
            {/* ========================================================= */}
            {activeTab === 'ASSIGN_SITE' && (
                <div className="space-y-6">
                    {/* KPI Cards Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-slate-300 shadow-sm">
                            <span className="text-xs font-black uppercase tracking-wider text-slate-700">Total Sites</span>
                            <div className="text-2xl sm:text-3xl font-black text-black mt-1">{stats.total}</div>
                        </div>
                        <div className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-slate-300 shadow-sm">
                            <span className="text-xs font-black uppercase tracking-wider text-blue-900">In Progress</span>
                            <div className="text-2xl sm:text-3xl font-black text-blue-900 mt-1">{stats.inProgress}</div>
                        </div>
                        <div className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-slate-300 shadow-sm">
                            <span className="text-xs font-black uppercase tracking-wider text-emerald-900">Completed (100%)</span>
                            <div className="text-2xl sm:text-3xl font-black text-emerald-900 mt-1">{stats.completed}</div>
                        </div>
                        <div className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-slate-300 shadow-sm">
                            <span className="text-xs font-black uppercase tracking-wider text-amber-900">Average Progress</span>
                            <div className="text-2xl sm:text-3xl font-black text-amber-900 mt-1 flex items-baseline gap-1">
                                <span>{stats.avgProgress}%</span>
                                <TrendingUp size={18} className="text-amber-700" />
                            </div>
                        </div>
                    </div>

                    {/* Search & Status Filters Bar */}
                    <div className="bg-white p-4 rounded-2xl border-2 border-slate-300 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-700" size={17} />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search Client / Project, Carpenter, Address..."
                                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-black placeholder:text-slate-500 focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                            />
                        </div>

                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                            {STATUS_OPTIONS.map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => setStatusFilter(opt.value)}
                                    className={`px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-all ${
                                        statusFilter === opt.value
                                            ? 'bg-amber-600 text-white shadow-md'
                                            : 'bg-slate-100 text-slate-900 border border-slate-300 hover:bg-slate-200'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Table View */}
                    <div className="bg-white rounded-2xl border-2 border-slate-300 shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs sm:text-sm">
                                <thead className="bg-slate-100 border-b-2 border-slate-300 text-slate-950 uppercase tracking-wider text-xs font-black select-none">
                                    <tr>
                                        {canCrudCarpenterHub && (
                                            <th className="py-2.5 px-3 w-10 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={filteredHubRecords.length > 0 && selectedHubIds.length === filteredHubRecords.length}
                                                    onChange={handleToggleHubSelectAll}
                                                    className="w-4 h-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                                                    title="Select all"
                                                />
                                            </th>
                                        )}
                                        <th className="py-2.5 px-3 w-12 text-center">#</th>
                                        <th className="py-2.5 px-3 min-w-[220px]">Client & Site Location</th>
                                        <th className="py-2.5 px-3 min-w-[190px]">Assigned Carpenter</th>
                                        <th className="py-2.5 px-3 min-w-[160px]">Work Progress</th>
                                        {canViewHubFinancials && (
                                            <th className="py-2.5 px-3 min-w-[200px]">Hub Financials</th>
                                        )}
                                        <th className="py-2.5 px-3 w-32 text-center">Status</th>
                                        <th className="py-2.5 px-3 min-w-[180px] text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                    {(assignments || []).map((item, index) => {
                                        const rowNum = index + 1;
                                        const projectName = item.clientName || item.siteName || 'Untitled Project';
                                        const progress = item.progressPercentage || 0;
                                        const progressColor = getProgressColor(progress);
                                        const historyList = Array.isArray(item.carpentersHistory) ? item.carpentersHistory : [];
                                        const pastCount = historyList.filter(h => h.endDate || h.status === 'RELIEVED' || h.status === 'INACTIVE').length;

                                        return (
                                            <tr
                                                key={item.id}
                                                onClick={() => openDetailsModal(item.id)}
                                                className="hover:bg-amber-50/60 transition-colors group cursor-pointer border-b border-slate-200"
                                                title="Click anywhere on row to view project timeline, carpenter history & work logs"
                                            >
                                                <td className="py-2.5 px-3 text-center text-slate-800 font-mono font-black text-sm">
                                                    {rowNum}
                                                </td>

                                                <td className="py-2.5 px-3">
                                                    <div className="font-black text-black text-base sm:text-lg tracking-tight group-hover:text-amber-800 transition-colors">
                                                        {projectName}
                                                    </div>
                                                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                                        {item.aeName && (
                                                            <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-100 text-amber-950 border border-amber-300">
                                                                <span>AE: {item.aeName}</span>
                                                            </span>
                                                        )}
                                                    </div>
                                                    {item.siteAddress && (
                                                        <div className="flex items-center gap-1.5 text-xs text-slate-800 font-bold mt-1 truncate max-w-xs">
                                                            <MapPin size={13} className="flex-shrink-0 text-amber-700" />
                                                            <span className="truncate">{item.siteAddress}</span>
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="py-2.5 px-3">
                                                    <div className="flex items-start gap-2.5">
                                                        <div className="w-8 h-8 rounded-xl bg-amber-150 text-amber-900 border border-amber-300 flex items-center justify-center font-bold flex-shrink-0 mt-0.5">
                                                            <HardHat size={16} />
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="font-black text-black text-sm sm:text-base">{item.carpenterName}</span>
                                                                {canManage && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleOpenChangeCarpenter(item);
                                                                        }}
                                                                        className="p-1 text-slate-500 hover:text-amber-700 hover:bg-amber-100 rounded-lg transition-colors"
                                                                        title="Edit / Change Carpenter"
                                                                    >
                                                                        <PenTool size={13} className="text-amber-700" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                            {item.carpenterPhone ? (
                                                                <a
                                                                    href={`tel:${item.carpenterPhone}`}
                                                                    onClick={(e) => e.stopPropagation()}
                                                                    className="inline-flex items-center gap-1.5 text-xs font-black text-blue-900 hover:text-blue-950 mt-0.5"
                                                                    title="Call Carpenter"
                                                                >
                                                                    <Phone size={12} />
                                                                    <span>{item.carpenterPhone}</span>
                                                                </a>
                                                            ) : (
                                                                <span className="text-xs text-slate-500 font-medium italic block mt-0.5">No phone added</span>
                                                            )}
                                                            {pastCount > 0 && (
                                                                <div className="mt-1">
                                                                    <span
                                                                        className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-slate-200 text-slate-900 border border-slate-300"
                                                                        title={`${pastCount} previous carpenter(s) worked on this site`}
                                                                    >
                                                                        <History size={11} />
                                                                        <span>+{pastCount} past carpenter{pastCount > 1 ? 's' : ''}</span>
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="py-2.5 px-3">
                                                    <div className="space-y-1.5">
                                                        <div className="flex items-center justify-between text-xs">
                                                            <span className="font-mono font-black text-black text-sm">{progress}%</span>
                                                            <span className="text-xs font-black text-slate-700">
                                                                {progress >= 100 ? 'Completed' : 'Overall'}
                                                            </span>
                                                        </div>
                                                        <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                                                            <div
                                                                className={`h-full ${progressColor} transition-all duration-500 rounded-full`}
                                                                style={{ width: `${progress}%` }}
                                                            />
                                                        </div>
                                                    </div>
                                                </td>

                                                {canViewHubFinancials && (
                                                    <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                                                        {(() => {
                                                            const hubRec = findLinkedHubRecord(item);
                                                            if (hubRec) {
                                                                return (
                                                                    <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-300 rounded-xl p-2.5 text-xs shadow-xs space-y-1">
                                                                        <div className="flex items-center justify-between gap-1">
                                                                            <span className="text-[11px] font-black uppercase text-emerald-950 flex items-center gap-1">
                                                                                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
                                                                                <span>Hub Linked</span>
                                                                            </span>
                                                                            <button
                                                                                type="button"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    setActiveTab('CARPENTER_HUB');
                                                                                    setHubSearchTerm(hubRec.clientName || hubRec.siteName || '');
                                                                                }}
                                                                                className="text-[11px] font-black text-emerald-900 hover:text-emerald-950 underline flex items-center gap-0.5"
                                                                                title="Open financial ledger in Carpenter Hub"
                                                                            >
                                                                                <span>View Hub</span>
                                                                                <ArrowUpRight size={12} />
                                                                            </button>
                                                                        </div>
                                                                        {(() => {
                                                                            const recWO = Number(hubRec.workOrderValue) || 0;
                                                                            const recLeo = (hubRec.leoSirRate != null && !isNaN(Number(hubRec.leoSirRate)) && Number(hubRec.leoSirRate) > 0)
                                                                                ? Number(hubRec.leoSirRate)
                                                                                : (recWO * 0.09);
                                                                            const recCS = Number(hubRec.cookscapeRate) || 0;
                                                                            const recAdd = Number(hubRec.additionalWorkPayment) || 0;
                                                                            const recRework = Number(hubRec.reworkPayment) || 0;
                                                                            const recAdv = Number(hubRec.advance) || 0;
                                                                            const recBal = recCS + recAdd - recRework - recAdv;
                                                                            return (
                                                                                <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-xs font-mono">
                                                                                    <div><span className="text-slate-700 font-black font-sans text-[10px] block">WO Value</span> <strong className="text-black font-black">{formatCurrency(recWO)}</strong></div>
                                                                                    <div><span className="text-slate-700 font-black font-sans text-[10px] block">Leo sir (0.09)</span> <strong className="text-rose-900 font-black">{formatCurrency(recLeo)}</strong></div>
                                                                                    <div><span className="text-slate-700 font-black font-sans text-[10px] block">CS Rate</span> <strong className="text-teal-950 font-black">{formatCurrency(recCS)}</strong></div>
                                                                                    <div><span className="text-slate-700 font-black font-sans text-[10px] block">Advance</span> <strong className="text-blue-950 font-black">{formatCurrency(recAdv)}</strong></div>
                                                                                    <div className="col-span-2 pt-1 border-t border-emerald-200/60 flex items-center justify-between">
                                                                                        <span className="text-slate-700 font-black font-sans text-[10px]">Balance (CS - Adv)</span> 
                                                                                        <strong className={recBal < 0 ? 'text-rose-900 font-black' : 'text-emerald-950 font-black'}>{formatCurrency(recBal)}</strong>
                                                                                    </div>
                                                                                </div>
                                                                            );
                                                                        })()}
                                                                    </div>
                                                                );
                                                            }
                                                            return (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setEditingHubRecord(null);
                                                                        setPendingLinkAssignmentId(item.id);
                                                                        setIsCustomHubAE(false);
                                                                        setHubFormData({
                                                                            aeName: item.aeName || '',
                                                                            clientName: item.clientName || item.siteName || '',
                                                                            siteName: item.siteAddress || item.siteName || '',
                                                                            carpenterName: item.carpenterName || '',
                                                                            workOrderValue: '',
                                                                            leoSirRate: '',
                                                                            cookscapeRate: '',
                                                                            advance: '',
                                                                            remarks: '',
                                                                            status: 'On process-90%'
                                                                        });
                                                                        setActiveTab('CARPENTER_HUB');
                                                                        setShowHubModal(true);
                                                                    }}
                                                                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-400 rounded-xl text-xs font-black transition-all shadow-xs"
                                                                    title="Create connected Carpenter Hub record"
                                                                >
                                                                    <Plus size={13} />
                                                                    <span>+ Add to Hub</span>
                                                                </button>
                                                            );
                                                        })()}
                                                    </td>
                                                )}

                                                <td className="py-2.5 px-3 text-center">
                                                    {renderStatusBadge(item.status)}
                                                </td>

                                                <td className="py-2.5 px-3 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleOpenDailyLogModal(item);
                                                            }}
                                                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black transition-colors shadow-sm"
                                                            title="Note Daily Work Done"
                                                        >
                                                            <Plus size={14} />
                                                            <span>Log Work</span>
                                                        </button>

                                                        {canManage && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleOpenAssignModal(item);
                                                                    }}
                                                                    className="p-1.5 text-slate-700 hover:text-blue-700 hover:bg-blue-100 rounded-xl transition-colors"
                                                                    title="Edit Site Project"
                                                                >
                                                                    <Pencil size={15} />
                                                                </button>
                                                                {canCrudCarpenterHub && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleDeleteAssignment(item.id, projectName);
                                                                        }}
                                                                        className="p-1.5 text-slate-700 hover:text-rose-700 hover:bg-rose-100 rounded-xl transition-colors"
                                                                        title="Delete Site Project"
                                                                    >
                                                                        <Trash2 size={15} />
                                                                    </button>
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>

                            {assignments.length === 0 && !loadingAssignments && (
                                <div className="py-16 text-center text-slate-400 bg-white">
                                    <HardHat size={36} className="mx-auto mb-2 opacity-30 text-amber-600" />
                                    <p className="font-bold text-slate-700">No Carpenter Site Assignments Found</p>
                                    <p className="text-xs text-slate-400 mt-1">
                                        Click "+ Assign Carpenter to Site" to assign a project and log daily work progress.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ========================================================= */}
            {/* TAB CONTENT 2: CARPENTER HUB (FINANCIAL METRICS & ORDERS) */}
            {/* ========================================================= */}
            {activeTab === 'CARPENTER_HUB' && (
                <div className="space-y-3">
                    {/* Conditional Alerts Banner (Above Search Bar) */}
                    {canViewAlerts && !alertsSectionClosed && (visibleRecentLogs.length > 0 || (canCrudCarpenterHub && adjustments.filter(a => a.status === 'PENDING').length > 0)) && (
                        <div className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-slate-300 shadow-sm space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
                                        <BellRing size={17} />
                                    </div>
                                    <div>
                                        <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900">
                                            Alerts & Pending Requests (Admin & COO Feed)
                                        </h3>
                                        <p className="text-xs text-slate-600 font-semibold">
                                            Only visible when new site work logs or pending payment requests exist
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-black text-slate-900 bg-slate-100 border border-slate-300 px-2.5 py-1 rounded-full">
                                        {visibleRecentLogs.length + (canCrudCarpenterHub ? adjustments.filter(a => a.status === 'PENDING').length : 0)} Active
                                    </span>
                                    {visibleRecentLogs.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={handleClearAllAlerts}
                                            className="px-2.5 py-1 text-xs font-black text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors"
                                            title="Clear site work alerts"
                                        >
                                            Clear All
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            fetchRecentWorkLogs();
                                            if (canCrudCarpenterHub) fetchAdjustments();
                                        }}
                                        className="p-1.5 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
                                        title="Refresh Alerts"
                                    >
                                        <RefreshCw size={14} className={loadingRecentLogs ? 'animate-spin' : ''} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleCloseAlertsSection}
                                        className="p-1.5 text-slate-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 transition-colors"
                                        title="Close Alerts Section"
                                    >
                                        <X size={15} />
                                    </button>
                                </div>
                            </div>

                            {visibleRecentLogs.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                    {visibleRecentLogs.slice(0, 6).map((log) => {
                                        const siteTitle = log.clientName || log.siteName || 'Site Project';
                                        const activeCarpenter = log.activeCarpenterName || log.carpenterNames || 'Carpenter';
                                        const logDateStr = log.logDate ? new Date(log.logDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Today';
                                        const timeAgo = log.createdAt ? new Date(log.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '';

                                        return (
                                            <div
                                                key={log.id}
                                                onClick={() => {
                                                    handleDismissAlert(log.id);
                                                    openDetailsModal(log.assignmentId);
                                                }}
                                                className="bg-gradient-to-br from-amber-50/70 via-orange-50/40 to-white hover:from-amber-100/80 hover:to-orange-100/60 p-3.5 rounded-xl border-2 border-amber-300/80 hover:border-amber-500 transition-all cursor-pointer shadow-xs group relative"
                                                title="Click to view site work (disappears from alerts once viewed)"
                                            >
                                                <div className="flex items-start justify-between gap-1 mb-1.5">
                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                        <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0 animate-pulse" />
                                                        <span className="font-black text-black text-sm truncate group-hover:text-amber-800 transition-colors">
                                                            {siteTitle}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 flex-shrink-0">
                                                        <span className="text-[10px] font-black text-slate-700 font-mono whitespace-nowrap bg-white px-2 py-0.5 rounded border border-slate-300">
                                                            {logDateStr} {timeAgo}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleDismissAlert(log.id);
                                                            }}
                                                            className="p-1 text-slate-400 hover:text-slate-800 rounded hover:bg-slate-200 transition-colors"
                                                            title="Dismiss reminder"
                                                        >
                                                            <X size={13} />
                                                        </button>
                                                    </div>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                                                    {log.aeName && (
                                                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-150 text-amber-950 border border-amber-300">
                                                            AE: {log.aeName}
                                                        </span>
                                                    )}
                                                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                                                        <HardHat size={13} className="text-amber-700 flex-shrink-0" />
                                                        <strong>{activeCarpenter}</strong>
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between text-xs pt-2 border-t border-amber-200">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-amber-600 text-white shadow-2xs">
                                                            {log.progressPercentage}%
                                                        </span>
                                                        <span className="text-xs font-black text-slate-800">
                                                            {log.carpentersCount || 1} Carpenter{log.carpentersCount > 1 ? 's' : ''}
                                                            {log.laboursCount > 0 ? ` • ${log.laboursCount} Labour${log.laboursCount > 1 ? 's' : ''}` : ''}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {canCrudCarpenterHub && (() => {
                                                            const matchedHub = (carpenterRecords || []).find(
                                                                (r) => (log.carpenterRecordId && r.id === log.carpenterRecordId) ||
                                                                    ((r.clientName || '').toLowerCase() === (log.clientName || '').toLowerCase() &&
                                                                     (r.carpenterName || '').toLowerCase() === (activeCarpenter || '').toLowerCase())
                                                            );
                                                            if (!matchedHub) return null;
                                                            return (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDismissAlert(log.id);
                                                                        setAdjustmentForm({
                                                                            carpenterRecordId: String(matchedHub.id),
                                                                            type: 'PAYMENT',
                                                                            employeeCount: '1',
                                                                            reason: `${log.progressPercentage || 0}% work progress reviewed`,
                                                                            amount: '',
                                                                            paymentMethod: 'UPI / GPay'
                                                                        });
                                                                        setShowAdjustmentModal(true);
                                                                    }}
                                                                    className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-black uppercase shadow-2xs"
                                                                    title="Review & release payment for this progress update"
                                                                >
                                                                    Release Pay
                                                                </button>
                                                            );
                                                        })()}
                                                        <span className="text-xs font-black text-amber-900 group-hover:underline flex items-center gap-0.5">
                                                            <span>View Site</span>
                                                            <ArrowUpRight size={13} />
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {canCrudCarpenterHub && adjustments.filter(a => a.status === 'PENDING').length > 0 && (
                                <div className="pt-3 border-t-2 border-amber-200">
                                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                        <div className="flex items-center gap-2">
                                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                                            <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-rose-900">
                                                Pending Payment / Adjustment Requests ({adjustments.filter(a => a.status === 'PENDING').length})
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setPaymentHistoryView('REQUEST');
                                                setActiveTab('CARPENTER_PAYMENTS');
                                            }}
                                            className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-black uppercase shadow-xs"
                                        >
                                            Review All in Payment Details
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                        {adjustments.filter(a => a.status === 'PENDING').slice(0, 6).map((adj) => (
                                            <div key={adj.id} className="p-3 bg-rose-50/70 border-2 border-rose-200 rounded-xl flex items-center justify-between gap-2">
                                                <div className="min-w-0">
                                                    <div className="text-xs font-black text-slate-900 truncate">
                                                        {adj.carpenterRecord?.clientName} — {adj.carpenterRecord?.carpenterName}
                                                    </div>
                                                    <div className="text-[11px] font-bold text-slate-700">
                                                        {adj.type === 'PAYMENT' ? 'Payment Request' : adj.type === 'ADDITIONAL' ? 'Additional Payment' : 'Rework Payment'} • <span className="font-mono text-rose-700">{formatCurrency(adj.amount)}</span>
                                                    </div>
                                                    <div className="text-[10px] text-slate-500 truncate">
                                                        {adj.reason} {adj.requestedBy ? `• By ${adj.requestedBy}` : ''}
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setApprovePaymentMethod('UPI / GPay');
                                                        setApprovingAdjustment(adj);
                                                    }}
                                                    className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-black uppercase shrink-0"
                                                >
                                                    Approve & Pay
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Filter & Export Bar */}
                    <div className="bg-white p-4 rounded-2xl border-2 border-slate-300 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-700" size={17} />
                            <input
                                type="text"
                                value={hubSearchTerm}
                                onChange={(e) => setHubSearchTerm(e.target.value)}
                                placeholder="Search AE, Client, Site, Carpenter..."
                                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-black placeholder:text-slate-500 focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {/* Filter by Status */}
                            <select
                                value={hubSelectedStatus}
                                onChange={(e) => setHubSelectedStatus(e.target.value)}
                                className="px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-black text-slate-900 outline-none"
                            >
                                <option value="ALL">All Statuses</option>
                                {CARPENTER_HUB_STATUSES.map(s => (
                                    <option key={s} value={s}>{s}</option>
                                ))}
                            </select>

                            {/* Filter by AE */}
                            <select
                                value={hubSelectedAE}
                                onChange={(e) => setHubSelectedAE(e.target.value)}
                                className="px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-black text-slate-900 outline-none"
                            >
                                <option value="ALL">All AEs ({distinctAEs.length})</option>
                                {distinctAEs.map(ae => (
                                    <option key={ae} value={ae}>{ae}</option>
                                ))}
                            </select>

                            {/* Bulk Delete Selected */}
                            {canCrudCarpenterHub && selectedHubIds.length > 0 && (
                                <button
                                    type="button"
                                    onClick={handleBulkDeleteHub}
                                    disabled={isBulkDeletingHub}
                                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs sm:text-sm font-black transition-all shadow-sm disabled:opacity-50"
                                    title="Delete selected records"
                                >
                                    <Trash2 size={15} />
                                    <span>{isBulkDeletingHub ? 'Deleting...' : `Delete Selected (${selectedHubIds.length})`}</span>
                                </button>
                            )}

                            {/* Export to Excel */}
                            <button
                                type="button"
                                onClick={handleHubExport}
                                disabled={isExportingHub}
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs sm:text-sm font-black transition-all shadow-sm disabled:opacity-50"
                                title="Export Carpenter Hub Excel"
                            >
                                <Download size={15} className={isExportingHub ? 'animate-bounce' : ''} />
                                <span>{isExportingHub ? 'Exporting...' : 'Export Excel'}</span>
                            </button>
                        </div>
                    </div>

                    {/* Carpenter Hub Table (Enlarged, Remarks and Date removed) */}
                    <div className="bg-white rounded-xl border-2 border-slate-300 shadow-md overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead className="bg-slate-100 border-b-2 border-slate-300 text-slate-950 uppercase tracking-wider text-[10px] font-black select-none">
                                    <tr>
                                        {canCrudCarpenterHub && (
                                            <th className="py-2.5 px-2.5 w-9 text-center align-middle">
                                                <input
                                                    type="checkbox"
                                                    checked={filteredHubRecords.length > 0 && selectedHubIds.length === filteredHubRecords.length}
                                                    onChange={handleToggleHubSelectAll}
                                                    className="w-3.5 h-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                                                    title="Select all"
                                                />
                                            </th>
                                        )}
                                        <th className="py-2.5 px-2 w-10 text-center align-middle">#</th>
                                        <th className="py-2.5 px-2.5 w-[11%] min-w-[100px] align-middle">AE</th>
                                        <th className="py-2.5 px-3 w-[17%] min-w-[150px] align-middle">Client</th>
                                        <th className="py-2.5 px-3 w-[22%] min-w-[175px] align-middle">Site</th>
                                        <th className="py-2.5 px-3 w-[14%] min-w-[125px] align-middle">Carpenter</th>
                                        <th className="py-2.5 px-3 w-[15%] min-w-[145px] align-middle">Status</th>
                                        <th className="py-2.5 px-3 w-[175px] align-middle">Assigned Site</th>
                                        <th className="py-2.5 px-3 w-[76px] text-center align-middle">Act</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                    {combinedHubItems.map((entry, index) => {
                                        const rowNum = index + 1;
                                        if (entry.kind === 'UNLINKED') {
                                            const site = entry.site;
                                            return (
                                                <tr
                                                    key={`unlinked-${site.id}`}
                                                    onClick={() => openDetailsModal(site.id)}
                                                    className="bg-blue-50/30 hover:bg-blue-50/70 transition-colors border-b border-slate-200 cursor-pointer"
                                                    title="Site assigned without financial Hub entry yet"
                                                >
                                                    {canCrudCarpenterHub && (
                                                        <td className="py-2.5 px-2.5 text-center align-middle text-slate-400 text-xs">—</td>
                                                    )}
                                                    <td className="py-2.5 px-2 text-center align-middle text-slate-800 font-mono font-black text-xs">
                                                        {rowNum}
                                                    </td>
                                                    <td className="py-2.5 px-2.5 align-middle">
                                                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase leading-snug border ${getAEPillStyle(site.aeName)}`}>
                                                            {site.aeName || '—'}
                                                        </span>
                                                    </td>
                                                    <td className="py-2.5 px-3 align-middle">
                                                        <div className="font-black text-black text-xs leading-snug">
                                                            {site.clientName || site.siteName || '—'}
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-3 align-middle">
                                                        <div className="font-bold text-slate-700 text-[11.5px] leading-snug">
                                                            {site.siteAddress || site.siteName || '—'}
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-3 align-middle">
                                                        <div className="flex items-center gap-1.5 font-black text-black text-xs leading-snug">
                                                            <HardHat size={12} className="text-amber-600 flex-shrink-0" />
                                                            <span>{site.carpenterName || '—'}</span>
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-3 align-middle">
                                                        <div className="space-y-1.5 max-w-[155px]">
                                                            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-blue-100 text-blue-950 border border-blue-400 whitespace-nowrap">
                                                                {site.status || 'IN_PROGRESS'}
                                                            </span>
                                                            <div className="flex items-center gap-2">
                                                                <div className="flex-1 bg-slate-200 border border-slate-300/60 h-1.5 rounded-full overflow-hidden">
                                                                    <div
                                                                        className="h-full bg-[#39FF14] rounded-full shadow-[0_0_6px_rgba(57,255,20,0.55)]"
                                                                        style={{ width: `${site.progressPercentage || 0}%` }}
                                                                    />
                                                                </div>
                                                                <span className="text-[10px] font-mono font-black text-slate-800 shrink-0">
                                                                    {site.progressPercentage || 0}%
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-3 align-middle" onClick={(e) => e.stopPropagation()}>
                                                        <div className="w-[156px] bg-blue-50/90 border border-blue-200 rounded-lg px-2 py-1.5 text-[10px] space-y-1">
                                                            <div className="flex items-center justify-between gap-1">
                                                                <span className="text-[9.5px] font-black uppercase text-blue-950 flex items-center gap-1 whitespace-nowrap">
                                                                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
                                                                    <span>Active</span>
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center gap-1 pt-1 border-t border-blue-200/70">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleOpenDailyLogModal(site)}
                                                                    className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[10px] font-black uppercase whitespace-nowrap"
                                                                >
                                                                    <Plus size={11} />
                                                                    <span>Log</span>
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleOpenAssignModal(site)}
                                                                    className="p-1 text-blue-800 hover:bg-blue-200/70 rounded"
                                                                    title="Edit Site Assignment"
                                                                >
                                                                    <Pencil size={12} />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDeleteAssignment(site.id, site.clientName || site.siteName)}
                                                                    className="p-1 text-rose-700 hover:bg-rose-100 rounded"
                                                                    title="Delete Site Assignment"
                                                                >
                                                                    <Trash2 size={12} />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-3 text-center align-middle" onClick={(e) => e.stopPropagation()}>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setEditingHubRecord(null);
                                                                setPendingLinkAssignmentId(site.id);
                                                                setIsCustomHubAE(false);
                                                                setHubFormData({
                                                                    aeName: site.aeName || '',
                                                                    clientName: site.clientName || site.siteName || '',
                                                                    siteName: site.siteAddress || site.siteName || '',
                                                                    carpenterName: site.carpenterName || '',
                                                                    workOrderValue: '',
                                                                    leoSirRate: '',
                                                                    cookscapeRate: '',
                                                                    additionalWorkPayment: '',
                                                                    reworkPayment: '',
                                                                    advance: '',
                                                                    remarks: '',
                                                                    status: 'On process-90%'
                                                                });
                                                                setShowHubModal(true);
                                                            }}
                                                            className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-black shadow-xs transition-colors whitespace-nowrap"
                                                            title="Add payment & financial details for this site"
                                                        >
                                                            <Plus size={10} />
                                                            <span>Add Payment</span>
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        }
                                        const item = entry.item;
                                        const linkedAssign = findLinkedAssignment(item);
                                        return (
                                            <tr
                                                key={item.id}
                                                onClick={() => {
                                                    if (linkedAssign) {
                                                        openDetailsModal(linkedAssign.id);
                                                    } else {
                                                        handleOpenHubEdit(item);
                                                    }
                                                }}
                                                className={`hover:bg-amber-100/60 transition-colors border-b border-slate-200 cursor-pointer ${selectedHubIds.includes(item.id) ? 'bg-amber-50/80' : ''}`}
                                                title="Click anywhere on row to view site details & logs"
                                            >
                                                {canCrudCarpenterHub && (
                                                    <td
                                                        className="py-2.5 px-2.5 text-center align-middle"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedHubIds.includes(item.id)}
                                                            onChange={() => handleToggleHubSelect(item.id)}
                                                            className="w-3.5 h-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                                                        />
                                                    </td>
                                                )}
                                                <td className="py-2.5 px-2 text-center align-middle text-slate-800 font-mono font-black text-xs">
                                                    {rowNum}
                                                </td>

                                                <td className="py-2.5 px-2.5 align-middle">
                                                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase leading-snug border ${getAEPillStyle(item.aeName)}`}>
                                                        {item.aeName || '—'}
                                                    </span>
                                                </td>

                                                <td className="py-2.5 px-3 align-middle">
                                                    <div className="font-black text-black text-xs leading-snug">
                                                        {item.clientName || '—'}
                                                    </div>
                                                </td>

                                                <td className="py-2.5 px-3 align-middle">
                                                    <div className="font-bold text-slate-700 text-[11.5px] leading-snug">
                                                        {item.siteName || '—'}
                                                    </div>
                                                </td>

                                                <td className="py-2.5 px-3 align-middle">
                                                    {(() => {
                                                        const displayCarp = linkedAssign?.carpenterName || item.carpenterName || '—';
                                                        const { pastWithPaid } = getCarpenterTenurePayments(item, linkedAssign);
                                                        const prevEntry = pastWithPaid.length > 0 ? pastWithPaid[pastWithPaid.length - 1] : null;
                                                        return (
                                                            <div className="space-y-1">
                                                                <div className="flex items-center gap-1.5 font-black text-black text-xs leading-snug">
                                                                    <HardHat size={12} className="text-amber-600 flex-shrink-0" />
                                                                    <span>{displayCarp}</span>
                                                                </div>
                                                                {prevEntry && (
                                                                    <div
                                                                        className="text-[9.5px] font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5 leading-tight"
                                                                        title={`Previous carpenter: ${prevEntry.carpenterName} • Paid: ${formatCurrency(prevEntry.paidAmount)}`}
                                                                    >
                                                                        prev: {prevEntry.carpenterName}
                                                                        {canViewHubFinancials && (
                                                                            <span className="block font-mono text-amber-800">
                                                                                Paid: {formatCurrency(prevEntry.paidAmount)}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })()}
                                                </td>

                                                <td className="py-2.5 px-3 align-middle">
                                                    <div className="space-y-1.5 max-w-[155px]">
                                                        {(() => {
                                                            const s = (item.status || 'Pending').trim();
                                                            const lower = s.toLowerCase();
                                                            if (lower.includes('snag')) {
                                                                return (
                                                                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-950 border border-amber-400 whitespace-nowrap">
                                                                        Snag work
                                                                    </span>
                                                                );
                                                            }
                                                            if (lower.includes('completed')) {
                                                                return (
                                                                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-950 border border-emerald-400 whitespace-nowrap">
                                                                        Completed
                                                                    </span>
                                                                );
                                                            }
                                                            if (lower.includes('hold')) {
                                                                return (
                                                                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-100 text-rose-950 border border-rose-400 whitespace-nowrap">
                                                                        Hold
                                                                    </span>
                                                                );
                                                            }
                                                            return (
                                                                <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-blue-100 text-blue-950 border border-blue-400 whitespace-nowrap">
                                                                    {s}
                                                                </span>
                                                            );
                                                        })()}
                                                        {linkedAssign && (
                                                            <div className="flex items-center gap-2">
                                                                <div className="flex-1 bg-slate-200 border border-slate-300/60 h-1.5 rounded-full overflow-hidden">
                                                                    <div
                                                                        className="h-full bg-[#39FF14] rounded-full shadow-[0_0_6px_rgba(57,255,20,0.55)]"
                                                                        style={{ width: `${linkedAssign.progressPercentage || 0}%` }}
                                                                    />
                                                                </div>
                                                                <span className="text-[10px] font-mono font-black text-slate-800 shrink-0">
                                                                    {linkedAssign.progressPercentage || 0}%
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="py-2.5 px-3 align-middle" onClick={(e) => e.stopPropagation()}>
                                                    {linkedAssign ? (
                                                        <div className="w-[156px] bg-blue-50/90 border border-blue-200 rounded-lg px-2 py-1.5 text-[10px] space-y-1">
                                                            <div className="flex items-center justify-between gap-1">
                                                                <span className="text-[9.5px] font-black uppercase text-blue-950 flex items-center gap-1 whitespace-nowrap">
                                                                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
                                                                    <span>Active</span>
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center gap-1 pt-1 border-t border-blue-200/70">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleOpenDailyLogModal(linkedAssign)}
                                                                    className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[10px] font-black uppercase whitespace-nowrap"
                                                                    title="Log Daily Work"
                                                                >
                                                                    <Plus size={11} />
                                                                    <span>Log</span>
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleOpenAssignModal(linkedAssign)}
                                                                    className="p-1 text-blue-800 hover:bg-blue-200/70 rounded"
                                                                    title="Edit Site Assignment"
                                                                >
                                                                    <Pencil size={12} />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDeleteAssignment(linkedAssign.id, linkedAssign.clientName || linkedAssign.siteName)}
                                                                    className="p-1 text-rose-700 hover:bg-rose-100 rounded"
                                                                    title="Delete Site Assignment"
                                                                >
                                                                    <Trash2 size={12} />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setEditingAssignment(null);
                                                                setIsCustomAssignAE(false);
                                                                setAssignForm({
                                                                    clientName: item.clientName || item.siteName || '',
                                                                    aeName: item.aeName || '',
                                                                    siteAddress: item.siteName || '',
                                                                    carpenterName: item.carpenterName || '',
                                                                    carpenterPhone: '',
                                                                    startDate: new Date().toISOString().split('T')[0],
                                                                    initialProgress: 0,
                                                                    status: 'IN_PROGRESS',
                                                                    carpenterRecordId: item.id,
                                                                    workOrderValue: item.workOrderValue || ''
                                                                });
                                                                setShowAssignModal(true);
                                                            }}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 rounded-md text-[10.5px] font-black transition-all whitespace-nowrap"
                                                            title="Assign carpenter to site for this project"
                                                        >
                                                            <HardHat size={11} className="text-amber-700" />
                                                            <span>+ Assign</span>
                                                        </button>
                                                    )}
                                                </td>

                                                <td className="py-2.5 px-3 text-center align-middle" onClick={(e) => e.stopPropagation()}>
                                                    {canManage && (
                                                        <div className="flex items-center justify-center gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleOpenHubEdit(item);
                                                                }}
                                                                className="p-1.5 text-slate-700 hover:text-amber-700 hover:bg-amber-100 rounded-lg transition-colors"
                                                                title="Edit Site"
                                                            >
                                                                <Pencil size={14} />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleHubDelete(item.id);
                                                                }}
                                                                className="p-1.5 text-slate-700 hover:text-rose-700 hover:bg-rose-100 rounded-lg transition-colors"
                                                                title="Delete Site"
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>

                            {combinedHubItems.length === 0 && !carpenterLoading && (
                                <div className="py-16 text-center text-slate-400 bg-white">
                                    <Wallet size={36} className="mx-auto mb-2 opacity-30 text-amber-600" />
                                    <p className="font-bold text-slate-700">No Carpenter Hub Records Found</p>
                                    <p className="text-xs text-slate-400 mt-1">
                                        Click "+ Add Site" to log work orders and payment advances.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ========================================================= */}
            {/* TAB CONTENT 3: CARPENTER-WISE PAYMENT HISTORY & ADVANCES   */}
            {/* ========================================================= */}
            {activeTab === 'CARPENTER_PAYMENTS' && canCrudCarpenterHub && (
                <div className="space-y-6">
                    {/* Payment Summary KPI Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-slate-300 shadow-sm">
                            <span className="text-xs font-black uppercase tracking-wider text-slate-700">Total Work Value</span>
                            <div className="text-xl sm:text-2xl font-mono font-black text-slate-900 mt-1">
                                ₹{paymentLedgerTotals.totalContracts.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                            </div>
                            <span className="text-[10px] text-slate-500 font-bold block mt-0.5">Cookscape Contract Sum</span>
                        </div>
                        <div className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-slate-300 shadow-sm">
                            <span className="text-xs font-black uppercase tracking-wider text-amber-900">Total Advance Paid</span>
                            <div className="text-xl sm:text-2xl font-mono font-black text-amber-700 mt-1">
                                ₹{paymentLedgerTotals.totalAdvances.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                            </div>
                            <span className="text-[10px] text-amber-800 font-bold block mt-0.5">Disbursed across sites</span>
                        </div>
                        <div className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-slate-300 shadow-sm">
                            <span className="text-xs font-black uppercase tracking-wider text-blue-900">Net Balance Payable</span>
                            <div className={`text-xl sm:text-2xl font-mono font-black mt-1 ${paymentLedgerTotals.totalBalances < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                                ₹{paymentLedgerTotals.totalBalances.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                            </div>
                            <span className="text-[10px] text-slate-500 font-bold block mt-0.5">Cookscape Rate − Advance</span>
                        </div>
                        <div className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-slate-300 shadow-sm">
                            <span className="text-xs font-black uppercase tracking-wider text-emerald-900">Carpenters Onboard</span>
                            <div className="text-xl sm:text-2xl font-mono font-black text-emerald-900 mt-1">
                                {distinctPaymentCarpenters.length}
                            </div>
                            <span className="text-[10px] text-slate-500 font-bold block mt-0.5">{paymentLedgerTotals.totalSites} Linked Sites Total</span>
                        </div>
                    </div>

                    {/* Filter and Search Bar */}
                    <div className="bg-white p-4 rounded-2xl border-2 border-slate-300 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-700" size={17} />
                            <input
                                type="text"
                                value={paymentHistorySearch}
                                onChange={(e) => setPaymentHistorySearch(e.target.value)}
                                placeholder="Search Carpenter, Client, Site, AE..."
                                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-black placeholder:text-slate-500 focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                            />
                        </div>

                        <div className="flex items-center gap-3">
                            <label className="text-xs font-black uppercase text-slate-700 whitespace-nowrap">Filter Carpenter:</label>
                            <select
                                value={selectedPaymentCarpenter}
                                onChange={(e) => setSelectedPaymentCarpenter(e.target.value)}
                                className="px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-black text-black outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                            >
                                <option value="ALL">All Carpenters ({distinctPaymentCarpenters.length})</option>
                                {distinctPaymentCarpenters.map((cName) => (
                                    <option key={cName} value={cName}>
                                        {cName}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* All / Recent Pay / Weekly Sheet / Request / Paid Sub-Tabs + Direct Pay */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border-2 border-slate-200 shadow-xs">
                        <div className="flex flex-wrap items-center gap-2">
                            {[
                                { id: 'ALL', label: `Carpenter Ledger (${filteredCarpenterPaymentLedger.length})` },
                                { id: 'RECENT_PAY', label: `Recent Pay (${recentPaidPayments.length})` },
                                { id: 'WEEKLY_SHEET', label: `Weekly Sheet (${weeklySheetData.paymentCount})` },
                                { id: 'REQUEST', label: `Request (${adjustments.filter(a => a.status === 'PENDING').length})` },
                                { id: 'PAID', label: `Paid History (${adjustments.filter(a => a.status === 'APPROVED' || a.status === 'REJECTED').length})` }
                            ].map((sub) => (
                                <button
                                    key={sub.id}
                                    type="button"
                                    onClick={() => setPaymentHistoryView(sub.id)}
                                    className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all border-2 ${
                                        paymentHistoryView === sub.id
                                            ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    {sub.label}
                                </button>
                            ))}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={() => {
                                    if (paymentHistoryView === 'ALL') {
                                        handleExportPaymentLedger();
                                    } else if (paymentHistoryView === 'WEEKLY_SHEET') {
                                        handleExportWeeklyPaymentSheet();
                                    } else if (paymentHistoryView === 'RECENT_PAY') {
                                        handleExportAdjustmentsList(recentPaidPayments, 'Carpenter_Recent_Pay');
                                    } else {
                                        const list = adjustments.filter((a) => {
                                            if (paymentHistoryView === 'REQUEST') return a.status === 'PENDING';
                                            if (paymentHistoryView === 'PAID') return a.status === 'APPROVED' || a.status === 'REJECTED';
                                            return true;
                                        }).filter((a) => {
                                            if (selectedPaymentCarpenter !== 'ALL') {
                                                return (a.carpenterRecord?.carpenterName || '').toLowerCase() === selectedPaymentCarpenter.toLowerCase();
                                            }
                                            return true;
                                        });
                                        handleExportAdjustmentsList(list, `Carpenter_${paymentHistoryView}`);
                                    }
                                }}
                                className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-black uppercase shadow-xs"
                            >
                                <Download size={15} />
                                <span>Export Excel</span>
                            </button>
                            {canCrudCarpenterHub && (
                                <button
                                    type="button"
                                    onClick={handleExportCarpenterSummarySheet}
                                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black uppercase shadow-xs"
                                    title="Download carpenter-wise overall & site payment summary sheet"
                                >
                                    <FileSpreadsheet size={15} />
                                    <span>Overall Payment Sheet</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => {
                                    setAdjustmentForm({
                                        carpenterRecordId: '',
                                        type: 'PAYMENT',
                                        employeeCount: '1',
                                        reason: '',
                                        amount: '',
                                        paymentMethod: 'UPI / GPay'
                                    });
                                    setShowAdjustmentModal(true);
                                }}
                                className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black uppercase shadow-xs"
                            >
                                <Plus size={15} />
                                <span>Release Payment</span>
                            </button>
                        </div>
                    </div>

                    {/* RECENT PAY VIEW */}
                    {paymentHistoryView === 'RECENT_PAY' && (
                        <div className="bg-white rounded-2xl border-2 border-slate-300 shadow-sm overflow-hidden">
                            <div className="px-4 py-3 bg-emerald-50/70 border-b-2 border-slate-200 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900">
                                        Recent Payments Released
                                    </h3>
                                    <p className="text-[11px] text-slate-600 font-semibold">
                                        Latest carpenter payouts sorted by payment date &amp; time
                                    </p>
                                </div>
                                <div className="px-3 py-1.5 rounded-xl bg-white border-2 border-emerald-300 text-xs font-black text-emerald-900 font-mono">
                                    Total ({recentPaidPayments.length}): {formatCurrency(recentPaidPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0))}
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-sm">
                                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-800 uppercase tracking-wider text-xs font-black">
                                        <tr>
                                            <th className="py-2.5 px-4">#</th>
                                            <th className="py-2.5 px-4">Paid Date &amp; Time</th>
                                            <th className="py-2.5 px-4">Carpenter</th>
                                            <th className="py-2.5 px-4">Client / Site</th>
                                            <th className="py-2.5 px-4">AE</th>
                                            <th className="py-2.5 px-4">Stage / Remarks</th>
                                            <th className="py-2.5 px-4 text-center">Paid Through</th>
                                            <th className="py-2.5 px-4">Paid By</th>
                                            <th className="py-2.5 px-4 text-right">Amount (₹)</th>
                                            <th className="py-2.5 px-4 text-right">Act</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200">
                                        {recentPaidPayments.length === 0 ? (
                                            <tr>
                                                <td colSpan={10} className="py-10 text-center text-xs font-bold text-slate-500">
                                                    No recent payments recorded yet.
                                                </td>
                                            </tr>
                                        ) : (
                                            recentPaidPayments.map((p, idx) => (
                                                <tr key={p.id} className="hover:bg-emerald-50/30">
                                                    <td className="py-2.5 px-4 font-mono font-bold text-xs text-slate-500">{idx + 1}</td>
                                                    <td className="py-2.5 px-4 text-xs font-mono font-bold text-slate-700 whitespace-nowrap">
                                                        {p.paidAt ? new Date(p.paidAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                                                    </td>
                                                    <td className="py-2.5 px-4 font-black text-slate-900">
                                                        <div className="flex items-center gap-1.5">
                                                            <HardHat size={13} className="text-amber-600 flex-shrink-0" />
                                                            <span>{p.liveCarpenter}</span>
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-4 text-xs font-bold text-slate-800">
                                                        {p.carpenterRecord?.clientName} — {p.carpenterRecord?.siteName}
                                                    </td>
                                                    <td className="py-2.5 px-4">
                                                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase border ${getAEPillStyle(p.aeName)}`}>
                                                            {p.aeName || '—'}
                                                        </span>
                                                    </td>
                                                    <td className="py-2.5 px-4 text-xs text-slate-700 font-medium">
                                                        {p.reason || '—'}
                                                    </td>
                                                    <td className="py-2.5 px-4 text-center">
                                                        <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-300 text-slate-800 text-[10px] font-black uppercase whitespace-nowrap">
                                                            {p.paymentMethod || '—'}
                                                        </span>
                                                    </td>
                                                    <td className="py-2.5 px-4 text-xs font-semibold text-slate-600 whitespace-nowrap">
                                                        {p.approvedBy || p.requestedBy || 'Admin/COO'}
                                                    </td>
                                                    <td className="py-2.5 px-4 text-right font-mono font-black text-emerald-700 whitespace-nowrap">
                                                        {formatCurrency(p.amount)}
                                                    </td>
                                                    <td className="py-2.5 px-4 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteAdjustment(p.id)}
                                                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                                                            title="Delete payment entry"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* WEEKLY PAYMENT SHEET VIEW */}
                    {paymentHistoryView === 'WEEKLY_SHEET' && (
                        <div className="space-y-4">
                            {/* Week Selector & Summary Cards */}
                            <div className="bg-white p-4 rounded-2xl border-2 border-slate-300 shadow-sm space-y-4">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                    <div>
                                        <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                                            <FileSpreadsheet size={18} className="text-emerald-700" />
                                            <span>Weekly Payment Sheet</span>
                                        </h3>
                                        <p className="text-xs font-bold text-slate-600 mt-0.5">
                                            Week: <span className="text-slate-900 font-black">
                                                {weeklySheetData.startDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} — {weeklySheetData.endDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                            </span>
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const d = new Date(weeklySheetData.startDate);
                                                d.setDate(d.getDate() - 7);
                                                setSelectedWeekStart(getMondayISO(d));
                                            }}
                                            className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-black"
                                        >
                                            <ChevronLeft size={14} />
                                            <span>Prev Week</span>
                                        </button>
                                        <input
                                            type="date"
                                            value={selectedWeekStart}
                                            onChange={(e) => {
                                                if (e.target.value) setSelectedWeekStart(getMondayISO(e.target.value));
                                            }}
                                            className="px-3 py-1.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs font-black text-slate-900 outline-none"
                                            title="Pick any date in the week"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setSelectedWeekStart(getMondayISO(new Date()))}
                                            className="px-3 py-2 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 rounded-xl text-xs font-black"
                                        >
                                            This Week
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const d = new Date(weeklySheetData.startDate);
                                                d.setDate(d.getDate() + 7);
                                                setSelectedWeekStart(getMondayISO(d));
                                            }}
                                            className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-black"
                                        >
                                            <span>Next Week</span>
                                            <ChevronRight size={14} />
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                                    <div className="p-3.5 rounded-xl bg-emerald-50 border-2 border-emerald-200">
                                        <span className="text-[10px] font-black uppercase text-emerald-900">Weekly Total Paid</span>
                                        <div className="text-lg sm:text-xl font-mono font-black text-emerald-800 mt-1">
                                            {formatCurrency(weeklySheetData.totalAmount)}
                                        </div>
                                        <span className="text-[10px] font-bold text-emerald-700">{weeklySheetData.paymentCount} payout(s)</span>
                                    </div>
                                    <div className="p-3.5 rounded-xl bg-amber-50 border-2 border-amber-200">
                                        <span className="text-[10px] font-black uppercase text-amber-900">Carpenters Paid</span>
                                        <div className="text-lg sm:text-xl font-mono font-black text-amber-800 mt-1">
                                            {weeklySheetData.uniqueCarpenters}
                                        </div>
                                        <span className="text-[10px] font-bold text-amber-700">In selected week</span>
                                    </div>
                                    <div className="p-3.5 rounded-xl bg-slate-50 border-2 border-slate-200 col-span-2">
                                        <span className="text-[10px] font-black uppercase text-slate-700">Payment Mode Breakdown</span>
                                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                                            {Object.keys(weeklySheetData.modeMap).length === 0 ? (
                                                <span className="text-xs font-bold text-slate-400">No payouts this week</span>
                                            ) : (
                                                Object.entries(weeklySheetData.modeMap).map(([mode, sum]) => (
                                                    <span key={mode} className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-xs font-black text-slate-800 font-mono">
                                                        {mode}: {formatCurrency(sum)}
                                                    </span>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Carpenter-Wise Weekly Totals */}
                            {weeklySheetData.carpenterSummaries.length > 0 && (
                                <div className="bg-white rounded-2xl border-2 border-slate-300 shadow-sm overflow-hidden">
                                    <div className="px-4 py-2.5 bg-amber-50/70 border-b border-slate-200">
                                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                                            Carpenter-Wise Weekly Payout Summary
                                        </h4>
                                    </div>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-800 uppercase text-[11px] font-black">
                                                <tr>
                                                    <th className="py-2 px-4">#</th>
                                                    <th className="py-2 px-4">Carpenter Name</th>
                                                    <th className="py-2 px-4 text-center">Sites</th>
                                                    <th className="py-2 px-4 text-center">Transactions</th>
                                                    <th className="py-2 px-4 text-right">Weekly Paid (₹)</th>
                                                    <th className="py-2 px-4 text-right">Overall Carpenter Pay (₹)</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-200">
                                                {weeklySheetData.carpenterSummaries.map((c, idx) => (
                                                    <tr key={c.carpenterName} className="hover:bg-slate-50">
                                                        <td className="py-2 px-4 font-mono text-xs text-slate-500 font-bold">{idx + 1}</td>
                                                        <td className="py-2 px-4 font-black text-slate-900">{c.carpenterName}</td>
                                                        <td className="py-2 px-4 text-center font-mono font-bold text-slate-700">{c.sitesCount}</td>
                                                        <td className="py-2 px-4 text-center font-mono font-bold text-slate-700">{c.txCount}</td>
                                                        <td className="py-2 px-4 text-right font-mono font-black text-emerald-800">{formatCurrency(c.totalPaid)}</td>
                                                        <td className="py-2 px-4 text-right font-mono font-black text-indigo-800">{formatCurrency(c.overallPaid)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* Itemized Weekly Sheet */}
                            <div className="bg-white rounded-2xl border-2 border-slate-300 shadow-sm overflow-hidden">
                                <div className="px-4 py-3 bg-slate-100 border-b-2 border-slate-200 flex items-center justify-between">
                                    <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900">
                                        Itemized Weekly Payment Sheet ({weeklySheetData.rows.length})
                                    </h4>
                                    <button
                                        type="button"
                                        onClick={handleExportWeeklyPaymentSheet}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-black uppercase"
                                    >
                                        <Download size={13} />
                                        <span>Export Weekly Sheet (.xlsx)</span>
                                    </button>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-800 uppercase tracking-wider text-[11px] font-black">
                                            <tr>
                                                <th className="py-2.5 px-3">#</th>
                                                <th className="py-2.5 px-3">Date</th>
                                                <th className="py-2.5 px-3">Carpenter</th>
                                                <th className="py-2.5 px-3">Client Name</th>
                                                <th className="py-2.5 px-3">Paid By</th>
                                                <th className="py-2.5 px-3 text-right">Amount Paid (₹)</th>
                                                <th className="py-2.5 px-3 text-right">Overall Carpenter Pay (₹)</th>
                                                <th className="py-2.5 px-3 text-right">Act</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-200">
                                            {weeklySheetData.rows.length === 0 ? (
                                                <tr>
                                                    <td colSpan={8} className="py-10 text-center text-xs font-bold text-slate-500">
                                                        No payments recorded in this week. Use Prev / Next Week or Release Payment.
                                                    </td>
                                                </tr>
                                            ) : (
                                                weeklySheetData.rows.map((p, idx) => (
                                                    <tr key={p.id} className="hover:bg-amber-50/40">
                                                        <td className="py-2 px-3 font-mono font-bold text-slate-500">{idx + 1}</td>
                                                        <td className="py-2 px-3 font-mono font-bold text-slate-700 whitespace-nowrap">
                                                            {p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                                                        </td>
                                                        <td className="py-2 px-3 font-black text-slate-900">{p.liveCarpenter}</td>
                                                        <td className="py-2 px-3 font-bold text-slate-800">
                                                            {p.carpenterRecord?.clientName || '—'}
                                                        </td>
                                                        <td className="py-2 px-3 text-xs text-slate-600 font-semibold whitespace-nowrap">
                                                            {p.approvedBy || p.requestedBy || 'Admin/COO'}
                                                        </td>
                                                        <td className="py-2 px-3 text-right font-mono font-black text-emerald-800 whitespace-nowrap">
                                                            {formatCurrency(p.amount)}
                                                        </td>
                                                        <td className="py-2 px-3 text-right font-mono font-black text-indigo-800 whitespace-nowrap">
                                                            {formatCurrency(p.overallCarpenterPay)}
                                                        </td>
                                                        <td className="py-2 px-3 text-right">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteAdjustment(p.id)}
                                                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                                                                title="Delete payment entry"
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                        {weeklySheetData.rows.length > 0 && (
                                            <tfoot className="bg-emerald-50 border-t-2 border-emerald-300">
                                                <tr>
                                                    <td colSpan={5} className="py-2.5 px-3 text-right font-black uppercase text-xs text-emerald-950">
                                                        Weekly Total Paid
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right font-mono font-black text-sm text-emerald-900 whitespace-nowrap">
                                                        {formatCurrency(weeklySheetData.totalAmount)}
                                                    </td>
                                                    <td />
                                                    <td />
                                                </tr>
                                            </tfoot>
                                        )}
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Requests & Paid Transactions Log (Only shown in REQUEST or PAID view, never stacked above Ledger) */}
                    {(paymentHistoryView === 'REQUEST' || paymentHistoryView === 'PAID') && (
                    <div className="bg-white rounded-2xl border-2 border-slate-300 shadow-sm overflow-hidden">
                        <div className="px-4 py-3 bg-slate-100 border-b-2 border-slate-200 flex items-center justify-between">
                            <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900">
                                {paymentHistoryView === 'REQUEST' ? 'Pending Payment & Adjustment Requests' :
                                 paymentHistoryView === 'PAID' ? 'Paid & Rejected History' :
                                 'All Payment & Adjustment Activity'}
                            </h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-800 uppercase tracking-wider text-xs font-black">
                                    <tr>
                                        <th className="py-2.5 px-4">Date</th>
                                        <th className="py-2.5 px-4">Type</th>
                                        <th className="py-2.5 px-4">Client / Site</th>
                                        <th className="py-2.5 px-4">Carpenter</th>
                                        <th className="py-2.5 px-4">Reason / Details</th>
                                        <th className="py-2.5 px-4 text-center">Paid Through</th>
                                        <th className="py-2.5 px-4 text-center">Status</th>
                                        <th className="py-2.5 px-4 text-right">Amount (₹)</th>
                                        <th className="py-2.5 px-4 text-right">Spent So Far</th>
                                        <th className="py-2.5 px-4 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                    {(() => {
                                        const viewList = adjustments.filter((a) => {
                                            if (paymentHistoryView === 'REQUEST') return a.status === 'PENDING';
                                            if (paymentHistoryView === 'PAID') return a.status === 'APPROVED' || a.status === 'REJECTED';
                                            return true;
                                        }).filter((a) => {
                                            if (selectedPaymentCarpenter !== 'ALL') {
                                                return (a.carpenterRecord?.carpenterName || '').toLowerCase() === selectedPaymentCarpenter.toLowerCase();
                                            }
                                            return true;
                                        });
                                        if (viewList.length === 0) {
                                            return (
                                                <tr>
                                                    <td colSpan={10} className="py-8 text-center text-xs font-bold text-slate-500">
                                                        No records found in {paymentHistoryView.toLowerCase()} view.
                                                    </td>
                                                </tr>
                                            );
                                        }
                                        return viewList.map((adj) => (
                                            <tr key={adj.id} className="hover:bg-slate-50">
                                                <td className="py-2.5 px-4 text-xs font-mono font-bold text-slate-600 whitespace-nowrap">
                                                    {adj.createdAt ? new Date(adj.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                                                </td>
                                                <td className="py-2.5 px-4">
                                                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                                                        adj.type === 'ADDITIONAL' ? 'bg-emerald-100 text-emerald-900' :
                                                        adj.type === 'PAYMENT' ? 'bg-blue-100 text-blue-900' :
                                                        'bg-rose-100 text-rose-900'
                                                    }`}>
                                                        {adj.type === 'ADDITIONAL' ? 'Additional' : adj.type === 'PAYMENT' ? 'Payment' : 'Rework'}
                                                    </span>
                                                </td>
                                                <td className="py-2.5 px-4 font-bold text-slate-900">
                                                    {adj.carpenterRecord?.clientName} — {adj.carpenterRecord?.siteName}
                                                </td>
                                                <td className="py-2.5 px-4 font-bold text-slate-700">
                                                    {(() => {
                                                        const linkedRec = (carpenterRecords || []).find(r => r.id === adj.carpenterRecordId);
                                                        const linkedAssign = linkedRec ? findLinkedAssignment(linkedRec) : null;
                                                        const liveCarp = linkedAssign?.carpenterName || adj.carpenterRecord?.carpenterName || '—';
                                                        const hist = Array.isArray(linkedAssign?.carpentersHistory) ? linkedAssign.carpentersHistory : [];
                                                        const prevCarp = hist.length > 0 ? hist[hist.length - 1]?.carpenterName : null;
                                                        return (
                                                            <div>
                                                                <div>{liveCarp}</div>
                                                                {prevCarp && (
                                                                    <span className="inline-block mt-0.5 text-[9px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.2">
                                                                        prev: {prevCarp}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        );
                                                    })()}
                                                </td>
                                                <td className="py-2.5 px-4 text-xs text-slate-700">
                                                    <div className="font-semibold">{adj.reason || '—'}</div>
                                                    <div className="text-[10px] text-slate-400">
                                                        {adj.requestedBy ? `Req: ${adj.requestedBy}` : ''}
                                                        {adj.approvedBy ? ` • ${adj.status === 'REJECTED' ? 'Rejected by' : 'Paid/Appr'}: ${adj.approvedBy}` : ''}
                                                    </div>
                                                </td>
                                                <td className="py-2.5 px-4 text-center">
                                                    {adj.status === 'APPROVED' && adj.paymentMethod ? (
                                                        <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-300 text-slate-800 text-[10px] font-black uppercase">
                                                            {adj.paymentMethod}
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs text-slate-400">—</span>
                                                    )}
                                                </td>
                                                <td className="py-2.5 px-4 text-center">
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                                        adj.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' :
                                                        adj.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' :
                                                        'bg-amber-100 text-amber-800'
                                                    }`}>
                                                        {adj.status || 'APPROVED'}
                                                    </span>
                                                </td>
                                                <td className={`py-2.5 px-4 text-right font-mono font-black ${
                                                    adj.type === 'ADDITIONAL' ? 'text-emerald-700' :
                                                    adj.type === 'PAYMENT' ? 'text-blue-700' :
                                                    'text-rose-700'
                                                }`}>
                                                    {adj.type === 'ADDITIONAL' ? `+${formatCurrency(adj.amount)}` : adj.type === 'PAYMENT' ? formatCurrency(adj.amount) : `−${formatCurrency(adj.amount)}`}
                                                </td>
                                                <td className="py-2.5 px-4 text-right">
                                                    {(() => {
                                                        const rec = (carpenterRecords || []).find(r => r.id === adj.carpenterRecordId);
                                                        const spent = Number(rec?.advance) || 0;
                                                        return (
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setProjectSpendSearch(adj.carpenterRecord?.clientName || '');
                                                                    setExpandedSpendProjectId(adj.carpenterRecordId);
                                                                    setShowProjectSpendModal(true);
                                                                }}
                                                                className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 font-mono font-black text-xs transition-colors"
                                                                title="Click to open full project spend breakdown"
                                                            >
                                                                {formatCurrency(spent)}
                                                            </button>
                                                        );
                                                    })()}
                                                </td>
                                                <td className="py-2.5 px-4 text-right">
                                                    <div className="inline-flex items-center gap-1">
                                                        {adj.status === 'PENDING' && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setApprovePaymentMethod('UPI / GPay');
                                                                        setApprovingAdjustment(adj);
                                                                    }}
                                                                    className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-black uppercase"
                                                                >
                                                                    Approve & Pay
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRejectAdjustment(adj.id)}
                                                                    className="px-2 py-1 bg-slate-500 hover:bg-slate-600 text-white rounded-lg text-[10px] font-black uppercase"
                                                                >
                                                                    Reject
                                                                </button>
                                                            </>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteAdjustment(adj.id)}
                                                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                                                            title="Delete"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ));
                                    })()}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    )}

                    {/* Carpenter-wise Grouped Cards (Only shown in ALL / Ledger view) */}
                    {paymentHistoryView === 'ALL' && (
                    <div className="space-y-6">
                        {filteredCarpenterPaymentLedger.map((carpenter) => {
                            const hasOverdraw = carpenter.totalBalance < 0;
                            return (
                                <div
                                    key={carpenter.carpenterName}
                                    className="bg-white rounded-2xl border-2 border-slate-300 shadow-sm overflow-hidden"
                                >
                                    {/* Carpenter Group Header */}
                                    <div className="p-4 sm:p-5 bg-gradient-to-r from-amber-50/70 via-slate-50 to-white border-b-2 border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-2xl bg-amber-600 text-white flex items-center justify-center font-black text-lg shadow-sm">
                                                {carpenter.carpenterName ? carpenter.carpenterName.charAt(0).toUpperCase() : 'C'}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h3 className="font-black text-black text-base sm:text-lg">
                                                        {carpenter.carpenterName}
                                                    </h3>
                                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-100 text-amber-900 border border-amber-300">
                                                        {carpenter.sites.length} Site{carpenter.sites.length > 1 ? 's' : ''}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-3 text-xs text-slate-600 font-bold mt-0.5">
                                                    {carpenter.carpenterPhone && carpenter.carpenterPhone !== '-' ? (
                                                        <a
                                                            href={`tel:${carpenter.carpenterPhone}`}
                                                            className="flex items-center gap-1 text-slate-800 hover:text-amber-700 font-mono"
                                                        >
                                                            <Phone size={13} className="text-amber-600" />
                                                            <span>{carpenter.carpenterPhone}</span>
                                                        </a>
                                                    ) : (
                                                        <span className="text-slate-400">No phone recorded</span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Financial Summary Badges */}
                                        <div className="flex flex-wrap items-center gap-3">
                                            <div className="px-3.5 py-2 bg-white rounded-xl border-2 border-slate-200">
                                                <div className="text-[10px] font-black uppercase text-slate-500">Cookscape Contract</div>
                                                <div className="font-mono font-black text-slate-900 text-sm">
                                                    ₹{carpenter.totalCS.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                                                </div>
                                            </div>

                                            <div className="px-3.5 py-2 bg-amber-50/80 rounded-xl border-2 border-amber-200">
                                                <div className="text-[10px] font-black uppercase text-amber-900">Total Advance Paid</div>
                                                <div className="font-mono font-black text-amber-800 text-sm">
                                                    ₹{carpenter.totalAdvance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                                                </div>
                                            </div>

                                            <div className={`px-3.5 py-2 rounded-xl border-2 ${hasOverdraw ? 'bg-rose-50 border-rose-300 text-rose-900' : 'bg-emerald-50 border-emerald-300 text-emerald-900'}`}>
                                                <div className="text-[10px] font-black uppercase">
                                                    {hasOverdraw ? 'Advance Excess / Overpaid' : 'Balance Payable'}
                                                </div>
                                                <div className="font-mono font-black text-sm">
                                                    {hasOverdraw ? '-' : ''}₹{Math.abs(carpenter.totalBalance).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Breakdown of Sites for this Carpenter */}
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                                            <thead>
                                                <tr className="bg-slate-100 text-slate-900 border-b-2 border-slate-300">
                                                    <th className="py-2.5 px-3 font-black uppercase tracking-wider text-xs">Client & Site Location</th>
                                                    <th className="py-2.5 px-3 font-black uppercase tracking-wider text-xs">AE Name</th>
                                                    <th className="py-2.5 px-3 font-black uppercase tracking-wider text-xs text-right">Work Order Value</th>
                                                    <th className="py-2.5 px-3 font-black uppercase tracking-wider text-xs text-right">Leo sir Rate (9%)</th>
                                                    <th className="py-2.5 px-3 font-black uppercase tracking-wider text-xs text-right">Cookscape Rate</th>
                                                    <th className="py-2.5 px-3 font-black uppercase tracking-wider text-xs text-right">Advance Paid</th>
                                                    <th className="py-2.5 px-3 font-black uppercase tracking-wider text-xs text-right">Balance</th>
                                                    <th className="py-2.5 px-3 font-black uppercase tracking-wider text-xs text-center">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-200">
                                                {carpenter.sites.map((site) => {
                                                    const bal = Number(site.balance) || 0;
                                                    const isNeg = bal < 0;
                                                    return (
                                                        <tr
                                                            key={site.id || site.recordId}
                                                            onClick={() => {
                                                                if (site.assignmentId) {
                                                                    openDetailsModal(site.assignmentId);
                                                                } else if (site.recordId) {
                                                                    const hubRec = carpenterRecords.find(r => r.id === site.recordId);
                                                                    if (hubRec) handleOpenHubEdit(hubRec);
                                                                }
                                                            }}
                                                            className="hover:bg-amber-50/50 cursor-pointer transition-colors"
                                                            title="Click to view site details"
                                                        >
                                                            <td className="py-2.5 px-3">
                                                                <div className="flex flex-wrap items-center gap-1.5">
                                                                    <span className="font-black text-black text-sm">
                                                                        {site.clientName || site.siteName}
                                                                    </span>
                                                                    {Array.isArray(site.pastCarpentersPaid) && site.pastCarpentersPaid.map((ph, pIdx) => (
                                                                        <span
                                                                            key={pIdx}
                                                                            className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-900 bg-amber-50 border border-amber-300 rounded px-1.5 py-0.5"
                                                                        >
                                                                            <span>prev: {ph.carpenterName}</span>
                                                                            <span className="font-mono font-black text-rose-700">
                                                                                (Paid {formatCurrency(ph.paidAmount)})
                                                                            </span>
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                                {Array.isArray(site.pastCarpentersPaid) && site.pastCarpentersPaid.length > 0 && (
                                                                    <div className="text-[10px] font-bold text-emerald-800 mt-0.5">
                                                                        Paid to current ({carpenter.carpenterName}): <span className="font-mono font-black">{formatCurrency(site.currentCarpenterPaid)}</span>
                                                                    </div>
                                                                )}
                                                                <div className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                                                                    <MapPin size={12} className="text-slate-400 flex-shrink-0" />
                                                                    <span className="truncate max-w-xs">{site.siteAddress || site.siteName}</span>
                                                                </div>
                                                                <div className="mt-1.5 flex items-center gap-2 max-w-[180px]">
                                                                    <div className="flex-1 bg-slate-200 border border-slate-300/60 h-1.5 rounded-full overflow-hidden">
                                                                        <div
                                                                            className="h-full bg-[#39FF14] rounded-full shadow-[0_0_6px_rgba(57,255,20,0.55)]"
                                                                            style={{ width: `${Math.min(100, Math.max(0, Number(site.progressPercentage) || 0))}%` }}
                                                                        />
                                                                    </div>
                                                                    <span className="text-[10px] font-mono font-black text-slate-800 shrink-0">
                                                                        {Number(site.progressPercentage) || 0}%
                                                                    </span>
                                                                </div>
                                                                {site.remarks && (() => {
                                                                    const parts = site.remarks.split('|').map(p => p.trim()).filter(Boolean);
                                                                    const paymentLogs = parts.filter(p => p.startsWith('[') && p.includes('Paid'));
                                                                    const otherNotes = parts.filter(p => !(p.startsWith('[') && p.includes('Paid')));
                                                                    return (
                                                                        <div className="mt-1.5 space-y-1">
                                                                            {paymentLogs.length > 0 && (
                                                                                <div className="flex flex-wrap gap-1">
                                                                                    {paymentLogs.map((pLog, idx) => (
                                                                                        <span
                                                                                            key={idx}
                                                                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-300 text-[10px] font-bold text-amber-950"
                                                                                        >
                                                                                            <Receipt size={10} className="text-amber-700 flex-shrink-0" />
                                                                                            <span>{pLog.replace(/^\[|\]$/g, '')}</span>
                                                                                        </span>
                                                                                    ))}
                                                                                </div>
                                                                            )}
                                                                            {otherNotes.length > 0 && (
                                                                                <div className="text-[11px] text-slate-500 italic line-clamp-1">
                                                                                    {otherNotes.join(' | ')}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    );
                                                                })()}
                                                            </td>
                                                            <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                                                                {site.aeName ? (
                                                                    <span className="px-2 py-0.5 bg-amber-100 text-amber-950 font-black rounded border border-amber-300 text-xs">
                                                                        {site.aeName}
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-slate-400">—</span>
                                                                )}
                                                            </td>
                                                            <td className="py-2.5 px-3 font-mono font-black text-slate-900 text-right whitespace-nowrap">
                                                                {site.workOrderValue ? `₹${Number(site.workOrderValue).toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : '—'}
                                                            </td>
                                                            <td className="py-2.5 px-3 font-mono font-bold text-slate-700 text-right whitespace-nowrap">
                                                                {site.leoSirRate ? `₹${Number(site.leoSirRate).toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : '—'}
                                                            </td>
                                                            <td className="py-2.5 px-3 font-mono font-black text-slate-900 text-right whitespace-nowrap bg-amber-50/40">
                                                                {site.cookscapeRate ? `₹${Number(site.cookscapeRate).toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : '—'}
                                                            </td>
                                                            <td className="py-2.5 px-3 font-mono font-black text-amber-800 text-right whitespace-nowrap">
                                                                ₹{Number(site.advance || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                                                            </td>
                                                            <td className={`py-2.5 px-3 font-mono font-black text-right whitespace-nowrap ${isNeg ? 'text-rose-700 bg-rose-50/50' : 'text-emerald-800 bg-emerald-50/30'}`}>
                                                                {isNeg ? '-₹' : '₹'}{Math.abs(bal).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                                                            </td>
                                                            <td className="py-2.5 px-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        if (site.recordId) {
                                                                            const recent = getRecentInputPrefill(String(site.recordId), 'PAYMENT');
                                                                            setAdjustmentForm({
                                                                                carpenterRecordId: String(site.recordId),
                                                                                type: 'PAYMENT',
                                                                                employeeCount: '1',
                                                                                reason: recent.reason || '',
                                                                                amount: '',
                                                                                paymentMethod: 'UPI / GPay'
                                                                            });
                                                                            setShowAdjustmentModal(true);
                                                                        } else {
                                                                            handleOpenRecordAdvance(site, carpenter.carpenterName);
                                                                        }
                                                                    }}
                                                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-black shadow-xs transition-all flex items-center gap-1 mx-auto"
                                                                    title="Pay Carpenter for this site"
                                                                >
                                                                    <Plus size={13} />
                                                                    <span>Pay</span>
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            );
                        })}

                        {filteredCarpenterPaymentLedger.length === 0 && (
                            <div className="py-16 text-center text-slate-400 bg-white rounded-2xl border-2 border-slate-300">
                                <Receipt size={36} className="mx-auto mb-2 opacity-30 text-amber-600" />
                                <p className="font-bold text-slate-700 text-base">No Carpenter Payment Records Found</p>
                                <p className="text-xs text-slate-400 mt-1">
                                    Records logged in Carpenter Hub or Assign Site with financial values will appear here grouped by Carpenter.
                                </p>
                            </div>
                        )}
                    </div>
                    )}
                </div>
            )}

            {/* ========================================================= */}
            {/* MODAL 1: ASSIGN CARPENTER TO SITE                         */}
            {/* ========================================================= */}
            <AnimatePresence>
                {showAssignModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden"
                        >
                            <div className="px-4 py-3.5 sm:px-6 sm:py-5 border-b border-slate-100 flex items-center justify-between bg-amber-50/40 shrink-0">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
                                        <HardHat size={18} />
                                    </div>
                                    <div>
                                        <h3 className="font-black text-slate-800 text-sm sm:text-base">
                                            {editingAssignment ? 'Edit Carpenter Assignment' : 'Assign Carpenter to Site'}
                                        </h3>
                                        <p className="text-xs text-slate-400">Vendor Management project assignment</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowAssignModal(false)}
                                    className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <form onSubmit={handleAssignSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">

                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                        Client Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={assignForm.clientName}
                                        onChange={(e) => setAssignForm({ ...assignForm, clientName: e.target.value })}
                                        placeholder="e.g. Mr. Rajesh Sharma"
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-black focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                                    />
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-1">
                                        <label className="text-xs font-black uppercase tracking-wider text-slate-900">
                                            AE Name *
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => setIsCustomAssignAE(!isCustomAssignAE)}
                                            className="text-xs font-black text-amber-800 hover:text-amber-950 underline"
                                        >
                                            {isCustomAssignAE ? '← Dropdown' : '+ Custom AE'}
                                        </button>
                                    </div>
                                    {isCustomAssignAE ? (
                                        <input
                                            type="text"
                                            required
                                            autoFocus
                                            value={assignForm.aeName}
                                            onChange={(e) => setAssignForm({ ...assignForm, aeName: e.target.value })}
                                            placeholder="Type AE name..."
                                            className="w-full px-3.5 py-2.5 bg-white border-2 border-amber-400 rounded-xl text-xs sm:text-sm font-black text-black focus:ring-2 focus:ring-amber-500 outline-none"
                                        />
                                    ) : (
                                        <select
                                            required
                                            value={assignForm.aeName}
                                            onChange={(e) => {
                                                if (e.target.value === '__CUSTOM__') {
                                                    setIsCustomAssignAE(true);
                                                    setAssignForm({ ...assignForm, aeName: '' });
                                                } else {
                                                    setAssignForm({ ...assignForm, aeName: e.target.value });
                                                }
                                            }}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-black text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                                        >
                                            <option value="">-- Select AE Name * --</option>
                                            {modalAssignAEOptions.map((ae) => (
                                                <option key={ae} value={ae}>{ae}</option>
                                            ))}
                                            <option value="__CUSTOM__">+ Type Custom AE...</option>
                                        </select>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                        Site Location *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={assignForm.siteAddress}
                                        onChange={(e) => setAssignForm({ ...assignForm, siteAddress: e.target.value })}
                                        placeholder="e.g. Flat 402, Whitefield Main Road, Bangalore"
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-black focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                            Carpenter Name *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={assignForm.carpenterName}
                                            onChange={(e) => setAssignForm({ ...assignForm, carpenterName: e.target.value })}
                                            placeholder="e.g. Ramesh Kumar"
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-black focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                            Carpenter Number (Optional, 10 digits)
                                        </label>
                                        <input
                                            type="tel"
                                            maxLength={10}
                                            value={assignForm.carpenterPhone}
                                            onChange={(e) => {
                                                const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                                                setAssignForm({ ...assignForm, carpenterPhone: digits });
                                            }}
                                            placeholder="e.g. 9876543210"
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-black text-black focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                                        />
                                        <span className="text-[11px] text-slate-700 font-bold mt-0.5 block">
                                            {assignForm.carpenterPhone.length}/10 digits
                                            {assignForm.carpenterPhone.length === 10 ? ' ✓' : ''}
                                        </span>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                        Work Start Date
                                    </label>
                                    <input
                                        type="date"
                                        value={assignForm.startDate}
                                        onChange={(e) => setAssignForm({ ...assignForm, startDate: e.target.value })}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-black text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                                    />
                                    <span className="text-[11px] text-slate-700 font-bold mt-0.5 block">
                                        Initial status will be set to In Progress (0% completed)
                                    </span>
                                </div>

                                {canViewHubFinancials && (
                                    <div className="p-3.5 bg-amber-50/80 border-2 border-amber-300 rounded-2xl space-y-1">
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs font-black uppercase text-amber-950 flex items-center gap-1.5">
                                                <Wallet size={14} className="text-amber-800" />
                                                <span>Work Order Value (₹) — Carpenter Hub</span>
                                            </label>
                                            <span className="text-xs text-amber-900 font-bold">Optional</span>
                                        </div>
                                        <input
                                            type="number"
                                            value={assignForm.workOrderValue || ''}
                                            onChange={(e) => setAssignForm({ ...assignForm, workOrderValue: e.target.value })}
                                            placeholder="e.g. 450000 (auto-creates ledger in Carpenter Hub)"
                                            className="w-full px-3.5 py-2.5 bg-white border-2 border-amber-300 rounded-xl text-xs sm:text-sm font-mono font-black text-black outline-none focus:ring-2 focus:ring-amber-500"
                                        />
                                        <p className="text-xs text-slate-700 font-bold">
                                            Once work is logged, Carpenter Hub automatically tracks progress, advances, and remaining balance.
                                        </p>
                                    </div>
                                )}

                                <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => setShowAssignModal(false)}
                                        className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmittingAssign}
                                        className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-md transition-all"
                                    >
                                        {isSubmittingAssign ? 'Saving...' : editingAssignment ? 'Update Assignment' : 'Assign Carpenter'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* ========================================================= */}
            {/* MODAL 2: NOTE DAILY WORK PROGRESS                         */}
            {/* ========================================================= */}
            <AnimatePresence>
                {showDailyLogModal && targetAssignmentForLog && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden"
                        >
                            <div className="px-5 py-3.5 sm:px-6 sm:py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-amber-50 to-orange-50 shrink-0">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-black text-slate-800 text-base">
                                            {editingDailyLog ? 'Edit Daily Work Log' : 'Note Daily Work Done'}
                                        </h3>
                                        <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-amber-600 text-white rounded-full">
                                            {editingDailyLog ? 'Editing Entry' : 'Daily Update'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                                        {targetAssignmentForLog.clientName || targetAssignmentForLog.siteName} • Carpenter: <strong>{targetAssignmentForLog.carpenterName}</strong>
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowDailyLogModal(false);
                                        setEditingDailyLog(null);
                                    }}
                                    className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-white/80 transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <form onSubmit={handleDailyLogSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                            Date of Work *
                                        </label>
                                        <input
                                            type="date"
                                            required
                                            value={dailyLogForm.logDate}
                                            onChange={(e) => setDailyLogForm({ ...dailyLogForm, logDate: e.target.value })}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-black outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                            Carpenter Name (Uneditable)
                                        </label>
                                        <input
                                            type="text"
                                            readOnly
                                            disabled
                                            value={targetAssignmentForLog?.carpenterName || dailyLogForm.carpenterNames || 'N/A'}
                                            className="w-full px-3.5 py-2.5 bg-slate-100 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-black text-slate-800 cursor-not-allowed select-none"
                                            title="Active assigned carpenter (uneditable)"
                                        />
                                    </div>
                                </div>

                                {/* Updated Overall Project Progress: Added, Not Reversed */}
                                <div className="p-4 bg-slate-50 rounded-2xl border-2 border-slate-300 space-y-2.5">
                                    <div className="flex items-center justify-between text-xs">
                                        <div>
                                            <span className="font-black text-slate-900 text-xs sm:text-sm">Updated Overall Project Progress:</span>
                                            <span className="text-[11px] text-slate-700 font-bold ml-1.5">
                                                (Current: <strong className="text-black">{targetAssignmentForLog?.progressPercentage || 0}%</strong>)
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <span className="font-mono font-black text-amber-700 text-base">
                                                {dailyLogForm.progressPercentage}%
                                            </span>
                                            {dailyLogForm.progressPercentage > (targetAssignmentForLog?.progressPercentage || 0) && (
                                                <span className="text-[10px] font-black text-emerald-900 bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-300">
                                                    +{dailyLogForm.progressPercentage - (targetAssignmentForLog?.progressPercentage || 0)}% added
                                                </span>
                                            )}
                                            {dailyLogForm.progressPercentage < (targetAssignmentForLog?.progressPercentage || 0) && (
                                                <span className="text-[10px] font-black text-rose-900 bg-rose-100 px-1.5 py-0.5 rounded border border-rose-300">
                                                    -{ (targetAssignmentForLog?.progressPercentage || 0) - dailyLogForm.progressPercentage }%
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            step="1"
                                            value={dailyLogForm.progressPercentage}
                                            onChange={(e) => {
                                                const val = Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0));
                                                setDailyLogForm({
                                                    ...dailyLogForm,
                                                    progressPercentage: val,
                                                    markCompleted: val >= 100
                                                });
                                            }}
                                            className="flex-1 accent-amber-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
                                        />
                                        <div className="flex items-center gap-1.5 flex-shrink-0">
                                            <input
                                                type="number"
                                                min="0"
                                                max="100"
                                                step="1"
                                                value={dailyLogForm.progressPercentage}
                                                onChange={(e) => {
                                                    const parsed = parseInt(e.target.value, 10);
                                                    const val = isNaN(parsed) ? 0 : Math.max(0, Math.min(100, parsed));
                                                    setDailyLogForm({
                                                        ...dailyLogForm,
                                                        progressPercentage: val,
                                                        markCompleted: val >= 100
                                                    });
                                                }}
                                                className="w-16 px-2 py-1.5 bg-white border-2 border-slate-300 rounded-xl font-mono font-black text-center text-sm text-slate-900 focus:border-amber-500 outline-none"
                                            />
                                            <span className="text-xs font-black text-slate-700">%</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between flex-wrap gap-1">
                                        <div className="flex gap-1.5 flex-wrap">
                                            {[-10, -5, -1].map((dec) => {
                                                const currentBase = targetAssignmentForLog?.progressPercentage || 0;
                                                const nextVal = Math.max(0, currentBase + dec);
                                                return (
                                                    <button
                                                        key={dec}
                                                        type="button"
                                                        onClick={() => {
                                                            setDailyLogForm({
                                                                ...dailyLogForm,
                                                                progressPercentage: nextVal,
                                                                markCompleted: nextVal >= 100
                                                            });
                                                        }}
                                                        className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-300 rounded-lg text-[10px] font-black"
                                                    >
                                                        {dec}% ({nextVal}%)
                                                    </button>
                                                );
                                            })}
                                            {[1, 5, 10, 20].map((inc) => {
                                                const currentBase = targetAssignmentForLog?.progressPercentage || 0;
                                                const nextVal = Math.min(100, currentBase + inc);
                                                return (
                                                    <button
                                                        key={inc}
                                                        type="button"
                                                        onClick={() => {
                                                            setDailyLogForm({
                                                                ...dailyLogForm,
                                                                progressPercentage: nextVal,
                                                                markCompleted: nextVal >= 100
                                                            });
                                                        }}
                                                        className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[10px] font-black"
                                                    >
                                                        +{inc}% ({nextVal}%)
                                                    </button>
                                                );
                                            })}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setDailyLogForm({
                                                        ...dailyLogForm,
                                                        progressPercentage: 100,
                                                        markCompleted: true
                                                    });
                                                }}
                                                className="px-2 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-950 border border-emerald-300 rounded-lg text-[10px] font-black"
                                            >
                                                100% Finish
                                            </button>
                                        </div>
                                        <span className="text-[10px] text-slate-700 font-bold">
                                            Starts at {targetAssignmentForLog?.progressPercentage || 0}% (editable 0–100%, increase or decrease)
                                        </span>
                                    </div>
                                </div>

                                {/* Carpenters (Mandatory) & Labours (Not Mandatory) */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                            Carpenters Count *
                                        </label>
                                        <input
                                            type="number"
                                            required
                                            min="1"
                                            max="50"
                                            value={dailyLogForm.carpentersCount}
                                            onChange={(e) => setDailyLogForm({ ...dailyLogForm, carpentersCount: parseInt(e.target.value, 10) || 1 })}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-black text-black focus:bg-white outline-none"
                                        />
                                        <span className="text-[10px] text-slate-600 font-bold mt-0.5 block">Mandatory (min 1 carpenter)</span>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                            Labours Count (Optional)
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            max="50"
                                            value={dailyLogForm.laboursCount}
                                            onChange={(e) => setDailyLogForm({ ...dailyLogForm, laboursCount: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-black text-black focus:bg-white outline-none"
                                        />
                                        <span className="text-[10px] text-slate-600 font-bold mt-0.5 block">Not mandatory (optional)</span>
                                    </div>
                                </div>

                                {/* Remarks (Optional) */}
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                        Remarks (Optional)
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={dailyLogForm.remarks}
                                        onChange={(e) => setDailyLogForm({ ...dailyLogForm, remarks: e.target.value })}
                                        placeholder="e.g. Assembled kitchen carcass units, materials inspected, site condition notes..."
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-black focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none resize-none"
                                    />
                                </div>

                                {/* Attach Work Photos (Optional) */}
                                <div>
                                    <div className="flex items-center justify-between mb-1">
                                        <label className="text-xs font-black uppercase tracking-wider text-slate-900">
                                            Attach Work Photos (Optional)
                                        </label>
                                        <span className="text-[10px] font-bold text-amber-800">
                                            {selectedPhotoFiles.length > 0 ? `${selectedPhotoFiles.length} photo(s) selected` : 'Optional (Max 20 photos)'}
                                        </span>
                                    </div>

                                    <div
                                        onClick={() => fileInputRef.current?.click()}
                                        className="border-2 border-dashed border-amber-300 hover:border-amber-500 bg-amber-50/30 hover:bg-amber-50/60 rounded-2xl p-4 text-center cursor-pointer transition-all"
                                    >
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            accept="image/*"
                                            multiple
                                            onChange={handleFileChange}
                                            className="hidden"
                                        />
                                        <Camera className="mx-auto text-amber-600 mb-1.5" size={24} />
                                        <p className="text-xs font-bold text-slate-800">
                                            {selectedPhotoFiles.length > 0 ? '+ Tap to Add More Photos' : 'Tap to upload photos of work done (Optional)'}
                                        </p>
                                        <p className="text-[10px] text-slate-500 mt-0.5">Optional — select images from camera or gallery</p>
                                    </div>

                                    {previewUrls.length > 0 && (
                                        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 mt-3 p-2 bg-slate-50 rounded-xl border-2 border-slate-300">
                                            {previewUrls.map((url, i) => (
                                                <div key={i} className="relative group w-full aspect-square rounded-lg overflow-hidden border border-slate-300 bg-black">
                                                    <img src={url} alt={`Preview ${i + 1}`} className="w-full h-full object-cover" />
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleRemoveSelectedPhoto(i);
                                                        }}
                                                        className="absolute top-1 right-1 w-5 h-5 bg-rose-600 hover:bg-rose-700 text-white rounded-full flex items-center justify-center shadow-md transition-all"
                                                        title="Remove photo"
                                                    >
                                                        <X size={12} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <label className="flex items-center gap-2 pt-1 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={dailyLogForm.markCompleted}
                                        onChange={(e) => {
                                            const checked = e.target.checked;
                                            setDailyLogForm({
                                                ...dailyLogForm,
                                                markCompleted: checked,
                                                progressPercentage: checked ? 100 : dailyLogForm.progressPercentage
                                            });
                                        }}
                                        className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500"
                                    />
                                    <span className="text-xs font-black text-slate-900">
                                        Mark Project 100% Completed
                                    </span>
                                </label>

                                <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowDailyLogModal(false);
                                            setEditingDailyLog(null);
                                        }}
                                        className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmittingLog}
                                        className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-md transition-all"
                                    >
                                        {isSubmittingLog ? 'Saving Progress...' : editingDailyLog ? 'Update Work Log' : "Save Today's Work"}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* ========================================================= */}
            {/* MODAL 3: VIEW DETAILS & DAY-BY-DAY TIMELINE               */}
            {/* ========================================================= */}
            <AnimatePresence>
                {showDetailsModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-4xl overflow-hidden my-8 max-h-[90vh] flex flex-col"
                        >
                            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-amber-500 to-amber-600 text-white flex-shrink-0">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-black text-lg">
                                            {activeAssignmentDetails?.siteName || activeAssignmentDetails?.clientName || 'Project Details'}
                                        </h3>
                                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-white/20 border border-white/30 text-white">
                                            {activeAssignmentDetails?.status}
                                        </span>
                                    </div>
                                    <p className="text-xs text-amber-100 font-medium mt-0.5">
                                        Carpenter: <strong>{activeAssignmentDetails?.carpenterName}</strong>
                                        {activeAssignmentDetails?.carpenterPhone && ` • ${activeAssignmentDetails.carpenterPhone}`}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowDetailsModal(false)}
                                    className="p-2 text-white/80 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="p-6 overflow-y-auto space-y-6 flex-1">
                                {loadingDetails ? (
                                    <div className="py-16 text-center text-slate-400">
                                        <RefreshCw size={28} className="animate-spin mx-auto mb-2 text-amber-600" />
                                        <p className="text-xs font-bold">Loading project details & daily logs...</p>
                                    </div>
                                ) : (
                                    <>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                                            <div>
                                                <span className="text-[10px] font-bold uppercase text-slate-400 block">Overall Progress</span>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="text-xl font-black text-slate-800">
                                                        {activeAssignmentDetails?.progressPercentage || 0}%
                                                    </span>
                                                    <div className="flex-1 bg-slate-200 h-2 rounded-full overflow-hidden">
                                                        <div
                                                            className={`h-full ${getProgressColor(activeAssignmentDetails?.progressPercentage || 0)}`}
                                                            style={{ width: `${activeAssignmentDetails?.progressPercentage || 0}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            <div>
                                                <span className="text-[10px] font-bold uppercase text-slate-400 block">Start Date</span>
                                                <span className="text-xs font-bold text-slate-800 mt-1 block">
                                                    {activeAssignmentDetails?.startDate ? new Date(activeAssignmentDetails.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                                                </span>
                                            </div>

                                            <div>
                                                <span className="text-[10px] font-bold uppercase text-slate-400 block">Status</span>
                                                <div className="mt-1">
                                                    {renderStatusBadge(activeAssignmentDetails?.status)}
                                                </div>
                                            </div>

                                            {activeAssignmentDetails?.aeName && (
                                                <div className="sm:col-span-3 pt-2 border-t border-slate-200/60 text-xs text-slate-700 flex items-center gap-1.5">
                                                    <span className="font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded text-[10px] uppercase">Assigned AE:</span>
                                                    <span className="font-bold text-slate-800">{activeAssignmentDetails.aeName}</span>
                                                </div>
                                            )}

                                            {activeAssignmentDetails?.siteAddress && (
                                                <div className="sm:col-span-3 pt-2 border-t border-slate-200/60 text-xs text-slate-600 flex items-center gap-1.5">
                                                    <MapPin size={13} className="text-amber-600 flex-shrink-0" />
                                                    <span>{activeAssignmentDetails.siteAddress}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Carpenter Team & Transition Tracking (Handling Carpenters Coming and Going) */}
                                        {(() => {
                                            const linkedHubForTenure = findLinkedHubRecord(activeAssignmentDetails);
                                            const { pastWithPaid, currentPaid } = getCarpenterTenurePayments(linkedHubForTenure, activeAssignmentDetails);
                                            return (
                                        <div className="p-4 bg-gradient-to-r from-amber-50/90 to-orange-50/90 rounded-2xl border border-amber-200/90 space-y-3">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold shadow-xs">
                                                        <HardHat size={16} />
                                                    </div>
                                                    <div>
                                                        <span className="text-[10px] font-black uppercase text-amber-800 tracking-wider">Active Assigned Carpenter</span>
                                                        <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                                            <span className="font-black text-slate-900 text-sm">{activeAssignmentDetails?.carpenterName}</span>
                                                            {canViewHubFinancials && linkedHubForTenure && pastWithPaid.length > 0 && (
                                                                <span className="inline-flex items-center gap-1 text-[11px] font-black font-mono text-emerald-900 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-lg">
                                                                    Paid to current: {formatCurrency(currentPaid)}
                                                                </span>
                                                            )}
                                                            {activeAssignmentDetails?.carpenterPhone && (
                                                                <a
                                                                    href={`tel:${activeAssignmentDetails.carpenterPhone}`}
                                                                    className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 bg-white px-2 py-0.5 rounded-lg border border-blue-200 shadow-xs"
                                                                    title="Call Carpenter"
                                                                >
                                                                    <Phone size={11} />
                                                                    <span>{activeAssignmentDetails.carpenterPhone}</span>
                                                                </a>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {canManage && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenChangeCarpenterModal(activeAssignmentDetails)}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-xs font-bold shadow-xs transition-colors self-start sm:self-auto"
                                                        title="Handover or replace carpenter on site"
                                                    >
                                                        <ArrowRightLeft size={13} className="text-amber-700" />
                                                        <span>+ Handover / Change Carpenter</span>
                                                    </button>
                                                )}
                                            </div>

                                            {/* Previous carpenters history + paid breakdown */}
                                            {pastWithPaid.length > 0 && (
                                                <div className="pt-2 border-t border-amber-200/60 space-y-1.5">
                                                    <div className="flex items-center gap-1 text-[10px] font-black uppercase text-slate-600">
                                                        <History size={12} className="text-amber-600" />
                                                        <span>Carpenter Transition History ({pastWithPaid.length} past):</span>
                                                    </div>
                                                    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                                                        {pastWithPaid.map((ph, phIdx) => (
                                                            <div key={phIdx} className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70 space-y-1 text-xs">
                                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                                        <strong className="text-slate-900">{ph.carpenterName}</strong>
                                                                        {ph.carpenterPhone && <span className="text-slate-500">({ph.carpenterPhone})</span>}
                                                                        {canViewHubFinancials && linkedHubForTenure && (
                                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 border border-rose-300 text-rose-900 font-mono font-black text-[11px]">
                                                                                Paid: {formatCurrency(ph.paidAmount)}
                                                                            </span>
                                                                        )}
                                                                        {ph.progressAtHandover != null && (
                                                                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                                                                {ph.progressAtHandover}% at handover
                                                                            </span>
                                                                        )}
                                                                        {ph.reason && <span className="text-[11px] text-amber-800 italic">• {ph.reason}</span>}
                                                                    </div>
                                                                    <div className="text-[10px] text-slate-500 font-medium whitespace-nowrap">
                                                                        Relieved: {ph.endDate ? new Date(ph.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Previous'}
                                                                    </div>
                                                                </div>
                                                                {canViewHubFinancials && Array.isArray(ph.tenurePayments) && ph.tenurePayments.length > 0 && (
                                                                    <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-100">
                                                                        {ph.tenurePayments.map((tp, tIdx) => (
                                                                            <span key={tIdx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-950 font-mono">
                                                                                {formatCurrency(tp.amount)}{tp.paymentMethod ? ` via ${tp.paymentMethod}` : ''} • {tp.createdAt ? new Date(tp.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : ''}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                            );
                                        })()}

                                        {/* Connected Carpenter Hub Financial Ledger: Visible to User 1 (Admin) & User 2 (Chief Executive Operator) only */}
                                        {canViewHubFinancials && (() => {
                                            const linkedHub = findLinkedHubRecord(activeAssignmentDetails);
                                            if (linkedHub) {
                                                return (
                                                    <div className="p-4 bg-gradient-to-r from-emerald-50/90 to-teal-50/90 rounded-2xl border border-emerald-200 shadow-xs space-y-2.5">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center gap-2">
                                                                <Wallet size={16} className="text-emerald-700" />
                                                                <h4 className="text-xs font-black uppercase tracking-wider text-emerald-950">Carpenter Hub Financial Ledger</h4>
                                                            </div>
                                                            <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                                                                {linkedHub.status || 'Active'}
                                                            </span>
                                                        </div>
                                                        {(() => {
                                                            const dWO = Number(linkedHub.workOrderValue) || 0;
                                                            const dLeo = (linkedHub.leoSirRate != null && !isNaN(Number(linkedHub.leoSirRate)) && Number(linkedHub.leoSirRate) > 0)
                                                                ? Number(linkedHub.leoSirRate)
                                                                : (dWO * 0.09);
                                                            const dCS = Number(linkedHub.cookscapeRate) || 0;
                                                            const dAdd = Number(linkedHub.additionalWorkPayment) || 0;
                                                            const dRework = Number(linkedHub.reworkPayment) || 0;
                                                            const dAdv = Number(linkedHub.advance) || 0;
                                                            const dBal = dCS + dAdd - dRework - dAdv;
                                                            return (
                                                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1 text-xs">
                                                                    <div>
                                                                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Work Order</span>
                                                                        <span className="font-mono font-black text-slate-800 text-sm">{formatCurrency(dWO)}</span>
                                                                    </div>
                                                                    <div>
                                                                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Leo sir Rate (0.09)</span>
                                                                        <span className="font-mono font-black text-rose-600 text-sm">{formatCurrency(dLeo)}</span>
                                                                    </div>
                                                                    <div>
                                                                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Cookscape Rate</span>
                                                                        <span className="font-mono font-black text-teal-700 text-sm">{formatCurrency(dCS)}</span>
                                                                    </div>
                                                                    <div>
                                                                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Advance Paid</span>
                                                                        <span className="font-mono font-black text-blue-700 text-sm">{formatCurrency(dAdv)}</span>
                                                                    </div>
                                                                    <div>
                                                                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Balance (CS - Adv)</span>
                                                                        <span className={`font-mono font-black text-sm ${dBal < 0 ? 'text-rose-600 font-black' : 'text-emerald-700 font-black'}`}>
                                                                            {formatCurrency(dBal)}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })()}
                                                        {linkedHub.remarks && (
                                                            <div className="text-[11px] text-slate-600 italic pt-1.5 border-t border-emerald-200/70">
                                                                <strong>Hub Remarks:</strong> {linkedHub.remarks}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            }
                                            return (
                                                <div className="p-3.5 bg-amber-50/70 rounded-2xl border border-dashed border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                                    <span className="text-slate-600 font-medium">No Carpenter Hub financial ledger linked to this project yet.</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setShowDetailsModal(false);
                                                            setEditingHubRecord(null);
                                                            setIsCustomHubAE(false);
                                                            setHubFormData({
                                                                aeName: activeAssignmentDetails.aeName || '',
                                                                clientName: activeAssignmentDetails.clientName || activeAssignmentDetails.siteName || '',
                                                                siteName: activeAssignmentDetails.siteAddress || activeAssignmentDetails.siteName || '',
                                                                carpenterName: activeAssignmentDetails.carpenterName || '',
                                                                workOrderValue: '',
                                                                cookscapeRate: '',
                                                                advance: '',
                                                                remarks: '',
                                                                status: 'On process-90%'
                                                            });
                                                            setActiveTab('CARPENTER_HUB');
                                                            setShowHubModal(true);
                                                        }}
                                                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-[11px] font-bold shadow-xs whitespace-nowrap"
                                                    >
                                                        + Add Financial Ledger in Hub
                                                    </button>
                                                </div>
                                            );
                                        })()}

                                        <div className="flex items-center justify-between pt-1">
                                            <div className="flex items-center gap-2">
                                                <h4 className="text-sm font-black text-slate-800">Day-by-Day Work Progress</h4>
                                                <span className="text-[11px] font-bold text-slate-400">
                                                    ({detailsLogs.length} updates logged)
                                                </span>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowDetailsModal(false);
                                                    handleOpenDailyLogModal(activeAssignmentDetails);
                                                }}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
                                            >
                                                <Plus size={14} />
                                                <span>Note Today's Work</span>
                                            </button>
                                        </div>

                                        <div className="space-y-4">
                                            {detailsLogs.map((log) => {
                                                const photos = Array.isArray(log.photoUrls) ? log.photoUrls : [];

                                                return (
                                                    <div
                                                        key={log.id}
                                                        className="relative pl-6 pb-4 border-l-2 border-amber-200 last:border-transparent last:pb-0"
                                                    >
                                                        <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-amber-500 border-2 border-white shadow-sm" />

                                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2">
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="font-black text-xs text-slate-900">
                                                                        {new Date(log.logDate).toLocaleDateString('en-IN', {
                                                                            weekday: 'short',
                                                                            day: 'numeric',
                                                                            month: 'short',
                                                                            year: 'numeric'
                                                                        })}
                                                                    </span>
                                                                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-mono">
                                                                        Progress: {log.progressPercentage}%
                                                                    </span>
                                                                    {log.carpenterNames && (
                                                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-900 bg-amber-50 px-2 py-0.5 rounded border border-amber-200/70">
                                                                            <HardHat size={11} className="text-amber-600" />
                                                                            <span>{log.carpenterNames}</span>
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                <div className="flex items-center gap-2">
                                                                    <div className="text-[11px] text-slate-800 font-bold">
                                                                        {log.carpentersCount || 1} carpenter(s){log.laboursCount > 0 ? ` • ${log.laboursCount} labour(s)` : ''}
                                                                    </div>
                                                                    {canManage && (
                                                                        <div className="flex items-center gap-1 pl-1 border-l border-slate-200">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    handleOpenDailyLogModal(activeAssignmentDetails, log);
                                                                                }}
                                                                                className="inline-flex items-center gap-1 px-2 py-1 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg text-xs font-bold transition-colors"
                                                                                title="Edit this daily work log"
                                                                            >
                                                                                <Edit3 size={13} />
                                                                                <span>Edit</span>
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => handleDeleteDailyLog(log.id)}
                                                                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                                                                title="Delete this work log"
                                                                            >
                                                                                <Trash2 size={13} />
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {(log.remarks || log.blockersOrIssues) && (
                                                                <div className="text-xs text-slate-800 font-medium bg-white p-3 rounded-xl border border-slate-200">
                                                                    <strong>Remarks:</strong> {log.remarks || log.blockersOrIssues}
                                                                </div>
                                                            )}

                                                            {photos.length > 0 && (
                                                                <div className="pt-2">
                                                                    <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1.5">
                                                                        Site Photos ({photos.length}):
                                                                    </span>
                                                                    <div className="flex flex-wrap gap-2">
                                                                        {photos.map((url, pIdx) => (
                                                                            <div
                                                                                key={pIdx}
                                                                                onClick={() => setActiveLightboxImg(url)}
                                                                                className="relative group w-16 h-16 rounded-xl overflow-hidden border border-slate-200 cursor-pointer shadow-sm hover:scale-105 transition-transform"
                                                                            >
                                                                                <img src={url} alt="Work site photo" className="w-full h-full object-cover" />
                                                                                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                                                                    <ZoomIn size={14} />
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}

                                            {detailsLogs.length === 0 && (
                                                <div className="py-10 text-center text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                                                    <Clock size={28} className="mx-auto mb-2 text-slate-300" />
                                                    <p className="text-xs font-bold text-slate-600">No daily logs recorded yet</p>
                                                    <p className="text-[11px] text-slate-400 mt-0.5">Click "Note Today's Work" to add Day 1 progress</p>
                                                </div>
                                            )}
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-2 bg-slate-50 flex-shrink-0">
                                {canCrudCarpenterHub && activeAssignmentDetails && findLinkedHubRecord(activeAssignmentDetails) ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const linkedHub = findLinkedHubRecord(activeAssignmentDetails);
                                            if (!linkedHub) return;
                                            setShowDetailsModal(false);
                                            setAdjustmentForm({
                                                carpenterRecordId: String(linkedHub.id),
                                                type: 'PAYMENT',
                                                employeeCount: '1',
                                                reason: `${activeAssignmentDetails.progressPercentage || 0}% work progress reviewed`,
                                                amount: '',
                                                paymentMethod: 'UPI / GPay'
                                            });
                                            setShowAdjustmentModal(true);
                                        }}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black uppercase shadow-sm transition-colors"
                                    >
                                        <Wallet size={14} />
                                        <span>Release Payment ({activeAssignmentDetails.progressPercentage || 0}% Done)</span>
                                    </button>
                                ) : <div />}
                                <button
                                    type="button"
                                    onClick={() => setShowDetailsModal(false)}
                                    className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-colors"
                                >
                                    Close
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* ========================================================= */}
            {/* MODAL 4: HANDOVER / CHANGE CARPENTER MODAL                 */}
            {/* ========================================================= */}
            <AnimatePresence>
                {showChangeCarpenterModal && activeAssignmentDetails && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden my-8"
                        >
                            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-amber-50/50">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
                                        <ArrowRightLeft size={18} />
                                    </div>
                                    <div>
                                        <h3 className="font-black text-slate-800 text-base">Handover / Change Carpenter</h3>
                                        <p className="text-xs text-slate-400">Track carpenters coming & going on site</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowChangeCarpenterModal(false)}
                                    className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <form onSubmit={handleChangeCarpenterSubmit} className="p-6 space-y-4">
                                <div className="p-3.5 bg-amber-50/70 rounded-xl border border-amber-200 text-xs text-slate-800">
                                    <span className="font-black text-slate-900 block uppercase tracking-wider text-[11px]">Current Active Carpenter:</span>
                                    <span className="font-bold text-sm text-black">{activeAssignmentDetails.carpenterName} ({activeAssignmentDetails.carpenterPhone || 'No phone'})</span>
                                </div>

                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                        New Carpenter Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={changeCarpenterForm.newCarpenterName}
                                        onChange={(e) => setChangeCarpenterForm({ ...changeCarpenterForm, newCarpenterName: e.target.value })}
                                        placeholder="e.g. Suresh Babu"
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-black focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                        New Carpenter Number (Optional, 10 digits)
                                    </label>
                                    <input
                                        type="tel"
                                        maxLength={10}
                                        value={changeCarpenterForm.newCarpenterPhone}
                                        onChange={(e) => {
                                            const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                                            setChangeCarpenterForm({ ...changeCarpenterForm, newCarpenterPhone: digits });
                                        }}
                                        placeholder="e.g. 9840123456"
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-bold text-black focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                                    />
                                    <span className="text-[10px] text-slate-600 font-bold mt-0.5 block">
                                        {changeCarpenterForm.newCarpenterPhone.length}/10 digits
                                        {changeCarpenterForm.newCarpenterPhone.length === 10 ? ' ✓' : ''}
                                    </span>
                                </div>

                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                        Handover / Effective Date *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={changeCarpenterForm.handoverDate}
                                        onChange={(e) => setChangeCarpenterForm({ ...changeCarpenterForm, handoverDate: e.target.value })}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-black outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                        Handover Reason / Notes
                                    </label>
                                    <input
                                        type="text"
                                        value={changeCarpenterForm.handoverReason}
                                        onChange={(e) => setChangeCarpenterForm({ ...changeCarpenterForm, handoverReason: e.target.value })}
                                        placeholder="e.g. Previous carpenter completed carcass, new carpenter for shutters"
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-black focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                                    />
                                </div>

                                <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => setShowChangeCarpenterModal(false)}
                                        className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmittingCarpenterChange}
                                        className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-md transition-all"
                                    >
                                        {isSubmittingCarpenterChange ? 'Saving Handover...' : 'Confirm Handover'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* ========================================================= */}
            {/* MODAL 4: ADD / EDIT CARPENTER HUB RECORD                  */}
            {/* ========================================================= */}
            <AnimatePresence>
                {activeTab === 'ADDITIONAL_REWORK' && isCarpenterManager && !canCrudCarpenterHub && (() => {
                    const cmAdjustments = adjustments.filter(a => a.type === 'ADDITIONAL' || a.type === 'REWORK');
                    return (
                    <div className="space-y-4">
                        {/* Detailed Summary KPI Cards for Carpenter Management (Additional & Rework only) */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                            <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-xs">
                                <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">Total Requests</span>
                                <div className="text-xl font-mono font-black text-slate-900 mt-1">{cmAdjustments.length}</div>
                                <span className="text-[10px] text-slate-500 font-bold">Additional &amp; Rework entries</span>
                            </div>
                            <div className="bg-amber-50/70 p-4 rounded-2xl border-2 border-amber-200 shadow-xs">
                                <span className="text-[11px] font-black uppercase tracking-wider text-amber-900">Pending Review</span>
                                <div className="text-xl font-mono font-black text-amber-800 mt-1">
                                    {formatCurrency(cmAdjustments.filter(a => a.status === 'PENDING').reduce((s, a) => s + (Number(a.amount) || 0), 0))}
                                </div>
                                <span className="text-[10px] text-amber-700 font-bold">{cmAdjustments.filter(a => a.status === 'PENDING').length} awaiting COO/Admin</span>
                            </div>
                            <div className="bg-emerald-50/70 p-4 rounded-2xl border-2 border-emerald-200 shadow-xs">
                                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-900">Additional Payment</span>
                                <div className="text-xl font-mono font-black text-emerald-700 mt-1">
                                    +{formatCurrency(cmAdjustments.filter(a => a.status === 'APPROVED' && a.type === 'ADDITIONAL').reduce((s, a) => s + (Number(a.amount) || 0), 0))}
                                </div>
                                <span className="text-[10px] text-emerald-700 font-bold">{cmAdjustments.filter(a => a.status === 'APPROVED' && a.type === 'ADDITIONAL').length} approved</span>
                            </div>
                            <div className="bg-rose-50/70 p-4 rounded-2xl border-2 border-rose-200 shadow-xs">
                                <span className="text-[11px] font-black uppercase tracking-wider text-rose-900">Rework Payment</span>
                                <div className="text-xl font-mono font-black text-rose-700 mt-1">
                                    −{formatCurrency(cmAdjustments.filter(a => a.status === 'APPROVED' && a.type === 'REWORK').reduce((s, a) => s + (Number(a.amount) || 0), 0))}
                                </div>
                                <span className="text-[10px] text-rose-700 font-bold">{cmAdjustments.filter(a => a.status === 'APPROVED' && a.type === 'REWORK').length} approved</span>
                            </div>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-xs">
                            <div>
                                <h2 className="text-base sm:text-lg font-black text-slate-900">Additional &amp; Rework Payments</h2>
                                <p className="text-xs text-slate-500 font-medium">
                                    Request Additional Payment or Rework Payment. Status updates when COO/Admin approves.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setAdjustmentForm({
                                        ...adjustmentForm,
                                        type: adjustmentTypeFilter === 'REWORK' ? 'REWORK' : 'ADDITIONAL',
                                        reason: '',
                                        amount: ''
                                    });
                                    setShowAdjustmentModal(true);
                                }}
                                className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs sm:text-sm font-black shadow-sm transition-all shrink-0"
                            >
                                <Plus size={16} />
                                <span>Request Additional / Rework</span>
                            </button>
                        </div>

                        {/* Category Filter Tags, Search & Export */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border-2 border-slate-200 shadow-xs">
                            <div className="flex flex-wrap items-center gap-2">
                                {[
                                    { id: 'ALL', label: 'All' },
                                    { id: 'ADDITIONAL', label: 'Additional Payment' },
                                    { id: 'REWORK', label: 'Rework Payment' }
                                ].map((tag) => (
                                    <button
                                        key={tag.id}
                                        type="button"
                                        onClick={() => setAdjustmentTypeFilter(tag.id)}
                                        className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-all border ${
                                            adjustmentTypeFilter === tag.id
                                                ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                        }`}
                                    >
                                        {tag.label}
                                    </button>
                                ))}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <div className="relative min-w-[220px] flex-1 sm:flex-initial">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={15} />
                                    <input
                                        type="text"
                                        value={carpenterPaySearch}
                                        onChange={(e) => setCarpenterPaySearch(e.target.value)}
                                        placeholder="Search Client, Site, Carpenter..."
                                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border-2 border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-amber-500"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const filtered = cmAdjustments.filter((a) => {
                                            if (adjustmentTypeFilter !== 'ALL' && a.type !== adjustmentTypeFilter) return false;
                                            if (carpenterPaySearch.trim()) {
                                                const q = carpenterPaySearch.trim().toLowerCase();
                                                const txt = `${a.carpenterRecord?.clientName || ''} ${a.carpenterRecord?.siteName || ''} ${a.carpenterRecord?.carpenterName || ''} ${a.reason || ''}`.toLowerCase();
                                                if (!txt.includes(q)) return false;
                                            }
                                            return true;
                                        });
                                        handleExportAdjustmentsList(filtered, 'Carpenter_Additional_Rework');
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black uppercase shadow-xs"
                                >
                                    <Download size={14} />
                                    <span>Export</span>
                                </button>
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl border-2 border-slate-300 shadow-md overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-sm">
                                    <thead className="bg-slate-100 border-b-2 border-slate-300 text-slate-950 uppercase tracking-wider text-xs font-black">
                                        <tr>
                                            <th className="py-3 px-4">Type</th>
                                            <th className="py-3 px-4">Client / Site</th>
                                            <th className="py-3 px-4">Carpenter</th>
                                            <th className="py-3 px-4 text-center">Employees</th>
                                            <th className="py-3 px-4">Reason / Description</th>
                                            <th className="py-3 px-4 text-center">Paid Through</th>
                                            <th className="py-3 px-4 text-center">Status</th>
                                            <th className="py-3 px-4 text-right">Amount (₹)</th>
                                            <th className="py-3 px-4 text-right">Spent So Far</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200">
                                        {adjustmentsLoading ? (
                                            <tr>
                                                <td colSpan={9} className="py-8 text-center text-slate-500 font-bold">Loading adjustments...</td>
                                            </tr>
                                        ) : (() => {
                                            const filteredAdjustments = cmAdjustments.filter((a) => {
                                                if (adjustmentTypeFilter !== 'ALL' && a.type !== adjustmentTypeFilter) return false;
                                                if (carpenterPaySearch.trim()) {
                                                    const q = carpenterPaySearch.trim().toLowerCase();
                                                    const txt = `${a.carpenterRecord?.clientName || ''} ${a.carpenterRecord?.siteName || ''} ${a.carpenterRecord?.carpenterName || ''} ${a.reason || ''}`.toLowerCase();
                                                    if (!txt.includes(q)) return false;
                                                }
                                                return true;
                                            });
                                            if (filteredAdjustments.length === 0) {
                                                return (
                                                    <tr>
                                                        <td colSpan={9} className="py-8 text-center text-slate-500 font-bold">No Additional or Rework requests yet.</td>
                                                    </tr>
                                                );
                                            }
                                            return filteredAdjustments.map((adj) => (
                                                <tr key={adj.id} className="hover:bg-slate-50">
                                                    <td className="py-3 px-4">
                                                        <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase ${
                                                            adj.type === 'ADDITIONAL' ? 'bg-emerald-100 text-emerald-900' :
                                                            adj.type === 'PAYMENT' ? 'bg-blue-100 text-blue-900' :
                                                            'bg-rose-100 text-rose-900'
                                                        }`}>
                                                            {adj.type === 'ADDITIONAL' ? 'Additional Payment' : adj.type === 'PAYMENT' ? 'Payment' : 'Rework Payment'}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-4 font-bold text-slate-900">
                                                        {adj.carpenterRecord?.clientName} — {adj.carpenterRecord?.siteName}
                                                    </td>
                                                    <td className="py-3 px-4 font-bold text-slate-700">
                                                        {(() => {
                                                            const linkedRec = (carpenterRecords || []).find(r => r.id === adj.carpenterRecordId);
                                                            const linkedAssign = linkedRec ? findLinkedAssignment(linkedRec) : null;
                                                            const liveCarp = linkedAssign?.carpenterName || adj.carpenterRecord?.carpenterName || '—';
                                                            const hist = Array.isArray(linkedAssign?.carpentersHistory) ? linkedAssign.carpentersHistory : [];
                                                            const prevCarp = hist.length > 0 ? hist[hist.length - 1]?.carpenterName : null;
                                                            return (
                                                                <div>
                                                                    <div>{liveCarp}</div>
                                                                    {prevCarp && (
                                                                        <span className="inline-block mt-0.5 text-[9px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.2">
                                                                            prev: {prevCarp}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            );
                                                        })()}
                                                    </td>
                                                    <td className="py-3 px-4 text-center font-mono font-black">
                                                        {adj.type === 'ADDITIONAL' ? adj.employeeCount : '—'}
                                                    </td>
                                                    <td className="py-3 px-4 text-slate-700 font-medium">
                                                        <div>{adj.reason || '—'}</div>
                                                        <div className="text-[10px] text-slate-400">
                                                            {adj.requestedBy ? `Req: ${adj.requestedBy}` : ''}
                                                            {adj.approvedBy ? ` • ${adj.status === 'REJECTED' ? 'Rejected by' : 'Paid/Appr'}: ${adj.approvedBy}` : ''}
                                                        </div>
                                                    </td>
                                                    <td className="py-3 px-4 text-center">
                                                        {adj.status === 'APPROVED' && adj.paymentMethod ? (
                                                            <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-300 text-slate-800 text-[10px] font-black uppercase">
                                                                {adj.paymentMethod}
                                                            </span>
                                                        ) : (
                                                            <span className="text-xs text-slate-400">—</span>
                                                        )}
                                                    </td>
                                                    <td className="py-3 px-4 text-center">
                                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                                            adj.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' :
                                                            adj.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' :
                                                            'bg-amber-100 text-amber-800'
                                                        }`}>
                                                            {adj.status || 'APPROVED'}
                                                        </span>
                                                    </td>
                                                    <td className={`py-3 px-4 text-right font-mono font-black ${
                                                        adj.type === 'ADDITIONAL' ? 'text-emerald-700' :
                                                        adj.type === 'PAYMENT' ? 'text-blue-700' :
                                                        'text-rose-700'
                                                    }`}>
                                                        {adj.type === 'ADDITIONAL' ? `+${formatCurrency(adj.amount)}` : adj.type === 'PAYMENT' ? formatCurrency(adj.amount) : `−${formatCurrency(adj.amount)}`}
                                                    </td>
                                                    <td className="py-3 px-4 text-right">
                                                        {(() => {
                                                            const rec = (carpenterRecords || []).find(r => r.id === adj.carpenterRecordId);
                                                            const spent = Number(rec?.advance) || 0;
                                                            return (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setProjectSpendSearch(adj.carpenterRecord?.clientName || '');
                                                                        setExpandedSpendProjectId(adj.carpenterRecordId);
                                                                        setShowProjectSpendModal(true);
                                                                    }}
                                                                    className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 font-mono font-black text-xs transition-colors"
                                                                    title="Click to open full project spend breakdown"
                                                                >
                                                                    {formatCurrency(spent)}
                                                                </button>
                                                            );
                                                        })()}
                                                    </td>
                                                </tr>
                                            ));
                                        })()}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                    );
                })()}

                {showAdjustmentModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden"
                        >
                            <div className="px-4 py-3.5 sm:px-6 sm:py-5 border-b border-slate-100 flex items-center justify-between bg-amber-50/60 shrink-0">
                                <div>
                                    <h3 className="font-black text-slate-900 text-sm sm:text-base">
                                        {canCrudCarpenterHub ? 'Release Payment / Adjustment' : 'Request Additional Work / Rework'}
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        {canCrudCarpenterHub
                                            ? 'Release payment for reviewed work progress, or record Additional / Rework adjustment'
                                            : 'Regular uploaded work is paid directly by COO/Admin after reviewing progress %. Request only Additional Work or Rework.'}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowAdjustmentModal(false)}
                                    className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                            <form onSubmit={handleAdjustmentSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-2">
                                        {canCrudCarpenterHub ? 'Payment / Adjustment Type *' : 'Request Type *'}
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {[
                                            ...(canCrudCarpenterHub ? [{ id: 'PAYMENT', label: 'Release Payment', activeClass: 'bg-blue-600 text-white border-blue-600' }] : []),
                                            { id: 'ADDITIONAL', label: 'Additional Work', activeClass: 'bg-emerald-600 text-white border-emerald-600' },
                                            { id: 'REWORK', label: 'Rework', activeClass: 'bg-rose-600 text-white border-rose-600' }
                                        ].map((tag) => (
                                            <button
                                                key={tag.id}
                                                type="button"
                                                onClick={() => {
                                                    const recent = adjustmentForm.carpenterRecordId
                                                        ? getRecentInputPrefill(adjustmentForm.carpenterRecordId, tag.id)
                                                        : { reason: adjustmentForm.reason, employeeCount: adjustmentForm.employeeCount };
                                                    setAdjustmentForm({
                                                        ...adjustmentForm,
                                                        type: tag.id,
                                                        reason: recent.reason || '',
                                                        employeeCount: recent.employeeCount || adjustmentForm.employeeCount
                                                    });
                                                }}
                                                className={`px-3.5 py-2 rounded-full text-xs font-black uppercase tracking-wider border-2 transition-all ${
                                                    adjustmentForm.type === tag.id
                                                        ? `${tag.activeClass} shadow-sm`
                                                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                                }`}
                                            >
                                                {tag.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">Site / Carpenter *</label>
                                    <select
                                        required
                                        value={adjustmentForm.carpenterRecordId}
                                        onChange={(e) => {
                                            const nextId = e.target.value;
                                            const recent = nextId
                                                ? getRecentInputPrefill(nextId, adjustmentForm.type)
                                                : { reason: '', employeeCount: '1' };
                                            setAdjustmentForm({
                                                ...adjustmentForm,
                                                carpenterRecordId: nextId,
                                                reason: recent.reason || '',
                                                employeeCount: recent.employeeCount || '1'
                                            });
                                        }}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-slate-900 outline-none"
                                    >
                                        <option value="">-- Select Site & Carpenter --</option>
                                        {(carpenterRecords || []).map((r) => {
                                            const linkedAssign = findLinkedAssignment(r);
                                            const liveCarp = linkedAssign?.carpenterName || r.carpenterName;
                                            return (
                                                <option key={r.id} value={r.id}>
                                                    {r.clientName} - {r.siteName} ({liveCarp})
                                                </option>
                                            );
                                        })}
                                    </select>
                                    {adjustmentForm.carpenterRecordId && (() => {
                                        const selRec = (carpenterRecords || []).find((r) => String(r.id) === String(adjustmentForm.carpenterRecordId));
                                        if (!selRec) return null;
                                        const linkedAssign = findLinkedAssignment(selRec);
                                        const woVal = Number(selRec.workOrderValue) || 0;
                                        const leoVal = (selRec.leoSirRate != null && !isNaN(Number(selRec.leoSirRate)) && Number(selRec.leoSirRate) > 0)
                                            ? Number(selRec.leoSirRate)
                                            : (woVal * 0.09);
                                        const csVal = Number(selRec.cookscapeRate) || 0;
                                        const progPct = linkedAssign != null ? (linkedAssign.progressPercentage || 0) : ((selRec.status || '').toLowerCase().includes('completed') ? 100 : 0);
                                        return (
                                            <div className="mt-2 p-3 rounded-xl bg-slate-50 border-2 border-slate-200 space-y-2">
                                                <div className="grid grid-cols-3 gap-2 text-xs">
                                                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                                                        <span className="block text-[9.5px] font-black uppercase text-slate-500">Work Order</span>
                                                        <span className="font-mono font-black text-slate-900">{woVal > 0 ? formatCurrency(woVal) : '—'}</span>
                                                    </div>
                                                    <div className="bg-white p-2 rounded-lg border border-rose-200">
                                                        <span className="block text-[9.5px] font-black uppercase text-rose-700">Leo Sir (9%)</span>
                                                        <span className="font-mono font-black text-rose-900">{leoVal > 0 ? formatCurrency(leoVal) : '—'}</span>
                                                    </div>
                                                    <div className="bg-white p-2 rounded-lg border border-teal-200">
                                                        <span className="block text-[9.5px] font-black uppercase text-teal-700">Cookscape Rate</span>
                                                        <span className="font-mono font-black text-teal-900">{csVal > 0 ? formatCurrency(csVal) : '—'}</span>
                                                    </div>
                                                </div>
                                                <div className="pt-1 space-y-1.5">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-[10px] font-black uppercase text-slate-700">Work Progress (%)</span>
                                                        <div className="flex items-center gap-1">
                                                            <input
                                                                type="number"
                                                                min="0"
                                                                max="100"
                                                                value={adjustmentProgressPct}
                                                                onChange={(e) => {
                                                                    const v = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                                                                    setAdjustmentProgressPct(v);
                                                                }}
                                                                className="w-16 px-2 py-1 text-right text-xs font-mono font-black bg-white border border-slate-300 rounded-lg text-slate-900 outline-none focus:ring-2 focus:ring-emerald-400"
                                                            />
                                                            <span className="text-xs font-mono font-black text-slate-800">%</span>
                                                        </div>
                                                    </div>
                                                    <input
                                                        type="range"
                                                        min="0"
                                                        max="100"
                                                        value={adjustmentProgressPct}
                                                        onChange={(e) => setAdjustmentProgressPct(Number(e.target.value) || 0)}
                                                        className="w-full h-2 rounded-lg cursor-pointer accent-[#22c55e]"
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })()}
                                    {adjustmentForm.carpenterRecordId && (() => {
                                        const info = getRecentInputPrefill(adjustmentForm.carpenterRecordId, adjustmentForm.type);
                                        if (!info.summary) return null;
                                        return (
                                            <div className="mt-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-950 flex items-center justify-between gap-2">
                                                <span className="truncate">{info.summary}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => setAdjustmentForm((prev) => ({ ...prev, reason: info.reason }))}
                                                    className="text-[10px] font-black uppercase text-amber-800 hover:underline shrink-0"
                                                >
                                                    Use Recent
                                                </button>
                                            </div>
                                        );
                                    })()}
                                </div>
                                {adjustmentForm.type === 'ADDITIONAL' && (
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">No. of Employees *</label>
                                        <input
                                            type="number"
                                            min="1"
                                            required
                                            value={adjustmentForm.employeeCount}
                                            onChange={(e) => setAdjustmentForm({ ...adjustmentForm, employeeCount: e.target.value })}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-black outline-none"
                                        />
                                    </div>
                                )}
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                        {adjustmentForm.type === 'ADDITIONAL'
                                            ? 'Work Description *'
                                            : adjustmentForm.type === 'PAYMENT'
                                            ? 'Payment Remarks / Work Stage (Optional)'
                                            : 'Rework Reason *'}
                                    </label>
                                    <input
                                        type="text"
                                        required={adjustmentForm.type !== 'PAYMENT'}
                                        value={adjustmentForm.reason}
                                        onChange={(e) => setAdjustmentForm({ ...adjustmentForm, reason: e.target.value })}
                                        placeholder={
                                            adjustmentForm.type === 'ADDITIONAL'
                                                ? 'e.g. Extra loft & wardrobe framing'
                                                : adjustmentForm.type === 'PAYMENT'
                                                ? 'e.g. 50% work completed advance'
                                                : 'e.g. Wrong shutter alignment'
                                        }
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-semibold outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">Amount (₹) *</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="1"
                                        required
                                        value={adjustmentForm.amount}
                                        onChange={(e) => setAdjustmentForm({ ...adjustmentForm, amount: e.target.value })}
                                        placeholder="e.g. 5000"
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-black outline-none"
                                    />
                                </div>
                                {canCrudCarpenterHub && (
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">Paid Through (Direct Pay / Approval)</label>
                                        <select
                                            value={adjustmentForm.paymentMethod}
                                            onChange={(e) => setAdjustmentForm({ ...adjustmentForm, paymentMethod: e.target.value })}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-slate-900 outline-none"
                                        >
                                            <option value="UPI / GPay">UPI / GPay</option>
                                            <option value="Bank Transfer">Bank Transfer / NEFT</option>
                                            <option value="Cash">Cash</option>
                                            <option value="Cheque">Cheque</option>
                                        </select>
                                    </div>
                                )}
                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowAdjustmentModal(false)}
                                        className="px-4 py-2.5 rounded-xl border-2 border-slate-200 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmittingAdjustment}
                                        className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-black shadow-sm disabled:opacity-50"
                                    >
                                        {isSubmittingAdjustment ? 'Saving...' : 'Save Entry'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}

                {approvingAdjustment && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden"
                        >
                            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-emerald-50/70">
                                <div>
                                    <h3 className="font-black text-slate-900 text-sm sm:text-base">Approve & Record Payment</h3>
                                    <p className="text-xs text-slate-500">
                                        {approvingAdjustment.carpenterRecord?.clientName} • {approvingAdjustment.carpenterRecord?.carpenterName}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setApprovingAdjustment(null)}
                                    className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                            <div className="p-5 space-y-4">
                                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                                    <span className="text-xs font-bold text-slate-600 uppercase">Amount</span>
                                    <span className="text-base font-mono font-black text-emerald-700">{formatCurrency(approvingAdjustment.amount)}</span>
                                </div>
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">Paid Through *</label>
                                    <select
                                        value={approvePaymentMethod}
                                        onChange={(e) => setApprovePaymentMethod(e.target.value)}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-slate-900 outline-none"
                                    >
                                        <option value="UPI / GPay">UPI / GPay</option>
                                        <option value="Bank Transfer">Bank Transfer / NEFT</option>
                                        <option value="Cash">Cash</option>
                                        <option value="Cheque">Cheque</option>
                                    </select>
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setApprovingAdjustment(null)}
                                        className="px-4 py-2 rounded-xl border-2 border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleApproveAdjustment(approvingAdjustment.id, approvePaymentMethod)}
                                        className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm"
                                    >
                                        Confirm & Pay
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}

                {showProjectSpendModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden"
                        >
                            <div className="px-4 py-3.5 sm:px-6 sm:py-5 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-indigo-600 to-blue-600 text-white shrink-0">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                                        <BarChart3 size={18} />
                                    </div>
                                    <div>
                                        <h3 className="font-black text-sm sm:text-base">Project-Wise Spend Report</h3>
                                        <p className="text-xs text-indigo-100">Amount spent so far on each project (click a row for transaction breakdown)</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowProjectSpendModal(false)}
                                    className="p-2 text-white/80 hover:text-white rounded-xl hover:bg-white/10"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
                                {/* Summary Strip */}
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                                        <span className="text-[10px] font-black uppercase text-slate-500">Projects</span>
                                        <div className="text-lg font-mono font-black text-slate-900">{projectSpendRows.length}</div>
                                    </div>
                                    <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-200">
                                        <span className="text-[10px] font-black uppercase text-blue-800">Total Spent So Far</span>
                                        <div className="text-lg font-mono font-black text-blue-700">
                                            {formatCurrency(projectSpendRows.reduce((s, r) => s + r.advance, 0))}
                                        </div>
                                    </div>
                                </div>

                                {/* Search, Filter & Export */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                    <div className="relative flex-1">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={15} />
                                        <input
                                            type="text"
                                            value={projectSpendSearch}
                                            onChange={(e) => setProjectSpendSearch(e.target.value)}
                                            placeholder="Search Client, Site, Carpenter, AE..."
                                            className="w-full pl-9 pr-3 py-2 bg-slate-50 border-2 border-slate-200 rounded-xl text-xs sm:text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
                                        />
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <select
                                            value={projectSpendCarpenterFilter}
                                            onChange={(e) => setProjectSpendCarpenterFilter(e.target.value)}
                                            className="px-3 py-2 bg-slate-50 border-2 border-slate-200 rounded-xl text-xs font-black text-slate-800 outline-none"
                                        >
                                            <option value="ALL">All Carpenters</option>
                                            {distinctPaymentCarpenters.map((c) => (
                                                <option key={c} value={c}>{c}</option>
                                            ))}
                                        </select>
                                        <button
                                            type="button"
                                            onClick={handleExportProjectSpend}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black uppercase shadow-xs shrink-0"
                                        >
                                            <Download size={14} />
                                            <span>Export Excel</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Per-Project Table */}
                                <div className="border-2 border-slate-200 rounded-2xl overflow-hidden">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                                            <thead className="bg-slate-100 border-b-2 border-slate-200 text-slate-900 uppercase text-[11px] font-black">
                                                <tr>
                                                    <th className="py-2.5 px-4">Client / Project</th>
                                                    <th className="py-2.5 px-4">Carpenter</th>
                                                    <th className="py-2.5 px-4 text-center">Paid Entries</th>
                                                    <th className="py-2.5 px-4 text-right">Spent So Far (₹)</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-200">
                                                {projectSpendRows.length === 0 ? (
                                                    <tr>
                                                        <td colSpan={4} className="py-8 text-center text-slate-500 font-bold">No matching projects found.</td>
                                                    </tr>
                                                ) : (
                                                    projectSpendRows.map((row) => {
                                                        const isExpanded = expandedSpendProjectId === row.id;
                                                        return (
                                                            <React.Fragment key={row.id}>
                                                                <tr
                                                                    onClick={() => setExpandedSpendProjectId(isExpanded ? null : row.id)}
                                                                    className="hover:bg-indigo-50/40 cursor-pointer transition-colors"
                                                                >
                                                                    <td className="py-2.5 px-4 font-black text-slate-900">
                                                                        <div>{row.clientName}</div>
                                                                        <div className="text-[10px] font-semibold text-slate-500">{row.siteName} {row.aeName ? `• AE: ${row.aeName}` : ''}</div>
                                                                    </td>
                                                                    <td className="py-2.5 px-4 font-bold text-slate-800">{row.carpenterName}</td>
                                                                    <td className="py-2.5 px-4 text-center font-mono font-bold text-slate-700">{row.approvedPaymentsCount}</td>
                                                                    <td className="py-2.5 px-4 text-right font-mono font-black text-blue-700">{formatCurrency(row.advance)}</td>
                                                                </tr>
                                                                {isExpanded && (
                                                                    <tr className="bg-slate-50/90">
                                                                        <td colSpan={4} className="p-3">
                                                                            <div className="text-[11px] font-black uppercase text-slate-700 mb-2">
                                                                                Transaction Breakdown ({row.recAdjustments.length} entries)
                                                                            </div>
                                                                            {row.recAdjustments.length === 0 ? (
                                                                                <div className="text-xs text-slate-500 italic">No itemized payment/adjustment entries logged yet.</div>
                                                                            ) : (
                                                                                <div className="space-y-1.5">
                                                                                    {row.recAdjustments.map((adj) => (
                                                                                        <div key={adj.id} className="flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-slate-200 text-xs">
                                                                                            <div className="flex items-center gap-2">
                                                                                                <span className="font-mono text-[10px] text-slate-500">
                                                                                                    {adj.createdAt ? new Date(adj.createdAt).toLocaleDateString('en-IN') : ''}
                                                                                                </span>
                                                                                                <span className="font-black uppercase text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                                                                                                    {adj.type}
                                                                                                </span>
                                                                                                <span className="font-semibold text-slate-800">{adj.reason || '—'}</span>
                                                                                            </div>
                                                                                            <div className="flex items-center gap-2">
                                                                                                {adj.status === 'APPROVED' && adj.paymentMethod && (
                                                                                                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
                                                                                                        {adj.paymentMethod}
                                                                                                    </span>
                                                                                                )}
                                                                                                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                                                                                                    adj.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' :
                                                                                                    adj.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' :
                                                                                                    'bg-amber-100 text-amber-800'
                                                                                                }`}>
                                                                                                    {adj.status}
                                                                                                </span>
                                                                                                <span className="font-mono font-black text-slate-900">{formatCurrency(adj.amount)}</span>
                                                                                            </div>
                                                                                        </div>
                                                                                    ))}
                                                                                </div>
                                                                            )}
                                                                        </td>
                                                                    </tr>
                                                                )}
                                                            </React.Fragment>
                                                        );
                                                    })
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}

                {showHubModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden"
                        >
                            <div className="px-5 py-4 sm:px-7 sm:py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-amber-500 to-orange-500 text-white shrink-0">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                                        <Wallet size={20} />
                                    </div>
                                    <div>
                                        <h3 className="font-black text-base sm:text-lg">
                                            {editingHubRecord ? 'Edit Site' : 'Add Site'}
                                        </h3>
                                        <p className="text-xs text-amber-100">Work order, rates & advances ledger</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowHubModal(false)}
                                    className="p-2 text-white/80 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <form onSubmit={handleHubSubmit} className="p-5 sm:p-7 space-y-5 overflow-y-auto flex-1">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <label className="text-xs font-black uppercase tracking-wider text-slate-900">
                                                AE Name
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => setIsCustomHubAE(!isCustomHubAE)}
                                                className="text-xs font-bold text-amber-800 hover:text-amber-950 underline"
                                            >
                                                {isCustomHubAE ? '← Dropdown' : '+ Custom AE'}
                                            </button>
                                        </div>
                                        {isCustomHubAE ? (
                                            <input
                                                type="text"
                                                autoFocus
                                                value={hubFormData.aeName}
                                                onChange={(e) => setHubFormData({ ...hubFormData, aeName: e.target.value })}
                                                placeholder="Type AE name..."
                                                className="w-full px-3.5 py-2.5 bg-white border-2 border-amber-400 rounded-xl text-xs sm:text-sm font-black text-black focus:ring-2 focus:ring-amber-500 outline-none"
                                            />
                                        ) : (
                                            <select
                                                value={hubFormData.aeName}
                                                onChange={(e) => {
                                                    if (e.target.value === '__CUSTOM__') {
                                                        setIsCustomHubAE(true);
                                                        setHubFormData({ ...hubFormData, aeName: '' });
                                                    } else {
                                                        setHubFormData({ ...hubFormData, aeName: e.target.value });
                                                    }
                                                }}
                                                className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-black text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                                            >
                                                <option value="">-- Select AE Name --</option>
                                                {modalHubAEOptions.map((ae) => (
                                                    <option key={ae} value={ae}>{ae}</option>
                                                ))}
                                                <option value="__CUSTOM__">+ Type Custom AE...</option>
                                            </select>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">Carpenter Name *</label>
                                        <input
                                            type="text"
                                            required
                                            value={hubFormData.carpenterName}
                                            onChange={(e) => setHubFormData({ ...hubFormData, carpenterName: e.target.value })}
                                            placeholder="e.g. Ramesh Kumar"
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-black focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1.5">Client Name</label>
                                        <input
                                            type="text"
                                            value={hubFormData.clientName}
                                            onChange={(e) => setHubFormData({ ...hubFormData, clientName: e.target.value })}
                                            placeholder="e.g. Mr. Senthil"
                                            className="w-full px-4 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-black focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1.5">Site Name / Location</label>
                                        <input
                                            type="text"
                                            value={hubFormData.siteName}
                                            onChange={(e) => setHubFormData({ ...hubFormData, siteName: e.target.value })}
                                            placeholder="e.g. Perungudi Site 3"
                                            className="w-full px-4 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-black focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1.5">
                                            Work Order (₹) *
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            required
                                            value={hubFormData.workOrderValue}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                const num = parseFloat(val) || 0;
                                                const autoLeo = num > 0 ? String(Math.round(num * 0.09 * 100) / 100) : '';
                                                setHubFormData(prev => ({
                                                    ...prev,
                                                    workOrderValue: val,
                                                    leoSirRate: autoLeo
                                                }));
                                            }}
                                            placeholder="e.g. 700000"
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-black text-black focus:bg-white outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                            Leo sir Rate (0.09)
                                            <span className="text-[10px] text-rose-700 font-bold ml-1">(0.09 of WO: ₹)</span>
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={hubFormData.leoSirRate}
                                            onChange={(e) => setHubFormData({ ...hubFormData, leoSirRate: e.target.value })}
                                            placeholder={liveHubCalculations.leo > 0 ? String(liveHubCalculations.leo) : "Auto: 0.09 of WO"}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-black focus:bg-white outline-none text-rose-800"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                            Cookscape Rate (₹)
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={hubFormData.cookscapeRate}
                                            onChange={(e) => setHubFormData({ ...hubFormData, cookscapeRate: e.target.value })}
                                            placeholder="e.g. 67000"
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-black focus:bg-white outline-none text-teal-900"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                            Advance Paid (₹)
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={hubFormData.advance}
                                            onChange={(e) => setHubFormData({ ...hubFormData, advance: e.target.value })}
                                            placeholder="e.g. 83000"
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-black focus:bg-white outline-none text-blue-900"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-emerald-900 mb-1">
                                            Additional Work Payment (+) (₹)
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={hubFormData.additionalWorkPayment}
                                            onChange={(e) => setHubFormData({ ...hubFormData, additionalWorkPayment: e.target.value })}
                                            placeholder="e.g. 5000"
                                            className="w-full px-3.5 py-2.5 bg-emerald-50/50 border-2 border-emerald-300 rounded-xl text-xs sm:text-sm font-mono font-black focus:bg-white outline-none text-emerald-900"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-rose-900 mb-1">
                                            Rework Payment Deduction (−) (₹)
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={hubFormData.reworkPayment}
                                            onChange={(e) => setHubFormData({ ...hubFormData, reworkPayment: e.target.value })}
                                            placeholder="e.g. 2000"
                                            className="w-full px-3.5 py-2.5 bg-rose-50/50 border-2 border-rose-300 rounded-xl text-xs sm:text-sm font-mono font-black focus:bg-white outline-none text-rose-900"
                                        />
                                    </div>
                                </div>

                                {/* Live Calculations Box */}
                                <div className="p-4 bg-amber-50/90 rounded-xl border-2 border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs font-mono">
                                    <div>
                                        <span className="text-[10px] text-slate-700 uppercase font-sans font-black block">
                                            Calculated Balance (Cookscape Rate + Additional − Rework − Advance)
                                        </span>
                                        <span className={`font-black text-base ${liveHubCalculations.bal < 0 ? 'text-rose-900 bg-rose-100 px-2 py-0.5 rounded border border-rose-300' : 'text-emerald-950 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300'}`}>
                                            {formatCurrency(liveHubCalculations.bal)}
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] text-slate-700 uppercase font-sans font-black block">
                                            Leo sir Rate (0.09 of Work Order)
                                        </span>
                                        <span className="font-black text-base text-rose-900 font-mono">
                                            {formatCurrency(liveHubCalculations.leo)}
                                        </span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">Status</label>
                                        <select
                                            value={hubFormData.status}
                                            onChange={(e) => setHubFormData({ ...hubFormData, status: e.target.value })}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-slate-900 outline-none"
                                        >
                                            {CARPENTER_HUB_STATUSES.map(s => (
                                                <option key={s} value={s}>{s}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">Remarks</label>
                                        <input
                                            type="text"
                                            value={hubFormData.remarks}
                                            onChange={(e) => setHubFormData({ ...hubFormData, remarks: e.target.value })}
                                            placeholder="e.g. Pending final shutter polish"
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-medium focus:bg-white outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => setShowHubModal(false)}
                                        className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmittingHub}
                                        className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-md transition-all"
                                    >
                                        {isSubmittingHub ? 'Saving...' : editingHubRecord ? 'Update Record' : 'Create Record'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* ========================================================= */}
            {/* MODAL 5: UPLOAD PROJECT DETAILS SHEET (EXCEL / CSV)       */}
            {/* ========================================================= */}
            <AnimatePresence>
                {showUploadProjectModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-5xl overflow-hidden my-8"
                        >
                            {/* Modal Header */}
                            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center shadow-inner">
                                        <UploadCloud size={20} className="text-white" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h3 className="font-black text-base sm:text-lg">Upload Project Details Sheet</h3>
                                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/20 text-white border border-white/30">
                                                Excel / CSV
                                            </span>
                                        </div>
                                        <p className="text-xs text-emerald-100">
                                            Upload client & project values to reflect instantly across Carpenter Hub and Assign Site
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowUploadProjectModal(false);
                                        setUploadFile(null);
                                        setPreviewRows([]);
                                        setUploadErrorMsg('');
                                    }}
                                    className="p-2 text-white/80 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
                                {/* Instructions & Template Download Bar */}
                                <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="flex items-start gap-2.5">
                                        <Sparkles size={18} className="text-emerald-700 flex-shrink-0 mt-0.5" />
                                        <div className="text-xs text-emerald-900 leading-relaxed">
                                            <span className="font-bold">Supported Sheet Format: </span>
                                            <code className="bg-emerald-100 px-1 py-0.5 rounded text-[11px] font-mono">AE NAME</code>,{' '}
                                            <code className="bg-emerald-100 px-1 py-0.5 rounded text-[11px] font-mono">Client Name</code>,{' '}
                                            <code className="bg-emerald-100 px-1 py-0.5 rounded text-[11px] font-mono">Site Name</code>,{' '}
                                            <code className="bg-emerald-100 px-1 py-0.5 rounded text-[11px] font-mono">Carpenter Name</code>,{' '}
                                            <code className="bg-emerald-100 px-1 py-0.5 rounded text-[11px] font-mono">Work Order value</code>,{' '}
                                            <code className="bg-emerald-100 px-1 py-0.5 rounded text-[11px] font-mono">Leo sir Rate</code>,{' '}
                                            <code className="bg-emerald-100 px-1 py-0.5 rounded text-[11px] font-mono">Cookscape Rate</code>,{' '}
                                            <code className="bg-emerald-100 px-1 py-0.5 rounded text-[11px] font-mono">Advance</code>,{' '}
                                            <code className="bg-emerald-100 px-1 py-0.5 rounded text-[11px] font-mono">Balance</code>,{' '}
                                            <code className="bg-emerald-100 px-1 py-0.5 rounded text-[11px] font-mono">Status</code>,{' '}
                                            <code className="bg-emerald-100 px-1 py-0.5 rounded text-[11px] font-mono">Remarks</code> (supports Row 1 banner &amp; Row 2 headers).
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                                        <button
                                            type="button"
                                            onClick={handleDownloadSampleTemplate}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold shadow-sm transition-all"
                                            title="Download starter Excel template with column headers"
                                        >
                                            <Download size={13} />
                                            <span>Download Starter Template (.xlsx)</span>
                                        </button>

                                        {canManage && (
                                            <button
                                                type="button"
                                                onClick={handleClearAllData}
                                                disabled={isClearingData}
                                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition-all"
                                                title="Clear all records to start completely fresh"
                                            >
                                                <Trash2 size={12} />
                                                <span>{isClearingData ? 'Clearing...' : 'Reset All Records'}</span>
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Drag & Drop Dropzone */}
                                <div
                                    onDragOver={(e) => { e.preventDefault(); setUploadDragActive(true); }}
                                    onDragLeave={() => setUploadDragActive(false)}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        setUploadDragActive(false);
                                        const droppedFile = e.dataTransfer.files?.[0];
                                        if (droppedFile) handleParseExcelFile(droppedFile);
                                    }}
                                    className={`relative border-2 border-dashed rounded-3xl p-6 text-center transition-all cursor-pointer ${
                                        uploadDragActive
                                            ? 'border-emerald-500 bg-emerald-50/50 scale-[1.01]'
                                            : uploadFile
                                            ? 'border-emerald-300 bg-emerald-50/30'
                                            : 'border-slate-300 hover:border-emerald-400 bg-slate-50/50 hover:bg-emerald-50/20'
                                    }`}
                                >
                                    <input
                                        type="file"
                                        accept=".xlsx, .xls, .csv"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) handleParseExcelFile(file);
                                        }}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                    />
                                    <div className="flex flex-col items-center justify-center space-y-2 pointer-events-none">
                                        <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                                            {uploadFile ? <CheckCircle2 size={24} className="text-emerald-600" /> : <FileSpreadsheet size={24} />}
                                        </div>
                                        {uploadFile ? (
                                            <div>
                                                <p className="text-sm font-black text-slate-800">{uploadFile.name}</p>
                                                <p className="text-xs text-slate-400">
                                                    {(uploadFile.size / 1024).toFixed(1)} KB • {previewRows.length} row(s) detected • Click or drag to change
                                                </p>
                                            </div>
                                        ) : (
                                            <div>
                                                <p className="text-sm font-black text-slate-700">
                                                    Drag and drop your Excel (.xlsx, .xls) or CSV file here
                                                </p>
                                                <p className="text-xs text-slate-400 mt-0.5">
                                                    Or click to browse your computer
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Error Banner */}
                                {uploadErrorMsg && (
                                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs font-semibold">
                                        <AlertCircle size={16} className="flex-shrink-0" />
                                        <span>{uploadErrorMsg}</span>
                                    </div>
                                )}

                                {/* Parsed Summary & Preview */}
                                {previewRows.length > 0 && (
                                    <div className="space-y-4">
                                        {/* Summary Cards */}
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                                                <span className="text-[10px] font-black uppercase text-slate-400 block">Total Projects</span>
                                                <div className="flex items-baseline gap-1 mt-0.5">
                                                    <span className="text-xl font-black text-slate-800">{previewMetrics.totalRows}</span>
                                                    <span className="text-[11px] font-bold text-emerald-600">({previewMetrics.validRows} valid)</span>
                                                </div>
                                            </div>

                                            <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl">
                                                <span className="text-[10px] font-black uppercase text-emerald-700 block">Total Work Order Value</span>
                                                <span className="text-xl font-black text-emerald-800 mt-0.5 block font-mono">
                                                    {formatCurrency(previewMetrics.totalValue)}
                                                </span>
                                            </div>

                                            <div className="p-3 bg-teal-50/70 border border-teal-200/80 rounded-2xl">
                                                <span className="text-[10px] font-black uppercase text-teal-700 block">Leo sir Rate (9%)</span>
                                                <span className="text-xl font-black text-teal-800 mt-0.5 block font-mono">
                                                    {formatCurrency(previewMetrics.totalLeoRate)}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Preview Table */}
                                        <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-sm">
                                            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                                                <span className="text-[11px] font-black uppercase text-slate-600 tracking-wider">
                                                    Sheet Preview (Showing {Math.min(previewRows.length, 10)} of {previewRows.length} rows)
                                                </span>
                                                <span className="text-[11px] text-slate-400">
                                                    Auto-calculates Leo 9% & CS Rate
                                                </span>
                                            </div>

                                            <div className="max-h-60 overflow-y-auto">
                                                <table className="w-full text-left border-collapse text-xs">
                                                    <thead>
                                                        <tr className="bg-slate-100/70 text-[10px] uppercase font-black text-slate-600 border-b border-slate-200">
                                                            <th className="py-2 px-2.5">#</th>
                                                            <th className="py-2 px-2.5">AE</th>
                                                            <th className="py-2 px-2.5">Client / Site Name</th>
                                                            <th className="py-2 px-2.5">Carpenter</th>
                                                            <th className="py-2 px-2.5 text-right">WO Value</th>
                                                            <th className="py-2 px-2.5 text-right">Leo Rate</th>
                                                            <th className="py-2 px-2.5 text-right">CS Rate</th>
                                                            <th className="py-2 px-2.5 text-right">Advance</th>
                                                            <th className="py-2 px-2.5 text-right">Balance</th>
                                                            <th className="py-2 px-2.5">Status</th>
                                                            <th className="py-2 px-2.5">Remarks</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100">
                                                        {previewRows.slice(0, 10).map((r) => (
                                                            <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                                                                <td className="py-2 px-2.5 text-slate-400 font-mono text-[11px]">{r.id}</td>
                                                                <td className="py-2 px-2.5 text-slate-700 font-bold">{r.aeName}</td>
                                                                <td className="py-2 px-2.5 font-bold text-slate-800">
                                                                    <div>{r.clientName}</div>
                                                                    {r.siteName && r.siteName !== r.clientName && (
                                                                        <div className="text-[10px] font-normal text-slate-400">{r.siteName}</div>
                                                                    )}
                                                                </td>
                                                                <td className="py-2 px-2.5 text-slate-700 font-medium">{r.carpenterName}</td>
                                                                <td className="py-2 px-2.5 text-right font-mono font-bold text-slate-800 whitespace-nowrap">
                                                                    {formatCurrency(r.projectValue)}
                                                                </td>
                                                                <td className="py-2 px-2.5 text-right font-mono font-bold text-rose-700 whitespace-nowrap">
                                                                    {formatCurrency(r.leoSirRate)}
                                                                </td>
                                                                <td className="py-2 px-2.5 text-right font-mono font-bold text-teal-700 whitespace-nowrap">
                                                                    {formatCurrency(r.cookscapeRate)}
                                                                </td>
                                                                <td className="py-2 px-2.5 text-right font-mono font-bold text-blue-700 whitespace-nowrap">
                                                                    {formatCurrency(r.advance)}
                                                                </td>
                                                                <td className={`py-2 px-2.5 text-right font-mono font-bold whitespace-nowrap ${(r.balance || 0) < 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                                                                    {formatCurrency(r.balance)}
                                                                </td>
                                                                <td className="py-2 px-2.5">
                                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
                                                                        {r.status}
                                                                    </span>
                                                                </td>
                                                                <td className="py-2 px-2.5 text-slate-500 max-w-[120px] truncate">{r.remarks || '—'}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>

                                        {/* Dual Tab Reflection Notice */}
                                        <div className="p-3.5 bg-gradient-to-r from-amber-50/70 to-emerald-50/70 border border-amber-200/80 rounded-2xl flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center flex-shrink-0 font-bold text-xs">
                                                2x
                                            </div>
                                            <div className="text-xs text-slate-700 space-y-0.5">
                                                <p className="font-bold text-slate-800">Instant Dual Tab Reflection:</p>
                                                <p className="text-[11px] text-slate-500">
                                                    1. <strong>Carpenter Hub:</strong> Recorded with Work Order Value, 0.09 (9%) Leo Sir Rate & CS Rate ledger.<br />
                                                    2. <strong>Assign Site:</strong> Listed as an assignable project site ready for carpenter allocation & daily work logs.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Modal Footer */}
                            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowUploadProjectModal(false);
                                        setUploadFile(null);
                                        setPreviewRows([]);
                                        setUploadErrorMsg('');
                                    }}
                                    className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleImportProjectsSubmit}
                                    disabled={isUploadingProjects || previewRows.length === 0}
                                    className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-md shadow-emerald-600/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98]"
                                >
                                    {isUploadingProjects ? (
                                        <>
                                            <RefreshCw size={15} className="animate-spin" />
                                            <span>Importing & Processing...</span>
                                        </>
                                    ) : (
                                        <>
                                            <UploadCloud size={15} />
                                            <span>Import & Reflect {previewRows.length > 0 ? `${previewRows.length} Projects` : 'Projects'}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* ========================================================= */}
            {/* MODAL: RECORD ADVANCE / PAYMENT FOR CARPENTER             */}
            {/* ========================================================= */}
            <AnimatePresence>
                {showRecordAdvanceModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden my-8"
                        >
                            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-amber-50/40">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
                                        <Receipt size={18} />
                                    </div>
                                    <div>
                                        <h3 className="font-black text-slate-900 text-base">
                                            Record Carpenter Advance
                                        </h3>
                                        <p className="text-xs text-slate-500 font-bold">{advancePaymentForm.carpenterName}</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowRecordAdvanceModal(false)}
                                    className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <form onSubmit={handleSaveAdvancePayment} className="p-6 space-y-4">
                                {carpenterPaymentLedger.length > 0 && (
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                            Carpenter & Site
                                        </label>
                                        <select
                                            value={advancePaymentForm.carpenterRecordId ? `hub:${advancePaymentForm.carpenterRecordId}` : (advancePaymentForm.assignmentId ? `assign:${advancePaymentForm.assignmentId}` : '')}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                if (!val) return;
                                                const [kind, rawId] = val.split(':');
                                                const idNum = parseInt(rawId, 10);
                                                for (const c of carpenterPaymentLedger) {
                                                    const found = c.sites.find(s => kind === 'hub' ? s.recordId === idNum : s.assignmentId === idNum);
                                                    if (found) {
                                                        handleOpenRecordAdvance(found, c.carpenterName);
                                                        break;
                                                    }
                                                }
                                            }}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-black text-black outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                                        >
                                            {carpenterPaymentLedger.map(c => (
                                                <optgroup key={c.carpenterName} label={c.carpenterName}>
                                                    {c.sites.map(s => {
                                                        const optVal = s.recordId ? `hub:${s.recordId}` : `assign:${s.assignmentId}`;
                                                        return (
                                                            <option key={optVal} value={optVal}>
                                                                {c.carpenterName} — {s.clientName || s.siteName}
                                                            </option>
                                                        );
                                                    })}
                                                </optgroup>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                <div className="p-3.5 bg-slate-50 rounded-2xl border-2 border-slate-200 space-y-1.5 text-xs">
                                    <div className="flex justify-between">
                                        <span className="font-bold text-slate-600">Client / Site:</span>
                                        <span className="font-black text-slate-900">{advancePaymentForm.clientSiteName || 'Site Project'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-bold text-slate-600">Cookscape Contract Rate:</span>
                                        <span className="font-mono font-black text-slate-900">
                                            ₹{advancePaymentForm.currentCookscapeRate.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-bold text-slate-600">Current Total Advance:</span>
                                        <span className="font-mono font-black text-amber-800">
                                            ₹{advancePaymentForm.currentAdvance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                    <div className="flex justify-between pt-1 border-t border-slate-200">
                                        <span className="font-bold text-slate-600">Current Balance:</span>
                                        <span className={`font-mono font-black ${((advancePaymentForm.currentCookscapeRate + (advancePaymentForm.currentAdditionalWork || 0) - (advancePaymentForm.currentRework || 0)) - advancePaymentForm.currentAdvance) < 0 ? 'text-rose-700' : 'text-emerald-800'}`}>
                                            {formatCurrency((advancePaymentForm.currentCookscapeRate + (advancePaymentForm.currentAdditionalWork || 0) - (advancePaymentForm.currentRework || 0)) - advancePaymentForm.currentAdvance)}
                                        </span>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                        New Payment / Advance Amount (₹) *
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        min="1"
                                        step="any"
                                        placeholder="e.g. 15000"
                                        value={advancePaymentForm.additionalPayment}
                                        onChange={(e) => setAdvancePaymentForm({ ...advancePaymentForm, additionalPayment: e.target.value })}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-sm font-mono font-black text-black outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                                    />
                                    {advancePaymentForm.additionalPayment && Number(advancePaymentForm.additionalPayment) > 0 && (() => {
                                        const nextAdv = advancePaymentForm.currentAdvance + (Number(advancePaymentForm.additionalPayment) || 0);
                                        const nextBal = (advancePaymentForm.currentCookscapeRate + (advancePaymentForm.currentAdditionalWork || 0) - (advancePaymentForm.currentRework || 0)) - nextAdv;
                                        return (
                                            <div className="mt-2 p-2.5 bg-amber-50 rounded-xl border border-amber-300 text-xs space-y-1 font-bold">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-amber-950">New Total Advance:</span>
                                                    <span className="font-mono font-black text-amber-900">
                                                        {formatCurrency(nextAdv)}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between items-center pt-1 border-t border-amber-200">
                                                    <span className="text-amber-950">New Balance (CS − Adv):</span>
                                                    <span className={`font-mono font-black ${nextBal < 0 ? 'text-rose-700' : 'text-emerald-800'}`}>
                                                        {formatCurrency(nextBal)}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                            Payment Date *
                                        </label>
                                        <input
                                            type="date"
                                            required
                                            value={advancePaymentForm.paymentDate}
                                            onChange={(e) => setAdvancePaymentForm({ ...advancePaymentForm, paymentDate: e.target.value })}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-black outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                            Payment Mode
                                        </label>
                                        <select
                                            value={advancePaymentForm.paymentMode}
                                            onChange={(e) => setAdvancePaymentForm({ ...advancePaymentForm, paymentMode: e.target.value })}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-black outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                                        >
                                            <option value="Bank Transfer">Bank Transfer (IMPS/NEFT)</option>
                                            <option value="UPI / GPay">UPI / GPay / PhonePe</option>
                                            <option value="Cash">Cash</option>
                                            <option value="Cheque">Cheque</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-900 mb-1">
                                        Notes / Reference (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. UTR / Txn number, carcass milestone advance..."
                                        value={advancePaymentForm.paymentNotes}
                                        onChange={(e) => setAdvancePaymentForm({ ...advancePaymentForm, paymentNotes: e.target.value })}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-black outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                                    />
                                </div>

                                <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => setShowRecordAdvanceModal(false)}
                                        className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmittingAdvancePayment}
                                        className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5"
                                    >
                                        <Receipt size={14} />
                                        <span>{isSubmittingAdvancePayment ? 'Recording...' : 'Record Payment'}</span>
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Lightbox Modal for Photo Zoom */}
            <AnimatePresence>
                {activeLightboxImg && (
                    <div
                        onClick={() => setActiveLightboxImg(null)}
                        className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md cursor-pointer"
                    >
                        <div className="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl shadow-2xl">
                            <img src={activeLightboxImg} alt="Enlarged site work" className="w-full h-full object-contain" />
                            <button
                                type="button"
                                onClick={() => setActiveLightboxImg(null)}
                                className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-black text-white rounded-full transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CarpenterManagement;
