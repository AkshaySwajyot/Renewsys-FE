import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  ScanFace,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  Trash2,
  Laptop,
  Check,
  Lock,
  XCircle,
  Camera,
  Sparkles,
  UserCheck,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  getBiometricCapabilities,
  getSavedLaptopFace,
  disableLaptopFace,
  registerLaptopBiometrics,
  authenticateWithLaptopBiometrics,
  roleKey,
} from '../services/webBiometricAuth';
import { getRoleDisplayName } from '../utils/roleUtils';
import { authAPI } from '../services/api';
import { getFaceLoginStatus, removeFaceDescriptor } from '../services/faceRecognitionService';
import FaceScannerModal from '../auth/FaceScannerModal';

export default function FaceSecuritySettingsCard({ user }) {
  const [capabilities, setCapabilities] = useState(null);
  const [enrolledFace, setEnrolledFace] = useState(null);
  const [aiFaceStatus, setAiFaceStatus] = useState({ hasFaceDescriptor: false, loading: true });
  const [scannerModalMode, setScannerModalMode] = useState(null); // 'enroll' | 'test' | null
  const [loading, setLoading] = useState(true);
  const [showWindowsHello, setShowWindowsHello] = useState(false);

  // Password confirmation modal state (for Windows Hello)
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [verifyingPassword, setVerifyingPassword] = useState(false);

  // Success alert / toast
  const [notification, setNotification] = useState(null);

  const rawRole =
    user?.field ||
    (typeof user?.role === 'object' ? user?.role?.name : user?.role) ||
    '';
  const roleValue = roleKey(rawRole);
  const roleDisplay = getRoleDisplayName(rawRole || roleValue);

  useEffect(() => {
    async function loadStatus() {
      setLoading(true);
      try {
        const caps = await getBiometricCapabilities();
        setCapabilities(caps);

        const saved = getSavedLaptopFace(roleValue);
        setEnrolledFace(saved);

        if (user?.id) {
          try {
            const aiStatus = await getFaceLoginStatus(user.id);
            setAiFaceStatus({
              hasFaceDescriptor: !!aiStatus.hasFaceDescriptor,
              loading: false,
            });
          } catch (e) {
            console.warn('Could not load AI face status:', e);
            setAiFaceStatus({ hasFaceDescriptor: false, loading: false });
          }
        }
      } catch (err) {
        console.error('Error loading biometric status:', err);
      } finally {
        setLoading(false);
      }
    }

    if (roleValue || user?.id) {
      loadStatus();
    }
  }, [roleValue, user?.id]);

  function showNotification(type, message) {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  }

  // AI Face Handlers
  const handleEnrollSuccess = () => {
    setAiFaceStatus({ hasFaceDescriptor: true, loading: false });
    showNotification('success', 'Face enrolled successfully! You can now log into your shift using AI Face Login.');
  };

  const handleTestSuccess = () => {
    showNotification('success', 'AI Face Recognition verified! Your facial features match the registered profile.');
  };

  const handleRemoveAiFace = async () => {
    if (!window.confirm('Are you sure you want to remove your registered face? You will need your password to log in.')) {
      return;
    }
    try {
      await removeFaceDescriptor(user.id);
      setAiFaceStatus({ hasFaceDescriptor: false, loading: false });
      showNotification('info', 'AI face scan registration removed successfully.');
    } catch (err) {
      showNotification('error', 'Failed to remove face scan: ' + (err.message || 'Error'));
    }
  };

  // Windows Hello Handlers
  async function handleVerifyPassword(e) {
    e?.preventDefault();
    if (!passwordInput.trim()) {
      setPasswordError('Please enter your account password.');
      return;
    }

    setVerifyingPassword(true);
    setPasswordError('');

    try {
      await authAPI.login(user.username, passwordInput);
      const registered = await registerLaptopBiometrics({
        user,
        roleValue,
        password: passwordInput,
      });

      setEnrolledFace(registered);
      setPasswordModalOpen(false);
      setPasswordInput('');
      showNotification(
        'success',
        `Laptop Hardware Biometrics successfully enabled for ${roleDisplay}! You can now use your laptop's biometric sensor to unlock.`
      );
    } catch (err) {
      console.error('Biometric enrollment error:', err);
      setPasswordError(
        err.response?.status === 401
          ? 'Incorrect password. Please enter your valid current password.'
          : err.message || 'Laptop biometric registration failed. Please try again.'
      );
    } finally {
      setVerifyingPassword(false);
    }
  }

  async function handleTestBiometrics() {
    try {
      const testResult = await authenticateWithLaptopBiometrics(roleValue);
      if (testResult.success) {
        showNotification('success', '✓ Laptop biometric hardware verified successfully!');
      } else if (testResult.error) {
        showNotification('error', testResult.error);
      }
    } catch (err) {
      showNotification('error', err?.message || 'Biometric hardware test failed.');
    }
  }

  async function handleDisable() {
    if (
      !window.confirm(
        `Are you sure you want to disable Biometric Login for ${roleDisplay} on this laptop? You will need your password to log in next time.`
      )
    ) {
      return;
    }

    try {
      await disableLaptopFace(roleValue, user.id);
      setEnrolledFace(null);
      showNotification('info', 'Biometric Login has been disabled for this role on this laptop.');
    } catch (err) {
      showNotification('error', 'Failed to disable biometric login: ' + err.message);
    }
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center gap-3 animate-in fade-in slide-in-from-top-2 shadow-sm ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : notification.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span className="flex-1">{notification.message}</span>
        </div>
      )}

      {/* Card 1: Multi-Shift AI Facial Biometrics (Recommended for Shared Laptops) */}
      <div className="bg-white border-2 border-purple-200/80 rounded-2xl shadow-sm overflow-hidden transition-all duration-200 hover:shadow-md">
        {/* Card Header */}
        <div className="p-6 border-b border-purple-100 bg-gradient-to-r from-purple-50 via-pink-50/40 to-indigo-50/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-500 text-white flex items-center justify-center shadow-md shadow-purple-500/25">
              <ScanFace className="w-6 h-6 stroke-[2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-gray-900">Multi-Shift AI Facial Biometrics</h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-100 text-purple-800 border border-purple-300">
                  <Sparkles className="w-3 h-3 text-purple-600" />
                  3 Shifts • 1 Laptop
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                AI face recognition supporting multiple shift operators on the same laptop with zero cloud costs
              </p>
            </div>
          </div>

          {/* Status Pill */}
          <div>
            {aiFaceStatus.hasFaceDescriptor ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-300 shadow-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Enrolled & Ready for Shift Login
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-300 shadow-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Not Registered Yet
              </span>
            )}
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/70 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-purple-100 text-purple-700 shrink-0">
                <ScanFace className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium">Shared Machine Support</p>
                <p className="text-xs font-bold text-gray-900 mt-0.5">
                  Shift 1, 2 & 3 on 1 Windows profile
                </p>
                <p className="text-[11px] text-gray-500 mt-1">
                  Each operator registers their own face under their user account.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/70 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-pink-100 text-pink-700 shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium">Anti-Impostor Security</p>
                <p className="text-xs font-bold text-gray-900 mt-0.5">
                  Euclidean distance &lt; 0.48
                </p>
                <p className="text-[11px] text-gray-500 mt-1">
                  Rejects friends, photos, or coworkers trying to log in as someone else.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/70 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700 shrink-0">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium">Zero Cloud Costs</p>
                <p className="text-xs font-bold text-gray-900 mt-0.5">
                  100% In-Browser AI Engine
                </p>
                <p className="text-[11px] text-gray-500 mt-1">
                  Runs locally on your laptop in ~350ms with zero third-party API fees.
                </p>
              </div>
            </div>
          </div>

          {/* Action Callout */}
          {aiFaceStatus.hasFaceDescriptor ? (
            <div className="p-5 rounded-2xl border border-emerald-100 bg-emerald-50/50 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" />
                    AI Face Recognition Active for @{user?.username} ({roleDisplay})
                  </h4>
                  <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                    Your unique 128-dimensional neural facial embedding is saved securely. On the login screen, select{' '}
                    <strong>{roleDisplay}</strong> and click <strong>"Face Unlock"</strong> to sign in instantly with the camera.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setScannerModalMode('test')}
                  className="px-4 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-50 text-xs font-bold transition-all shadow-xs flex items-center gap-2"
                >
                  <ScanFace className="w-4 h-4 text-emerald-600" />
                  Test AI Face Recognition
                </button>

                <button
                  type="button"
                  onClick={() => setScannerModalMode('enroll')}
                  className="px-4 py-2 rounded-xl bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 text-xs font-bold transition-all shadow-xs flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4 text-indigo-600" />
                  Re-Scan / Update Face
                </button>

                <button
                  type="button"
                  onClick={handleRemoveAiFace}
                  className="px-4 py-2 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold transition-all shadow-xs flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4 text-rose-500" />
                  Remove Face Registration
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl border border-purple-200 bg-gradient-to-br from-purple-50/50 to-pink-50/30 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-xl">
                <h4 className="text-sm font-bold text-gray-900">
                  Register Your Face for Shift Login ({roleDisplay})
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Look into your laptop's camera for 2 seconds to register your facial features. Once enrolled, you will be able to unlock your shift directly with your face without typing passwords.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setScannerModalMode('enroll')}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-xs font-bold shadow-md shadow-purple-600/20 transition-all transform hover:-translate-y-0.5 flex items-center gap-2.5 shrink-0"
              >
                <Camera className="w-4 h-4" />
                Scan & Enroll My Face
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Card 2: Windows Hello Hardware Biometrics (Collapsible Secondary Option) */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden transition-all duration-200">
        <button
          type="button"
          onClick={() => setShowWindowsHello(!showWindowsHello)}
          className="w-full p-5 flex items-center justify-between bg-gray-50/60 hover:bg-gray-100/60 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/50">
              <Laptop className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-gray-900">
                  Laptop Hardware Biometrics (Windows Hello)
                </h3>
                <span className="text-[10px] font-semibold text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full">
                  Single User Only
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Native hardware sensor integration (Bound to 1 Windows OS profile)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {enrolledFace ? (
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                Active
              </span>
            ) : (
              <span className="text-[11px] font-bold text-gray-500 bg-gray-100 border border-gray-200 px-2.5 py-1 rounded-full">
                Optional
              </span>
            )}
            {showWindowsHello ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </div>
        </button>

        {showWindowsHello && (
          <div className="p-6 border-t border-gray-100 space-y-4">
            <p className="text-xs text-gray-600 leading-relaxed">
              Windows Hello binds to the physical hardware TPM of this laptop. Note: If 3 shift operators share the same laptop, Windows Hello can only register 1 face per Windows OS account. For 3 shifts, use the <strong>Multi-Shift AI Facial Biometrics</strong> card above.
            </p>

            {enrolledFace ? (
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 flex items-center justify-between gap-3">
                <div className="text-xs text-emerald-900">
                  <p className="font-bold">Windows Hello is enabled for {roleDisplay}</p>
                  <p className="text-[11px] text-emerald-700 mt-0.5">
                    Enrolled at: {new Date(enrolledFace.registeredAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTestBiometrics}
                    className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold hover:bg-emerald-50"
                  >
                    Test Hardware
                  </button>
                  <button
                    type="button"
                    onClick={handleDisable}
                    className="px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-700 text-xs font-semibold hover:bg-rose-50"
                  >
                    Disable
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPasswordError('');
                  setPasswordInput('');
                  setPasswordModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm flex items-center gap-2"
              >
                <Laptop className="w-4 h-4" />
                Enable Windows Hello for {roleDisplay}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Password Confirmation Modal for Windows Hello */}
      {passwordModalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden text-gray-900">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Confirm Account Password</h3>
                  <p className="text-xs text-gray-500">Security check for {user?.username}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleVerifyPassword} className="p-5 space-y-4">
              <p className="text-xs text-gray-600 leading-relaxed">
                Please enter your account password to verify your identity before registering your
                laptop's hardware biometrics for role <strong>{roleDisplay}</strong>.
              </p>

              {passwordError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Account Password
                </label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    setPasswordError('');
                  }}
                  placeholder="Enter current password"
                  autoFocus
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  disabled={verifyingPassword}
                  className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 text-xs font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={verifyingPassword}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm flex items-center gap-2"
                >
                  {verifyingPassword ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Registering with Laptop Biometrics...
                    </>
                  ) : (
                    <>
                      <ScanFace className="w-4 h-4" />
                      Verify & Activate Biometrics
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Interactive AI Face Scanner Modal */}
      <FaceScannerModal
        isOpen={!!scannerModalMode}
        mode={scannerModalMode || 'enroll'}
        user={user}
        targetRole={roleValue}
        targetUsername={user?.username}
        onEnrollSuccess={handleEnrollSuccess}
        onTestSuccess={handleTestSuccess}
        onClose={() => setScannerModalMode(null)}
      />
    </div>
  );
}
