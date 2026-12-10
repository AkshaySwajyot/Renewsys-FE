import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Monitor, Smartphone, AlertCircle, LogOut, X, Clock, ShieldAlert } from 'lucide-react';
import { formatSessionTime } from '../utils/deviceUtils';

const ActiveSessionModal = ({
  isOpen,
  sessionInfo,
  onConfirmForceLogin,
  onCancel,
  loading = false,
}) => {
  if (!isOpen || !sessionInfo) return null;

  const isMobile = /Android|iPhone|iPad/i.test(sessionInfo.activeSessionDevice || '');
  const deviceLabel = sessionInfo.activeSessionDevice || 'Another Web Browser';
  const timeFormatted = formatSessionTime(sessionInfo.lastActiveAt);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
        {/* Animated Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden"
          role="dialog"
          aria-modal="true"
        >
          {/* Header Accent Bar */}
          <div className="h-2 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500" />

          {/* Close button */}
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            title="Cancel"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="p-6">
            {/* Warning Icon Badge */}
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shadow-inner">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900 leading-tight">
                  Active Session Detected
                </h3>
                <p className="text-xs text-slate-500">
                  Account: <span className="font-semibold text-slate-700">@{sessionInfo.username || 'User'}</span>
                </p>
              </div>
            </div>

            {/* Description */}
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              You are already logged into this account in another tab, browser, or device. To maintain manufacturing security, only <strong>one active session</strong> is permitted at a time.
            </p>

            {/* Active Device Info Box (Hotstar style) */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 mb-5">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 shadow-sm">
                  {isMobile ? (
                    <Smartphone className="w-5 h-5 text-indigo-600" />
                  ) : (
                    <Monitor className="w-5 h-5 text-indigo-600" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-800 truncate">
                      {deviceLabel}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-100 text-emerald-800">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Active
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{timeFormatted}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Warning Note */}
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200/60 text-amber-800 text-xs mb-6">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <span>
                Continuing will <strong>automatically sign out</strong> the other active tab or device immediately.
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col-reverse sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="w-full sm:w-1/3 py-2.5 px-4 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={onConfirmForceLogin}
                disabled={loading}
                className="w-full sm:w-2/3 py-2.5 px-4 text-sm font-semibold text-white bg-gradient-to-r from-orange-600 to-rose-600 hover:from-orange-700 hover:to-rose-700 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Switching Session...
                  </span>
                ) : (
                  <>
                    <LogOut className="w-4 h-4" />
                    <span>Logout Other & Login Here</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ActiveSessionModal;
