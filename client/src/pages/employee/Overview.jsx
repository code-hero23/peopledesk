import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Calendar, Clock, CheckCircle2, AlertCircle, MapPin, Coffee, Utensils,
    Briefcase, LogOut, ChevronRight, User, TrendingUp, Sparkles, Building2,
    Monitor, MapPinned, Star, ArrowRight, Camera, X, MessageSquare, History, CheckCircle, Info, Send, Trash2, Smartphone, RefreshCw, Armchair,
    ChevronDown, AlertTriangle, Lock
} from 'lucide-react';
import {
    getAttendanceStatus,
    markAttendance,
    checkoutAttendance,
    pauseAttendance,
    resumeAttendance,
    getMyWorkLogs,
    createWorkLog,
    getMyRequests
} from '../../features/employee/employeeSlice';
import { toast } from 'react-toastify';
import Modal from '../../components/Modal';
import LeaveRequestForm from '../../components/LeaveRequestForm';
import PermissionRequestForm from '../../components/PermissionRequestForm';
import SiteVisitRequestForm from '../../components/SiteVisitRequestForm';
import WorkLogForm from '../../components/WorkLogForm';
import ShowroomVisitRequestForm from '../../components/ShowroomVisitRequestForm';
import { formatDateTime, formatDate, formatTime, getHHMM, getYYYYMMDD } from '../../utils/dateUtils';
import AttendanceCalendarModal from '../../components/AttendanceCalendarModal';
import ConfirmationModal from '../../components/ConfirmationModal';
import WorkLogFormSelector from '../../components/worklogs/WorkLogFormSelector';
import NotificationBell from '../../components/NotificationBell';
import SeatSelectionModal from '../../components/seating/SeatSelectionModal';
import { Capacitor } from '@capacitor/core';

// Helper: DataURL to Blob
function dataURLtoBlob(dataurl) {
    if (!dataurl || typeof dataurl !== 'string' || !dataurl.includes(',')) return null;
    try {
        const arr = dataurl.split(',');
        const match = arr[0].match(/:(.*?);/);
        if (!match) return null;
        const mime = match[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
        }
        return new Blob([u8arr], { type: mime });
    } catch (e) {
        console.error("Error converting dataURL to blob:", e);
        return null;
    }
}

const isFactoryStaffUser = (user) => {
    const designation = (user?.designation || '').trim().toUpperCase();
    const role = (user?.role || '').trim().toUpperCase();
    return (
        designation === 'FACTORY STAFFS' ||
        designation === 'FACTORY STAFF' ||
        designation === 'FACTORY_STAFFS' ||
        designation === 'FACTORY_STAFF' ||
        role === 'FACTORY_STAFFS' ||
        role === 'FACTORY_STAFF' ||
        designation === 'DRIVER' ||
        role === 'DRIVER'
    );
};

const isAeAttendanceUser = (user) => {
    const designation = (user?.designation || '').trim().toUpperCase();
    return designation === 'AE' || designation === 'AE MANAGER' || user?.role === 'AE_MANAGER' || isFactoryStaffUser(user);
};

// Helper: Break styling and metadata
const getBreakDetails = (breakType, attendance = null, activeBreak = null) => {
    let teaTitle = 'Tea Break';
    let teaHeading = 'On Tea Break';
    let teaBtnText = 'End Tea Break';
    let teaBannerTitle = 'Tea Break Active';
    let teaBannerSub = 'Currently on Tea Break';
    let teaClockTag = 'ON TEA BREAK';

    if (breakType === 'TEA' && attendance && attendance.breaks) {
        const teaBreaks = (attendance.breaks || []).filter(b => b.breakType === 'TEA').sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
        const activeIdx = teaBreaks.findIndex(b => (activeBreak && b.id === activeBreak.id) || !b.endTime);
        if (activeIdx === 0) {
            teaTitle = 'Tea Break 1 (15m)';
            teaHeading = 'On Tea Break 1';
            teaBtnText = 'End Tea Break 1';
            teaBannerTitle = 'Tea Break 1 Active (15m)';
            teaBannerSub = 'Tea Break 1 - Max 15 minutes';
            teaClockTag = 'TEA BREAK 1 (15m)';
        } else if (activeIdx >= 1) {
            teaTitle = 'Tea Break 2 (15m)';
            teaHeading = 'On Tea Break 2';
            teaBtnText = 'End Tea Break 2';
            teaBannerTitle = 'Tea Break 2 Active (15m)';
            teaBannerSub = 'Tea Break 2 - Max 15 minutes';
            teaClockTag = 'TEA BREAK 2 (15m)';
        }
    }

    switch (breakType) {
        case 'CLIENT_MEETING':
            return {
                type: 'CLIENT_MEETING',
                title: 'Client Meeting',
                category: 'meeting',
                color: 'blue',
                icon: Briefcase,
                heading: 'In Client Meeting',
                badgeText: 'Meeting Active',
                badgeClass: 'bg-blue-600 text-white shadow-lg shadow-blue-500/30',
                subText: 'Client discussion & project consultation in progress',
                cardBg: 'bg-gradient-to-br from-blue-500/[0.09] via-white to-sky-500/[0.05] dark:from-blue-950/40 dark:via-slate-900 dark:to-indigo-950/30',
                cardBorder: 'border-2 border-blue-500 dark:border-blue-400 shadow-2xl shadow-blue-500/20 ring-2 ring-blue-400/30',
                auraColor: 'bg-blue-500/25 dark:bg-blue-500/35',
                titleColor: 'text-blue-700 dark:text-blue-400',
                metaBorder: 'border-blue-200/80 dark:border-blue-800/60',
                btnClass: 'bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white shadow-xl shadow-blue-500/40 ring-4 ring-blue-300/60 dark:ring-blue-500/40 animate-pulse',
                btnText: 'End Client Meeting',
                bannerBorder: 'from-blue-600 via-indigo-600 to-cyan-500',
                bannerShadow: 'shadow-blue-500/20',
                bannerPing: 'bg-blue-400',
                bannerDot: 'bg-blue-500',
                bannerTitle: 'Client Meeting in Progress',
                bannerSub: 'Currently in Client Meeting',
                clockBg: 'from-[#0f172a] via-[#1e3a8a] to-[#0284c7]',
                clockMascotBg: 'bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950',
                clockTagBg: 'bg-blue-900/90 text-blue-200 border-blue-400/50',
                clockTagText: 'IN CLIENT MEETING'
            };
        case 'BH_MEETING':
            return {
                type: 'BH_MEETING',
                title: 'BH Meeting',
                category: 'meeting',
                color: 'purple',
                icon: MessageSquare,
                heading: 'In BH Meeting',
                badgeText: 'Meeting Active',
                badgeClass: 'bg-purple-600 text-white shadow-lg shadow-purple-500/30',
                subText: 'Business Head discussion in progress',
                cardBg: 'bg-gradient-to-br from-purple-500/[0.09] via-white to-violet-500/[0.05] dark:from-purple-950/40 dark:via-slate-900 dark:to-violet-950/30',
                cardBorder: 'border-2 border-purple-500 dark:border-purple-400 shadow-2xl shadow-purple-500/20 ring-2 ring-purple-400/30',
                auraColor: 'bg-purple-500/25 dark:bg-purple-500/35',
                titleColor: 'text-purple-700 dark:text-purple-400',
                metaBorder: 'border-purple-200/80 dark:border-purple-800/60',
                btnClass: 'bg-gradient-to-r from-purple-600 via-violet-600 to-fuchsia-600 hover:from-purple-700 hover:to-fuchsia-700 text-white shadow-xl shadow-purple-500/40 ring-4 ring-purple-300/60 dark:ring-purple-500/40 animate-pulse',
                btnText: 'End BH Meeting',
                bannerBorder: 'from-purple-600 via-violet-600 to-fuchsia-600',
                bannerShadow: 'shadow-purple-500/20',
                bannerPing: 'bg-purple-400',
                bannerDot: 'bg-purple-500',
                bannerTitle: 'BH Meeting in Progress',
                bannerSub: 'Currently in BH Meeting',
                clockBg: 'from-[#2e1065] via-[#581c87] to-[#7e22ce]',
                clockMascotBg: 'bg-gradient-to-br from-purple-950 via-slate-900 to-fuchsia-950',
                clockTagBg: 'bg-purple-900/90 text-purple-200 border-purple-400/50',
                clockTagText: 'IN BH MEETING'
            };
        case 'TEA':
            return {
                type: 'TEA',
                title: teaTitle,
                category: 'break',
                color: 'amber',
                icon: Coffee,
                heading: teaHeading,
                badgeText: 'Break Paused',
                badgeClass: 'bg-amber-500 text-white shadow-lg shadow-amber-500/30',
                subText: 'Take a sip, relax & recharge (15 mins quota)',
                cardBg: 'bg-gradient-to-br from-amber-500/[0.09] via-white to-orange-500/[0.05] dark:from-amber-950/40 dark:via-slate-900 dark:to-orange-950/30',
                cardBorder: 'border-2 border-amber-400 dark:border-amber-500 shadow-2xl shadow-amber-500/20 ring-2 ring-amber-400/30',
                auraColor: 'bg-amber-500/25 dark:bg-amber-500/35',
                titleColor: 'text-amber-700 dark:text-amber-400',
                metaBorder: 'border-amber-200/80 dark:border-amber-800/60',
                btnClass: 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white shadow-xl shadow-amber-500/40 ring-4 ring-amber-300/60 dark:ring-amber-500/40 animate-pulse',
                btnText: teaBtnText,
                bannerBorder: 'from-amber-500 via-orange-500 to-amber-500',
                bannerShadow: 'shadow-amber-500/20',
                bannerPing: 'bg-amber-400',
                bannerDot: 'bg-amber-500',
                bannerTitle: teaBannerTitle,
                bannerSub: teaBannerSub,
                clockBg: 'from-[#451a03] via-[#78350f] to-[#b45309]',
                clockMascotBg: 'bg-gradient-to-br from-amber-950 via-slate-900 to-orange-950',
                clockTagBg: 'bg-amber-900/90 text-amber-200 border-amber-400/50',
                clockTagText: teaClockTag
            };
        case 'LUNCH':
            return {
                type: 'LUNCH',
                title: 'Lunch Break',
                category: 'break',
                color: 'orange',
                icon: Utensils,
                heading: 'On Lunch Break',
                badgeText: 'Break Paused',
                badgeClass: 'bg-orange-500 text-white shadow-lg shadow-orange-500/30',
                subText: 'Enjoy your meal & recharge for the afternoon',
                cardBg: 'bg-gradient-to-br from-orange-500/[0.09] via-white to-amber-500/[0.05] dark:from-orange-950/40 dark:via-slate-900 dark:to-amber-950/30',
                cardBorder: 'border-2 border-orange-400 dark:border-orange-500 shadow-2xl shadow-orange-500/20 ring-2 ring-orange-400/30',
                auraColor: 'bg-orange-500/25 dark:bg-orange-500/35',
                titleColor: 'text-orange-700 dark:text-orange-400',
                metaBorder: 'border-orange-200/80 dark:border-orange-800/60',
                btnClass: 'bg-gradient-to-r from-orange-500 via-amber-600 to-orange-600 hover:from-orange-600 hover:to-amber-700 text-white shadow-xl shadow-orange-500/40 ring-4 ring-orange-300/60 dark:ring-orange-500/40 animate-pulse',
                btnText: 'End Lunch Break',
                bannerBorder: 'from-orange-500 via-amber-500 to-orange-500',
                bannerShadow: 'shadow-orange-500/20',
                bannerPing: 'bg-orange-400',
                bannerDot: 'bg-orange-500',
                bannerTitle: 'Lunch Break Active',
                bannerSub: 'Currently on Lunch Break',
                clockBg: 'from-[#431407] via-[#9a3412] to-[#c2410c]',
                clockMascotBg: 'bg-gradient-to-br from-orange-950 via-slate-900 to-amber-950',
                clockTagBg: 'bg-orange-900/90 text-orange-200 border-orange-400/50',
                clockTagText: 'ON LUNCH BREAK'
            };
        default:
            return {
                type: 'BREAK',
                title: 'Break',
                category: 'break',
                color: 'amber',
                icon: Coffee,
                heading: 'Break Session Active',
                badgeText: 'Break Paused',
                badgeClass: 'bg-amber-500 text-white shadow-lg shadow-amber-500/30',
                subText: 'Take a break & recharge',
                cardBg: 'bg-gradient-to-br from-amber-500/[0.09] via-white to-orange-500/[0.05] dark:from-amber-950/40 dark:via-slate-900 dark:to-orange-950/30',
                cardBorder: 'border-2 border-amber-400 dark:border-amber-500 shadow-2xl shadow-amber-500/20 ring-2 ring-amber-400/30',
                auraColor: 'bg-amber-500/25 dark:bg-amber-500/35',
                titleColor: 'text-amber-700 dark:text-amber-400',
                metaBorder: 'border-amber-200/80 dark:border-amber-800/60',
                btnClass: 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white shadow-xl shadow-amber-500/40 ring-4 ring-amber-300/60 dark:ring-amber-500/40 animate-pulse',
                btnText: 'End Break',
                bannerBorder: 'from-amber-500 via-orange-500 to-amber-500',
                bannerShadow: 'shadow-amber-500/20',
                bannerPing: 'bg-amber-400',
                bannerDot: 'bg-amber-500',
                bannerTitle: 'Break Session Active',
                bannerSub: 'Currently on break',
                clockBg: 'from-[#451a03] via-[#78350f] to-[#b45309]',
                clockMascotBg: 'bg-gradient-to-br from-amber-950 via-slate-900 to-orange-950',
                clockTagBg: 'bg-amber-900/90 text-amber-200 border-amber-400/50',
                clockTagText: 'ON BREAK'
            };
    }
};

