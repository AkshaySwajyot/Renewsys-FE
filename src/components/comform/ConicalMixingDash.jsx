// ConicalMixingDashboard.js
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import {
  FileText,
  CheckCircle2,
  Clock,
  CirclePlus,
  Eye,
  EditIcon,
  TrendingUp,
  RefreshCw
} from 'lucide-react';

const ConicalMixingDashboard = ({ user }) => {
  const navigate = useNavigate();
  const [recentForms, setRecentForms] = useState([]);
  const [stats, setStats] = useState({
    totalForms: 0,
    pendingReview: 0,
    approved: 0,
    inProgress: 0
  });
  
  // Dashboard cards
  const formTypes = [
    {
      id: 'eva',
      title: 'EVA Encapsulant',
      sheet: 'EVA Encapsulant - Mixing Dept',
      description: 'Ethylene Vinyl Acetate mixing logs',
      icon: <FileText className="h-8 w-8" />,
      color: '#1976d2',
      materials: ['ACTIVE-3', 'AFFINITY', 'SUPPORT', 'PEROXIDE', 'TMPTMA']
    },
    {
      id: 'poe',
      title: 'POE Encapsulant',
      sheet: 'POE Encapsulant - Mixing Dept',
      description: 'Polyolefin Elastomer mixing logs',
      icon: <Clock className="h-8 w-8" />,
      color: '#2e7d32',
      materials: ['AFFINITY', 'SUPPORT', 'PEROXIDE', 'TMPTMA']
    },
    {
      id: 'epe',
      title: 'EPE Encapsulant',
      sheet: 'EPE',
      description: 'Expanded Polyethylene logs',
      icon: <CheckCircle2 className="h-8 w-8" />,
      color: '#ed6c02',
      materials: ['ACTIVE-3', 'AFFINITY', 'SUPPORT', 'PEROXIDE', 'TMPTMA']
    }
  ];

  // Check user roles
  const isQualityAnalyst = user?.role === 'QUALITY_ANALYST' || user?.role === 'Quality Analyst';
  const isProductionSupervisor = user?.role === 'PRODUCTION_SUPERVISOR' || user?.role === 'Production Supervisor';

  // Mock data - replace with API calls
  useEffect(() => {
    const mockData = [
      { 
        id: '1', 
        batchNo: 'EVA-2024-001', 
        type: 'eva',
        product: 'EVA Encapsulant', 
        date: new Date('2024-01-15'), 
        status: 'pending',
        supervisor: 'John Doe',
        progress: 65 
      },
      { 
        id: '2', 
        batchNo: 'POE-2024-012', 
        type: 'poe',
        product: 'POE Encapsulant', 
        date: new Date('2024-01-14'), 
        status: 'approved',
        supervisor: 'Jane Smith',
        progress: 100 
      },
      { 
        id: '3', 
        batchNo: 'EPE-2024-005', 
        type: 'epe',
        product: 'EPE Encapsulant', 
        date: new Date('2024-01-13'), 
        status: 'in-progress',
        supervisor: 'Robert Brown',
        progress: 40 
      },
    ];
    setRecentForms(mockData);
    
    const total = mockData.length;
    const pending = mockData.filter(f => f.status === 'pending').length;
    const approved = mockData.filter(f => f.status === 'approved').length;
    const inProgress = mockData.filter(f => f.status === 'in-progress').length;
    
    setStats({
      totalForms: total,
      pendingReview: pending,
      approved: approved,
      inProgress: inProgress
    });
  }, []);

  const getStatusColor = (status) => {
    switch(status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'in-progress': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status) => {
    switch(status) {
      case 'approved': return 'Approved';
      case 'pending': return 'Pending Review';
      case 'in-progress': return 'In Progress';
      default: return status;
    }
  };

  const getProgressColor = (status) => {
    switch(status) {
      case 'approved': return 'bg-green-600';
      case 'pending': return 'bg-yellow-600';
      case 'in-progress': return 'bg-blue-600';
      default: return 'bg-gray-600';
    }
  };

  const handleCreateNew = (formType) => {
    navigate(`/forms/conical-mixing/${formType}/new`);
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-3xl font-bold text-gray-900">
            Conical Mixing Department
          </h1>
          <button 
            onClick={() => window.location.reload()}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <RefreshCw className="h-5 w-5 text-gray-600" />
          </button>
        </div>
        <p className="text-gray-600 mb-2">
          Welcome, {user?.firstName || user?.username} • Role: {isQualityAnalyst ? 'Quality Analyst' : 'Production Supervisor'}
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Total Forms */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <p className="text-sm text-gray-500 mb-2">Total Forms</p>
          <p className="text-3xl font-bold text-gray-900 mb-4">{stats.totalForms}</p>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div className="bg-gray-600 h-2 rounded-full w-full"></div>
          </div>
        </div>

        {/* Pending Review */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <p className="text-sm text-gray-500 mb-2">Pending Review</p>
          <p className="text-3xl font-bold text-yellow-600 mb-4">{stats.pendingReview}</p>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-yellow-600 h-2 rounded-full" 
              style={{ width: `${(stats.pendingReview / Math.max(stats.totalForms, 1)) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* In Progress */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <p className="text-sm text-gray-500 mb-2">In Progress</p>
          <p className="text-3xl font-bold text-blue-600 mb-4">{stats.inProgress}</p>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full" 
              style={{ width: `${(stats.inProgress / Math.max(stats.totalForms, 1)) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Approved */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <p className="text-sm text-gray-500 mb-2">Approved</p>
          <p className="text-3xl font-bold text-green-600 mb-4">{stats.approved}</p>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-green-600 h-2 rounded-full" 
              style={{ width: `${(stats.approved / Math.max(stats.totalForms, 1)) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Form Type Cards */}
      <h2 className="text-xl font-semibold text-gray-900 mb-4">Mixing Form Types</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {formTypes.map((formType) => (
          <div 
            key={formType.id} 
            className="bg-white rounded-xl shadow-sm border border-gray-200 border-l-4 flex flex-col h-full"
            style={{ borderLeftColor: formType.color }}
          >
            <div className="p-6 flex-grow">
              <div className="flex items-start mb-4">
                <div 
                  className="p-3 rounded-lg mr-4 flex-shrink-0"
                  style={{ backgroundColor: `${formType.color}15` }}
                >
                  {formType.icon}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{formType.title}</h3>
                  <p className="text-sm text-gray-500">{formType.sheet}</p>
                </div>
              </div>
              
              <p className="text-gray-600 mb-4">{formType.description}</p>
              
              <div className="mb-6">
                <p className="text-xs text-gray-500 mb-2">Materials:</p>
                <div className="flex flex-wrap gap-2">
                  {formType.materials.map((material, idx) => (
                    <span 
                      key={idx}
                      className="px-3 py-1 text-xs border border-gray-300 rounded-full text-gray-700"
                    >
                      {material}
                    </span>
                  ))}
                </div>
              </div>
              
              <div className="flex gap-3 mt-auto">
                
                {isQualityAnalyst && (
                  <Link
                  to={`/forms/conical-mixing/${formType.id}`}
                    className="px-4 py-2 text-sm text-white rounded-lg hover:opacity-90 transition-opacity flex items-center gap-2"
                    style={{ backgroundColor: formType.color }}
                >
                  <CirclePlus className="h-4 w-4" />
                    New Entry
                </Link>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Recent Mixing Logs</h2>
          <Link 
            to="/forms/conical-mixing/all"
            className="px-4 py-2 text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-2"
          >
            View All
            <TrendingUp className="h-5 w-5" />
          </Link>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Batch No.
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Progress
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Supervisor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {recentForms.map((form) => (
                <tr key={form.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{form.batchNo}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span 
                      className="px-3 py-1 text-xs border rounded-full"
                      style={{ 
                        borderColor: formTypes.find(f => f.id === form.type)?.color,
                        color: formTypes.find(f => f.id === form.type)?.color
                      }}
                    >
                      {form.product}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {format(form.date, 'dd/MM/yyyy')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 text-xs rounded-full ${getStatusColor(form.status)}`}>
                      {getStatusText(form.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-full bg-gray-200 rounded-full h-2 mr-3">
                        <div 
                          className={`h-2 rounded-full ${getProgressColor(form.status)}`}
                          style={{ width: `${form.progress}%` }}
                        ></div>
                      </div>
                      <span className="text-sm text-gray-500">{form.progress}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {form.supervisor}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex gap-2">
                      <Link
                        to={`/forms/conical-mixing/${form.type}/${form.id}`}
                        className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      {isProductionSupervisor && form.status === 'pending' && (
                        <Link
                          to={`/forms/conical-mixing/${form.type}/${form.id}/review`}
                          className="p-1.5 text-purple-600 hover:text-purple-800 hover:bg-purple-50 rounded transition-colors"
                        >
                          <EditIcon className="h-4 w-4" />
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role-specific Quick Actions */}
      
      {isProductionSupervisor && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Production Supervisor Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              to="/production/schedule"
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center"
            >
              Production Schedule
            </Link>
            <Link
              to="/inventory/materials"
              className="px-6 py-3 border-2 border-purple-600 text-purple-600 rounded-lg hover:bg-purple-50 transition-colors flex items-center justify-center"
            >
              Material Inventory
            </Link>
            <Link
              to="/reports/production"
              className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center"
            >
              Production Analytics
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConicalMixingDashboard;