// roleUtils.js - Centralized role management utilities

/**
 * Helper function to normalize role names for backward compatibility
 * @param {string} role - The role to normalize
 * @returns {string} - Normalized role name
 */
export const normalizeRole = (role) => {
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
    // NEW ROLES
    case 'SITE_SUPERVISOR':
      return 'SITE_SUPERVISOR';
    case 'OPERATOR_POE':
    case 'BE1':
      return 'OPERATOR_POE';
    case 'OPERATOR_EPE':
    case 'BE2':
      return 'OPERATOR_EPE';
    case 'OPERATOR_BE':
    case 'BE6':
      return 'OPERATOR_BE';
   case 'QUALITY_ANALYST':
  return 'QUALITY_ANALYST';  // ✅ Return uppercase constant
case 'PRODUCTION_SUPERVISOR':
  return 'PRODUCTION_SUPERVISOR';  // ✅ Return uppercase constant
    default:
      return upperRole;
  }
};

/**
 * Get display name for role
 * @param {string} role - The role to get display name for
 * @returns {string} - User-friendly role display name
 */
export const getRoleDisplayName = (role) => {
  const normalizedRole = normalizeRole(role);
  
  switch (normalizedRole) {
    case 'SHIFT_ENGINEER':
      return 'Shift Engineer';
    case 'QUALITY_MANAGER':
      return 'Quality Manager';
    case 'QUALITY_HOD':
      return 'Quality HOD';
    case 'MASTER':
      return 'Master';
    case 'MANAGER':
      return 'Manager';
    case 'ADMIN':
      return 'Admin';
    case 'USER':
      return 'User';
    case 'INITIATOR':
      return 'Initiator';
    case 'HOD':
      return 'HOD';
    case 'HEAD_OPERATIONS':
      return 'Head Operations';
    case 'HEAD_MECH_MAINTENANCE':
      return 'Head Mech. Maintenance';
    case 'PLANT_HOD':
      return 'Plant HOD';
    // NEW ROLES - Display names as requested
    case 'SITE_SUPERVISOR':
      return 'Site-Supervisor';
    case 'OPERATOR_POE':
      return 'BE1';
    case 'OPERATOR_EPE':
      return 'BE2';
    case 'OPERATOR_BE':
      return 'BE6';
    // Fallback for old role names
    case 'SHIFT_INCHARGE':
      return 'Shift Engineer';
    case 'QUALITY_ENGINEER':
      return 'Quality Manager';
    case 'QUALITY_ANALYST':
      return 'Quality Analyst';
    case 'PRODUCTION_SUPERVISOR':
      return 'Production Supervisor'
    default:
      return role ? role.charAt(0).toUpperCase() + role.slice(1).toLowerCase() : 'User';
  }
};

/**
 * Role checking utilities with backward compatibility
 */
export const isOperator = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'SHIFT_ENGINEER' || role === 'operator';
};


export const isQA = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'QUALITY_MANAGER' || role === 'qa';
};

export const isAVP = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'QUALITY_HOD' || role === 'avp';
};

export const isMaster = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'MASTER' || role === 'master';
};

export const isManager = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'MANAGER' || role === 'manager';
};

export const isAdmin = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'ADMIN' || role === 'admin';
};

export const isUser = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'USER' || role === 'user';
};

export const isPlantHOD = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'PLANT_HOD' || role === 'plant_hod';
};

export const isHeadOperations = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'HEAD_OPERATIONS' || role === 'head_operations';
};

export const isHeadMechMaintenance = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'HEAD_MECH_MAINTENANCE' || role === 'head_mech_maintenance';
};

export const isInitiator = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'INITIATOR' || role === 'initiator';
};

export const isHOD = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'HOD' || role === 'hod';
};

// NEW ROLE CHECKERS
export const isSiteSupervisor = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'SITE_SUPERVISOR';
};

export const isOperatorPOE = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'OPERATOR_POE';
};

export const isOperatorEPE = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'OPERATOR_EPE';
};

export const isOperatorBE = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'OPERATOR_BE';
};

export const isQualityAnalyst = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'QUALITY_ANALYST';  // ✅ use normalizedRole
}

export const isProductionSupervisor = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'PRODUCTION_SUPERVISOR';  // ✅ use normalizedRole
}


/**
 * Get dashboard path based on user role AND department
 * @param {object} user - User object with role and department properties
 * @returns {string} - Dashboard path
 */
