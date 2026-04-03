import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { authAPI } from './services/api';
import logo from '../assets/QsutraMXSquareImage.png';
import logo2 from '../assets/RenewsysLogo.png';
import { Eye, EyeOff, Lock, User, ChevronDown } from 'lucide-react';
import { LOGIN_ROLE_OPTIONS } from '../components/utils/roleUtils';

const LoginForm = ({ onLogin }) => {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  const onSubmit = async (data) => {
    try {
      setError('');
      const user = await authAPI.login(data.username, data.password);
      
      // Find the correct role from LOGIN_ROLE_OPTIONS based on selected value
      const selectedRoleOption = LOGIN_ROLE_OPTIONS.find(option => option.value === data.selectedField);
      const selectedRole = selectedRoleOption ? selectedRoleOption.role : null;
      
      // Get the user's actual role from backend
      const userActualRole = user.role.toUpperCase();
      
      console.log('=== ROLE VALIDATION DEBUG ===');
      console.log('Selected field:', data.selectedField);
      console.log('Selected role option:', selectedRoleOption);
      console.log('Selected role:', selectedRole);
      console.log('User actual role:', userActualRole);
      console.log('Role match:', selectedRole === userActualRole);
      console.log('=== END ROLE VALIDATION DEBUG ===');
      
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
      });
    } catch (err) {
      console.error('Login error:', err);
      setError(
        err.response?.status === 401
          ? 'Invalid username or password.'
          : 'An error occurred during login. Please try again.'
      );
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Side — Branding & Security Message */}
      <div className="hidden md:flex md:w-1/2 bg-gradient-to-br from-purple-600 via-violet-500 to-purple-400 p-12 flex-col justify-center relative overflow-hidden">
        {/* Abstract Decorative Elements */}
        <div className="absolute -top-20 -left-20 w-40 h-40 bg-pink-300/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-orange-300/15 rounded-full blur-3xl"></div>
        <div className="absolute top-1/4 right-10 w-16 h-16 bg-white/10 rounded-full backdrop-blur-sm"></div>

        {/* Content */}
        <div className="relative z-10 max-w-md mx-auto">
          <div className="flex items-center gap-4 mb-8">
            <img
              src={logo}
              alt="Qsutra RMS Logo"
              className="w-auto h-60 opacity-95"
              loading="lazy"
            />
          </div>

          <h1 className="text-2xl font-bold text-white leading-tight mb-2">
          Qsutra - Manufacturing Excellence 
          </h1>
          <h3 className="text-blue-100 text-sm mb-6">Ver 2.0.1 (7th April, 2025)</h3>

          <p className="text-blue-100 text-xs leading-relaxed space-y-2">
            <span>International copyright laws and treaties for Intellectual Property govern & protect this computer program.</span>
            <span>Any unauthorized reproduction, copying, or distribution of this program in whole or part will attract severe civil & criminal prosecution under applicable law.</span>
          </p>

          {/* Security Badge */}
          <div className="mt-10 flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full border border-white/20">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <span className="text-white text-xs font-medium">Secure Access Only</span>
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
              <label htmlFor="selectedField" className="block text-sm font-medium text-gray-700 mb-1">
                 Role
              </label>
              <div className="relative">
                <select
                  id="selectedField"
                  className={`w-full pl-10 pr-12 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200 ${
                    errors.selectedField ? 'border-red-500 ring-1 ring-red-500' : ''
                  }`}
                  disabled={isSubmitting}
                  {...register("selectedField", { required: "Role selection is required" })}
                >
                  <option value="">Select</option>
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
                  className={`w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200 ${
                    errors.username ? 'border-red-500 ring-1 ring-red-500' : ''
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
                  className={`w-full pl-10 pr-12 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200 ${
                    errors.password ? 'border-red-500 ring-1 ring-red-500' : ''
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
        </div>
      </div>
    </div>
  );
};

export default LoginForm;