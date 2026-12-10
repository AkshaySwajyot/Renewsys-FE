import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, X, CheckCircle2, AlertTriangle, ShieldCheck, ShieldAlert, RefreshCw, UserCheck, Zap } from 'lucide-react';
import {
  loadFaceModels,
  extractFaceDescriptorFromVideo,
  computeFaceDistance,
  fetchFaceProfile,
  fetchAllEnrolledFaceProfiles,
  enrollFaceDescriptor,
  loginWithFace,
} from '../services/faceRecognitionService';
import { getDeviceInfo, getClientSessionId } from '../utils/deviceUtils';
import { getRoleDisplayName } from '../utils/roleUtils';

// 0.42 is the strict biometric threshold for 128-D Euclidean face matching
// (Same person: 0.18-0.35, Different person / friend / impostor: > 0.50)
const STRICT_MATCH_THRESHOLD = 0.42;

/**
 * FaceScannerModal - Multi-User AI Facial Recognition Modal
 * Mode 'login': Verifies face against selected role / username and logs in
 * Mode 'enroll': Captures face and saves 128-D vector to database for current user
 * Mode 'test': Verifies face in Profile without triggering login redirect
 */
const FaceScannerModal = ({
  isOpen,
  mode = 'login', // 'login' | 'enroll' | 'test'
  user = null, // required in enroll/test mode
  targetRole = '', // role selected on login screen
  targetUsername = '', // optional username
  onLoginSuccess = null,
  onEnrollSuccess = null,
  onTestSuccess = null,
  onClose,
}) => {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanTimeoutRef = useRef(null);
  const isScanningRef = useRef(false);
  const consecutiveMatchesRef = useRef(0);

  const [status, setStatus] = useState('initializing'); // initializing, ready, scanning, verifying, success, error, no_profile
  const [statusMessage, setStatusMessage] = useState('Initializing AI face recognition engine...');
  const [matchScore, setMatchScore] = useState(null);
  const [registeredProfile, setRegisteredProfile] = useState(null);
  const [enrolledProfiles, setEnrolledProfiles] = useState([]);
  const isAutoDetect = (mode === 'login' && !targetRole);
  const [cameraError, setCameraError] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Initialize camera and models on modal open
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    isScanningRef.current = false;
    setStatus('initializing');
    setStatusMessage('Loading AI neural network models...');
    setCameraError(null);
    setMatchScore(null);
    setIsProcessing(false);

    const init = async () => {
      try {
        // 1. Load lightweight AI models from /models with WebGL acceleration
        await loadFaceModels();
        if (!isMounted) return;

        // 2. In login or test mode, fetch registered face profile(s) from backend
        if (mode === 'login' || mode === 'test') {
          if (isAutoDetect) {
            setStatusMessage('Checking enrolled operator face profiles...');
            try {
              const profiles = await fetchAllEnrolledFaceProfiles();
              if (!profiles || profiles.length === 0) {
                setStatus('no_profile');
                setStatusMessage('No face profiles registered in the system yet. Please sign in with password first to enroll your face in Profile.');
                return;
              }
              setEnrolledProfiles(profiles);
            } catch (err) {
              console.warn('Face profiles fetch notice:', err);
              setStatus('no_profile');
              setStatusMessage('Unable to load operator biometric profiles. Please sign in with password first.');
              return;
            }
          } else {
            setStatusMessage('Checking registered shift profile...');
            try {
              const profile = await fetchFaceProfile({
                username: user?.username || targetUsername,
                role: targetRole,
              });

              if (!profile || !profile.hasFaceDescriptor || !profile.faceDescriptor) {
                setStatus('no_profile');
                const displayName = user?.name || user?.username || getRoleDisplayName(targetRole) || targetUsername || 'this operator';
                setStatusMessage(`No face registered for ${displayName}. Please sign in with password first to enroll your face.`);
                return;
              }
              setRegisteredProfile(profile);
            } catch (err) {
              console.warn('Face profile fetch notice:', err);
              setStatus('no_profile');
              setStatusMessage('No face enrolled for this operator. Please sign in with password first.');
              return;
            }
          }
        }

        // 3. Start Webcam stream
        setStatusMessage('Starting camera feed...');
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: 'user',
          },
          audio: false,
        });

        if (!isMounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            if (!isMounted) return;
            videoRef.current.play().catch(() => {});
            setStatus('ready');
            setStatusMessage(
              mode === 'enroll'
                ? 'Align your face inside the frame and hold still...'
                : 'Look directly at the camera to verify identity...'
            );
            startContinuousScan();
          };
        }
      } catch (err) {
        console.error('Initialization error in FaceScannerModal:', err);
        if (isMounted) {
          setCameraError(
            err.name === 'NotAllowedError'
              ? 'Camera access was blocked. Please grant camera permissions in your browser.'
              : err.message || 'Unable to access camera.'
          );
          setStatus('error');
          setStatusMessage('Camera access failed.');
        }
      }
    };

    init();

    return () => {
      isMounted = false;
      stopCamera();
    };
  }, [isOpen, mode, targetRole, targetUsername]);

  const stopCamera = () => {
    isScanningRef.current = false;
    if (scanTimeoutRef.current) {
      clearTimeout(scanTimeoutRef.current);
      scanTimeoutRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  // High-performance non-blocking sequential scan loop
  const startContinuousScan = () => {
    if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
    isScanningRef.current = true;

    const runScanTick = async () => {
      if (!isScanningRef.current) return;
      if (!videoRef.current || isProcessing) {
        scanTimeoutRef.current = setTimeout(runScanTick, 100);
        return;
      }

      try {
        const result = await extractFaceDescriptorFromVideo(videoRef.current);
        if (!isScanningRef.current) return;

        if (!result) {
          setStatus('ready');
          setStatusMessage('Align your face inside the circle & ensure good lighting...');
          setMatchScore(null);
          scanTimeoutRef.current = setTimeout(runScanTick, 120);
          return;
        }

        // Face detected!
        if (mode === 'enroll') {
          setStatus('scanning');
          setStatusMessage('Face detected! Click "Register My Face" below.');
          scanTimeoutRef.current = setTimeout(runScanTick, 180);
        } else if (mode === 'login' || mode === 'test') {
          let candidate = registeredProfile;
          let distance = 1.0;

          if (isAutoDetect) {
            if (enrolledProfiles.length === 0) {
              scanTimeoutRef.current = setTimeout(runScanTick, 250);
              return;
            }
            let best = null;
            let minD = 1.0;
            for (const prof of enrolledProfiles) {
              if (prof.faceDescriptor) {
                const d = computeFaceDistance(prof.faceDescriptor, result.descriptor);
                if (d < minD) {
                  minD = d;
                  best = prof;
                }
              }
            }
            candidate = best;
            distance = minD;
          } else {
            if (!registeredProfile?.faceDescriptor) {
              scanTimeoutRef.current = setTimeout(runScanTick, 250);
              return;
            }
            distance = computeFaceDistance(registeredProfile.faceDescriptor, result.descriptor);
          }

          setMatchScore(distance);

          if (distance <= STRICT_MATCH_THRESHOLD && candidate) {
            consecutiveMatchesRef.current += 1;
            if (consecutiveMatchesRef.current < 2) {
              // Confirm stability on next consecutive frame to prevent any single-frame false match
              scanTimeoutRef.current = setTimeout(runScanTick, 80);
              return;
            }

            // 2 CONSECUTIVE MATCHES CONFIRMED!
            isScanningRef.current = false;
            setIsProcessing(true);
            setStatus('success');
            const matchPercent = Math.max(60, Math.min(99.9, Math.round((1 - distance / 0.70) * 100)));
            const roleName = getRoleDisplayName(candidate.role) || candidate.role;
            setStatusMessage(
              `Welcome, ${candidate.name || candidate.username}! (${roleName} - ${matchPercent}% Match). Logging in...`
            );

            if (mode === 'test') {
              stopCamera();
              if (onTestSuccess) {
                onTestSuccess(result.descriptor);
              }
              setTimeout(() => {
                onClose();
              }, 2000);
              return;
            }

            stopCamera();

            // Authenticate with backend
            try {
              const authUser = await loginWithFace({
                username: candidate.username || targetUsername,
                role: candidate.role || targetRole,
                faceDescriptor: result.descriptor,
                forceLogout: false,
                clientSessionId: getClientSessionId(),
                deviceInfo: getDeviceInfo(),
              });

              if (onLoginSuccess) {
                onLoginSuccess(authUser);
              }
            } catch (authErr) {
              setStatus('error');
              setStatusMessage(authErr.response?.data?.message || authErr.message || 'Face authentication rejected.');
              setIsProcessing(false);
            }
          } else {
            consecutiveMatchesRef.current = 0;
            // Live scanning: Face not matching
            setStatus('verifying');
            if (isAutoDetect) {
              setStatusMessage(`Comparing live face against registered operators... (${distance.toFixed(2)} / Need < ${STRICT_MATCH_THRESHOLD})`);
            } else {
              setStatusMessage(`Face does not match registered operator (${distance.toFixed(2)} / Need < ${STRICT_MATCH_THRESHOLD})`);
            }
            scanTimeoutRef.current = setTimeout(runScanTick, 100);
          }
        }
      } catch (err) {
        console.error('Scan tick error:', err);
        scanTimeoutRef.current = setTimeout(runScanTick, 200);
      }
    };

    runScanTick();
  };

  // Immediate manual capture & verification action (for 1-click instant login)
  const handleVerifyNowClick = async () => {
    if (!videoRef.current || isProcessing) return;
    setIsProcessing(true);
    setStatus('verifying');
    setStatusMessage('Scanning face features and verifying shift profile...');

    try {
      const result = await extractFaceDescriptorFromVideo(videoRef.current);
      if (!result) {
        setStatus('error');
        setStatusMessage('No face detected. Please ensure your face is well-lit and directly facing the camera.');
        setIsProcessing(false);
        return;
      }

      let candidate = registeredProfile;
      let distance = 1.0;

      if (isAutoDetect) {
        if (enrolledProfiles.length === 0) {
          setStatus('no_profile');
          setStatusMessage('No enrolled operators found in system.');
          setIsProcessing(false);
          return;
        }
        let best = null;
        let minD = 1.0;
        for (const prof of enrolledProfiles) {
          if (prof.faceDescriptor) {
            const d = computeFaceDistance(prof.faceDescriptor, result.descriptor);
            if (d < minD) {
              minD = d;
              best = prof;
            }
          }
        }
        candidate = best;
        distance = minD;
      } else {
        if (!registeredProfile?.faceDescriptor) {
          setStatus('no_profile');
          setStatusMessage('No face enrolled for this operator.');
          setIsProcessing(false);
          return;
        }
        distance = computeFaceDistance(registeredProfile.faceDescriptor, result.descriptor);
      }

      setMatchScore(distance);

      if (distance <= STRICT_MATCH_THRESHOLD && candidate) {
        isScanningRef.current = false;
        setStatus('success');
        const matchPercent = Math.max(60, Math.min(99.9, Math.round((1 - distance / 0.70) * 100)));
        const roleName = getRoleDisplayName(candidate.role) || candidate.role;
        setStatusMessage(`Welcome, ${candidate.name || candidate.username}! (${roleName} - ${matchPercent}% Match). Logging in...`);
        stopCamera();

        const authUser = await loginWithFace({
          username: candidate.username || targetUsername,
          role: candidate.role || targetRole,
          faceDescriptor: result.descriptor,
          forceLogout: false,
          clientSessionId: getClientSessionId(),
          deviceInfo: getDeviceInfo(),
        });

        if (onLoginSuccess) {
          onLoginSuccess(authUser);
        }
      } else {
        setStatus('error');
        setStatusMessage(
          `Face does not match registered operator (Difference: ${distance.toFixed(2)} / Required < ${STRICT_MATCH_THRESHOLD}).`
        );
        setIsProcessing(false);
      }
    } catch (err) {
      setStatus('error');
      setStatusMessage(err.response?.data?.message || err.message || 'Face authentication rejected.');
      setIsProcessing(false);
    }
  };

  // High-precision enrollment capture (averages 3 frames to cancel webcam sensor noise)
  const handleEnrollCapture = async () => {
    if (!videoRef.current || isProcessing) return;
    setIsProcessing(true);
    setStatus('verifying');
    setStatusMessage('Capturing high-precision facial landmarks...');

    try {
      const samples = [];
      for (let i = 0; i < 3; i++) {
        const res = await extractFaceDescriptorFromVideo(videoRef.current);
        if (res && res.descriptor) samples.push(res.descriptor);
        await new Promise((r) => setTimeout(r, 80));
      }

      if (samples.length === 0) {
        setStatus('error');
        setStatusMessage('No face detected. Please ensure your face is well-lit and clearly visible in the camera.');
        setIsProcessing(false);
        return;
      }

      // Compute average descriptor to eliminate sensor noise
      const len = samples[0].length;
      const avgDescriptor = new Array(len).fill(0);
      for (let i = 0; i < len; i++) {
        let sum = 0;
        for (let s = 0; s < samples.length; s++) {
          sum += samples[s][i];
        }
        avgDescriptor[i] = sum / samples.length;
      }

      const targetUserId = user?.id;
      if (!targetUserId) {
        throw new Error('User ID is missing for enrollment.');
      }

      await enrollFaceDescriptor(targetUserId, avgDescriptor);
      setStatus('success');
      setStatusMessage('Face enrolled successfully! You can now log into your shift instantly.');
      stopCamera();

      if (onEnrollSuccess) {
        onEnrollSuccess(avgDescriptor);
      }
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      console.error('Enrollment error:', err);
      setStatus('error');
      setStatusMessage(err.message || 'Failed to save face scan. Please try again.');
      setIsProcessing(false);
    }
  };

  const handleRetry = () => {
    setStatus('ready');
    setStatusMessage('Look directly at the camera...');
    setIsProcessing(false);
    setMatchScore(null);
    startContinuousScan();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 15 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="relative w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden text-white"
          role="dialog"
          aria-modal="true"
        >
          {/* Header Bar */}
          <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center border border-purple-500/30 shadow-inner">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-100">
                  {mode === 'enroll'
                    ? 'Face Scan Registration'
                    : mode === 'test'
                    ? 'Test AI Face Recognition'
                    : 'Operator Face Verification'}
                </h3>
                <p className="text-xs text-slate-400">
                  {mode === 'enroll'
                    ? `Enrolling Face for ${user?.name || user?.username || 'Shift Operator'}`
                    : mode === 'test'
                    ? `Verifying registered face for ${user?.name || user?.username || targetUsername || 'Operator'}`
                    : isAutoDetect ? 'Look at the camera — your identity & registered role will be recognized automatically' : `Verifying for ${getRoleDisplayName(targetRole) || targetUsername || 'Selected Role'}`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Camera Viewport Body */}
          <div className="p-6 flex flex-col items-center">
            {cameraError ? (
              <div className="w-full h-72 rounded-2xl bg-slate-800/80 border border-red-500/40 flex flex-col items-center justify-center p-6 text-center">
                <AlertTriangle className="w-12 h-12 text-red-400 mb-3" />
                <h4 className="text-base font-semibold text-red-200 mb-1">Camera Error</h4>
                <p className="text-xs text-slate-300 max-w-xs">{cameraError}</p>
              </div>
            ) : status === 'no_profile' ? (
              <div className="w-full h-72 rounded-2xl bg-slate-800/80 border border-amber-500/40 flex flex-col items-center justify-center p-6 text-center">
                <ShieldAlert className="w-12 h-12 text-amber-400 mb-3" />
                <h4 className="text-base font-semibold text-amber-200 mb-1">No Face Registered</h4>
                <p className="text-xs text-slate-300 max-w-sm mb-4 leading-relaxed">
                  {statusMessage}
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-semibold text-white transition-all shadow-md"
                >
                  Sign In with Password
                </button>
              </div>
            ) : (
              <div className="relative w-full max-w-xs h-72 rounded-2xl overflow-hidden bg-black border-2 border-slate-700 shadow-inner flex items-center justify-center">
                {/* Live Video */}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover transform scale-x-[-1]"
                />

                {/* Oval Face Guide Overlay */}
                <div
                  className={`absolute inset-4 rounded-[45%] border-2 pointer-events-none transition-colors duration-200 flex items-center justify-center ${
                    status === 'success'
                      ? 'border-emerald-400 shadow-[0_0_25px_rgba(52,211,153,0.6)]'
                      : status === 'error'
                      ? 'border-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.4)]'
                      : status === 'verifying'
                      ? 'border-purple-400 shadow-[0_0_20px_rgba(192,132,252,0.4)]'
                      : 'border-white/50 border-dashed'
                  }`}
                >
                  {/* Scanning Laser Beam Effect */}
                  {(status === 'scanning' || status === 'verifying') && (
                    <motion.div
                      animate={{ y: ['-100%', '100%'] }}
                      transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-purple-400 to-transparent shadow-[0_0_12px_#c084fc]"
                    />
                  )}
                </div>

                {/* Status Badges on Camera */}
                <div className="absolute bottom-3 inset-x-3 flex justify-center">
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md shadow-lg flex items-center gap-1.5 transition-colors ${
                      status === 'success'
                        ? 'bg-emerald-500/90 text-white'
                        : status === 'error'
                        ? 'bg-rose-600/90 text-white'
                        : status === 'verifying'
                        ? 'bg-purple-600/90 text-white animate-pulse'
                        : 'bg-black/75 text-slate-200'
                    }`}
                  >
                    {status === 'success' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {status === 'error' && <AlertTriangle className="w-3.5 h-3.5" />}
                    {status === 'verifying' && <ShieldCheck className="w-3.5 h-3.5" />}
                    <span>{statusMessage}</span>
                  </span>
                </div>
              </div>
            )}

            {/* Difference / Accuracy Score Display */}
            {matchScore !== null && (
              <div className="mt-3 text-center">
                <span className="text-xs text-slate-400">
                  Difference Score:{' '}
                  <strong className={matchScore <= STRICT_MATCH_THRESHOLD ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                    {matchScore.toFixed(3)}
                  </strong>{' '}
                  <span className="text-[10px] text-slate-500">(Required &lt; {STRICT_MATCH_THRESHOLD})</span>
                </span>
                {matchScore > STRICT_MATCH_THRESHOLD && (
                  <p className="text-[11px] text-rose-400 mt-0.5 font-semibold">
                    Face does not match registered operator
                  </p>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="w-full mt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-4 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-xl transition-all"
              >
                Cancel & Use Password
              </button>

              {mode === 'enroll' ? (
                <button
                  type="button"
                  onClick={handleEnrollCapture}
                  disabled={status !== 'ready' && status !== 'scanning'}
                  className="py-2.5 px-5 text-xs font-semibold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Register My Face</span>
                </button>
              ) : status === 'error' ? (
                <button
                  type="button"
                  onClick={handleRetry}
                  className="py-2.5 px-5 text-xs font-semibold text-white bg-slate-700 hover:bg-slate-600 rounded-xl transition-all flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Scan Again</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleVerifyNowClick}
                    disabled={isProcessing}
                    className="py-2.5 px-4 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 rounded-xl shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Zap className="w-3.5 h-3.5 text-yellow-300" />
                    <span>Verify Face Now</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default FaceScannerModal;