export const getDashboardPath = (user) => {
  if (!user) return '/';

  // Extract role and department (handle both string and object formats)
  const rawRole = typeof user === 'string' ? user : (user?.role || user);
  const rawDept = user?.department;
const normalizedDept = rawDept?.toUpperCase() || "";

// Normalize role
const normalizedRole = normalizeRole(
  typeof rawRole === 'object' ? (rawRole?.name || '') : (rawRole || '')
);

if (normalizedRole === 'QUALITY_ANALYST' || normalizedRole === 'PRODUCTION_SUPERVISOR') {
    return '/conical-mixing/dashboard';
  }

  // NEW LINE-BASED ROUTING
  if (normalizedRole === 'SITE_SUPERVISOR') {
    return '/dashboard/site-supervisor';
  }
  if (normalizedRole === 'OPERATOR_POE') {
    return '/dashboard/be1';
  }
  if (normalizedRole === 'OPERATOR_EPE') {
    return '/dashboard/be2';
  }
  if (normalizedRole === 'OPERATOR_BE') {
    return '/dashboard/be6';
  }

  if(normalizeRole === 'QUALITY_ANALYST'){
    return '/conical-mixing/qta'
  }
  if(normalizeRole === 'PRODUCTION_SUPERVISOR'){
    return '/conical-mixing/ps'
  }

  // OLD ROUTING (COMMENTED OUT - KEEP FOR REFERENCE)

  // Admins always go to main dashboard
  if (normalizedRole === 'ADMIN' || normalizedRole === 'ADMIN') {
    return '/dashboard';
  }
  if (normalizedRole === 'MASTER' || normalizedRole === 'MASTER') {
    return '/master';
  }

  if (normalizedRole === 'INITIATOR' || normalizedRole === 'HOD') {
    return '/dashboard/renewsys';
  }

  // Department-specific dashboards (case-insensitive match)
  if (normalizedDept?.includes('IN-PROCESS') || normalizedDept === 'IP')
{
    return '/dashboard/renewsys';
  }
  if (normalizedDept?.includes('FINISHED GOODS') || normalizedDept === 'FG') {
    return '/dashboard/fg';
  }
  if (normalizedDept?.includes('PROCESS AUDIT') || normalizedDept === 'PA') {
    return '/dashboard/pa';
  }

  // Legacy role-based routing (for backward compatibility)
  if (normalizedRole === 'SHIFT_ENGINEER') return '/operator';
  if (normalizedRole === 'QUALITY_MANAGER') return '/qa';
  if (normalizedRole === 'QUALITY_HOD') return '/avp';
  if (normalizedRole === 'MANAGER') return '/manager';

  
  

  // Default fallback
  return '/dashboard/site-supervisor';
};

/**
 * All available roles for dropdowns and forms
 */
export const ALL_ROLES = [
  'SHIFT_ENGINEER',
  'QUALITY_MANAGER',
  'QUALITY_HOD',
  'MASTER',
  'MANAGER',
  'ADMIN',
  'USER',
  'INITIATOR',
  'HOD',
  'HEAD_OPERATIONS',
  'HEAD_MECH_MAINTENANCE',
  'PLANT_HOD',
  // NEW ROLES
  'SITE_SUPERVISOR',
  'OPERATOR_POE',
  'OPERATOR_EPE',
  'OPERATOR_BE',
  'PRODUCTION_SUPERVISOR',
  'QUALITY_ANALYST'
];

/**
 * Role mapping for login form options
 * ONLY SHOW THE 4 NEW ROLES AS REQUESTED
 */
