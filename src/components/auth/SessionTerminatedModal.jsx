import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldX, LogIn, AlertTriangle } from 'lucide-react';

const SessionTerminatedModal = ({
  isOpen,
  message,
  onAcknowledge,
}) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-red-100 overflow-hidden"
          role="dialog"
          aria-modal="true"
        >
          {/* Top accent line */}
          <div className="h-2 bg-gradient-to-r from-red-500 via-rose-500 to-amber-500" />

          <div className="p-6 text-center">
            {/* Warning Icon Badge */}
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center shadow-inner">
              <ShieldX className="w-8 h-8" />
            </div>

            <h3 className="text-xl font-bold text-slate-900 mb-2">
              Session Terminated
            </h3>

            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              {message || 'You have been logged out because your account was logged into from another device or browser.'}
            </p>

            <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-3.5 mb-6 text-left flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800 leading-normal">
                Only one active session is allowed at any time. If this wasn't you, please notify your administrator and update your password immediately.
              </p>
            </div>

            <button
              type="button"
              onClick={onAcknowledge}
              className="w-full py-3 px-5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In Again</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default SessionTerminatedModal;
