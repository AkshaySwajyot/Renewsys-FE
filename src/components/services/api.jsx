// api.js - Centralized API service module
import axios from 'axios';

const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || (typeof process !== 'undefined' ? process.env?.VITE_API_BASE_URL : '')) || '';

// Create an axios instance with default configurations
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Lightweight logging to surface networking issues clearly in console
apiClient.interceptors.request.use((config) => {
  try {
    const fullUrl = `${config.baseURL || ''}${config.url || ''}`;
    console.debug('[api] request', config.method, fullUrl);
  } catch (_) {}
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response) {
      console.error('[api] response error', {
        url: error.config?.url,
        status: error.response.status,
        data: error.response.data,
        headers: error.response.headers,
      });
    } else if (error?.request) {
      console.error('[api] network error/no response', {
        url: error.config?.url,
      });
    } else {
      console.error('[api] setup error', error?.message);
    }
    return Promise.reject(error);
  }
);

// Authentication API
export const authAPI = {
  login: async (username, password) => {
    try {
      // Prefer form-urlencoded as some backends expect it
      const form = new URLSearchParams();
      form.append('username', username);
      form.append('password', password);

      try {
        const response = await apiClient.post('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/users/login', form, {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        });
        return response.data;
      } catch (err) {
        // Fallback to alternate auth path using JSON body
        const response = await apiClient.post('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/auth/login', { username, password });
        return response.data;
      }
    } catch (error) {
      throw error;
    }
  },

  getCurrentUser: async () => {
    try {
      const response = await apiClient.get('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/users/me');
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

// Inspection Forms API
export const inspectionFormAPI = {
  getAllForms: async () => {
    try {
      const response = await apiClient.get('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/inspection-forms');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getFormById: async (id) => {
    try {
      const response = await apiClient.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/inspection-forms/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getFormsByStatus: async (status) => {
    try {
      const response = await apiClient.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/inspection-forms/status/${status}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getFormsBySubmitter: async (submitter) => {
    try {
      const response = await apiClient.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/inspection-forms/submitter/${submitter}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  createForm: async (formData) => {
    try {
      const response = await apiClient.post('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/inspection-forms', formData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  updateForm: async (id, formData) => {
    try {
      const response = await apiClient.put(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/inspection-forms/${id}`, formData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  submitForm: async (id, submittedBy) => {
    try {
      const response = await apiClient.post(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/inspection-forms/${id}/submit`, null, {
        params: { submittedBy },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  approveForm: async (id, reviewedBy, comments = '') => {
    try {
      const response = await apiClient.post(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/inspection-forms/${id}/approve`, null, {
        params: { reviewedBy, comments },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  rejectForm: async (id, reviewedBy, comments) => {
    try {
      const response = await apiClient.post(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/inspection-forms/${id}/reject`, null, {
        params: { reviewedBy, comments },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  downloadPdf: async (id, username) => {
    try {
      const response = await apiClient.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/inspection-forms/${id}/pdf/${username}`, {
        responseType: 'blob',
        headers: { 'Accept': 'application/pdf' },
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `inspection_form_${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      return true;
    } catch (error) {
      console.error('Error downloading PDF:', error);
      throw error;
    }
  },

  sendEmailWithPdf: async (id, emailData) => {
    try {
      const response = await apiClient.post(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/inspection-forms/${id}/email-pdf`, emailData);
      return response.data;
    } catch (error) {
      console.error('Error sending email:', error);
      throw error;
    }
  },
};

// Printing Inspection Forms API
// Printing Inspection API
export const printingInspectionAPI = {
  getAllReports: async () => {
    try {
      const response = await apiClient.get('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/printing-inspection');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getReportById: async (id) => {
    try {
      const response = await apiClient.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/printing-inspection/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getReportsByStatus: async (status) => {
    try {
      const response = await apiClient.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/printing-inspection/status`, {
        params: { status }
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  createReport: async (reportData) => {
    try {
      const response = await apiClient.post('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/printing-inspection', reportData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  updateReport: async (id, reportData) => {
    try {
      const response = await apiClient.put(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/printing-inspection/${id}`, reportData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  submitReport: async (id, userName) => {
    try {
      const response = await apiClient.put(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/printing-inspection/submit/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  approveReport: async (id, userName, comments = '') => {
    try {
      const response = await apiClient.put(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/printing-inspection/approve/${id}`, null, {
        params: { comments }
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  rejectReport: async (id, userName, comments) => {
    try {
      const response = await apiClient.put(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/printing-inspection/reject/${id}`, null, {
        params: { comments }
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  deleteReport: async (id) => {
    try {
      await apiClient.delete(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/printing-inspection/${id}`);
      return true;
    } catch (error) {
      throw error;
    }
  },

  downloadPdf: async (id, userName) => {
    try {
      const response = await apiClient.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/printing-inspection/pdf/${id}`, {
        responseType: 'blob',
        headers: { 'Accept': 'application/pdf' }
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `inspection-report-${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      return true;
    } catch (error) {
      console.error('Error downloading PDF:', error);
      throw error;
    }
  },

  getReportSummary: async () => {
    try {
      const response = await apiClient.get('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/printing-inspection/summary');
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

// Line Clearance Forms API
export const lineClearanceAPI = {
  getAllForms: async () => {
    try {
      const response = await apiClient.get('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/line-clearance');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getFormById: async (id) => {
    try {
      const response = await apiClient.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/line-clearance/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getFormsByStatus: async (status) => {
    try {
      const response = await apiClient.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/line-clearance/status/${status}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getFormsBySubmitter: async (submitter) => {
    try {
      const response = await apiClient.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/line-clearance/submitter/${submitter}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  createForm: async (formData) => {
    try {
      const response = await apiClient.post('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/line-clearance', formData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  updateForm: async (id, formData) => {
    try {
      const response = await apiClient.put(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/line-clearance/${id}`, formData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  submitForm: async (id, submittedBy) => {
    try {
      const response = await apiClient.post(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/line-clearance/${id}/submit`, null, {
        params: { submittedBy },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  approveForm: async (id, reviewedBy, comments = '') => {
    try {
      const response = await apiClient.post(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/line-clearance/${id}/approve`, null, {
        params: { reviewedBy, comments },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  rejectForm: async (id, reviewedBy, comments) => {
    try {
      const response = await apiClient.post(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/line-clearance/${id}/reject`, null, {
        params: { reviewedBy, comments },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  downloadPdf: async (id, username) => {
    try {
      const response = await apiClient.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/line-clearance/${id}/pdf/${username}`, {
        responseType: 'blob',
        headers: { 'Accept': 'application/pdf' },
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `line_clearance_${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      return true;
    } catch (error) {
      console.error('Error downloading PDF:', error);
      throw error;
    }
  },

  sendEmailWithPdf: async (id, emailData) => {
    try {
      const response = await apiClient.post(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/line-clearance/${id}/email-pdf`, emailData);
      return response.data;
    } catch (error) {
      console.error('Error sending email:', error);
      throw error;
    }
  },
};

// User Management API
export const userAPI = {
  getAllUsers: async () => {
    try {
      const response = await apiClient.get('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/users');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getUsersByRole: async (role) => {
    try {
      const response = await apiClient.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/users/role/${role}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

// --------------------------
// MOC APIs (migrated here)
// --------------------------

export const authApi = {
  login: async (username, password) => (await apiClient.post('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/auth/login', { username, password })).data,
};

export const jsonDataApi = {
  list: async () => {
    const { data } = await apiClient.get('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data');
    if (data && typeof data === 'object' && 'success' in data) return data;
    return { success: true, data };
  },
  getById: async (id) => (await apiClient.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${id}`)).data,
  save: async (payload) => (await apiClient.post('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data', payload)).data,
  update: async (id, jsonContent) => (await apiClient.put(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${id}`, { jsonContent })).data,
  upsert: async (id, jsonContent) => {
    let body;
    try {
      const parsed = JSON.parse(jsonContent);
      body = { id, ...parsed };
    } catch (e) {
      body = { id, jsonContent };
    }
    return (await apiClient.post('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data', body)).data;
  },
  remove: async (id) => (await apiClient.delete(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${id}`)).data,
};

export const annexureApi = {
  save: async (type, payload) => (await apiClient.post(`/api/public/annexure/${type}`, payload)).data,
  update: async (type, id, payload) => (await apiClient.post(`/api/public/annexure/${type}/${id}`, payload)).data,
};

export const superAdminApi = {
  createDepartment: async (department) => (await apiClient.post('/api/superadmin/departments', department)).data,
  listDepartments: async () => (await apiClient.get('/api/superadmin/departments')).data,
  updateDepartment: async (id, department) => (await apiClient.put(`/api/superadmin/departments/${id}`, department)).data,
  deleteDepartment: async (id) => (await apiClient.delete(`/api/superadmin/departments/${id}`)).data,
  createRole: async (role) => (await apiClient.post('/api/superadmin/roles', role)).data,
  listRoles: async () => (await apiClient.get('/api/superadmin/roles')).data,
  updateRole: async (id, role) => (await apiClient.put(`/api/superadmin/roles/${id}`, role)).data,
  deleteRole: async (id) => (await apiClient.delete(`/api/superadmin/roles/${id}`)).data,
  createUser: async (user) => (await apiClient.post('/api/superadmin/users', user)).data,
  listUsers: async () => (await apiClient.get('/api/superadmin/users')).data,
  updateUser: async (id, user) => (await apiClient.put(`/api/superadmin/users/${id}`, user)).data,
  deleteUser: async (id) => (await apiClient.delete(`/api/superadmin/users/${id}`)).data,
};

export const adminApi = {
  listDepartments: async () => (await apiClient.get('/api/admin/departments')).data,
  getDepartment: async (id) => (await apiClient.get(`/api/admin/departments/${id}`)).data,
  createRole: async (role) => (await apiClient.post('/api/admin/roles', role)).data,
  listRoles: async () => (await apiClient.get('/api/admin/roles')).data,
  getRole: async (id) => (await apiClient.get(`/api/admin/roles/${id}`)).data,
  updateRole: async (id, role) => (await apiClient.put(`/api/admin/roles/${id}`, role)).data,
  deleteRole: async (id) => (await apiClient.delete(`/api/admin/roles/${id}`)).data,
  createUser: async (user) => (await apiClient.post('/api/admin/users', user)).data,
  listUsers: async () => (await apiClient.get('/api/admin/users')).data,
  getUsersByDepartment: async (departmentId) => (await apiClient.get(`/api/admin/users/department/${departmentId}`)).data,
  getUsersByRole: async (roleId) => (await apiClient.get(`/api/admin/users/role/${roleId}`)).data,
  getUser: async (id) => (await apiClient.get(`/api/admin/users/${id}`)).data,
  updateUser: async (id, user) => (await apiClient.put(`/api/admin/users/${id}`, user)).data,
  deleteUser: async (id) => (await apiClient.delete(`/api/admin/users/${id}`)).data,
};

export const departmentAPI = {
  getActive: async () => (await apiClient.get('/api/superadmin/departments/active')).data,
  getAll: async () => (await apiClient.get('/api/superadmin/departments/active')).data,
  create: async (payload) => (await apiClient.post('/api/superadmin/departments', payload)).data,
  update: async (id, payload) => (await apiClient.put(`/api/superadmin/departments/${id}`, payload)).data,
  delete: async (id) => (await apiClient.delete(`/api/superadmin/departments/${id}`)).data,
};

export const roleAPI = {
  getActive: async () => (await apiClient.get('/api/superadmin/roles/active')).data,
  getAll: async () => (await apiClient.get('/api/superadmin/roles/active')).data,
  create: async (payload) => (await apiClient.post('/api/superadmin/roles', payload)).data,
  update: async (id, payload) => (await apiClient.put(`/api/superadmin/roles/${id}`, payload)).data,
  delete: async (id) => (await apiClient.delete(`/api/superadmin/roles/${id}`)).data,
};

// Avoid name clash with JSW `userAPI` by exporting MOC one as `mocUserAPI`
export const mocUserAPI = {
  getActive: async () => (await apiClient.get('/api/superadmin/users/active')).data,
  getAll: async () => (await apiClient.get('/api/superadmin/users/active')).data,
  create: async (payload) => (await apiClient.post('/api/superadmin/users', payload)).data,
  update: async (id, payload) => (await apiClient.put(`/api/superadmin/users/${id}`, payload)).data,
  delete: async (id) => (await apiClient.delete(`/api/superadmin/users/${id}`)).data,
};

export const publicApi = {
  listActiveDepartments: async () => (await apiClient.get('/api/public/departments')).data,
  listActiveRoles: async () => (await apiClient.get('/api/public/roles')).data,
  listActiveRolesByDepartment: async (departmentId) => (await apiClient.get(`/api/public/roles/department/${departmentId}`)).data,
};

export const fileAPI = {
  upload: async (file) => {
    const form = new FormData();
    form.append('file', file);
    const { data } = await apiClient.post('/api/files/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
};

// Export grouped API modules
export default {
  // JSW
  auth: authAPI,
  inspectionForms: inspectionFormAPI,
  printingForms: printingInspectionAPI,
  lineClearance: lineClearanceAPI,
  users: userAPI,
  // MOC
  authApi,
  jsonDataApi,
  annexureApi,
  superAdminApi,
  adminApi,
  departmentAPI,
  roleAPI,
  mocUserAPI,
  publicApi,
  fileAPI,
};

// src/components/services/api.jsx — ADD THIS AT THE BOTTOM

/**
 * Gel Content Reminder Utilities
 * Manages localStorage-based tracking for 24-hour Row 6 reminders
 */

const GEL_REMINDER_KEY = 'gelContentReminders_v1';

// Get all pending reminders from localStorage
export const getGelContentReminders = () => {
  try {
    const raw = localStorage.getItem(GEL_REMINDER_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    console.warn('Failed to parse gel content reminders', e);
    return {};
  }
};

// Save updated reminders to localStorage
export const saveGelContentReminders = (reminders) => {
  try {
    localStorage.setItem(GEL_REMINDER_KEY, JSON.stringify(reminders));
  } catch (e) {
    console.error('Failed to save gel content reminders', e);
  }
};

// Add a new reminder when inspection starts
export const addGelContentReminder = (inspectionId, startTime) => {
  const reminders = getGelContentReminders();
  reminders[inspectionId] = {
    inspectionId,
    startTime,
    popupShown: false, // Only shown once
    row6Filled: false,
    status: 'OPEN',
    createdAt: new Date().toISOString(),
  };
  saveGelContentReminders(reminders);
};

// Mark popup as shown (so it doesn't reappear)
export const markPopupShown = (inspectionId) => {
  const reminders = getGelContentReminders();
  if (reminders[inspectionId]) {
    reminders[inspectionId].popupShown = true;
    saveGelContentReminders(reminders);
  }
};

// Update inspection state (e.g., after saving Row 6 or submitting)
export const updateGelContentReminder = (inspectionId, { row6Filled, status }) => {
  const reminders = getGelContentReminders();
  if (reminders[inspectionId]) {
    reminders[inspectionId].row6Filled = !!row6Filled;
    reminders[inspectionId].status = status || reminders[inspectionId].status;
    saveGelContentReminders(reminders);
  }
};

// Get list of inspection IDs that are due for popup (24h passed, not shown yet, OPEN, Row6 not filled)
export const getDuePopupReminders = () => {
  const now = Date.now();
  const reminders = getGelContentReminders();
  const due = [];

  for (const id in reminders) {
    const r = reminders[id];
    if (
      !r.popupShown &&
      r.status === 'OPEN' &&
      !r.row6Filled &&
      r.startTime &&
      now - new Date(r.startTime).getTime() >= 3 * 60 * 1000
    ) {
      due.push(id);
    }
  }

  return due;
};

// Get list of inspection IDs that should show in Notification panel (24h passed, OPEN, Row6 not filled)
export const getActiveNotificationReminders = () => {
  const now = Date.now();
  const reminders = getGelContentReminders();
  const active = [];

  for (const id in reminders) {
    const r = reminders[id];
    if (
      r.status === 'OPEN' &&
      !r.row6Filled &&
      r.startTime &&
      now - new Date(r.startTime).getTime() >= 3 * 60 * 1000
    ) {
      active.push({ inspectionId: id, startTime: r.startTime });
    }
  }

  return active;
};