export const LOGIN_ROLE_OPTIONS = [
  // OLD ROLES (COMMENTED OUT)
  
  // { value: 'operator', label: 'Shift Engineer', role: 'SHIFT_ENGINEER' },
  // { value: 'qa', label: 'Quality Manager', role: 'QUALITY_MANAGER' },
  // { value: 'avp', label: 'Quality HOD', role: 'QUALITY_HOD' },
  { value: 'master', label: 'PPC Master', role: 'MASTER' },
  // { value: 'manager', label: 'Manager', role: 'MANAGER' },
  { value: 'admin', label: 'Admin', role: 'ADMIN' },
  { value: 'initiator', label: 'Initiator', role: 'INITIATOR' },
  { value: 'hod', label: 'HOD', role: 'HOD' },
  // { value: 'head_ops', label: 'Head Operations', role: 'HEAD_OPERATIONS' },
  // { value: 'head_mech', label: 'Head Mech. Maintenance', role: 'HEAD_MECH_MAINTENANCE' },
  // { value: 'plant_hod', label: 'Plant HOD', role: 'PLANT_HOD' }
  
  
  // NEW ROLES - ONLY THESE 4 ACTIVE
  { value: 'site-supervisor', label: 'Site-Supervisor', role: 'SITE_SUPERVISOR' },
  { value: 'be1', label: 'BE1-Operator', role: 'OPERATOR_POE' },
  { value: 'be2', label: 'BE2-Operator', role: 'OPERATOR_EPE' },
  { value: 'be6', label: 'BE6-Operator', role: 'OPERATOR_BE' },

  { value: 'quality-analyst', label: 'Quality Analyst', role: 'QUALITY_ANALYST' },
  { value: 'production-supervisor', label: 'Production Supervisor', role: 'PRODUCTION_SUPERVISOR' }

  
];

/**
 * Default credentials for autofill on login role selection
 */
export const ROLE_AUTOFILL_CREDENTIALS = {
  'master': { username: 'master', password: '1234567' },
  'admin': { username: 'admin', password: 'admin123' },
  'site-supervisor': { username: 'Abhishek@system.com', password: 'user123' },
  'be1': { username: 'Vikram@system.com', password: 'user123' },
  'be2': { username: 'Sham@system.com', password: 'user123' },
  'be6': { username: 'Dharma@system.com', password: 'user123' },
  'quality-analyst': { username: 'quality.analyst@system', password: 'user123' },
  'production-supervisor': { username: 'production.supervisor@system', password: 'user123' },
  'initiator': { username: 'ip.initiator', password: 'user123' },
  'hod': { username: 'ip.hod', password: 'user123' },
  'ip.initiator': { username: 'ip.initiator', password: 'user123' },
  'ip.initiotor': { username: 'ip.initiator', password: 'user123' },
  'ip.hod': { username: 'ip.hod', password: 'user123' },
};

/**
 * Bidirectional aliases mapping backend roles, labels, and aliases
 * directly to the login dropdown option value (e.g. 'be1', 'site-supervisor', 'be2')
 */
export const ROLE_CANONICAL_KEYS = {
  // BE1 mappings
  'be1': 'be1',
  'be-1': 'be1',
  'be1-operator': 'be1',
  'operator_poe': 'be1',
  'operator-poe': 'be1',
  'operator poe': 'be1',

  // BE2 mappings
  'be2': 'be2',
  'be-2': 'be2',
  'be2-operator': 'be2',
  'operator_epe': 'be2',
  'operator-epe': 'be2',
  'operator epe': 'be2',

  // BE6 mappings
  'be6': 'be6',
  'be-6': 'be6',
  'be6-operator': 'be6',
  'operator_be': 'be6',
  'operator-be': 'be6',
  'operator be': 'be6',

  // Site Supervisor mappings
  'site-supervisor': 'site-supervisor',
  'site_supervisor': 'site-supervisor',
  'sitesupervisor': 'site-supervisor',
  'site supervisor': 'site-supervisor',

  // Quality Analyst mappings
  'quality-analyst': 'quality-analyst',
  'quality_analyst': 'quality-analyst',
  'quality analyst': 'quality-analyst',
  'qualityanalyst': 'quality-analyst',
  'qa': 'quality-analyst',

  // Production Supervisor mappings
  'production-supervisor': 'production-supervisor',
  'production_supervisor': 'production-supervisor',
  'production supervisor': 'production-supervisor',
  'productionsupervisor': 'production-supervisor',

  // Master mappings
  'master': 'master',
  'ppc-master': 'master',
  'shift_engineer': 'master',
  'shift-engineer': 'master',

  // Admin mappings
  'admin': 'admin',
  'administrator': 'admin',

  // Initiator mappings
  'initiator': 'initiator',
  'ip.initiator': 'initiator',
  'ip.initiotor': 'initiator',
  'ip-initiator': 'initiator',
  'ip-initiotor': 'initiator',

  // HOD mappings
  'hod': 'hod',
  'ip.hod': 'hod',
  'ip-hod': 'hod',
  'plant_hod': 'hod',
  'plant-hod': 'hod',
};

