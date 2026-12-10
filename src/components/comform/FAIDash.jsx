// src/components/comform/FAIDash.jsx
import { API_ORIGIN } from '../../config/apiConfig';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, 
  Plus, 
  Eye, 
  Edit, 
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  User,
  Factory,
  RefreshCw,
  Download,
  MoreVertical,
  Calendar,
  Hash,
  BarChart3,
  TrendingUp,
  AlertTriangle,
  CheckSquare,
  X,
  ChevronDown,
  ChevronUp,
  Sparkles
} from "lucide-react";
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const FAIDash = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');
  const [expandedRow, setExpandedRow] = useState(null);
  const [quickStats, setQuickStats] = useState({});
  const navigate = useNavigate();

  // Date helper functions - MOVED TO TOP
  const isToday = (date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isThisWeek = (date) => {
    const today = new Date();
    const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()));
    return date >= startOfWeek;
  };

  const isThisMonth = (date) => {
    const today = new Date();
    return date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
  };

  // Load existing FAI reports
  const loadReports = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_ORIGIN}/api/public/json-data`);
      
      if (response.data.success) {
        console.log('Raw API response:', response.data.data); // Debug log
        
        const faiReports = response.data.data
          .filter(item => {
            try {
              const json = JSON.parse(item.jsonContent);
              return json.formName === 'First Article Inspection Report';
            } catch (e) {
              return false;
            }
          })
          .map(item => {
            try {
              const json = JSON.parse(item.jsonContent);
              
              // DEBUG: Log each item to see what's happening
              console.log('Processing item:', item.id, 'JSON status:', json.status, 'Item status:', item.status);
              
              // FIX: Get status from the JSON content (formData.status)
              const status = json.status || item.status || 'OPEN';
              
              const reportData = {
                id: item.id,
                status: status, // This should now get "SUBMITTED" from json.status
                orderId: item.orderId || `ORD${item.id}`,
                customerPN: json.customerPN || "—",
                stratosPN: json.stratosPN || "—",
                line: json.line || "—",
                inspector: json.inspector || json.checkedBy || "—",
                date: json.date || json.checkedDate || "—",
                checkedDate: json.checkedDate,
                createdAt: item.createdAt || item.date,
                dimensionalMeasurements: json.dimensionalMeasurements || [],
                cosmeticChecks: json.cosmeticChecks || [],
                jsonContent: json
              };
              
              console.log('Final report data:', reportData.id, 'Status:', reportData.status);
              return reportData;
            } catch (e) {
              console.error('Error parsing report:', e, 'Item:', item);
              return null;
            }
          })
          .filter(Boolean)
          .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));

        console.log('Final FAI reports:', faiReports); // Debug log
        setReports(faiReports);
        calculateQuickStats(faiReports);
      }
    } catch (error) {
      console.error('Error loading FAI reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateQuickStats = (reportsData) => {
    const total = reportsData.length;
    const approved = reportsData.filter(r => r.status === 'APPROVED').length;
    const rejected = reportsData.filter(r => r.status === 'REJECTED').length;
    const submitted = reportsData.filter(r => r.status === 'SUBMITTED').length;
    const open = reportsData.filter(r => r.status === 'OPEN').length;

    // Calculate quality metrics
    const totalInspected = approved + rejected + submitted;
    const passRate = totalInspected > 0 ? ((approved + submitted) / totalInspected * 100).toFixed(1) : 0;

    // Recent activity (last 7 days)
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const recentActivity = reportsData.filter(r => new Date(r.date) >= oneWeekAgo).length;

    setQuickStats({
      total,
      approved,
      rejected,
      submitted,
      open,
      passRate,
      recentActivity,
      completionRate: total > 0 ? ((total - open) / total * 100).toFixed(1) : 0
    });
  };

  useEffect(() => {
    loadReports();
  }, []);

  // Filter and sort reports with advanced logic
  const filteredAndSortedReports = reports
    .filter(report => {
      const matchesSearch = 
        (report.customerPN && report.customerPN.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (report.stratosPN && report.stratosPN.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (report.line && report.line.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (report.inspector && report.inspector.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesStatus = statusFilter === 'ALL' || report.status === statusFilter;

      const matchesDate = dateFilter === 'ALL' || 
        (dateFilter === 'TODAY' && isToday(new Date(report.date))) ||
        (dateFilter === 'WEEK' && isThisWeek(new Date(report.date))) ||
        (dateFilter === 'MONTH' && isThisMonth(new Date(report.date)));

      return matchesSearch && matchesStatus && matchesDate;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date);
        case 'oldest':
          return new Date(a.createdAt || a.date) - new Date(b.createdAt || b.date);
        case 'status':
          return a.status.localeCompare(b.status);
        case 'inspector':
          return a.inspector.localeCompare(b.inspector);
        default:
          return 0;
      }
    });

  const getStatusColor = (status) => {
    const colors = {
      'APPROVED': { bg: 'bg-gradient-to-r from-green-500 to-emerald-600', text: 'text-white', border: 'border-green-200' },
      'REJECTED': { bg: 'bg-gradient-to-r from-red-500 to-rose-600', text: 'text-white', border: 'border-red-200' },
      'SUBMITTED': { bg: 'bg-gradient-to-r from-blue-500 to-indigo-600', text: 'text-white', border: 'border-blue-200' },
      'OPEN': { bg: 'bg-gradient-to-r from-amber-400 to-orange-500', text: 'text-white', border: 'border-amber-200' }
    };
    return colors[status] || { bg: 'bg-gray-100', text: 'text-gray-800', border: 'border-gray-200' };
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'APPROVED': return <CheckCircle size={14} />;
      case 'REJECTED': return <XCircle size={14} />;
      case 'SUBMITTED': return <Clock size={14} />;
      case 'OPEN': return <FileText size={14} />;
      default: return <FileText size={14} />;
    }
  };

  const StatusBadge = ({ status }) => {
    const color = getStatusColor(status);
    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-full ${color.bg} ${color.text} ${color.border} border shadow-sm`}>
        {getStatusIcon(status)}
        {status}
      </span>
    );
  };

  const handleCreateNew = () => {
    navigate('/fai-form');
  };

  const handlePreview = (report) => {
    navigate(`/fai-preview?id=${report.id}`);
  };

  const handleEditReport = (report) => {
    // Only allow editing if status is OPEN
    if (report.status === 'OPEN') {
      navigate(`/fai-form?id=${report.id}&edit=true`);
    }
  };

  const toggleRowExpand = (reportId) => {
    setExpandedRow(expandedRow === reportId ? null : reportId);
  };

  const getReportQualityScore = (report) => {
    if (!report.dimensionalMeasurements || report.dimensionalMeasurements.length === 0) return 0;
    
    const totalMeasurements = report.dimensionalMeasurements.length;
    const passedMeasurements = report.dimensionalMeasurements.filter(m => m.passFail === 'Pass').length;
    
    return Math.round((passedMeasurements / totalMeasurements) * 100);
  };
 
  const exportReport = (report) => {
    // Implement export functionality
    console.log('Exporting report:', report.id);
  };

  const QuickActionButton = ({ icon: Icon, label, onClick, variant = 'primary' }) => {
    const variants = {
      primary: 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white',
      secondary: 'bg-gradient-to-r from-gray-600 to-slate-700 hover:from-gray-700 hover:to-slate-800 text-white',
      success: 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white'
    };

    return (
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        className={`px-4 py-2 rounded-xl flex items-center gap-2 transition-all shadow-lg ${variants[variant]} text-sm font-medium`}
      >
        <Icon size={16} />
        {label}
      </motion.button>
    );
  };

  // Enhanced action buttons with proper status-based rendering
  const renderActionButtons = (report) => {
    const isEditable = report.status === 'OPEN';
    
    return (
      <div className="flex items-center gap-2">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={(e) => { e.stopPropagation(); handlePreview(report); }}
          className="text-purple-600 hover:text-purple-800 flex items-center gap-1 px-3 py-2 border border-purple-200 rounded-lg hover:bg-purple-50 transition-all text-sm font-medium"
        >
          <Eye size={14} />
          Preview
        </motion.button>
        
        {/* Show Edit button only for OPEN status */}
        {isEditable && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => { e.stopPropagation(); handleEditReport(report); }}
            className="text-green-600 hover:text-green-800 flex items-center gap-1 px-3 py-2 border border-green-200 rounded-lg hover:bg-green-50 transition-all text-sm font-medium"
          >
            <Edit size={14} />
            Edit
          </motion.button>
        )}
        
        {/* Show Export/Download for non-OPEN status */}
        
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Enhanced Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl shadow-lg">
                <FileText className="text-white" size={32} />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  FAI Dashboard
                </h1>
                <p className="text-gray-600 mt-2 flex items-center gap-2">
                  <Sparkles size={16} className="text-purple-500" />
                  Manage First Article Inspection reports with real-time insights
                </p>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3">
              <QuickActionButton
                icon={RefreshCw}
                label={loading ? "Refreshing..." : "Refresh Data"}
                onClick={loadReports}
                variant="secondary"
              />
              <QuickActionButton
                icon={Plus}
                label="New FAI Report"
                onClick={handleCreateNew}
                variant="primary"
              />
            </div>
          </div>
        </motion.div>

        {/* Enhanced Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { 
              label: 'Total Reports', 
              value: quickStats.total, 
              icon: FileText, 
              color: 'from-blue-500 to-cyan-500',
              trend: `${quickStats.recentActivity} this week`
            },
            { 
              label: 'Quality Score', 
              value: `${quickStats.passRate}%`, 
              icon: TrendingUp, 
              color: 'from-green-500 to-emerald-500',
              trend: `${quickStats.completionRate}% completion`
            },
            { 
              label: 'In Progress', 
              value: quickStats.open, 
              icon: Clock, 
              color: 'from-amber-400 to-orange-500',
              trend: 'Needs attention'
            },
            { 
              label: 'Issues', 
              value: quickStats.rejected, 
              icon: AlertTriangle, 
              color: 'from-red-500 to-rose-500',
              trend: 'Requires review'
            }
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20 hover:shadow-xl transition-all duration-300"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-medium mb-1">{stat.label}</p>
                  <p className="text-3xl font-bold text-gray-900 mb-2">{stat.value}</p>
                  <p className="text-xs text-gray-500">{stat.trend}</p>
                </div>
                <div className={`p-3 rounded-xl bg-gradient-to-r ${stat.color} shadow-lg`}>
                  <stat.icon className="text-white" size={24} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Enhanced Search and Filter Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20 mb-6"
        >
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Search by Part Number, Line, Inspector..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-white/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 backdrop-blur-sm"
                />
              </div>
            </div>
            
            {/* Enhanced Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-3 bg-white/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 backdrop-blur-sm"
              >
                <option value="ALL">All Status</option>
                <option value="OPEN">Open</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>
              
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-4 py-3 bg-white/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 backdrop-blur-sm"
              >
                <option value="ALL">All Time</option>
                <option value="TODAY">Today</option>
                <option value="WEEK">This Week</option>
                <option value="MONTH">This Month</option>
              </select>
              
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-3 bg-white/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 backdrop-blur-sm"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="status">By Status</option>
                <option value="inspector">By Inspector</option>
              </select>
            </div>
          </div>
        </motion.div>

        {/* Enhanced Reports Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-slate-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Report Details
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Part Information
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Quality Metrics
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200/50">
                <AnimatePresence>
                  {filteredAndSortedReports.map((report, index) => (
                    <React.Fragment key={report.id}>
                      <motion.tr
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ delay: index * 0.05 }}
                        className="hover:bg-white/50 transition-colors cursor-pointer"
                        onClick={() => toggleRowExpand(report.id)}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                              <Hash className="text-blue-600" size={16} />
                            </div>
                            <div>
                              <div className="text-sm font-semibold text-gray-900">
  {report.orderId || `ORD${report.id}`}
                              </div>
                              <div className="text-xs text-gray-500 flex items-center gap-1">
                                <Calendar size={12} />
                                {report.date && report.date !== "—" 
                                  ? new Date(report.date).toLocaleDateString() 
                                  : "—"
                                }
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <User size={12} className="text-gray-400" />
                              <span className="text-sm font-medium text-gray-900">{report.inspector}</span>
                            </div>
                            <div className="text-xs text-gray-600">
                              {report.customerPN} • {report.stratosPN}
                            </div>
                            <div className="text-xs text-gray-500 flex items-center gap-1">
                              <Factory size={12} />
                              {report.line}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-green-500 h-2 rounded-full transition-all duration-500"
                                style={{ width: `${getReportQualityScore(report)}%` }}
                              />
                            </div>
                            <span className="text-xs font-medium text-gray-700">
                              {getReportQualityScore(report)}%
                            </span>
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {report.dimensionalMeasurements?.length || 0} measurements
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={report.status} />
                        </td>
                        <td className="px-6 py-4">
                          {renderActionButtons(report)}
                        </td>
                      </motion.tr>

                      {/* Expanded Row Details */}
                      <AnimatePresence>
                        {expandedRow === report.id && (
                          <motion.tr
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="bg-blue-50/30"
                          >
                            <td colSpan="5" className="px-6 py-4">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                <div>
                                  <h4 className="font-semibold text-gray-900 mb-2">Measurements Summary</h4>
                                  <div className="space-y-1 text-xs">
                                    <div className="flex justify-between">
                                      <span>Total Measurements:</span>
                                      <span className="font-medium">{report.dimensionalMeasurements?.length || 0}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span>Passed:</span>
                                      <span className="font-medium text-green-600">
                                        {report.dimensionalMeasurements?.filter(m => m.passFail === 'Pass').length || 0}
                                      </span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span>Failed:</span>
                                      <span className="font-medium text-red-600">
                                        {report.dimensionalMeasurements?.filter(m => m.passFail === 'Fail').length || 0}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                <div>
                                  <h4 className="font-semibold text-gray-900 mb-2">Cosmetic Checks</h4>
                                  <div className="text-xs space-y-1">
                                    <div className="flex justify-between">
                                      <span>Total Checks:</span>
                                      <span className="font-medium">{report.cosmeticChecks?.length || 0}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span>Passed:</span>
                                      <span className="font-medium text-green-600">
                                        {report.cosmeticChecks?.filter(c => c.result === 'Ok').length || 0}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                <div>
                                  <h4 className="font-semibold text-gray-900 mb-2">Quick Actions</h4>
                                  <div className="flex gap-2">
                                    <button 
                                      className="text-xs bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 transition-colors"
                                      onClick={() => handlePreview(report)}
                                    >
                                      View Details
                                    </button>
                                    
                                  </div>
                                </div>
                              </div>
                            </td>
                          </motion.tr>
                        )}
                      </AnimatePresence>
                    </React.Fragment>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
          
          {/* Enhanced Empty State */}
          {filteredAndSortedReports.length === 0 && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              {loading ? (
                <div className="flex flex-col items-center justify-center gap-3">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  <p className="text-gray-500">Loading FAI reports...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-4">
                  <FileText className="text-gray-300" size={48} />
                  <div>
                    <p className="text-gray-500 text-lg font-medium">No FAI reports found</p>
                    <p className="text-gray-400 text-sm">
                      {searchTerm || statusFilter !== 'ALL' || dateFilter !== 'ALL'
                        ? 'Try adjusting your search or filters' 
                        : 'Create your first FAI report to get started'
                      }
                    </p>
                  </div>
                  {!searchTerm && statusFilter === 'ALL' && dateFilter === 'ALL' && (
                    <QuickActionButton
                      icon={Plus}
                      label="Create First Report"
                      onClick={handleCreateNew}
                      variant="success"
                    />
                  )}
                </div>
              )}
            </motion.div>
          )}
        </motion.div>

        {/* Enhanced Summary Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-6 text-center text-sm text-gray-600 bg-white/50 backdrop-blur-sm rounded-xl p-4"
        >
          <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
            <div>
              Showing <span className="font-semibold text-blue-600">{filteredAndSortedReports.length}</span> of{' '}
              <span className="font-semibold text-gray-900">{reports.length}</span> reports
            </div>
            <div className="flex items-center gap-4 text-xs">
              {searchTerm && (
                <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded">Search: "{searchTerm}"</span>
              )}
              {statusFilter !== 'ALL' && (
                <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded">Status: {statusFilter}</span>
              )}
              {dateFilter !== 'ALL' && (
                <span className="bg-green-100 text-green-700 px-2 py-1 rounded">Period: {dateFilter}</span>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default FAIDash;