// Sub-component: Clock
const SmartDisplayClock = ({ attendance, isCheckedIn, activeBreak }) => {
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const calculateProgress = () => {
        if (!isCheckedIn || !attendance?.date) return 0;
        const start = new Date(attendance.date);
        const diff = (currentTime - start) / (1000 * 60 * 60); // hours
        return Math.min((diff / 8) * 100, 100); // Progress towards 8h shift
    };

    const progress = calculateProgress();
    const breakDetails = activeBreak ? getBreakDetails(activeBreak.breakType, attendance, activeBreak) : null;

    return (
        <div className={`relative w-full max-w-[340px] h-40 xl:w-80 xl:h-44 rounded-[2.2rem] xl:rounded-[2.5rem] overflow-hidden shadow-xl shrink-0 group transition-all duration-500 hover:scale-[1.01] ${
            activeBreak ? (breakDetails?.color === 'blue' ? 'shadow-blue-500/25 ring-2 ring-blue-400/30' : breakDetails?.color === 'purple' ? 'shadow-purple-500/25 ring-2 ring-purple-400/30' : 'shadow-amber-500/25 ring-2 ring-amber-400/30') : ''
        }`}>
            <div className={`absolute inset-0 bg-gradient-to-br ${
                activeBreak ? (breakDetails?.clockBg || 'from-[#004e63] to-[#00607a]') : 'from-[#004e63] via-[#00607a] to-[#018ba1]'
            } transition-colors duration-1000`}>
                <div className="absolute inset-0 opacity-80">
                    <div className="absolute top-0 -left-1/4 w-1/2 h-full bg-white/5 transform -skew-x-12 transition-all duration-1000" />
                    <div className="absolute top-0 left-1/4 w-1/2 h-full bg-white/10 transform -skew-x-12 transition-all duration-1000" />
                    <div className="absolute top-0 left-3/4 w-1/2 h-full bg-white/5 transform -skew-x-12 transition-all duration-1000" />
                </div>
                {isCheckedIn && !activeBreak && (
                    <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 to-transparent pointer-events-none z-10"
                    />
                )}
            </div>
            <AnimatePresence mode="wait">
                {activeBreak ? (
                    <motion.div 
                        key={`break-animation-${activeBreak.breakType}`} 
                        initial={{ opacity: 0, scale: 1.05 }} 
                        animate={{ opacity: 1, scale: 1 }} 
                        exit={{ opacity: 0, scale: 0.95 }} 
                        transition={{ duration: 0.5, ease: "anticipate" }} 
                        className={`absolute inset-0 z-30 overflow-hidden ${breakDetails?.clockMascotBg || 'bg-slate-900'} flex items-center justify-center p-2`}
                    >
                        {/* Live Digital Time Pill in Top Corner */}
                        <div className="absolute top-2.5 right-3 z-30 text-[10px] font-mono font-black text-white/90 bg-black/40 px-2 py-0.5 rounded-lg backdrop-blur-md border border-white/10 shadow-sm">
                            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                        </div>

                        {/* Crisp Uncropped Mascot Animation */}
                        {(() => {
                            const isNative = typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform && Capacitor.isNativePlatform();
                            const breakSrc = isNative
                                ? (activeBreak.breakType === 'LUNCH' 
                                    ? '/lunch-break.mp4' 
                                    : activeBreak.breakType === 'TEA' 
                                        ? '/tea-break.mp4' 
                                        : activeBreak.breakType === 'CLIENT_MEETING'
                                            ? '/client-meeting-break.mp4'
                                            : activeBreak.breakType === 'BH_MEETING'
                                                ? '/bh-meeting-break.mp4'
                                                : '/break.gif')
                                : (activeBreak.breakType === 'LUNCH' 
                                    ? '/lunch-break.mp4' 
                                    : activeBreak.breakType === 'TEA' 
                                        ? '/tea-break.mp4' 
                                        : activeBreak.breakType === 'CLIENT_MEETING'
                                            ? '/client-meeting-break.mp4'
                                            : activeBreak.breakType === 'BH_MEETING'
                                                ? '/bh-meeting-break.mp4'
                                                : '/break.gif');

                            const isVideo = breakSrc.endsWith('.mp4') || breakSrc.endsWith('.webm');

                            if (isVideo) {
                                return (
                                    <video
                                        src={breakSrc}
                                        autoPlay
                                        loop
                                        muted
                                        playsInline
                                        className="relative z-10 w-full h-full object-contain filter drop-shadow-md"
                                    />
                                );
                            }

                            return (
                                <img 
                                    src={breakSrc} 
                                    alt={`On ${breakDetails?.title || 'Break'}`} 
                                    className="relative z-10 w-full h-full object-contain filter drop-shadow-md" 
                                />
                            );
                        })()}
                        <div className="absolute inset-x-0 bottom-2 z-20 flex justify-center pointer-events-none">
                            <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className={`flex items-center gap-2 backdrop-blur-md px-3.5 py-1.5 rounded-xl border shadow-lg ${breakDetails?.clockTagBg || 'bg-slate-900/90 text-white border-white/20'}`}>
                                {breakDetails?.icon && <breakDetails.icon size={14} className="animate-pulse" />}
                                <span className="text-[10px] font-black uppercase tracking-widest">{breakDetails?.clockTagText || 'ON BREAK'}</span>
                            </motion.div>
                        </div>
                    </motion.div>
                ) : (
                    <motion.div key="clock-content" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative z-20 h-full p-5 xl:p-6 flex flex-col justify-between text-white">
                        <div className="flex justify-between items-start">
                            <div>
                                <motion.h1 initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-4xl sm:text-5xl xl:text-6xl font-black tracking-tighter drop-shadow-2xl select-none">
                                    {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                                </motion.h1>
                                <p className="text-xs xl:text-sm font-bold text-white/80 mt-0.5 drop-shadow-md">{currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                            </div>
                            <div className="flex flex-col items-end">
                                {isCheckedIn ? (
                                    <div className="bg-emerald-500/30 backdrop-blur-md border border-emerald-400/30 px-2.5 py-1 rounded-xl flex items-center gap-1.5 group/status">
                                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                        <span className="text-[9px] font-black uppercase tracking-widest">Active</span>
                                    </div>
                                ) : (
                                    <div className="bg-white/10 backdrop-blur-md border border-white/20 px-2.5 py-1 rounded-xl flex items-center gap-1.5">
                                        <Clock size={14} className="text-white/60" />
                                        <span className="text-[9px] font-black uppercase tracking-widest text-white/60">Idle</span>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="flex justify-between items-end">
                            <div className="flex items-center gap-2">
                                <div className="p-1.5 bg-white/10 backdrop-blur-md rounded-lg border border-white/10"><MapPinned size={15} className="text-white/80" /></div>
                                <div className="text-left">
                                    <p className="text-[7px] font-black uppercase tracking-[0.18em] text-white/50 leading-none mb-0.5">Location</p>
                                    <p className="text-xs font-bold">{attendance?.deviceInfo?.includes('SITE_LOGIN') ? 'Site Visit' : 'Main Office'}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
                                <TrendingUp size={13} className="text-emerald-400" />
                                <span className="text-xs font-black tracking-tight">{isCheckedIn ? `${Math.round(progress)}%` : '--'}</span>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
            <div className="absolute inset-0 pointer-events-none border border-white/10 rounded-[2.5rem] shadow-[inset_0_0_80px_rgba(255,255,255,0.05)]" />
        </div>
    );
};

const REQUEST_LIMIT = 4;

const getLeaveDaysInCycle = (leave, cycleStart, cycleEnd) => {
    if (!leave || !cycleStart || !cycleEnd) return 0;
    if (leave.type === 'HALF_DAY') return 0.5;

    const leaveStart = new Date(leave.startDate);
    const leaveEnd = new Date(leave.endDate);
    const effectiveStart = new Date(Math.max(leaveStart.getTime(), cycleStart.getTime()));
    const effectiveEnd = new Date(Math.min(leaveEnd.getTime(), cycleEnd.getTime()));

    if (effectiveStart > effectiveEnd) return 0;

    return Math.ceil((effectiveEnd - effectiveStart) / (1000 * 60 * 60 * 24)) + 1;
};

const formatRequestCount = (value) => {
    if (Number.isInteger(value)) return value;
    return Number(value.toFixed(1));
};

const Overview = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.auth);
    const { attendance, requests, loading, activeBreak } = useSelector((state) => state.employee);

    // States
    const [activeModal, setActiveModal] = useState(null);
    const [leaveModalTitle, setLeaveModalTitle] = useState('Update Leave');
    const [permissionModalTitle, setPermissionModalTitle] = useState('Update Permission');
    const [showCheckInModal, setShowCheckInModal] = useState(false);
    const [siteNameInput, setSiteNameInput] = useState('');
    const [isCheckingOut, setIsCheckingOut] = useState(false);
    const [photo, setPhoto] = useState(null);
    const [isAutoPermission, setIsAutoPermission] = useState(false);
    const [permissionInitialData, setPermissionInitialData] = useState(null);
    // Holds the attendance payload while a mandatory late permission is being submitted.
    // No attendance record is created until the permission form succeeds.
    const [pendingLateCheckIn, setPendingLateCheckIn] = useState(null);
    const [isCompletingLateCheckIn, setIsCompletingLateCheckIn] = useState(false);
    const [isAttendanceCalendarOpen, setIsAttendanceCalendarOpen] = useState(false);
    const [isSiteLogin, setIsSiteLogin] = useState(false);
    const [isMandatorySiteVisit, setIsMandatorySiteVisit] = useState(false);
    const [visitInitialData, setVisitInitialData] = useState(null);
    const [logoutAlert, setLogoutAlert] = useState(false);
    const [confirmationConfig, setConfirmationConfig] = useState({ isOpen: false, title: '', message: '', onConfirm: () => { }, type: 'info' });
    const [isMandatoryWorkLog, setIsMandatoryWorkLog] = useState(false);
    // Explicitly add an error flag to block capture if needed
    const [location, setLocation] = useState({ lat: null, lng: null, address: 'Locating...', error: null });
    const [cameraState, setCameraState] = useState({ active: false, ready: false, error: null });
    const [showMandatorySimModal, setShowMandatorySimModal] = useState(false);
    const [availableSims, setAvailableSims] = useState([]);
    const [simLabels, setSimLabels] = useState({});
    const [isDiscoveringSims, setIsDiscoveringSims] = useState(false);
    const [assignedSites, setAssignedSites] = useState([]);
    const [activeProjects, setActiveProjects] = useState([]);
    const [recentSites, setRecentSites] = useState([]);
    const [isCustomSite, setIsCustomSite] = useState(false);
    const [checkoutMismatchReason, setCheckoutMismatchReason] = useState('');

    const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
        if (!lat1 || !lon1 || !lat2 || !lon2) return null;
        const R = 6371; // Earth's radius in km
        const dLat = (lat2 - lat1) * (Math.PI / 180);
        const dLon = (lon2 - lon1) * (Math.PI / 180);
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * (Math.PI / 180)) *
            Math.cos(lat2 * (Math.PI / 180)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return parseFloat((R * c).toFixed(2));
    };

    const currentDistanceKm = useMemo(() => {
        if (!isCheckingOut || !attendance?.latitude || !attendance?.longitude || !location?.lat || !location?.lng) {
            return null;
        }
        return calculateDistanceKm(attendance.latitude, attendance.longitude, location.lat, location.lng);
    }, [isCheckingOut, attendance, location]);

    const isLocationMismatch = currentDistanceKm !== null && currentDistanceKm > 1.0;

    useEffect(() => {
        const fetchAssignedSites = async () => {
            try {
                const token = user?.token || JSON.parse(localStorage.getItem('user') || '{}')?.token;
                if (!token) return;
                const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
                const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

                let sites = [];
                let projs = [];
                let recents = [];

                try {
                    const res = await axios.get(`${baseUrl}/site-assignments/my-sites`, authHeaders);
                    sites = res.data?.assignedSites || [];
                    projs = res.data?.activeProjects || [];
                    recents = res.data?.recentSites || [];
                } catch (err) {
                    console.warn('Could not fetch from /my-sites, checking /site-assignments:', err.message);
                }

                // If my-sites returned 0 sites, also fetch directly from /site-assignments (same as MySiteAssignments page)
                if (sites.length === 0) {
                    try {
                        const listRes = await axios.get(`${baseUrl}/site-assignments?limit=50`, authHeaders);
                        sites = listRes.data?.data || [];
                    } catch (listErr) {
                        console.warn('Could not fetch /site-assignments fallback:', listErr.message);
                    }
                }

                console.log('[Overview] Assigned Sites Loaded:', sites.length, 'Recent Sites:', recents.length);
                setAssignedSites(sites);
                setActiveProjects(projs);
                setRecentSites(recents);
            } catch (err) {
                console.error('Could not fetch assigned sites for dropdown:', err);
            }
        };

        fetchAssignedSites();
    }, [user, showCheckInModal]);

    useEffect(() => {
        if (user?.wfhViewEnabled) {
            navigate('/dashboard/wfh');
        }
    }, [user, navigate]);

    const cycleStart = requests?.cycleData?.startDate ? new Date(requests.cycleData.startDate) : null;
    const cycleEnd = requests?.cycleData?.endDate ? new Date(requests.cycleData.endDate) : null;

    const activePermissions = requests?.permissions?.filter((request) => request.status !== 'REJECTED') || [];
    const activeLeaves = requests?.leaves?.filter((request) => request.status !== 'REJECTED') || [];

    const permissionAvailableCount = Math.max(0, REQUEST_LIMIT - activePermissions.length);
    const permissionExceededCount = Math.max(0, activePermissions.length - REQUEST_LIMIT);

    const leaveTakenCount = activeLeaves.reduce(
        (total, leave) => total + getLeaveDaysInCycle(leave, cycleStart, cycleEnd),
        0
    );
    const leaveAvailableCount = Math.max(0, REQUEST_LIMIT - leaveTakenCount);
    const leaveExceededCount = Math.max(0, leaveTakenCount - REQUEST_LIMIT);

    const statsCards = [
        { icon: Calendar, title: 'Cycle Stats', label: 'Days Present', value: requests?.stats?.presentDays || 0, color: 'indigo' },
        { icon: AlertCircle, title: 'Requests', label: 'Pending', value: (requests?.leaves?.filter(l => l.status === 'PENDING').length || 0) + (requests?.permissions?.filter(p => p.status === 'PENDING').length || 0), color: 'rose' },
        {
            icon: Clock,
            title: 'Permissions',
            label: 'Available',
            value: formatRequestCount(permissionAvailableCount),
            secondaryValue: formatRequestCount(permissionExceededCount),
            secondaryLabel: 'Permission Exceed',
            color: 'amber',
            breakdown: [
                { label: 'Allotted', value: formatRequestCount(REQUEST_LIMIT) },
                { label: 'Taken', value: formatRequestCount(activePermissions.length) }
            ]
        },
        {
            icon: Star,
            title: 'Leaves',
            label: 'Available',
            value: formatRequestCount(leaveAvailableCount),
            secondaryValue: formatRequestCount(leaveExceededCount),
            secondaryLabel: 'Leave Exceed',
            color: 'emerald',
            breakdown: [
                { label: 'Allotted', value: formatRequestCount(REQUEST_LIMIT) },
                { label: 'Taken', value: formatRequestCount(leaveTakenCount) }
            ]
        }
    ];

    const quickActions = [
        {
            icon: Calendar,
            label: 'Leave Request',
            sub: 'Casual / Weekoff',
            type: 'leave',
            color: 'rose'
        },
        {
            icon: Clock,
            label: 'Two-hours Permit',
            sub: 'Early / Late',
            type: 'permission',
            color: 'amber'
        },
        { icon: MapPin, label: 'Site Visit', sub: 'Project Reporting', type: 'site-visit', color: 'emerald' },
        { icon: Building2, label: 'Showroom Visit', sub: 'Inter-Branch', type: 'showroom-visit', color: 'indigo' }
    ];

    const getDeviceType = () => {
        const ua = navigator.userAgent;
        if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) return "tablet";
        if (/Mobile|iP(hone|od)|Android|BlackBerry|IEMobile|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/.test(ua)) return "mobile";
        return "desktop";
    };

    useEffect(() => {
        const deviceType = getDeviceType();
        if (deviceType === 'mobile' || isAeAttendanceUser(user)) {
            setIsSiteLogin(true);
        }
    }, [user]);

    const [isMobileView, setIsMobileView] = useState(() => {
        if (typeof window === 'undefined') return false;
        const isSmallScreen = window.innerWidth < 768;
        const isMobDevice = getDeviceType() === 'mobile';
        const isNative = typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform && Capacitor.isNativePlatform();
        return isSmallScreen || isMobDevice || isNative;
    });

    useEffect(() => {
        const handleResize = () => {
            const isSmallScreen = window.innerWidth < 768;
            const isMobDevice = getDeviceType() === 'mobile';
            const isNative = typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform && Capacitor.isNativePlatform();
            setIsMobileView(isSmallScreen || isMobDevice || isNative);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const discoverSims = async () => {
        if (isDiscoveringSims) return;
        setIsDiscoveringSims(true);
        console.log("[Discovery] Starting SIM discovery...");
        try {
            const { Capacitor } = await import('@capacitor/core');
            const CallLogPlugin = Capacitor.Plugins.CallLog;
            if (!CallLogPlugin) return;

            const labels = { ...simLabels };
            const slots = [];

            // 1. Precise Discovery via SubscriptionManager (New method)
            if (CallLogPlugin.getSimInfo) {
                try {
                    const simInfo = await CallLogPlugin.getSimInfo();
                    if (simInfo.sims && simInfo.sims.length > 0) {
                        const sims = simInfo.sims;
                        sims.forEach(sim => {
                            const slot = String(sim.simSlot);
                            const subId = String(sim.simId);
                            
                            let label = sim.simLabel || sim.displayName || `SIM Slot ${slot}`;
                            
                            // DISTINCTION: Append (P) or (S) if labels are identical (e.g. Jio/Jio)
                            const isIdentical = sims.some(s => String(s.simSlot) !== slot && (s.simLabel === sim.simLabel || s.displayName === sim.displayName));
                            if (isIdentical) {
                                label = `${label} (${slot === "1" ? "P" : "S"})`;
                            }
                            
                            labels[slot] = label;
                            slots.push(slot);
                            labels[subId] = label;
                        });
                    }
                } catch (e) {
                    console.log("[Discovery] getSimInfo failed likely due to perms", e);
                }
            }

            // 2. Fallback/Complementary Discovery via Call Logs
            try {
                const result = await CallLogPlugin.getCallLogs();
                if (result.logs && result.logs.length > 0) {
                    result.logs.forEach(log => {
                        const id = String(log.simSlot || log.simId);
                        if (id && log.simLabel && !labels[id]) {
                            labels[id] = log.simLabel;
                        }
                        if (id && !slots.includes(id) && id !== "null") {
                            slots.push(id);
                        }
                    });
                }
            } catch (e) {
                console.log("[Discovery] getCallLogs fallback failed", e);
            }

            if (slots.length > 0) {
                setSimLabels(labels);
                setAvailableSims([...new Set(slots)].sort());
                const { Preferences } = await import('@capacitor/preferences');
                await Preferences.set({ key: 'sim_labels', value: JSON.stringify(labels) });
            } else {
                // If still nothing, default to [1, 2] but keep trying
                setAvailableSims(["1", "2"]);
            }
        } catch (e) {
            console.error("[Discovery] Global failure", e);
        } finally {
            setIsDiscoveringSims(false);
        }
    };

    const checkSimPreference = async () => {
        if (!user?.callAnalyticsViewEnabled) return;
        try {
            const { Capacitor } = await import('@capacitor/core');
            if (!Capacitor.isNativePlatform()) return;
            const { Preferences } = await import('@capacitor/preferences');
            
            // Save API URL and Auth Token for background sync
            const baseUrl = import.meta.env.VITE_API_BASE_URL || 'https://peopledesk.orbixdesigns.com/api';
            await Preferences.set({ key: 'apiUrl', value: baseUrl });
            
            if (user?.token) {
                await Preferences.set({ key: 'authToken', value: user?.token });
            }

            // Trigger background sync scheduling
            const CallLogPlugin = Capacitor.Plugins.CallLog;
            if (CallLogPlugin?.scheduleCallLogSync) {
                await CallLogPlugin.scheduleCallLogSync();
                console.log("[Sync] Background worker scheduled/updated.");
            }

            const { value } = await Preferences.get({ key: 'cre_official_sim' });
            if (!value || value === "0") {
                setShowMandatorySimModal(true);
                discoverSims();
                setTimeout(() => discoverSims(), 3000);
            }
        } catch (e) { console.error("Error checking SIM preference", e); }
    };

    const performFallbackSync = async () => {
        if (user?.callAnalyticsViewEnabled) {
            try {
                const { Capacitor } = await import('@capacitor/core');
                const { Preferences } = await import('@capacitor/preferences');
                if (!Capacitor.isNativePlatform()) return;
                const CallLogPlugin = Capacitor.Plugins.CallLog;
                if (!CallLogPlugin || !Preferences) return;

                const { value: officialSim } = await Preferences.get({ key: 'cre_official_sim' });
                if (!officialSim || officialSim === "0") return;

                const logsResult = await CallLogPlugin.getCallLogs();
                if (!logsResult?.logs || logsResult.logs.length === 0) return;

                const target = String(officialSim).trim().toLowerCase();
                const isAll = target === '0' || target === 'all' || target === 'both';
                const isCarrier = target.match(/[a-z]/i) && !target.startsWith('sim') && !target.startsWith('slot');
                const cleanCarrier = isCarrier ? target.replace(/^(sim|slot)\s*\d*\s*[-:]*\s*/i, '').trim() : '';
                const isVi = isCarrier && (cleanCarrier.includes('vi') || cleanCarrier.includes('vodafone') || cleanCarrier.includes('idea'));

                const filteredLogs = logsResult.logs.filter(log => {
                    if (isAll) return true;
                    const label = String(log.simLabel || '').trim().toLowerCase();

                    if (isCarrier) {
                        let matches = false;
                        if (isVi) {
                            matches = label.includes('vi') || label.includes('vodafone') || label.includes('idea');
                        } else {
                            matches = Boolean(label && (label.includes(cleanCarrier) || cleanCarrier.includes(label)));
                        }
                        if (!matches) return false;

                        if (log.date) {
                            const d = new Date(Number(log.date) + 5.5 * 60 * 60 * 1000);
                            const mins = d.getUTCHours() * 60 + d.getUTCMinutes();
                            if (mins < 570 || mins > 1185) return false;
                        }
                        return true;
                    }

                    const slot = String(log.simSlot || '').trim().toLowerCase();
                    if (slot && slot !== '0' && slot !== 'unknown') {
                        return slot === target;
                    }
                    if (label.includes(`sim ${target}`) || label.includes(`slot ${target}`)) {
                        return true;
                    }
                    return false;
                });

                if (filteredLogs.length === 0) return;

                const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://peopledesk.orbixdesigns.com/api';
                const API_URL = API_BASE + '/worklogs/sync-calls';
                await fetch(API_URL, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${user?.token}`
                    },
                    body: JSON.stringify({ logs: filteredLogs, syncDate: new Date().toISOString(), simFilter: officialSim })
                });
            } catch (e) { console.error("Fallback sync failed", e); }
        }
    };

    useEffect(() => {
        if (user) {
            checkSimPreference();
            performFallbackSync();
        }
    }, [user]);

    const fetchLocation = useCallback(() => {
        if (!navigator.geolocation) {
            setLocation(prev => ({ ...prev, address: 'Geolocation Unsupported', error: true }));
            return;
        }

        const handleSuccess = async (pos) => {
            const { latitude: lat, longitude: lng } = pos.coords;
            try {
                // Reverse geocode using Nominatim (no key required for low volume)
                const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`);
                const data = await res.json();

                // Construct a detailed address similar to the user's image
                const addr = data.address;
                const parts = [
                    addr.road,
                    addr.suburb || addr.neighbourhood,
                    addr.city_district || addr.county,
                    addr.city || addr.town || addr.village,
                    addr.state_district,
                    addr.state,
                    addr.postcode,
                    addr.country
                ].filter(Boolean);

                const formattedAddr = parts.join(', ') || data.display_name || 'Address Found';
                setLocation({ lat, lng, address: formattedAddr, error: false });

                // If logged in user is an AE, immediately sync to AELocationLog
                if (user?.token && (user?.role === 'AE_MANAGER' || user?.designation?.toUpperCase()?.includes('AE') || user?.designation?.toUpperCase()?.includes('AREA EXECUTIVE'))) {
                    axios.post(
                        `${import.meta.env.VITE_API_BASE_URL || '/api'}/location/ping`,
                        { latitude: lat, longitude: lng, address: formattedAddr },
                        { headers: { Authorization: `Bearer ${user.token}` } }
                    ).catch(() => {});
                }
            } catch (err) {
                console.error("Geocoding error:", err);
                setLocation({ lat, lng, address: `${lat.toFixed(4)}, ${lng.toFixed(4)}`, error: false });

                if (user?.token && (user?.role === 'AE_MANAGER' || user?.designation?.toUpperCase()?.includes('AE') || user?.designation?.toUpperCase()?.includes('AREA EXECUTIVE'))) {
                    axios.post(
                        `${import.meta.env.VITE_API_BASE_URL || '/api'}/location/ping`,
                        { latitude: lat, longitude: lng },
                        { headers: { Authorization: `Bearer ${user.token}` } }
                    ).catch(() => {});
                }
            }
        };

        const handleError = (err) => {
            console.error("Location error:", err);
            if (err.code === 3 || err.code === 2) {
                console.log("Retrying geolocation with low accuracy...");
                navigator.geolocation.getCurrentPosition(
                    handleSuccess,
                    (fallbackErr) => {
                        console.error("Location fallback error:", fallbackErr);
                        setLocation(prev => ({ ...prev, address: 'Location Access Denied. Please enable GPS.', error: true }));
                    },
                    { enableHighAccuracy: false, timeout: 15000 }
                );
            } else {
                setLocation(prev => ({ ...prev, address: 'Location Access Denied. Please enable GPS.', error: true }));
            }
        };

        navigator.geolocation.getCurrentPosition(
            handleSuccess,
            handleError,
            { enableHighAccuracy: true, timeout: 10000 }
        );
    }, []);

    // Initial location fetch
    useEffect(() => {
        fetchLocation();
    }, [fetchLocation]);

    // Refs
    const videoRef = useRef(null);
    const logoutTimerRef = useRef(null);

    // Fetch Initial Data
    useEffect(() => {
        dispatch(getAttendanceStatus());
        dispatch(getMyWorkLogs());
        dispatch(getMyRequests());
    }, [dispatch]);

    const isCheckedIn = useMemo(() =>
        attendance?.status === 'PRESENT' && !attendance.checkoutTime,
        [attendance]);

    const isSessionFinished = useMemo(() =>
        attendance?.status === 'PRESENT' && !!attendance.checkoutTime && user?.designation !== 'AE' && user?.designation !== 'AE MANAGER',
        [attendance, user]);

    const currentActiveBreak = useMemo(() => {
        if (activeBreak) return activeBreak;
        if (attendance?.breaks && Array.isArray(attendance.breaks)) {
            return attendance.breaks.find(b => !b.endTime) || null;
        }
        return null;
    }, [activeBreak, attendance]);

    const breakDetails = useMemo(() => {
        return currentActiveBreak ? getBreakDetails(currentActiveBreak.breakType, attendance, currentActiveBreak) : null;
    }, [currentActiveBreak, attendance]);

    const [sessionDuration, setSessionDuration] = useState('00:00:00');
    const [isSeatModalOpen, setIsSeatModalOpen] = useState(false);

    useEffect(() => {
        let interval;
        if (isCheckedIn && attendance?.date) {
            const startTime = new Date(attendance.date).getTime();
            const update = () => {
                const diff = Date.now() - startTime;
                const h = Math.floor(diff / 3600000);
                const m = Math.floor((diff % 3600000) / 60000);
                const s = Math.floor((diff % 60000) / 1000);
                setSessionDuration(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
            };
            update();
            interval = setInterval(update, 1000);
        } else if (attendance?.checkoutTime && attendance?.date) {
            const diff = new Date(attendance.checkoutTime).getTime() - new Date(attendance.date).getTime();
            const h = Math.floor(diff / 3600000);
            const m = Math.floor((diff % 3600000) / 60000);
            const s = Math.floor((diff % 60000) / 1000);
            setSessionDuration(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
        } else {
            setSessionDuration('00:00:00');
        }
        return () => clearInterval(interval);
    }, [isCheckedIn, attendance]);

    // Handle 10 PM Logout Reminders
    const showBrowserNotif = useCallback((title, body) => {
        if (Notification.permission === 'granted') {
            new Notification(title, { body, icon: '/logo.png' });
        }
    }, []);

    useEffect(() => {
        if (isCheckedIn && !logoutAlert) {
            const target = new Date();
            target.setHours(22, 0, 0, 0); // 10:00 PM
            const remaining = target.getTime() - Date.now();

            if (remaining <= 0) {
                setLogoutAlert(true);
                showBrowserNotif('🚨 Please Log Out!', "It's past 10 PM. Don't forget to tap Check Out before leaving.");
            } else {
                logoutTimerRef.current = setTimeout(() => {
                    setLogoutAlert(true);
                    showBrowserNotif('🚨 Please Log Out!', "It's past 10 PM. Don't forget to tap Check Out before leaving.");
                }, remaining);
            }
        }
        return () => { if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current); };
    }, [isCheckedIn, logoutAlert, showBrowserNotif]);

    const checkLatenessAndRedirect = useCallback(
        (checkInTimeRaw, isAuto = false) => {
            // AE roles follow the photo-based attendance flow and bypass this rule.
            if (isAeAttendanceUser(user)) {
                return false;
            }

            // Admin can disable mandatory late permission from settings.
            if (requests?.isLateCheckInEnforced === false) {
                return false;
            }

            const checkInTime = new Date(checkInTimeRaw);
            const totalMinutes =
                checkInTime.getHours() * 60 + checkInTime.getMinutes();
            const todayLocal = checkInTime.toLocaleDateString('en-CA');

            // Approved full-day leave bypasses late permission enforcement.
            const hasApprovedLeave = requests?.leaves?.some((leave) => {
                const leaveStart = new Date(
                    leave.startDate
                ).toLocaleDateString('en-CA');
                const leaveEnd = new Date(
                    leave.endDate
                ).toLocaleDateString('en-CA');

                return (
                    leave.type !== 'HALF_DAY' &&
                    leave.status === 'APPROVED' &&
                    todayLocal >= leaveStart &&
                    todayLocal <= leaveEnd
                );
            });

            if (hasApprovedLeave) {
                return false;
            }

            const hasHalfDay = requests?.leaves?.some((leave) => {
                if (
                    leave.type !== 'HALF_DAY' ||
                    leave.status === 'REJECTED'
                ) {
                    return false;
                }

                const leaveStart = new Date(
                    leave.startDate
                ).toLocaleDateString('en-CA');
                const leaveEnd = new Date(
                    leave.endDate
                ).toLocaleDateString('en-CA');

                return (
                    todayLocal >= leaveStart &&
                    todayLocal <= leaveEnd
                );
            });

            let thresholdMinutes = hasHalfDay ? 840 : 630; // 2:00 PM / 10:30 AM

            const hasPermission = requests?.permissions?.some(
                (permission) => {
                    const permissionDate = new Date(
                        permission.date
                    ).toLocaleDateString('en-CA');

                    return (
                        permissionDate === todayLocal &&
                        permission.status !== 'REJECTED'
                    );
                }
            );

            // A permission already exists for today, so automatic check-in
            // does not need to open another mandatory permission modal.
            if (isAuto && hasPermission) {
                return false;
            }

            // Manual checks retain the existing two-hour grace behaviour.
            if (hasPermission && !isAuto) {
                thresholdMinutes += 120;
            }

            if (totalMinutes <= thresholdMinutes) {
                return false;
            }

            const labelTime = hasPermission
                ? hasHalfDay
                    ? '4:00 PM'
                    : '12:30 PM'
                : hasHalfDay
                  ? '2:00 PM'
                  : '10:30 AM';

            setPermissionInitialData({
                date: todayLocal,
                // Do not prefill the attendance click time. The employee can
                // enter the permission details, and attendance starts only
                // after the permission request is successfully submitted.
                startTime: '',
                endTime: '',
                reason: `Late Check-In (After ${labelTime})`
            });
            setIsAutoPermission(isAuto);
            setActiveModal('permission');

            return true;
        },
        [user, requests]
    );

    const completeAttendanceCheckIn = useCallback(
        async (pendingData) => {
            if (!pendingData?.deviceInfo) {
                toast.error('Unable to start attendance. Check-in information is missing.');
                return false;
            }

            const formData = new FormData();
            formData.append('deviceInfo', pendingData.deviceInfo);

            const result = await dispatch(markAttendance(formData));

            if (result.error) {
                toast.error(
                    result.payload?.message ||
                    result.payload ||
                    'Attendance check-in failed. Please try again.'
                );
                return false;
            }

            await dispatch(getAttendanceStatus());
            navigate('/dashboard/attendance');
            return true;
        },
        [dispatch, navigate]
    );

    const beginAttendanceCheckIn = useCallback(
        async (isSiteLoginAction = false) => {
            const deviceType = getDeviceType();
            const deviceInfo = `${deviceType.toUpperCase()} | ${
                isSiteLoginAction ? 'SITE_LOGIN | ' : ''
            }${navigator.userAgent}`;

            const permissionRequired = checkLatenessAndRedirect(
                new Date(),
                true
            );

            if (permissionRequired) {
                // Save only the data needed to perform attendance later.
                // The actual attendance timestamp will be generated by the
                // backend when markAttendance runs after permission success.
                setPendingLateCheckIn({
                    deviceInfo,
                    isSiteLoginAction
                });
                return false;
            }

            return completeAttendanceCheckIn({
                deviceInfo,
                isSiteLoginAction
            });
        },
        [checkLatenessAndRedirect, completeAttendanceCheckIn]
    );

    // Camera Effect for AE
    useEffect(() => {
        let stream = null;
        if (showCheckInModal && !photo && videoRef.current) {
            setCameraState({ active: false, ready: false, error: null });
            navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'user',
                    width: { ideal: 1080 },
                    height: { ideal: 1920 },
                    aspectRatio: { ideal: 0.5625 } // 9:16 portrait
                }
            })
                .then(s => {
                    stream = s;
                    if (videoRef.current) {
                        videoRef.current.srcObject = s;
                        setCameraState({ active: true, ready: false, error: null });
                        videoRef.current.play().catch(() => {
                            setCameraState({ active: true, ready: false, error: null });
                        });
                    }
                })
                .catch(err => {
                    console.error("Camera error:", err);
                    setCameraState({ active: false, ready: false, error: 'Camera access denied' });
                    toast.error("Could not access camera. Please allow permissions to check in.");
                });

            // Ensure we have fresh location when modal opens
            fetchLocation();
        }
        return () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, [showCheckInModal, photo, fetchLocation]);



    const handleMarkAttendance = (isSiteLoginAction = false) => {
        setConfirmationConfig({
            isOpen: true,
            title: isCheckedIn
                ? 'Confirm Sign-Out'
                : isFactoryStaffUser(user)
                  ? 'Confirm Photo Sign-In'
                  : isSiteLoginAction
                    ? 'Confirm Site Sign-In'
                    : 'Confirm Office Sign-In',
            message: isCheckedIn
                ? 'Are you sure you want to finish your session for today?'
                : isFactoryStaffUser(user)
                  ? 'Are you ready to start your session with photo verification?'
                  : `Are you ready to start your session via ${
                        isSiteLoginAction ? 'Site' : 'Office'
                    }?`,
            type: isCheckedIn ? 'warning' : 'info',
            onConfirm: async () => {
                setConfirmationConfig((previous) => ({
                    ...previous,
                    isOpen: false
                }));
                setIsSiteLogin(isSiteLoginAction);

                if (isCheckedIn) {
                    if (isAeAttendanceUser(user)) {
                        setIsCheckingOut(true);
                        setSiteNameInput(attendance?.siteName || (assignedSites[0]?.siteName || ''));
                        setShowCheckInModal(true);
                        return;
                    }

                    const formData = new FormData();
                    formData.append(
                        'deviceInfo',
                        `${getDeviceType().toUpperCase()} | ${navigator.userAgent}`
                    );

                    const result = await dispatch(
                        checkoutAttendance(formData)
                    );

                    if (!result.error) {
                        await dispatch(getAttendanceStatus());
                        navigate('/dashboard/attendance');
                    }
                    return;
                }

                // AE roles continue through photo verification.
                if (isAeAttendanceUser(user)) {
                    setIsCheckingOut(false);
                    setSiteNameInput('');
                    setShowCheckInModal(true);
                    return;
                }

                // Site attendance first requires the mandatory site-visit form.
                if (isSiteLoginAction) {
                    setIsMandatorySiteVisit(true);
                    setVisitInitialData({
                        date: new Date().toLocaleDateString('en-CA'),
                        startTime: getHHMM(new Date()),
                        isCheckInTrigger: true
                    });
                    setActiveModal('site-visit');
                    return;
                }

                // Office attendance checks lateness BEFORE creating attendance.
                await beginAttendanceCheckIn(false);
            }
        });
    };

    const handleNavigateCycle = (direction) => {
        const currentStart = new Date(requests?.cycleData?.startDate);
        if (isNaN(currentStart.getTime())) return;

        let targetDate = new Date(currentStart);
        if (direction === 'PREV') {
            targetDate.setMonth(targetDate.getMonth() - 1);
        } else {
            targetDate.setMonth(targetDate.getMonth() + 1);
        }

        const year = targetDate.getFullYear();
        const month = targetDate.getMonth();

        const newStart = new Date(year, month, 26);
        const newEnd = new Date(year, month + 1, 25);

        dispatch(getMyRequests({
            startDate: getYYYYMMDD(newStart),
            endDate: getYYYYMMDD(newEnd)
        }));
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 pb-24 lg:pb-8 transition-colors duration-500">
            <div className="max-w-[1600px] mx-auto p-4 lg:p-8 space-y-8">
                {/* Active Break Notification */}
                <AnimatePresence>
                    {currentActiveBreak && breakDetails && (
                        <motion.div
                            initial={{ height: 0, opacity: 0, y: -20 }}
                            animate={{ height: 'auto', opacity: 1, y: 0 }}
                            exit={{ height: 0, opacity: 0, y: -20 }}
                            className={`bg-gradient-to-r ${breakDetails.bannerBorder} p-[2px] rounded-[2rem] shadow-lg ${breakDetails.bannerShadow} overflow-hidden mb-6`}
                        >
                            <div className="bg-white/95 dark:bg-slate-900 backdrop-blur-md px-6 sm:px-8 py-4 rounded-[1.9rem] flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
                                <div className="flex items-center gap-4">
                                    <div className="relative shrink-0">
                                        <div className={`w-14 h-14 bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-lg border-2 ${breakDetails.color === 'blue' ? 'border-blue-400' : breakDetails.color === 'purple' ? 'border-purple-400' : 'border-amber-400'} flex items-center justify-center`}>
                                            {(() => {
                                                const isNative = typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform && Capacitor.isNativePlatform();
                                                const breakSrc = isNative
                                                    ? (currentActiveBreak.breakType === 'LUNCH' 
                                                        ? '/lunch-break.mp4' 
                                                        : currentActiveBreak.breakType === 'TEA' 
                                                            ? '/tea-break.mp4' 
                                                            : currentActiveBreak.breakType === 'CLIENT_MEETING'
                                                                ? '/client-meeting-break.mp4'
                                                                : currentActiveBreak.breakType === 'BH_MEETING'
                                                                    ? '/bh-meeting-break.mp4'
                                                                    : '/break.gif')
                                                    : (currentActiveBreak.breakType === 'LUNCH' 
                                                        ? '/lunch-break.mp4' 
                                                        : currentActiveBreak.breakType === 'TEA' 
                                                            ? '/tea-break.mp4' 
                                                            : currentActiveBreak.breakType === 'CLIENT_MEETING'
                                                                ? '/client-meeting-break.mp4'
                                                                : currentActiveBreak.breakType === 'BH_MEETING'
                                                                    ? '/bh-meeting-break.mp4'
                                                                    : '/break.gif');

                                                if (breakSrc.endsWith('.mp4') || breakSrc.endsWith('.webm')) {
                                                    return (
                                                        <video
                                                            src={breakSrc}
                                                            autoPlay
                                                            loop
                                                            muted
                                                            playsInline
                                                            className="w-full h-full object-contain p-0.5 filter drop-shadow"
                                                        />
                                                    );
                                                }

                                                return (
                                                    <img 
                                                        src={breakSrc} 
                                                        alt="" 
                                                        className="w-full h-full object-contain p-0.5 filter drop-shadow" 
                                                    />
                                                );
                                            })()}
                                        </div>
                                        <span className="absolute -top-1 -right-1 flex h-4 w-4">
                                            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${breakDetails.bannerPing} opacity-75`}></span>
                                            <span className={`relative inline-flex rounded-full h-4 w-4 ${breakDetails.bannerDot}`}></span>
                                        </span>
                                    </div>
                                    <div>
                                        <h4 className={`text-lg font-black ${breakDetails.titleColor} tracking-tight transition-colors flex items-center gap-2`}>
                                            <breakDetails.icon size={20} />
                                            <span>{breakDetails.bannerTitle}</span>
                                        </h4>
                                        <p className="text-sm font-bold text-slate-500 dark:text-slate-300 uppercase tracking-widest flex items-center gap-2 transition-colors">
                                            {breakDetails.bannerSub} since {formatTime(currentActiveBreak.startTime)}
                                        </p>
                                    </div>
                                </div>
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => {
                                        setConfirmationConfig({
                                            isOpen: true,
                                            title: `End ${breakDetails.title}`,
                                            message: `Are you sure you want to end your ${breakDetails.title} and resume work?`,
                                            type: 'info',
                                            onConfirm: () => {
                                                dispatch(resumeAttendance())
                                                    .unwrap()
                                                    .then(() => {
                                                        toast.success('Resumed work session successfully');
                                                        dispatch(getAttendanceStatus());
                                                    })
                                                    .catch((err) => {
                                                        toast.error(typeof err === 'string' ? err : (err?.message || 'Failed to resume work'));
                                                    });
                                                setConfirmationConfig(prev => ({ ...prev, isOpen: false }));
                                            }
                                        });
                                    }}
                                    className={`px-8 py-3 ${
                                        breakDetails.color === 'blue'
                                            ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/25'
                                            : breakDetails.color === 'purple'
                                                ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-purple-500/25'
                                                : 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-500/25'
                                    } rounded-2xl font-black text-sm shadow-lg hover:shadow-xl transition-all flex items-center gap-2 group shrink-0`}
                                >
                                    Resume Work <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                                </motion.button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white dark:bg-slate-900 p-6 lg:p-8 rounded-[2.5rem] shadow-sm border border-slate-100 dark:border-slate-800 transition-colors">
                    <div className="space-y-2">
                        <div className="flex items-center gap-3">
                            <span className="px-4 py-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-xs font-bold rounded-full uppercase tracking-wider">
                                Employee Dashboard
                            </span>
                            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
                        </div>
                        <h1 className="text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
                            Welcome back, <span className="text-indigo-600 dark:text-primary">{user?.name}</span>
                        </h1>
                        <p className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-2">
                            <Calendar size={18} className="text-slate-400 dark:text-slate-500" />
                            {formatDate(new Date())} • {user?.designation}
                        </p>
                    </div>

                    <div className="flex items-center gap-4">
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setIsAttendanceCalendarOpen(true)}
                            className="flex items-center gap-3 px-6 py-4 bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 rounded-2xl hover:border-indigo-200 dark:hover:border-indigo-900 transition-all group"
                        >
                            <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-xl group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/30 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                <TrendingUp size={20} />
                            </div>
                            <div className="text-left">
                                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider leading-none mb-1">View Stats</p>
                                <p className="text-sm font-black text-slate-900 dark:text-white">Attendance</p>
                            </div>
                        </motion.button>
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setActiveModal('worklog')}
                            className="flex items-center gap-3 px-6 py-4 bg-indigo-600 dark:bg-primary text-white rounded-2xl shadow-xl shadow-indigo-200 dark:shadow-primary/20 hover:bg-indigo-700 dark:hover:opacity-90 transition-all"
                        >
                            <Sparkles size={20} />
                            <span className="font-bold">Work Log</span>
                        </motion.button>
                        {/* <NotificationBell /> */}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                    {/* Left Column */}
                    <div className="lg:col-span-7 xl:col-span-8 space-y-6 lg:space-y-8 min-w-0">
                        <div className={`rounded-[2.5rem] xl:rounded-[3rem] p-6 sm:p-8 lg:p-8 xl:p-10 shadow-sm relative overflow-hidden group transition-all duration-500 ${
                            currentActiveBreak && breakDetails
                                ? `${breakDetails.cardBg} ${breakDetails.cardBorder}`
                                : 'bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800'
                        }`}>
                            <div className={`absolute top-0 right-0 w-64 h-64 ${
                                currentActiveBreak && breakDetails ? breakDetails.auraColor : 'bg-indigo-50/50 dark:bg-indigo-900/10'
                            } rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl transition-colors duration-500`} />
                            <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-6 lg:gap-8">
                                <div className="space-y-8">
                                    <div className="space-y-4">
                                        {getDeviceType() === 'desktop' && (
                                            <div className="inline-flex py-1 px-1 bg-slate-100 dark:bg-slate-800 rounded-2xl transition-colors">
                                                <button
                                                    onClick={() => setIsSiteLogin(false)}
                                                    className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${!isSiteLogin ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-primary shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                                                >
                                                    Office
                                                </button>
                                                <button
                                                    onClick={() => setIsSiteLogin(true)}
                                                    className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${isSiteLogin ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                                                >
                                                    Site
                                                </button>
                                            </div>
                                        )}
                                        <div className="space-y-2">
                                            {currentActiveBreak && breakDetails ? (
                                                <div className="flex flex-wrap items-center gap-3">
                                                    <h2 className={`text-3xl font-black ${breakDetails.titleColor} transition-colors flex items-center gap-2.5`}>
                                                        <breakDetails.icon size={28} className="animate-bounce" />
                                                        <span>{breakDetails.heading}</span>
                                                    </h2>
                                                    <span className={`px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider ${breakDetails.badgeClass} flex items-center gap-1.5 animate-pulse`}>
                                                        <span className="w-2 h-2 rounded-full bg-white" />
                                                        {breakDetails.badgeText}
                                                    </span>
                                                </div>
                                            ) : (
                                                <div className="flex flex-wrap items-center gap-3">
                                                    <h2 className="text-3xl font-black text-slate-900 dark:text-white transition-colors">
                                                        {isCheckedIn ? 'Session Active' : (isSessionFinished ? 'Session Completed' : 'Ready to Start?')}
                                                    </h2>
                                                    {isCheckedIn && (
                                                        <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1.5">
                                                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                                            Active Working
                                                        </span>
                                                    )}
                                                </div>
                                            )}

                                            <div className="flex flex-col gap-1">
                                                <p className={`${currentActiveBreak ? 'text-slate-600 dark:text-slate-300 font-semibold' : 'text-slate-500 dark:text-slate-400 font-medium'} text-lg transition-colors`}>
                                                    {currentActiveBreak
                                                        ? `${breakDetails?.subText} • Started at ${formatTime(currentActiveBreak.startTime)}`
                                                        : (isCheckedIn
                                                            ? `Started at ${formatTime(attendance?.date)}`
                                                            : (isSessionFinished
                                                                ? `Completed session at ${formatTime(attendance?.checkoutTime)}`
                                                                : 'Your daily progress begins here. Don\'t forget to sign in!'))}
                                                </p>
                                                {(isCheckedIn || isSessionFinished) && (
                                                    <div className={`flex flex-wrap items-center gap-6 mt-2 pt-4 border-t ${
                                                        currentActiveBreak ? breakDetails?.metaBorder : 'border-slate-100 dark:border-slate-800'
                                                    }`}>
                                                        <div className="flex items-center gap-2">
                                                            <div className="p-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg">
                                                                <Clock size={14} />
                                                            </div>
                                                            <span className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">Duration:</span>
                                                            <span className="text-sm font-bold text-slate-700 dark:text-slate-300 tabular-nums">{sessionDuration}</span>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <div className="p-1.5 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-lg">
                                                                <MapPinned size={14} />
                                                            </div>
                                                            <span className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">Type:</span>
                                                            <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{attendance?.deviceInfo?.includes('SITE_LOGIN') ? 'Site' : 'Office'}</span>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <div className="p-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg">
                                                                <Armchair size={14} />
                                                            </div>
                                                            <span className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">Seat:</span>
                                                            <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                                                                {attendance?.seatId || 'Not Selected'}
                                                            </span>
                                                            <button
                                                                onClick={() => setIsSeatModalOpen(true)}
                                                                className="ml-2 text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 underline flex items-center gap-1"
                                                            >
                                                                Change Seat
                                                            </button>
                                                        </div>
                                                        {currentActiveBreak && breakDetails && (
                                                            <div className="flex items-center gap-2">
                                                                <div className={`p-1.5 ${
                                                                    breakDetails.color === 'blue' 
                                                                        ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300' 
                                                                        : breakDetails.color === 'purple' 
                                                                            ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300' 
                                                                            : 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-300'
                                                                } rounded-lg`}>
                                                                    <breakDetails.icon size={14} />
                                                                </div>
                                                                <span className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">Current Mode:</span>
                                                                <span className={`text-sm font-black ${breakDetails.titleColor}`}>
                                                                    {breakDetails.title}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-row items-center gap-3 sm:gap-4 flex-nowrap overflow-x-auto no-scrollbar py-1">
                                        {!isSessionFinished && (
                                            <motion.button
                                                whileHover={{ scale: 1.03 }}
                                                whileTap={{ scale: 0.97 }}
                                                onClick={() => handleMarkAttendance(isSiteLogin)}
                                                className={`px-6 py-4 sm:px-8 sm:py-4.5 ${isCheckedIn ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/25' : (isSiteLogin ? 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/25' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/25')} text-white rounded-[2rem] font-black text-lg sm:text-xl tracking-tight flex items-center gap-2.5 sm:gap-3 shadow-xl transition-all whitespace-nowrap shrink-0`}
                                            >
                                                {isCheckedIn ? <LogOut size={24} /> : (isSiteLogin ? <MapPinned size={24} /> : <Monitor size={24} />)}
                                                <span>{isCheckedIn ? 'Finish Session' : (isFactoryStaffUser(user) ? 'Photo Sign-In' : (isSiteLogin ? 'Site Sign-In' : 'Office Sign-In'))}</span>
                                            </motion.button>
                                        )}

                                        {isSessionFinished && (
                                            <div className="flex items-center gap-3 px-6 py-4 sm:px-8 sm:py-4.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-[2rem] font-bold text-base sm:text-lg border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap shrink-0">
                                                <CheckCircle2 size={24} className="text-emerald-500" />
                                                <span>Attendance Blocked for Today</span>
                                            </div>
                                        )}

                                        {isCheckedIn && (
                                            <motion.button
                                                whileHover={{ scale: 1.03 }}
                                                whileTap={{ scale: 0.97 }}
                                                onClick={() => {
                                                    if (currentActiveBreak && breakDetails) {
                                                        setConfirmationConfig({
                                                            isOpen: true,
                                                            title: `End ${breakDetails.title}`,
                                                            message: `Are you sure you want to end your ${breakDetails.title} and resume work?`,
                                                            type: 'info',
                                                            onConfirm: () => {
                                                                dispatch(resumeAttendance())
                                                                    .unwrap()
                                                                    .then(() => {
                                                                        toast.success('Resumed work session successfully');
                                                                        dispatch(getAttendanceStatus());
                                                                    })
                                                                    .catch((err) => {
                                                                        toast.error(typeof err === 'string' ? err : (err?.message || 'Failed to resume work'));
                                                                    });
                                                                setConfirmationConfig(prev => ({ ...prev, isOpen: false }));
                                                            }
                                                        });
                                                    } else {
                                                        setActiveModal('break');
                                                    }
                                                }}
                                                className={`px-6 py-4 sm:px-8 sm:py-4.5 ${
                                                    currentActiveBreak && breakDetails
                                                        ? breakDetails.btnClass
                                                        : 'bg-amber-50 hover:bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:hover:bg-amber-900/40 dark:text-amber-300 border-2 border-amber-300/80 dark:border-amber-700/60 shadow-md hover:shadow-lg hover:border-amber-400'
                                                } rounded-[2rem] font-black text-lg sm:text-xl tracking-tight flex items-center gap-2.5 sm:gap-3 transition-all whitespace-nowrap shrink-0`}
                                            >
                                                {currentActiveBreak && breakDetails ? (
                                                    <span className="flex items-center gap-2.5 sm:gap-3">
                                                        <span className="w-3 h-3 rounded-full bg-white animate-ping" />
                                                        <breakDetails.icon size={24} />
                                                        <span>{breakDetails.btnText}</span>
                                                    </span>
                                                ) : (
                                                    <>
                                                        <Coffee size={24} className="text-amber-600 dark:text-amber-400" />
                                                        <span>Take a Break</span>
                                                    </>
                                                )}
                                            </motion.button>
                                        )}
                                    </div>
                                </div>
                                <div className="hidden sm:flex xl:block justify-center xl:justify-end flex-shrink-0">
                                    <SmartDisplayClock attendance={attendance} isCheckedIn={isCheckedIn} activeBreak={currentActiveBreak} />
                                </div>
                            </div>
                        </div>

                        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
                            {statsCards.map((stat, i) => (
                                <div key={i} className={`bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm hover:border-${stat.color}-100 dark:hover:border-${stat.color}-900 transition-all`}>
                                    <div className="flex items-center gap-4 mb-6">
                                        <div className={`p-3 bg-${stat.color}-50 dark:bg-${stat.color}-900/30 text-${stat.color}-600 dark:text-${stat.color}-400 rounded-2xl`}><stat.icon size={24} /></div>
                                        <h4 className={`font-bold text-slate-600 dark:text-slate-400 ${stat.title === 'Leaves' ? 'text-xl' : 'text-lg'}`}>{stat.title}</h4>
                                    </div>
                                    <div className="space-y-4">
                                        <div className="flex items-end gap-3">
                                            <span className={`font-black leading-none text-slate-900 dark:text-white tabular-nums ${stat.title === 'Leaves' ? 'text-5xl' : 'text-4xl'}`}>{stat.value}</span>
                                            <span className="pb-1 text-slate-400 dark:text-slate-500 font-bold uppercase text-xs tracking-[0.18em]">{stat.label}</span>
                                        </div>
                                        {stat.breakdown?.length ? (
                                            <div className="mb-3 flex flex-wrap gap-2">
                                                {stat.breakdown.map((item) => (
                                                    <span
                                                        key={item.label}
                                                        className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-300"
                                                    >
                                                        {item.label} {item.value}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : null}
                                        {stat.secondaryLabel ? (
                                            <div className={`flex items-center justify-between rounded-2xl border border-${stat.color}-100/60 dark:border-${stat.color}-900/40 bg-${stat.color}-50/70 dark:bg-${stat.color}-900/20 px-4 py-2.5`}>
                                                <span className={`text-xs font-black uppercase tracking-[0.18em] text-${stat.color}-700 dark:text-${stat.color}-300`}>
                                                    {stat.secondaryLabel}
                                                </span>
                                                <span className={`text-lg font-black tabular-nums text-${stat.color}-600 dark:text-${stat.color}-300`}>
                                                    {stat.secondaryValue}
                                                </span>
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Right Column */}
                    <div className="lg:col-span-5 xl:col-span-4 space-y-6 lg:space-y-8 min-w-0">
                        <div className="bg-slate-900 dark:bg-slate-900/40 backdrop-blur-md p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden transition-colors border border-white/5">
                            <h3 className="text-xl font-bold mb-8 flex items-center gap-3"><Sparkles className="text-indigo-400 dark:text-primary" size={24} /> Quick Actions</h3>
                            <div className="space-y-4">
                                {quickActions.map((act, i) => (
                                    <button
                                        key={i}
                                        onClick={() => setActiveModal(act.type)}
                                        className="w-full flex items-center justify-between p-5 bg-white/5 hover:bg-white/10 rounded-2xl transition-all border border-white/5 group"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`p-3 bg-${act.color}-500/20 text-${act.color}-400 rounded-xl`}><act.icon size={22} /></div>
                                            <div className="text-left">
                                                <p className="font-black text-sm">{act.label}</p>
                                                <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{act.sub}</p>
                                                {act.meta?.length ? (
                                                    <div className="mt-2 flex flex-wrap gap-2">
                                                        {act.meta.map((item) => (
                                                            <span
                                                                key={item}
                                                                className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-white/70"
                                                            >
                                                                {item}
                                                            </span>
                                                        ))}
                                                    </div>
                                                ) : null}
                                            </div>
                                        </div>
                                        <ChevronRight size={18} className="text-white/20 group-hover:text-white transition-all" />
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-sm transition-colors">
                            <h3 className="text-xl font-bold mb-8 flex items-center gap-3 text-slate-900 dark:text-white"><History className="text-slate-400 dark:text-slate-500" size={24} /> Recent Updates</h3>
                            <div className="space-y-6">
                                {requests?.workLogs?.slice(0, 3).map((log, idx) => (
                                    <div key={idx} className="flex gap-4">
                                        <div className="flex flex-col items-center">
                                            <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 dark:bg-primary" />
                                            {idx !== 2 && <div className="w-0.5 h-full bg-slate-100 dark:bg-slate-800" />}
                                        </div>
                                        <div className="flex-1 pb-6">
                                            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{formatDate(log.date)}</p>
                                            <p className="text-sm font-black text-slate-800 dark:text-slate-200 line-clamp-1">{log.projectName || 'General Work'}</p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{log.tasks}</p>
                                        </div>
                                    </div>
                                )) || <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-4">No recent logs</p>}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modals */}
            <AttendanceCalendarModal
                isOpen={isAttendanceCalendarOpen}
                onClose={() => setIsAttendanceCalendarOpen(false)}
                cycleData={requests?.cycleData}
                attendanceHistory={requests?.attendanceHistory}
                leaves={requests?.leaves}
                permissions={requests?.permissions}
                onNavigate={handleNavigateCycle}
            />

            <AnimatePresence>
                {activeModal === 'leave' && (
                    <Modal isOpen onClose={() => { setActiveModal(null); setLeaveModalTitle('Update Leave'); }} title={leaveModalTitle}>
                        <LeaveRequestForm
                            onTitleChange={setLeaveModalTitle}
                            onSuccess={() => { setActiveModal(null); setLeaveModalTitle('Update Leave'); dispatch(getMyRequests()); }}
                        />
                    </Modal>
                )}
                {activeModal === 'permission' && (
                    <Modal isOpen onClose={() => { if (!isAutoPermission && !isCompletingLateCheckIn) { setActiveModal(null); setPermissionModalTitle('Update Permission'); } }} title={isAutoPermission ? "Mandatory Permission" : permissionModalTitle}>
                        <PermissionRequestForm
                            isMandatory={isAutoPermission}
                            initialData={permissionInitialData}
                            onTitleChange={setPermissionModalTitle}
                            onSuccess={async () => {
                                const shouldCompleteLateCheckIn =
                                    isAutoPermission && !!pendingLateCheckIn;

                                // Refresh permission data immediately after the
                                // permission request has been created.
                                dispatch(getMyRequests());

                                if (shouldCompleteLateCheckIn) {
                                    setIsCompletingLateCheckIn(true);
                                    const completed = await completeAttendanceCheckIn(
                                        pendingLateCheckIn
                                    );
                                    setIsCompletingLateCheckIn(false);

                                    if (completed) {
                                        setPendingLateCheckIn(null);
                                    }
                                }

                                setActiveModal(null);
                                setPermissionModalTitle('Update Permission');
                                setIsAutoPermission(false);
                                setPermissionInitialData(null);
                            }}
                            onCancel={() => {
                                if (!isAutoPermission && !isCompletingLateCheckIn) {
                                    setActiveModal(null);
                                    setPermissionModalTitle('Update Permission');
                                    setPermissionInitialData(null);
                                }
                            }}
                        />
                    </Modal>
                )}
                {activeModal === 'site-visit' && (
                    <Modal isOpen onClose={() => !isMandatorySiteVisit && setActiveModal(null)} title={isMandatorySiteVisit ? "Mandatory Reporting" : "Site Visit"}>
                        <SiteVisitRequestForm
                            isMandatory={isMandatorySiteVisit}
                            initialData={visitInitialData}
                            onSuccess={async () => {
                                const shouldStartAttendance =
                                    visitInitialData?.isCheckInTrigger;

                                setActiveModal(null);
                                setIsMandatorySiteVisit(false);
                                setVisitInitialData(null);
                                dispatch(getMyRequests());

                                if (shouldStartAttendance) {
                                    // Lateness is checked here before attendance
                                    // is created. If late, the permission modal
                                    // opens and attendance remains unstarted.
                                    await beginAttendanceCheckIn(true);
                                }
                            }}
                            onCancel={() => !isMandatorySiteVisit && setActiveModal(null)}
                        />
                    </Modal>
                )}
                {activeModal === 'showroom-visit' && (
                    <Modal isOpen onClose={() => setActiveModal(null)} title="Showroom Visit">
                        <ShowroomVisitRequestForm onSuccess={() => { setActiveModal(null); dispatch(getMyRequests()); }} />
                    </Modal>
                )}
                {activeModal === 'worklog' && (
                    <Modal isOpen onClose={() => !isMandatoryWorkLog && setActiveModal(null)} title={isMandatoryWorkLog ? "Mandatory Work Log" : "Work Log"} maxWidth="max-w-4xl">
                        <WorkLogFormSelector
                            designation={user?.designation}
                            onSuccess={() => {
                                setActiveModal(null);
                                setIsMandatoryWorkLog(false);
                                dispatch(getMyWorkLogs());
                            }}
                        />
                    </Modal>
                )}
                {activeModal === 'break' && (
                    <Modal isOpen onClose={() => setActiveModal(null)} title="Take Break">
                        {isMobileView && (
                            <div className="mx-4 mt-3 mb-1 p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center gap-2.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                                <Lock size={16} className="shrink-0 text-amber-600 dark:text-amber-400" />
                                <span>Tea & Lunch breaks are restricted in mobile view. Please use office desktop.</span>
                            </div>
                        )}
                        <div className="grid grid-cols-2 gap-4 p-4">
                            {(() => {
                                const isNative = typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform && Capacitor.isNativePlatform();
                                const todayTeaBreaks = (attendance?.breaks || []).filter(b => b.breakType === 'TEA');
                                const teaCount = todayTeaBreaks.length;
                                const teaTitle = teaCount === 0 ? 'Tea Break 1 (15m)' : (teaCount === 1 ? 'Tea Break 2 (15m)' : 'Tea Break (15m)');
                                const teaSubtitle = teaCount === 0 ? '15 mins (Morning)' : (teaCount === 1 ? '15 mins (Evening)' : `${teaCount}/2 used today`);
                                return [
                                    { id: 'TEA', icon: Coffee, title: teaTitle, subtitle: teaSubtitle, color: 'amber', image: isNative ? '/tea-break.mp4' : '/tea-break.mp4', fallbackImg: '/tea-break.gif' },
                                    { id: 'LUNCH', icon: Utensils, title: 'Lunch Break (45m)', subtitle: '45 mins', color: 'orange', image: isNative ? '/lunch-break.mp4' : '/lunch-break.mp4', fallbackImg: '/lunch-break.gif' },
                                    { id: 'CLIENT_MEETING', icon: Briefcase, title: 'Client Meeting', color: 'blue', image: isNative ? '/client-meeting-break.mp4' : '/client-meeting-break.mp4', fallbackImg: '/client-meeting-break.gif' },
                                    { id: 'BH_MEETING', icon: MessageSquare, title: 'BH Meeting', color: 'purple', image: isNative ? '/bh-meeting-break.mp4' : '/bh-meeting-break.mp4', fallbackImg: '/bh-meeting-break.gif' }
                                ];
                            })().map((t) => {
                                const isBlue = t.color === 'blue';
                                const isPurple = t.color === 'purple';
                                const isOrange = t.color === 'orange';
                                const isRestrictedOnMobile = isMobileView && (t.id === 'TEA' || t.id === 'LUNCH');

                                return (
                                    <button
                                        key={t.id}
                                        disabled={isRestrictedOnMobile}
                                        onClick={() => {
                                            if (isRestrictedOnMobile) {
                                                toast.error(`${t.title} cannot be updated from mobile view. Please use office desktop.`);
                                                return;
                                            }
                                            setConfirmationConfig({
                                                isOpen: true,
                                                title: `Start ${t.title}`,
                                                message: `Are you sure you want to start a ${t.title} now?`,
                                                type: 'info',
                                                onConfirm: () => {
                                                    dispatch(pauseAttendance({ breakType: t.id }))
                                                        .unwrap()
                                                        .then(() => {
                                                            toast.success(`${t.title} started successfully`);
                                                            dispatch(getAttendanceStatus());
                                                            setActiveModal(null);
                                                        })
                                                        .catch((err) => {
                                                            toast.error(typeof err === 'string' ? err : (err?.message || `Failed to start ${t.title}`));
                                                        });
                                                    setConfirmationConfig(prev => ({ ...prev, isOpen: false }));
                                                }
                                            });
                                        }}
                                        className={`group relative flex flex-col items-center p-3.5 rounded-3xl transition-all duration-300 border overflow-hidden text-center ${
                                            isRestrictedOnMobile
                                                ? 'bg-slate-100/80 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800 opacity-50 cursor-not-allowed filter grayscale-[35%]'
                                                : `bg-slate-50 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 ${
                                                    isBlue
                                                        ? 'hover:border-blue-500 hover:shadow-xl hover:shadow-blue-500/20'
                                                        : isPurple
                                                            ? 'hover:border-purple-500 hover:shadow-xl hover:shadow-purple-500/20'
                                                            : isOrange
                                                                ? 'hover:border-orange-500 hover:shadow-xl hover:shadow-orange-500/20'
                                                                : 'hover:border-amber-500 hover:shadow-xl hover:shadow-amber-500/20'
                                                }`
                                        }`}>
                                        {isRestrictedOnMobile && (
                                            <div className="absolute top-2.5 right-2.5 z-20 px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 text-[9px] font-black tracking-wider uppercase flex items-center gap-1 shadow-sm">
                                                <Lock size={10} /> Desktop Only
                                            </div>
                                        )}
                                        {t.image ? (
                                            <div className="relative w-full h-32 rounded-2xl overflow-hidden bg-slate-950 mb-3 shadow-inner group-hover:scale-[1.03] transition-transform duration-300 flex items-center justify-center">
                                                <video 
                                                    src={t.image} 
                                                    autoPlay 
                                                    loop 
                                                    muted 
                                                    playsInline 
                                                    className="relative z-10 w-full h-full object-contain p-1.5 filter drop-shadow-md" 
                                                />
                                            </div>
                                        ) : (
                                            <div className={`p-5 bg-${t.color}-50 dark:bg-${t.color}-900/30 text-${t.color}-600 dark:text-${t.color}-400 rounded-2xl group-hover:scale-110 transition-transform mb-3`}>
                                                <t.icon size={36} />
                                            </div>
                                        )}
                                        <span className={`font-extrabold text-xs sm:text-sm text-slate-800 dark:text-slate-100 ${
                                            isBlue
                                                ? 'group-hover:text-blue-600 dark:group-hover:text-blue-400'
                                                : isPurple
                                                    ? 'group-hover:text-purple-600 dark:group-hover:text-purple-400'
                                                    : isOrange
                                                        ? 'group-hover:text-orange-600 dark:group-hover:text-orange-400'
                                                        : 'group-hover:text-amber-600 dark:group-hover:text-amber-400'
                                        } transition-colors`}>{t.title}</span>
                                        {t.subtitle && (
                                            <span className="text-[10px] text-slate-400 font-semibold mt-0.5">{t.subtitle}</span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </Modal>
                )}
            </AnimatePresence>

            {/* Mandatory SIM Selection Modal */}
            <AnimatePresence>
                {showMandatorySimModal && (
                    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden"
                        >
                            <div className="p-8 lg:p-10 space-y-8">
                                <div className="space-y-4 text-center">
                                    <div className="inline-flex p-4 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-3xl">
                                        <Smartphone size={40} className="animate-pulse" />
                                    </div>
                                    <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Select Official SIM</h2>
                                    <p className="text-slate-500 dark:text-slate-400 font-medium">
                                        To sync your call logs correctly, please identify which SIM is your **Official Work SIM**.
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    {isDiscoveringSims ? (
                                        <div className="flex flex-col items-center py-8 space-y-4">
                                            <div className="w-10 h-10 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
                                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Identifying SIM Slots...</p>
                                        </div>
                                    ) : (
                                        <>
                                            {(availableSims.length > 0 ? availableSims : ["1", "2"]).map((simId) => (
                                                <motion.button
                                                    key={simId}
                                                    whileHover={{ scale: 1.02 }}
                                                    whileTap={{ scale: 0.98 }}
                                                    onClick={() => {
                                                        setConfirmationConfig({
                                                            isOpen: true,
                                                            title: 'Confirm Official SIM',
                                                            message: `Confirm selection of ${simLabels[simId] || `SIM ${simId}`} as your Official Work SIM?\n\nThis will be used for all background syncing.`,
                                                            type: 'info',
                                                            onConfirm: async () => {
                                                                const { Preferences } = await import('@capacitor/preferences');
                                                                await Preferences.set({ key: 'cre_official_sim', value: String(simId) });
                                                                localStorage.setItem('cre_official_sim', String(simId));
                                                                setShowMandatorySimModal(false);
                                                                toast.success(`${simLabels[simId] || `SIM ${simId}`} set as official.`);
                                                                performFallbackSync();
                                                            }
                                                        });
                                                    }}
                                                    className="w-full flex items-center justify-between p-6 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-800 transition-all group"
                                                >
                                                    <div className="flex items-center gap-4">
                                                        <div className={`p-3 rounded-2xl transition-colors ${simLabels[simId] ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-400'} dark:bg-slate-700/50`}>
                                                            <Smartphone size={24} />
                                                        </div>
                                                        <div className="text-left">
                                                            <p className="font-black text-slate-900 dark:text-white">
                                                                {simLabels[simId] || (isDiscoveringSims ? "Identifying..." : `SIM Slot ${simId}`)}
                                                            </p>
                                                            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                                                                {simLabels[simId] ? `System Slot ${simId}` : "Waiting for Provider Name"}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <ChevronRight size={20} className="text-slate-300 group-hover:translate-x-1 transition-all" />
                                                </motion.button>
                                            ))}

                                            {/* Manual Scan Button */}
                                            <button 
                                                onClick={discoverSims}
                                                disabled={isDiscoveringSims}
                                                className="w-full mt-4 flex items-center justify-center gap-3 py-4 bg-slate-100 dark:bg-slate-800 rounded-2xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all group active:scale-95"
                                            >
                                                <RefreshCw size={16} className={`${isDiscoveringSims ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-700'} text-slate-500`} />
                                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400">
                                                    {isDiscoveringSims ? "Identifying SIMs..." : "Scan for Provider Names"}
                                                </span>
                                            </button>
                                            
                                            {/* Tip for Dual Sims with same labels */}
                                            {availableSims.length > 1 && new Set(availableSims.map(s => simLabels[s])).size === 1 && (
                                                <p className="mt-3 text-[9px] font-bold text-slate-400 text-center uppercase tracking-tighter">
                                                    Same provider for both? Try "Scan" or ensure Phone Permission is ON.
                                                </p>
                                            )}
                                        </>
                                    )}
                                </div>

                                <div className="bg-amber-50 dark:bg-amber-900/10 p-4 rounded-2xl border border-amber-100 dark:border-amber-900/30 flex gap-3">
                                    <Info size={20} className="text-amber-600 dark:text-amber-400 flex-shrink-0" />
                                    <p className="text-[11px] font-bold text-amber-800 dark:text-amber-200 leading-relaxed uppercase tracking-wide">
                                        You can change this anytime in the Call Reports settings.
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* AE Modal */}
            {/* AE Camera Modal - Optimized for Mobile First (Big Experience) */}
            <AnimatePresence>
                {showCheckInModal && (
                    <div className="fixed inset-0 z-[200] flex sm:items-center sm:justify-center">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-950/95 backdrop-blur-2xl" onClick={() => { if (!loading) { setShowCheckInModal(false); setSiteNameInput(''); setPhoto(null); setCheckoutMismatchReason(''); setIsCustomSite(false); } }} />
                        
                        <motion.div 
                            initial={{ scale: 0.9, opacity: 0, y: 100 }} 
                            animate={{ scale: 1, opacity: 1, y: 0 }} 
                            exit={{ scale: 0.9, opacity: 0, y: 100 }} 
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            className="bg-white sm:w-full sm:max-w-xl w-full h-full sm:h-auto sm:rounded-[3rem] overflow-hidden shadow-2xl relative z-10 flex flex-col"
                        >
                            {/* Header Section */}
                            <div className="p-6 sm:p-8 flex items-center justify-between border-b border-slate-100 shrink-0 bg-white/80 backdrop-blur-md">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl shadow-sm animate-pulse-subtle"><Camera size={24} /></div>
                                    <div>
                                        <h3 className="text-xl font-black text-slate-900 tracking-tight">Identity Check</h3>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isCheckingOut ? 'Session End Verification' : 'Session Start Verification'}</p>
                                    </div>
                                </div>
                                <button onClick={() => { setShowCheckInModal(false); setSiteNameInput(''); setPhoto(null); setCheckoutMismatchReason(''); setIsCustomSite(false); }} className="p-3 hover:bg-slate-100 rounded-2xl transition-all hover:rotate-90"><X size={20} className="text-slate-400" /></button>
                            </div>

                            {/* Red Checkout / Logout Radius Policy Banner */}
                            {isCheckingOut && (
                                <div className="px-6 sm:px-8 py-2.5 bg-rose-600 text-white shadow-sm shrink-0 flex items-center gap-2.5">
                                    <AlertTriangle size={16} className="text-white shrink-0 animate-pulse" />
                                    <p className="text-[11px] font-black tracking-wide leading-tight">
                                        ⚠️ Logout Notice: Please check out / log out within 1 km radius of the site location.
                                    </p>
                                </div>
                            )}

                            {/* Site Name Input Field (Required for AEs, skipped for Factory Staff) */}
                            {!isFactoryStaffUser(user) && (
                                <div className="px-6 sm:px-8 py-3.5 bg-indigo-50/70 border-b border-indigo-100/60 shrink-0 space-y-2">
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-indigo-900 flex items-center justify-between">
                                        <span className="flex items-center gap-1.5">
                                            <Building2 size={13} className="text-indigo-600" /> Site Name / Location <span className="text-rose-500">*</span>
                                        </span>
                                    </label>

                                    {/* Manual Typing Input Field with Datalist Auto-Complete */}
                                    <div className="relative">
                                        <input
                                            type="text"
                                            list="assigned-site-options"
                                            value={siteNameInput}
                                            onChange={(e) => setSiteNameInput(e.target.value)}
                                            placeholder="e.g. Prestige Estates - Villa 402 / Site A"
                                            className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200/90 bg-white text-xs font-bold text-slate-900 outline-none focus:ring-2 ring-indigo-500/30 transition-all placeholder:text-slate-400 placeholder:font-medium shadow-sm"
                                        />
                                        <datalist id="assigned-site-options">
                                            {assignedSites.map((site) => (
                                                <option key={site.id || site.siteName} value={site.siteName} />
                                            ))}
                                        </datalist>
                                    </div>
                                </div>
                            )}

                            {/* Location Radius Mismatch Notice & Reason Prompt */}
                            {isCheckingOut && isLocationMismatch && (
                                <div className="px-6 sm:px-8 py-3.5 bg-rose-50 border-b border-rose-300 shrink-0 animate-fade-in">
                                    <div className="flex items-start gap-2.5">
                                        <AlertTriangle size={18} className="text-rose-600 shrink-0 mt-0.5" />
                                        <div className="flex-1">
                                            <p className="text-xs font-black text-rose-900 flex items-center gap-2">
                                                <span>Location Radius Mismatch:</span>
                                                <span className="px-2 py-0.5 bg-rose-600 text-white rounded-md text-[10px] font-extrabold shadow-sm">
                                                    {currentDistanceKm} km from Check-in Site
                                                </span>
                                                <span className="text-[10px] font-black text-rose-600 uppercase bg-rose-100 px-1.5 py-0.5 rounded border border-rose-200">* Reason Required</span>
                                            </p>
                                            <p className="text-[11px] font-bold text-rose-700 mt-1">
                                                You appear to be checking out away from your check-in site ({attendance?.siteName || 'Original Site'}). <span className="font-extrabold text-rose-900">Please enter a reason message to complete sign-out:</span>
                                            </p>
                                            <input
                                                type="text"
                                                required
                                                value={checkoutMismatchReason}
                                                onChange={(e) => setCheckoutMismatchReason(e.target.value)}
                                                placeholder="e.g. Shifted to HO / Left site for client meeting / Finished work (Required)"
                                                className={`mt-2 w-full px-3.5 py-2 rounded-xl border ${!checkoutMismatchReason.trim() ? 'border-rose-400 ring-2 ring-rose-500/20' : 'border-emerald-400 ring-2 ring-emerald-500/20'} bg-white text-xs font-bold text-slate-900 outline-none transition-all placeholder:text-slate-400`}
                                            />
                                            {/* Quick Preset Reason Chips */}
                                            <div className="mt-2 flex flex-wrap gap-1.5">
                                                {[
                                                    "Forgot to logout, moved to next site",
                                                    "Completed work & moved to next site",
                                                    "Left site and returned to office",
                                                    "Client meeting outside site",
                                                    "Emergency site relocation"
                                                ].map((preset) => (
                                                    <button
                                                        key={preset}
                                                        type="button"
                                                        onClick={() => setCheckoutMismatchReason(preset)}
                                                        className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border transition-all ${
                                                            checkoutMismatchReason === preset
                                                                ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                                                                : 'bg-white text-slate-700 border-slate-300 hover:bg-rose-50 hover:border-rose-300'
                                                        }`}
                                                    >
                                                        {preset}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Camera Area - Flexible height */}
                            <div className="flex-1 relative bg-slate-900 sm:m-6 sm:rounded-[2rem] overflow-hidden group shadow-inner">
                                {!photo ? (
                                    <>
                                        {/* Blurred Background for immersive feel */}
                                        <video ref={(el) => { if(el) el.srcObject = videoRef.current?.srcObject; }} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-x-[-1]" />
                                        
                                        <video
                                            ref={videoRef}
                                            autoPlay
                                            playsInline
                                            muted
                                            className="w-full h-full object-contain scale-x-[-1] relative z-10"
                                            onLoadedMetadata={(event) => {
                                                event.currentTarget.play().catch(() => {});
                                                if (event.currentTarget.videoWidth && event.currentTarget.videoHeight) {
                                                    setCameraState({ active: true, ready: true, error: null });
                                                }
                                            }}
                                            onCanPlay={(event) => {
                                                if (event.currentTarget.videoWidth && event.currentTarget.videoHeight) {
                                                    setCameraState({ active: true, ready: true, error: null });
                                                }
                                            }}
                                        />
                                        
                                        {/* Focus Ring Animation */}
                                        <motion.div 
                                            initial={{ scale: 1.5, opacity: 0 }}
                                            animate={{ scale: 1, opacity: [0, 1, 0] }}
                                            transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 2 }}
                                            className="absolute inset-0 m-auto w-32 h-32 border-2 border-indigo-400/50 rounded-full pointer-events-none flex items-center justify-center z-20"
                                        >
                                            <div className="w-2 h-2 bg-indigo-400/50 rounded-full" />
                                        </motion.div>

                                        {/* Camera Grid Overlay */}
                                        <div className="absolute inset-0 pointer-events-none opacity-10 z-20">
                                            <div className="absolute top-1/3 w-full h-px bg-white" />
                                            <div className="absolute top-2/3 w-full h-px bg-white" />
                                            <div className="absolute left-1/3 h-full w-px bg-white" />
                                            <div className="absolute left-2/3 h-full w-px bg-white" />
                                        </div>
                                    </>
                                ) : (
                                    <div className="relative w-full h-full">
                                        {/* Blurred Background for immersive feel */}
                                        <img src={photo} alt="" className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40" />
                                        
                                        <img src={photo} alt="Verification" className="w-full h-full object-contain relative z-10" />
                                        <motion.button 
                                            initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }}
                                            onClick={() => {
                                                setCameraState({ active: false, ready: false, error: null });
                                                setPhoto(null);
                                            }}
                                            className="absolute top-6 right-6 p-4 bg-white/95 text-rose-500 rounded-2xl shadow-2xl border border-white hover:bg-rose-50 transition-all z-30"
                                        >
                                            <Trash2 size={24} />
                                        </motion.button>
                                    </div>
                                )}
                                
                                {/* Shutter Flash Effect */}
                                <AnimatePresence>
                                    {photo && (
                                        <motion.div 
                                            initial={{ opacity: 1 }} 
                                            animate={{ opacity: 0 }} 
                                            exit={{ opacity: 0 }}
                                            transition={{ duration: 0.3 }}
                                            className="absolute inset-0 bg-white z-[50] pointer-events-none"
                                        />
                                    )}
                                </AnimatePresence>

                                {/* Location Overlay (Subtle banner style) */}
                                <div className="absolute top-4 left-4 right-4 pointer-events-none z-10">
                                    <motion.div 
                                        initial={{ y: -20, opacity: 0 }} 
                                        animate={{ y: 0, opacity: 1 }}
                                        className="bg-black/40 backdrop-blur-xl px-5 py-3 rounded-2xl border border-white/10 flex items-center gap-3 shadow-2xl"
                                    >
                                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)] animate-pulse" />
                                        <div className="flex-1">
                                            <p className="text-[10px] font-black text-white/60 uppercase tracking-widest leading-none mb-1">Live Location Verified</p>
                                            <p className="text-xs font-bold text-white truncate drop-shadow-sm">
                                                {siteNameInput.trim() ? `[${siteNameInput.trim()}] ` : ''}{location.address || 'Locating site...'}
                                            </p>
                                        </div>
                                    </motion.div>
                                </div>

                                {/* Shutter Button - Floating Overlay */}
                                {!photo && (
                                    <div className="absolute inset-x-0 bottom-10 flex justify-center items-center gap-8 pointer-events-none z-20">
                                        <motion.button
                                            whileTap={{ scale: 0.85 }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (!isFactoryStaffUser(user) && !siteNameInput.trim()) {
                                                    toast.error("Please enter the Site Name before taking a photo.");
                                                    return;
                                                }
                                                if (location.error || !location.lat) {
                                                    toast.error("Please enable GPS and wait for location before taking a photo.");
                                                    fetchLocation();
                                                    return;
                                                }
                                                if (!cameraState.active) {
                                                    toast.error("Please allow camera access and wait for the preview to load.");
                                                    return;
                                                }
                                                const v = videoRef.current;
                                                if (!cameraState.ready || !v || v.readyState < 2 || !v.videoWidth || !v.videoHeight) {
                                                    toast.error("Camera preview is still loading. Please try again in a moment.");
                                                    return;
                                                }
                                                const c = document.createElement('canvas');
                                                c.width = v.videoWidth; c.height = v.videoHeight;
                                                const ctx = c.getContext('2d');
                                                ctx.translate(c.width, 0); ctx.scale(-1, 1);
                                                ctx.drawImage(v, 0, 0);
                                                ctx.setTransform(1, 0, 0, 1, 0, 0);
                                                
                                                // Metadata Overlay (High definition)
                                                const overlayHeight = Math.max(140, c.height * 0.12);
                                                ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
                                                ctx.fillRect(0, c.height - overlayHeight, c.width, overlayHeight);
                                                ctx.fillStyle = 'white';
                                                
                                                const fontSizeLarge = Math.round(c.width * 0.04);
                                                const fontSizeSmall = Math.round(c.width * 0.025);
                                                
                                                ctx.font = `bold ${fontSizeLarge}px Inter, sans-serif`;
                                                const now = new Date();
                                                const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                                                const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                                                const headerText = siteNameInput.trim() ? `SITE: ${siteNameInput.trim()} | ${dateStr} | ${timeStr}` : `${dateStr} | ${timeStr}`;
                                                ctx.fillText(headerText, 40, c.height - (overlayHeight * 0.65));
                                                
                                                ctx.font = `500 ${fontSizeSmall}px Inter, sans-serif`;
                                                ctx.fillText(`📍 ${location.address || 'Location Unavailable'}`, 40, c.height - (overlayHeight * 0.3));
                                                
                                                setPhoto(c.toDataURL('image/jpeg', 0.9));
                                            }}
                                            className={`pointer-events-auto h-24 w-24 rounded-full border-[6px] border-white flex items-center justify-center p-1.5 shadow-2xl transition-all ${(!cameraState.ready || location.error || !location.lat) ? 'opacity-50 scale-90 grayscale' : 'hover:scale-110 active:scale-95 bg-white/20'}`}
                                        >
                                            <div className="w-full h-full rounded-full bg-white shadow-[inset_0_2px_10px_rgba(0,0,0,0.1)] flex items-center justify-center">
                                                <div className="w-16 h-16 rounded-full border-2 border-slate-100" />
                                            </div>
                                        </motion.button>
                                    </div>
                                )}
                            </div>

                            {/* Footer Action Area */}
                            <div className="p-8 sm:p-10 shrink-0 bg-white shadow-[0_-20px_40px_-15px_rgba(0,0,0,0.05)] border-t border-slate-50 relative z-30">
                                {!photo ? (
                                    <div className="flex flex-col gap-5">
                                        <div className="flex items-start gap-4 text-slate-500 font-bold text-xs p-5 bg-indigo-50/50 rounded-3xl border border-indigo-100/50">
                                            <Sparkles size={20} className="text-indigo-400 shrink-0" />
                                            <p className="leading-relaxed">Sleek Photo Capture: Ensure your face is centered and the site background is clearly visible for automatic verification.</p>
                                        </div>
                                        <motion.button 
                                            whileHover={{ y: -2 }}
                                            onClick={() => { setShowCheckInModal(false); setSiteNameInput(''); setPhoto(null); setCheckoutMismatchReason(''); setIsCustomSite(false); }}
                                            className="w-full py-4 text-slate-400 font-black text-[10px] uppercase tracking-[0.2em] hover:text-rose-500 transition-colors"
                                        >
                                            Cancel & Go Back
                                        </motion.button>
                                    </div>
                                ) : (
                                    <div className="flex gap-4">
                                        <motion.button 
                                            whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }}
                                            onClick={() => {
                                                if (!isFactoryStaffUser(user) && !siteNameInput.trim()) {
                                                    toast.error("Please enter the Site Name before confirming.");
                                                    return;
                                                }
                                                if (isCheckingOut && isLocationMismatch && !checkoutMismatchReason.trim()) {
                                                    toast.error(`Location Mismatch (${currentDistanceKm} km): You must enter a reason message before checking out.`);
                                                    return;
                                                }
                                                const formData = new FormData();
                                                const blob = dataURLtoBlob(photo);
                                                if (!blob) { toast.error("Processing failed"); return; }
                                                formData.append('photo', blob, 'photo.jpg');
                                                if (siteNameInput.trim()) {
                                                    formData.append('siteName', siteNameInput.trim());
                                                }
                                                formData.append('deviceInfo', `${getDeviceType().toUpperCase()} | ${isSiteLogin ? 'SITE | ' : ''}${navigator.userAgent}`);
                                                if (location?.lat) formData.append('latitude', location.lat);
                                                if (location?.lng) formData.append('longitude', location.lng);
                                                if (location?.address) formData.append('locationAddress', location.address);
                                                if (isCheckingOut && checkoutMismatchReason.trim()) {
                                                    formData.append('checkoutMismatchReason', checkoutMismatchReason.trim());
                                                }
                                                const action = isCheckingOut ? checkoutAttendance(formData) : markAttendance(formData);
                                                dispatch(action).then((res) => {
                                                    if (!res.error) {
                                                        dispatch(getAttendanceStatus());
                                                        setPhoto(null);
                                                        setSiteNameInput('');
                                                        setCheckoutMismatchReason('');
                                                        setIsCustomSite(false);
                                                        setShowCheckInModal(false);
                                                    } else {
                                                        toast.error(res.payload || "Attendance could not be submitted.");
                                                    }
                                                });
                                            }} 
                                            className="flex-1 py-6 bg-slate-900 border-b-4 border-slate-700 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl hover:bg-black transition-all flex items-center justify-center gap-3 group"
                                        >
                                            <CheckCircle2 size={20} className="text-emerald-400 group-hover:scale-125 transition-transform" /> Confirm Identity
                                        </motion.button>
                                        <motion.button 
                                            whileHover={{ scale: 1.05 }}
                                            onClick={() => {
                                                setCameraState({ active: false, ready: false, error: null });
                                                setPhoto(null);
                                            }}
                                            className="px-10 py-6 bg-slate-100 text-slate-500 rounded-[2rem] font-bold hover:bg-slate-200 transition-colors flex items-center gap-2"
                                        >
                                            <History size={18} /> Retake
                                        </motion.button>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <SeatSelectionModal
                isOpen={isSeatModalOpen}
                onClose={() => setIsSeatModalOpen(false)}
                currentSeatId={attendance?.seatId}
                isCheckInMode={!isCheckedIn}
                onSeatConfirmed={() => {
                    dispatch(getAttendanceStatus());
                }}
            />

            <ConfirmationModal
                isOpen={confirmationConfig.isOpen}
                onClose={() => setConfirmationConfig({ ...confirmationConfig, isOpen: false })}
                onConfirm={confirmationConfig.onConfirm}
                title={confirmationConfig.title}
                message={confirmationConfig.message}
                type={confirmationConfig.type}
            />
        </div>
    );
};

export default Overview;