/**
 * Returns canonical key matching the login dropdown option value (e.g. 'be1', 'site-supervisor', 'be2')
 */
export const getCanonicalRoleKey = (role) => {
  if (!role) return '';
  const clean = String(role).trim().toLowerCase();
  const normalized = clean.replace(/[\s_]+/g, '-');

  if (ROLE_CANONICAL_KEYS[clean]) return ROLE_CANONICAL_KEYS[clean];
  if (ROLE_CANONICAL_KEYS[normalized]) return ROLE_CANONICAL_KEYS[normalized];

  const matched = LOGIN_ROLE_OPTIONS.find(
    (opt) =>
      opt.value.toLowerCase() === clean ||
      opt.value.toLowerCase() === normalized ||
      opt.role.toLowerCase() === clean ||
      opt.role.toLowerCase() === normalized ||
      opt.label.toLowerCase() === clean
  );
  if (matched) return matched.value;

  return normalized;
};

/**
 * Check if user has permission to access certain features
 * @param {string} userRole - User's role
 * @param {string} requiredRole - Required role level
 * @returns {boolean} - Whether user has permission
 */
export const hasPermission = (userRole, requiredRole) => {
  const roleHierarchy = {
    'USER': 1,
    'SHIFT_ENGINEER': 2,
    'QUALITY_MANAGER': 3,
    'QUALITY_HOD': 4,
    'MANAGER': 5,
    'ADMIN': 6,
    'MASTER': 7,
    'INITIATOR': 8,
    'HOD': 9,
    'HEAD_OPERATIONS': 10,
    'HEAD_MECH_MAINTENANCE': 10,
    'PLANT_HOD': 11,
    // NEW ROLES
    'OPERATOR_POE': 12,
    'OPERATOR_EPE': 12,
    'OPERATOR_BE': 12,
    'SITE_SUPERVISOR': 13
  };
  
  const userLevel = roleHierarchy[normalizeRole(userRole)] || 0;
  const requiredLevel = roleHierarchy[normalizeRole(requiredRole)] || 0;
  
  return userLevel >= requiredLevel;
};

/**
 * Get accessible form types based on user role
 * @param {string} userRole - User's role
 * @returns {Array} - Array of accessible form types
 */
export const getAccessibleFormTypes = (userRole) => {
  const normalizedRole = normalizeRole(userRole);
  
  // All roles have access to these basic forms
  const basicForms = ['quality', 'coating', 'clearance', 'printing'];
  
  switch (normalizedRole) {
    case 'MASTER':
    case 'ADMIN':
      // Masters and Admins have access to all forms
      return [...basicForms, 'maintenance', 'inventory', 'safety', 'training', 'moc'];
    case 'MANAGER':
    case 'QUALITY_HOD':
    case 'PLANT_HOD':
    case 'HOD':
      // Managers, HODs, and Plant HODs have access to most forms including MOC
      return [...basicForms, 'maintenance', 'safety', 'moc'];
    case 'INITIATOR':
    case 'HEAD_OPERATIONS':
    case 'HEAD_MECH_MAINTENANCE':
      // Initiators and department heads have access to MOC and operational forms
      return [...basicForms, 'moc'];
    case 'QUALITY_MANAGER':
    case 'SHIFT_ENGINEER':
      // QA and Operators have access to basic operational forms
      return basicForms;
    // NEW ROLES
    case 'SITE_SUPERVISOR':
      return [...basicForms, 'job-assignment'];
    case 'OPERATOR_POE':
    case 'OPERATOR_EPE':
    case 'OPERATOR_BE':
      return [...basicForms, 'job-update'];
    default:
      return basicForms;
  }
};

/**
 * Get line assignment for operator
 * @param {string} username - Username
 * @returns {string} - Line name
 */
export const getOperatorLine = (username) => {
  const lineMapping = {
    'VK@SYSTEM.COM': 'BE1',
    'SM@SYSTEM.COM': 'BE2', 
    'DR@SYSTEM.COM': 'BE6'
  };
  
  return lineMapping[username.toUpperCase()] || null;
};

/**
 * Check if user is assigned to specific line
 * @param {object} user - User object
 * @param {string} line - Line to check
 * @returns {boolean} - Whether user is assigned to line
 */
export const isUserAssignedToLine = (user, line) => {
  if (!user || !user.username) return false;
  
  const userLine = getOperatorLine(user.username);
  return userLine === line;
};