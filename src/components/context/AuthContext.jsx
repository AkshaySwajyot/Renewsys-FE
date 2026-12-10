import React, { createContext, useState, useContext, useEffect } from 'react';
import { authAPI } from '../services/api';

// Create the authentication context
const AuthContext = createContext(null);

// Custom hook for using the auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Helper function to normalize role names for backward compatibility
const normalizeRole = (role) => {
  if (!role) return null;

  const upperRole = role.toUpperCase();

  // Handle both old and new role names
  switch (upperRole) {
    case 'SHIFT_INCHARGE':
    case 'SHIFT_ENGINEER':
      return 'SHIFT_ENGINEER';
    case 'QUALITY_ENGINEER':
    case 'QUALITY_MANAGER':
      return 'QUALITY_MANAGER';
    case 'QUALITY_HOD':
      return 'QUALITY_HOD';
    case 'MASTER':
      return 'MASTER';
    case 'MANAGER':
      return 'MANAGER';
    case 'ADMIN':
      return 'ADMIN';
    case 'USER':
      return 'USER';
    case 'INITIATOR':
      return 'INITIATOR';
    case 'HOD':
      return 'HOD';
    case 'HEAD_OPERATIONS':
      return 'HEAD_OPERATIONS';
    case 'HEAD_MECH_MAINTENANCE':
      return 'HEAD_MECH_MAINTENANCE';
    case 'PLANT_HOD':
      return 'PLANT_HOD';
    default:
      return upperRole;
  }
};

// Provider component that wraps your app and makes auth object available to any
// child component that calls useAuth().
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // 1. Load persisted user cleanly (supports multi-tab and multi-browser usage without forced session termination)
  useEffect(() => {
    try {
      const savedUserStr = sessionStorage.getItem('renppc_tab_user') || localStorage.getItem('user');
      if (savedUserStr) {
        const userData = JSON.parse(savedUserStr);
        if (userData.role) {
          userData.role = normalizeRole(userData.role);
        }
        setUser(userData);
        sessionStorage.setItem('renppc_tab_user', JSON.stringify(userData));
        localStorage.setItem('user', JSON.stringify(userData));
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error('Error loading user session:', error);
      sessionStorage.removeItem('renppc_tab_user');
      sessionStorage.removeItem('renppc_tab_session_id');
      localStorage.removeItem('user');
      setUser(null);
    } finally {
      setLoading(false);
    }

    const handleStorageChange = (e) => {
      if (e.key === 'user' && !e.newValue) {
        sessionStorage.removeItem('renppc_tab_user');
        sessionStorage.removeItem('renppc_tab_session_id');
        setUser(null);
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Login function
  const login = (userData) => {
    const cleanedUserData = {
      ...userData,
      name: userData.name ? userData.name.replace(/^(Mr\.|Ms\.|Mrs\.|Dr\.)\s+/i, '') : '',
      role: normalizeRole(userData.role),
      email: userData.email,
      activeSessionId: userData.activeSessionId,
    };

    sessionStorage.setItem('renppc_tab_user', JSON.stringify(cleanedUserData));
    if (cleanedUserData.activeSessionId) {
      sessionStorage.setItem('renppc_tab_session_id', cleanedUserData.activeSessionId);
      localStorage.setItem('renppc_active_session_id', cleanedUserData.activeSessionId);
    }
    localStorage.setItem('user', JSON.stringify(cleanedUserData));

    setUser(cleanedUserData);
    return true;
  };

  // Logout function
  const logout = async () => {
    const currentUser = user;
    sessionStorage.removeItem('renppc_tab_user');
    sessionStorage.removeItem('renppc_tab_session_id');
    localStorage.removeItem('user');
    localStorage.removeItem('renppc_active_session_id');
    setUser(null);

    if (currentUser?.id) {
      await authAPI.logout(currentUser.id, currentUser.activeSessionId);
    }
  };

  // Compute authentication properties based on the user's normalized role
  const isAuthenticated = !!user;

  // Updated role checks to use new role names while maintaining backward compatibility
  const isOperator = user && (
    user.role === 'SHIFT_ENGINEER' ||
    user.role === 'SHIFT_INCHARGE' ||
    user.role === 'shift_engineer' ||
    user.role === 'shift_incharge'
  );

  const isQA = user && (
    user.role === 'QUALITY_MANAGER' ||
    user.role === 'QUALITY_ENGINEER' ||
    user.role === 'quality_manager' ||
    user.role === 'quality_engineer'
  );

  const isAVP = user && (
    user.role === 'QUALITY_HOD' ||
    user.role === 'quality_hod'
  );

  const isMaster = user && (
    user.role === 'MASTER' ||
    user.role === 'master'
  );

  const isManager = user && (
    user.role === 'MANAGER' ||
    user.role === 'manager'
  );

  const isAdmin = user && (
    user.role === 'ADMIN' ||
    user.role === 'admin'
  );

  const isUser = user && (
    user.role === 'USER' ||
    user.role === 'user'
  );

  const isPlantHOD = user && (
    user.role === 'PLANT_HOD' ||
    user.role === 'plant_hod'
  );

  const isHeadOperations = user && (
    user.role === 'HEAD_OPERATIONS' ||
    user.role === 'head_operations'
  );

  const isHeadMechMaintenance = user && (
    user.role === 'HEAD_MECH_MAINTENANCE' ||
    user.role === 'head_mech_maintenance'
  );

  const isInitiator = user && (
    user.role === 'INITIATOR' ||
    user.role === 'initiator'
  );

  const isHOD = user && (
    user.role === 'HOD' ||
    user.role === 'hod'
  );

  // AuthContext value - we only create this object once per render
  const value = {
    user,
    login,
    logout,
    isAuthenticated,
    isOperator,
    isQA,
    isAVP,
    isMaster,
    isManager,
    isAdmin,
    isUser,
    isPlantHOD,
    isHeadOperations,
    isHeadMechMaintenance,
    isInitiator,
    isHOD,
    loading,
    normalizeRole // Export this utility for use in other components
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;