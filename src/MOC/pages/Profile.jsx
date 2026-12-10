import React from 'react';
import { useAuth as useMocAuth } from '../auth/AuthContext';
import { useAuth as useMainAuth } from '../../components/context/AuthContext';
import { getRoleDisplayName } from '../../components/utils/roleUtils';
import FaceSecuritySettingsCard from '../../components/profile/FaceSecuritySettingsCard';
import { User, Mail, Shield, Building2, Calendar, Key } from 'lucide-react';

export default function Profile({ user: propUser }) {
  // Try prop first, then MOC auth context, then main auth context
  let user = propUser;
  try {
    const mocAuth = useMocAuth();
    if (!user && mocAuth?.user) user = mocAuth.user;
  } catch (e) {
    // ignore
  }

  try {
    const mainAuth = useMainAuth();
    if (!user && mainAuth?.user) user = mainAuth.user;
  } catch (e) {
    // ignore
  }

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center text-gray-500">
        Please sign in to view your profile and security settings.
      </div>
    );
  }

  const roleValue = typeof user.role === 'object' ? user.role?.name : user.role || '';
  const deptValue = typeof user.department === 'object' ? user.department?.name : user.department || '—';
  const fullName =
    user.fullName ||
    user.name ||
    `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
    user.username;

  const profileItems = [
    {
      label: 'Full Name',
      value: fullName,
      icon: <User className="w-4 h-4 text-indigo-500" />,
    },
    {
      label: 'Username',
      value: user.username || '—',
      icon: <Key className="w-4 h-4 text-emerald-500" />,
    },
    {
      label: 'Email Address',
      value: user.email || '—',
      icon: <Mail className="w-4 h-4 text-blue-500" />,
    },
    {
      label: 'Assigned Role',
      value: getRoleDisplayName(roleValue),
      icon: <Shield className="w-4 h-4 text-purple-500" />,
    },
    {
      label: 'Department',
      value: deptValue,
      icon: <Building2 className="w-4 h-4 text-amber-500" />,
    },
    {
      label: 'Account Status',
      value: user.active !== false ? 'Active' : 'Deactivated',
      icon: <Calendar className="w-4 h-4 text-teal-500" />,
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-300">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Account & Security Profile</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage your personal profile details and laptop biometric face login settings
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <Shield className="w-3.5 h-3.5" />
            {getRoleDisplayName(roleValue)}
          </span>
        </div>
      </div>

      {/* Main Profile Info Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex flex-col sm:flex-row items-center gap-5">
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-pink-500 to-indigo-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-indigo-500/20 uppercase ring-4 ring-white/10">
              {user.username ? user.username.substring(0, 2).toUpperCase() : 'US'}
            </div>
          </div>
          <div className="text-center sm:text-left">
            <h2 className="text-xl font-bold text-white tracking-wide">{fullName}</h2>
            <p className="text-sm text-indigo-200 font-mono mt-0.5">@{user.username}</p>
            <p className="text-xs text-slate-400 mt-2">
              Logged in to RenewSys PPC Portal • Role: {getRoleDisplayName(roleValue)}
            </p>
          </div>
        </div>

        {/* Details Grid */}
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {profileItems.map((item) => (
            <div
              key={item.label}
              className="p-4 rounded-xl border border-gray-100 bg-gray-50/70 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-2 mb-1">
                {item.icon}
                <span className="text-xs font-medium text-gray-500">{item.label}</span>
              </div>
              <p className="font-semibold text-gray-900 text-sm break-all">{item.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Laptop Face ID & Biometric Security Settings */}
      <FaceSecuritySettingsCard user={user} />

    </div>
  );
}
