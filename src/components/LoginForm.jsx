import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { authAPI } from './services/api';
import logo from '../assets/QsutraMXSquareImage.png';
import logo2 from '../assets/RenewsysLogo.png';
import { Eye, EyeOff, Lock, User, ChevronDown, ScanFace, ShieldCheck, Info } from 'lucide-react';
import { motion } from 'framer-motion';
import { LOGIN_ROLE_OPTIONS, ROLE_AUTOFILL_CREDENTIALS, getRoleDisplayName, getCanonicalRoleKey } from '../components/utils/roleUtils';
import { getSavedLaptopFace, authenticateWithLaptopBiometrics } from './services/webBiometricAuth';
import FaceScannerModal from './auth/FaceScannerModal';
import { loginWithFace } from './services/faceRecognitionService';
import { getDeviceInfo, getClientSessionId } from './utils/deviceUtils';

const LoginForm = ({ onLogin }) => {
  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [autofilledRole, setAutofilledRole] = useState('');
  const [selectedRoleValue, setSelectedRoleValue] = useState('');
  const [enrolledFaceAccount, setEnrolledFaceAccount] = useState(null);
  const [biometricNotice, setBiometricNotice] = useState('');
  const [authenticatingBiometric, setAuthenticatingBiometric] = useState(false);
  const [faceModalOpen, setFaceModalOpen] = useState(false);

  const handleRoleChange = (roleValue) => {
    setSelectedRoleValue(roleValue);
    setBiometricNotice('');
    setError('');

    // Check if laptop hardware biometric credentials exist for this role
    const savedFace = getSavedLaptopFace(roleValue);
    setEnrolledFaceAccount(savedFace);

    const canonicalKey = getCanonicalRoleKey(roleValue) || roleValue;
    const creds = (ROLE_AUTOFILL_CREDENTIALS && (ROLE_AUTOFILL_CREDENTIALS[roleValue] || ROLE_AUTOFILL_CREDENTIALS[canonicalKey])) || null;

    if (creds) {
      setValue('username', creds.username, { shouldValidate: true, shouldDirty: true });
      setValue('password', creds.password, { shouldValidate: true, shouldDirty: true });
      setAutofilledRole(roleValue);
    } else {
      setAutofilledRole('');
    }
  };

  // Directly invokes Universal AI Face Recognition without requiring role selection
  const handleBiometricLoginClick = async () => {
    setError('');
    setBiometricNotice('');
    setFaceModalOpen(true);
  };

  const handleBiometricLoginSuccess = async (credential) => {
    setAuthenticatingBiometric(true);
    setError('');
    setBiometricNotice('');

    try {
      const targetRoleOption = LOGIN_ROLE_OPTIONS.find((opt) => opt.value === selectedRoleValue);
      const autofill = ROLE_AUTOFILL_CREDENTIALS && ROLE_AUTOFILL_CREDENTIALS[selectedRoleValue];
      const pwd = credential.password || (autofill ? autofill.password : '');
      const uname = credential.username || (autofill ? autofill.username : '');

      const user = await authAPI.login(uname, pwd, {
        forceLogout: false,
        clientSessionId: getClientSessionId(),
        deviceInfo: getDeviceInfo(),
      });
      const selectedRole = targetRoleOption ? targetRoleOption.role : null;
      const userActualRole = user.role.toUpperCase();

      const finalRole = selectedRole || userActualRole;
      onLogin({
        id: user.id,
        role: finalRole,
        name: user.name,
        email: user.email,
        username: user.username || uname,
        department: user.department,
        field: selectedRoleValue,
        activeSessionId: user.activeSessionId,
      });
    } catch (err) {
      console.error('Biometric Login post-verification error:', err);
      setError('Biometric verified, but sign-in failed. Please verify credentials or sign in with password.');
    } finally {
      setAuthenticatingBiometric(false);
    }
  };

  const onSubmit = async (data) => {
    try {
      setError('');
      const user = await authAPI.login(data.username, data.password, {
        forceLogout: false,
        clientSessionId: getClientSessionId(),
        deviceInfo: getDeviceInfo(),
      });

      // Find the correct role from LOGIN_ROLE_OPTIONS based on selected value
      const selectedRoleOption = LOGIN_ROLE_OPTIONS.find(option => option.value === data.selectedField);
      const selectedRole = selectedRoleOption ? selectedRoleOption.role : null;

      // Get the user's actual role from backend
      const userActualRole = user.role.toUpperCase();

      // Validate that the selected role matches the user's actual role
      if (selectedRole && selectedRole !== userActualRole) {
        setError(`Role mismatch. Your account is registered as "${userActualRole}" but you selected "${selectedRole}". Please select the correct role.`);
        return;
      }

      // If no role selected or role matches, proceed with login
      const finalRole = selectedRole || userActualRole;

      onLogin({
        id: user.id,
        role: finalRole,
        name: user.name,
        email: user.email,
        username: user.username || data.username,
        department: user.department,
        field: data.selectedField,
        activeSessionId: user.activeSessionId,
      });
    } catch (err) {
      console.error('Login error:', err);
      setError(
        err.response?.status === 401
          ? 'Invalid username or password.'
          : (err.response?.data?.message || err.message || 'An error occurred during login. Please try again.')
      );
    }
  };

  const handleOpenFaceLogin = () => {
    setError('');
    setBiometricNotice('');
    // Auto-detect identity: No role or username required!
    setFaceModalOpen(true);
  };

  const handleFaceLoginSuccess = (user) => {
    setFaceModalOpen(false);
    const userActualRole = (user.role && typeof user.role === 'object' ? user.role.name : user.role || '').toUpperCase();
    const selectedRoleOption = LOGIN_ROLE_OPTIONS.find((opt) => opt.value === selectedRoleValue);
    const selectedRole = selectedRoleOption ? selectedRoleOption.role : null;
    const finalRole = selectedRole || userActualRole;
    const resolvedField = selectedRoleValue || getCanonicalRoleKey(finalRole);

    onLogin({
      id: user.id,
      role: finalRole,
      name: user.name,
      email: user.email,
      username: user.username,
      department: user.department,
      field: resolvedField,
      activeSessionId: user.activeSessionId,
    });
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Side — Branding & Security Message (Matching Screenshot exactly with Air Bubbles) */}
      <div className="hidden md:flex md:w-1/2 bg-gradient-to-br from-[#7e22ce] via-[#8b5cf6] to-[#9333ea] p-12 flex-col justify-center items-center relative overflow-hidden select-none">

        {/* Soft Ambient Light Glows */}
        <div className="absolute -top-24 -left-24 w-80 h-80 bg-purple-400/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-fuchsia-400/20 rounded-full blur-3xl pointer-events-none" />

        {/* Floating Air Bubbles Surroundings */}
        {/* 1. Large prominent bubble on right side (matching user screenshot) */}
        <motion.div
          animate={{
            y: [0, -14, 0],
            x: [0, 6, 0],
            scale: [1, 1.04, 1],
          }}
          transition={{
            duration: 7,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute top-[34%] right-[10%] w-20 h-20 rounded-full bg-white/[0.12] backdrop-blur-[2px] border border-white/20 pointer-events-none shadow-[inset_2px_3px_6px_rgba(255,255,255,0.35),_0_8px_20px_rgba(0,0,0,0.1)]"
        />

        {/* 2. Air bubble top left */}
        <motion.div
          animate={{
            y: [0, 16, 0],
            x: [0, -8, 0],
            scale: [1, 1.06, 1],
          }}
          transition={{
            duration: 8.5,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1,
          }}
          className="absolute top-[16%] left-[12%] w-14 h-14 rounded-full bg-white/[0.10] backdrop-blur-[2px] border border-white/15 pointer-events-none shadow-[inset_2px_2px_5px_rgba(255,255,255,0.3)]"
        />

        {/* 3. Air bubble bottom left */}
        <motion.div
          animate={{
            y: [0, -18, 0],
            x: [0, 10, 0],
            scale: [1, 1.05, 1],
          }}
          transition={{
            duration: 9,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 2,
          }}
          className="absolute bottom-[20%] left-[14%] w-16 h-16 rounded-full bg-white/[0.10] backdrop-blur-[2px] border border-white/15 pointer-events-none shadow-[inset_2px_2px_5px_rgba(255,255,255,0.3)]"
        />

        {/* 4. Air bubble bottom right */}
        <motion.div
          animate={{
            y: [0, 12, 0],
            x: [0, -6, 0],
            scale: [1, 1.08, 1],
          }}
          transition={{
            duration: 6.5,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 0.5,
          }}
          className="absolute bottom-[14%] right-[18%] w-12 h-12 rounded-full bg-white/[0.12] backdrop-blur-[2px] border border-white/20 pointer-events-none shadow-[inset_2px_2px_4px_rgba(255,255,255,0.3)]"
        />

        {/* 5. Small subtle floating air bubble near logo */}
        <motion.div
          animate={{
            y: [0, -10, 0],
            x: [0, 5, 0],
            opacity: [0.35, 0.65, 0.35],
          }}
          transition={{
            duration: 5.5,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1.5,
          }}
          className="absolute top-[26%] right-[24%] w-6 h-6 rounded-full bg-white/[0.14] border border-white/25 pointer-events-none"
        />

        {/* 6. Small subtle air bubble bottom center */}
        <motion.div
          animate={{
            y: [0, -14, 0],
            x: [0, -5, 0],
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 2.5,
          }}
          className="absolute bottom-[32%] left-[22%] w-7 h-7 rounded-full bg-white/[0.12] border border-white/20 pointer-events-none"
        />

        {/* Center Content — Matching the Screenshot Exactly */}
        <div className="relative z-10 max-w-md w-full flex flex-col items-center text-center">

          {/* Logo — Flat, Clean, No Rotation, Matching Screenshot */}
          <div className="mb-6 flex justify-center">
            <img
              src={logo}
              alt="Qsutra MX Logo"
              className="w-56 h-56 sm:w-64 sm:h-64 object-contain rounded-2xl shadow-xl"
              loading="lazy"
            />
          </div>

          {/* Heading */}
          <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight mb-2 tracking-wide">
            Qsutra - Manufacturing Excellence
          </h1>

          {/* Subtitle */}
          <h3 className="text-white/80 text-sm font-normal mb-6">
            Ver 2.0.1 (7th April, 2025)
          </h3>

          {/* Legal / Copyright Paragraph */}
          <p className="text-white/80 text-xs leading-relaxed space-y-2 max-w-sm text-left">
            <span>International copyright laws and treaties for Intellectual Property govern & protect this computer program.</span>
            <span>Any unauthorized reproduction, copying, or distribution of this program in whole or part will attract severe civil & criminal prosecution under applicable law.</span>
          </p>

          {/* Security Badge Pill */}
          <div className="mt-8 w-full max-w-sm">
            <div className="flex items-center gap-2 px-5 py-2.5 bg-white/15 backdrop-blur-md rounded-full border border-white/25 text-white shadow-sm">
              <svg className="w-4 h-4 text-white shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span className="text-xs font-medium">Secure Access Only</span>
            </div>
          </div>

        </div>
      </div>

      {/* Right Side — Login Form */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md space-y-8">
          {/* API Logo — Centered, Clean, Professional */}
          <div className="flex justify-center">
            <img
              src={logo2}
              alt="API Steel Logo"
              className="w-60 h-auto opacity-90 drop-shadow-lg"
              loading="lazy"
            />
          </div>

          {/* Title & Subtitle */}
          <div className="text-center space-y-1">
            <h1 className="text-4xl  text-gray-900">PPC Login</h1>
            <p className="text-gray-500 text-sm leading-relaxed">
            </p>
          </div>

          {/* Error Banner — Modern Design */}
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 text-red-700 px-4 py-3 rounded-r-lg shadow-sm animate-pulse">
              <div className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                <span className="font-medium">{error}</span>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Role Selector — Enhanced with Icon + Custom Arrow */}
            <div className="relative">
              <div className="flex justify-between items-center mb-1">
                <label htmlFor="selectedField" className="block text-sm font-medium text-gray-700">
                  Role
                </label>
                {autofilledRole && (
                  <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                    <span>✓</span> Credentials autofilled
                  </span>
                )}
              </div>
              <div className="relative">
                <select
                  id="selectedField"
                  className={`w-full pl-10 pr-12 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200 ${errors.selectedField ? 'border-red-500 ring-1 ring-red-500' : ''
                    }`}
                  disabled={isSubmitting}
                  {...register("selectedField", {
                    required: "Role selection is required",
                    onChange: (e) => handleRoleChange(e.target.value),
                  })}
                >
                  <option value="">Select Role</option>
                  {LOGIN_ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  {/* <ChevronDown className="h-5 w-5 text-gray-400" /> */}
                </div>
                <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <User className="h-5 w-5 text-pink-400" />
                </div>
              </div>
              {errors.selectedField && (
                <p className="text-red-500 text-xs mt-1">{errors.selectedField.message}</p>
              )}
            </div>

            {/* Multi-Shift AI Facial Recognition Login */}
            <div className="p-3.5 bg-gradient-to-r from-purple-50 via-pink-50/50 to-indigo-50 border border-purple-200/90 rounded-2xl shadow-sm flex items-center justify-between gap-3 animate-in fade-in duration-200">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-pink-500 text-white flex items-center justify-center shadow-md shadow-purple-500/25 shrink-0">
                  <ScanFace className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-gray-900">AI Face Login</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-purple-100 text-purple-800 border border-purple-300">
                      Multi-Shift
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-600 font-medium truncate">
                    {selectedRoleValue
                      ? `Scan face to sign in as ${getRoleDisplayName(selectedRoleValue)}`
                      : watch && watch('username')
                        ? `Scan face to sign in as ${watch('username')}`
                        : 'Auto-detect operator & direct role login'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleOpenFaceLogin}
                disabled={isSubmitting}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-bold shadow-md shadow-purple-500/20 transition-all transform hover:scale-105 active:scale-95 flex items-center gap-1.5 shrink-0 disabled:opacity-50"
                title="Instant AI Facial Recognition for your shift"
              >
                <ScanFace className="w-4 h-4" />
                <span>Face Unlock</span>
              </button>
            </div>

            {/* Laptop Hardware Biometric Login Section */}
            {enrolledFaceAccount && (
              <div className="p-3.5 bg-gradient-to-r from-blue-50 via-indigo-50/70 to-blue-50 border-2 border-indigo-500 rounded-2xl shadow-sm flex flex-col gap-2.5 animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/30 shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-indigo-950">Laptop Biometrics</span>
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          Ready
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-600 font-medium truncate">
                        {enrolledFaceAccount.name || enrolledFaceAccount.username} ({enrolledFaceAccount.roleDisplayName})
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center shrink-0">
                    <button
                      type="button"
                      onClick={handleBiometricLoginClick}
                      disabled={isSubmitting || authenticatingBiometric}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition-all transform hover:scale-105 active:scale-95 flex items-center gap-2 disabled:opacity-50"
                      title="Unlock directly using laptop biometric hardware (Windows Hello)"
                    >
                      {authenticatingBiometric ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Verifying...</span>
                        </>
                      ) : (
                        <>
                          <ScanFace className="w-4 h-4" />
                          <span>Biometric Unlock</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-indigo-200/60 flex items-center justify-between text-[11px] text-indigo-800">
                  <span>💡 <strong>To use Face:</strong> Click <strong>"More choices" → "Face"</strong> on the Windows prompt to turn on the top blinking light.</span>
                </div>

                {authenticatingBiometric && (
                  <div className="pt-2 border-t border-indigo-200/70 text-xs text-indigo-950 flex items-start gap-2 animate-in fade-in duration-150">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping mt-1 shrink-0" />
                    <div className="flex-1 leading-snug">
                      <p className="font-bold text-indigo-950">Waiting for Laptop Biometric Verification...</p>
                      <p className="text-[11px] text-indigo-700 mt-0.5">
                        Verify your identity using your laptop's built-in Windows Hello hardware (Face / Fingerprint).
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Notice if Biometric login is not configured or user asked how to enable */}
            {biometricNotice && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start gap-2.5 animate-in fade-in duration-200">
                <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed">
                  {biometricNotice}
                </div>
                <button
                  type="button"
                  onClick={() => setBiometricNotice('')}
                  className="text-blue-500 hover:text-blue-800 font-bold text-xs"
                >
                  ✕
                </button>
              </div>
            )}

            {!enrolledFaceAccount && (
              <button
                type="button"
                onClick={handleOpenFaceLogin}
                className="w-full flex items-center justify-between px-3.5 py-2.5 bg-purple-50/60 hover:bg-purple-100/70 border border-dashed border-purple-300 rounded-xl text-xs text-purple-900 transition-colors duration-150"
              >
                <div className="flex items-center gap-2">
                  <ScanFace className="w-4 h-4 text-purple-600" />
                  <span className="font-medium">
                    {selectedRoleValue
                      ? `Face Unlock for ${getRoleDisplayName(selectedRoleValue)}`
                      : 'AI Face Unlock (Auto-Detect Role)'}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-purple-600 hover:underline">
                  {selectedRoleValue ? 'Scan Face' : 'Instant Unlock'}
                </span>
              </button>
            )}

            {/* Username Input */}
            <div className="relative">
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
                Username
              </label>
              <div className="relative">
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter your username"
                  disabled={isSubmitting}
                  className={`w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200 ${errors.username ? 'border-red-500 ring-1 ring-red-500' : ''
                    }`}
                  {...register("username", {
                    required: "Username is required",
                    minLength: { value: 2, message: "Username must be at least 2 characters" },
                  })}
                />
                <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <User className="h-5 w-5 text-pink-400" />
                </div>
              </div>
              {errors.username && (
                <p className="text-red-500 text-xs mt-1">{errors.username.message}</p>
              )}
            </div>

            {/* Password Input — With Toggle */}
            <div className="relative">
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  disabled={isSubmitting}
                  className={`w-full pl-10 pr-12 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200 ${errors.password ? 'border-red-500 ring-1 ring-red-500' : ''
                    }`}
                  {...register("password", {
                    required: "Password is required",
                    minLength: { value: 6, message: "Password must be at least 6 characters" },
                  })}
                />
                <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <Lock className="h-5 w-5 text-pink-400" />
                </div>
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-pink-500 transition-colors duration-200"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
              )}
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-pink-600 focus:ring-pink-500 border-gray-300 rounded cursor-pointer"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={isSubmitting}
                />
                <label
                  htmlFor="remember-me"
                  className="ml-2 block text-gray-600 cursor-pointer"
                >
                  Remember me
                </label>
              </div>
              <button
                type="button"
                className="text-pink-600 hover:text-pink-500 text-sm font-medium transition-colors duration-200"
                disabled={isSubmitting}
              >
                Forgot password?
              </button>
            </div>

            {/* Submit Button — Premium Gradient + Hover Effects */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-gradient-to-r from-pink-600 to-pink-500 text-white font-semibold py-4 px-6 rounded-xl hover:from-pink-700 hover:to-pink-600 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-offset-2 transition-all duration-300 transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg"
            >
              {isSubmitting ? (
                <div className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Signing In...
                </div>
              ) : (
                'LOGIN'
              )}
            </button>
          </form>

          {/* Footer Note */}
          <div className="text-center pt-4">
            <p className="text-xs text-gray-400">
              © 2025 Swajyot Technologies | All rights reserved
            </p>
          </div>
          {/* Multi-Shift AI Face Recognition Modal */}
          <FaceScannerModal
            isOpen={faceModalOpen}
            mode="login"
            targetRole={selectedRoleValue || ''}
            targetUsername={selectedRoleValue ? (watch ? watch('username') : '') : ''}
            onLoginSuccess={handleFaceLoginSuccess}
            onClose={() => setFaceModalOpen(false)}
          />


        </div>
      </div>
    </div>
  );
};

export default LoginForm;