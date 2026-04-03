import React, { useState, useEffect, lazy, Suspense } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  ClipboardList,
  Package,
  FileCheck,
  ArrowLeft,
  Eye,
  RefreshCw,
  Edit,
  BarChart3,
  FileText,
  CheckCircle,
  XCircle,
  User,
  Factory,
  Play,
  CheckSquare,
  Calendar,
  MessageCircle
} from "lucide-react";
import { fetchLineGroups } from "../components/forum/Api/forumapi";
import { userAPI } from "../components/dashboards/admin/userAPI";
import { useNavigate } from "react-router-dom";
import FAIDash from "../components/comform/FAIDash";

// Lazy-loaded form components
const RenewSys = lazy(() => import("../components/comform/RenewSys"));
const MaterialInspectionForm = lazy(() => import("../components/comform/MaterialInspectionForm"));
const ProductAuditForm = lazy(() => import("../components/comform/ProductAuditForm"));
const OperatorDashboard = lazy(() => import("../components/comform/OperatorDashboard"));
const InspectionPreview = lazy(() => import("../pages/InspectionPreview"));
const ForumThreadView = lazy(() => import("../components/forum/ForumThreadView"));

// Form types for Supervisor
const FORM_TYPES = [
  {
    id: "formA",
    name: "InProcess & Final Inspection Report For POE Encapsulant",
    label: "POE ENCAPSULATION",
    icon: ClipboardList,
    component: RenewSys,
  },
  {
    id: "formB",
    name: "Material Inspection Report For EPE Encapsulant",
    label: "EPE ENCAPSULATION",
    icon: Package,
    component: MaterialInspectionForm,
  },
  {
    id: "formC",
    name: "Back Sheet Inspection Report",
    label: "BACK SHEET INSPECTION",
    icon: FileCheck,
    component: ProductAuditForm,
  },
  // {
  //   id: "formD",
  //   name: "Production Planning Dashboard",
  //   label: "PRODUCTION PLANNING",
  //   icon: Factory,
  //   component: OperatorDashboard,
  // },
  {
    id: "8d",
    name: "8D Problem Solving",
    label: "8D PROBLEM SOLVING",
    icon: CheckCircle,
    description: "Case / Issue Management",
    category: "Quality Management",
    action: (navigate) => navigate('/forms/8d')
  },

  {
    id: "formD",
    name: "First Article Inspection",
    label: "FIRST ARTICLE INSPECTION", 
    icon: Factory,
    component: FAIDash,
    action: (navigate) => navigate('/faidash') // Add this action
  },
];

const statusClasses = {
  OPEN: "bg-yellow-100 text-yellow-800",
  SUBMITTED: "bg-blue-100 text-blue-800",
  APPROVED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
};

const STATUS_MAP = {
  1: "OPEN",
  2: "SUBMITTED",
  3: "APPROVED",
  4: "REJECTED",
};

const PAGE_SIZES = [5, 10, 15, 20, 30, 50, 75, 100];

export default function RenewSysDashboard() {
  const [selectedFormType, setSelectedFormType] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [inspectionRows, setInspectionRows] = useState([]);
  const [filteredRows, setFilteredRows] = useState([]);
  const [stats, setStats] = useState([]);
  const [activeFilter, setActiveFilter] = useState(null);
  const [sortOrder, setSortOrder] = useState("desc");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [editInspectionId, setEditInspectionId] = useState(null);
  const [showOperatorDashboard, setShowOperatorDashboard] = useState(false);
  const [lineGroups, setLineGroups] = useState([]);
  const [lineGroupsLoading, setLineGroupsLoading] = useState(true);
  const [chatContext, setChatContext] = useState({ open: false, group: null });
  const [allUsersDirectory, setAllUsersDirectory] = useState([]);
  
  const navigate = useNavigate();

  // User is always Supervisor/Manager in this dashboard
  const user = JSON.parse(localStorage.getItem("user"));
  const userEmail = user?.email;
  const isHOD = userEmail === "ip.hod@renewsys.com";
  const userField = (user?.field || "").toLowerCase();
  const isSiteSupervisor =
    userField === "site-supervisor" ||
    (user?.role || "").toLowerCase() === "site_supervisor";

  // Analytics State
  const [allInspections, setAllInspections] = useState([]);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  // Compute analytics
  const totalInspections = allInspections.length;
  const globalSubmitted = allInspections.filter((i) => i.status === "SUBMITTED").length;
  const globalApproved = allInspections.filter((i) => i.status === "APPROVED").length;
  const globalRejected = allInspections.filter((i) => i.status === "REJECTED").length;

  const formStats = FORM_TYPES.filter(form => form.id !== "8d").map((form) => {
    const items = allInspections.filter((i) => i.formName === form.name);
    return {
      ...form,
      total: items.length,
      submitted: items.filter((i) => i.status === "SUBMITTED").length,
      approved: items.filter((i) => i.status === "APPROVED").length,
      rejected: items.filter((i) => i.status === "REJECTED").length,
    };
  });

  // Fetch ALL inspection data for analytics
  useEffect(() => {
    const fetchAllInspections = async () => {
      try {
        setLoadingAnalytics(true);
        const res = await axios.get("https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data");
        if (res.data.success) {
          const allData = res.data.data
            .map((item) => {
              try {
                const json = JSON.parse(item.jsonContent);
                return {
                  id: item.id,
                  formName: json.formName,
                  status: item.status || "OPEN",
                  jsonContent: json,
                };
              } catch (e) {
                console.warn("Invalid JSON in record:", item.id, e);
                return null;
              }
            })
            .filter(Boolean);
          setAllInspections(allData);
        }
      } catch (error) {
        console.error("Error fetching all inspections for analytics:", error);
      } finally {
        setLoadingAnalytics(false);
      }
    };
    fetchAllInspections();
  }, []);

  useEffect(() => {
    const loadLineGroups = async () => {
      try {
        setLineGroupsLoading(true);
        const groups = await fetchLineGroups();
        setLineGroups(Array.isArray(groups) ? groups : []);
      } catch (error) {
        console.error("Error loading line groups:", error);
      } finally {
        setLineGroupsLoading(false);
      }
    };
    loadLineGroups();
  }, []);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const res = await userAPI.getAll();
        setAllUsersDirectory(res.data || []);
      } catch (error) {
        console.error("Error loading users:", error);
      }
    };
    loadUsers();
  }, []);

  // Handlers
  const handleOpenForm = () => {
    setEditInspectionId(null);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditInspectionId(null);
    loadData();
  };

  const handleClosePreview = () => {
    setPreviewData(null);
    loadData();
  };

  const handleView = (rowData) => {
    setPreviewData({
      jsonContent: rowData.jsonContent,
      id: rowData.id,
      status: rowData.status,
      approvedBy: rowData.approvedBy,
      approvedAt: rowData.approvedAt,
      approvalComment: rowData.approvalComment,
      rejectedBy: rowData.rejectedBy,
      rejectedAt: rowData.rejectedAt,
      rejectionComment: rowData.rejectionComment,
    });
  };

  const handleChatClick = (rowData) => {
    const group = resolveLineGroup(rowData.jsonContent);
    if (!group) {
      alert("No line chat group is configured for this inspection.");
      return;
    }
    const userEmailLower = (userEmail || "").toLowerCase();
    if (
      !isSiteSupervisor &&
      (
        !userEmailLower ||
        !Array.isArray(group.members) ||
        !group.members.some((member) => (member || "").toLowerCase() === userEmailLower)
      )
    ) {
      alert("You do not belong to this line's chat group.");
      return;
    }
    openChatForGroup(group);
  };

  const handleFilterClick = (statId) => {
    setActiveFilter(activeFilter === statId ? null : statId);
  };

  const handleBackToForms = () => {
    setSelectedFormType(null);
    setActiveFilter(null);
    setSearchQuery("");
    setCurrentPage(1);
    setInspectionRows([]);
    setStats([]);
  };

  const getNextPendingStep = (jsonContent) => {
    if (!jsonContent.rows) return 1;
    for (let i = 1; i <= 20; i++) {
      const sn = i.toString();
      const row = jsonContent.rows[sn];
      if (!row || !row.actual || row.actual.trim() === "") return i;
    }
    return 1;
  };

  const handleEdit = (rowData) => {
    setEditInspectionId(rowData.id);
    setShowForm(true);
  };

  // Handle Production Planning click - redirect to OperatorDashboard
  const handleProductionPlanning = () => {
    setShowOperatorDashboard(true);
  };

  const handleBackToRenewSys = () => {
    setShowOperatorDashboard(false);
  };

  // Enhanced handleCheckIn function with 8D support
  // Enhanced handleCheckIn function with 8D and FAIDash support
const handleCheckIn = (form) => {
  // If it's the 8D form or FAIDash, navigate directly
  if (form.id === "8d" || form.id === "formD") {
    if (form.action) {
      form.action(navigate);
    }
    return;
  }
  
  // For other forms, use the existing pattern
  setSelectedFormType(form);
};

  const loadData = async () => {
    if (!selectedFormType) return;
    try {
      setIsLoading(true);
      const res = await axios.get("https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data");
      if (res.data.success) {
        let allData = res.data.data;
        
        // HOD should NOT see OPEN records
        if (isHOD) {
          allData = allData.filter(d => d.status !== "OPEN");
        }
        
        const rows = allData
          .map((item) => {
            try {
              const json = JSON.parse(item.jsonContent);
              if (json.formName === selectedFormType.name) {
                return {
                  id: item.id,
                  formName: json.formName,
                  status: item.status || "OPEN",
                  reviewer: item.approvedBy || item.rejectedBy || "-",
                  jsonContent: json,
                  approvedBy: item.approvedBy,
                  approvedAt: item.approvedAt,
                  approvalComment: item.approvalComment,
                  rejectedBy: item.rejectedBy,
                  rejectedAt: item.rejectedAt,
                  rejectionComment: item.rejectionComment,
                };
              }
              return null;
            } catch (e) {
              console.warn("Invalid JSON in record:", item.id, e);
              return null;
            }
          })
          .filter(Boolean);
        setInspectionRows(rows);
        updateStats(rows);
      }
    } catch (error) {
      console.error("Error fetching inspection data:", error);
      alert("Failed to load inspection data: " + (error.message || "Unknown error"));
    } finally {
      setIsLoading(false);
    }
  };

  const updateStats = (rows) => {
    const open = rows.filter(r => r.status === "OPEN").length;
    const submitted = rows.filter(r => r.status === "SUBMITTED").length;
    const approved = rows.filter(r => r.status === "APPROVED").length;
    const rejected = rows.filter(r => r.status === "REJECTED").length;
    setStats([
      { id: 1, label: "OPEN ", value: open, description: "Inspection forms in progress", icon: ClipboardList, bgColor: "from-yellow-300 to-yellow-200" },
      { id: 2, label: "SUBMITTED ", value: submitted, description: "Forms submitted for review", icon: ClipboardList, bgColor: "from-blue-300 to-blue-200" },
      { id: 3, label: "APPROVED ", value: approved, description: "Successfully approved inspection reports", icon: CheckCircle, bgColor: "from-green-300 to-green-200" },
      { id: 4, label: "REJECTED", value: rejected, description: "Rejected inspection reports", icon: XCircle, bgColor: "from-red-300 to-red-200" },
    ]);
  };

  const userEmailLower = (userEmail || "").toLowerCase();

  const resolveLineGroup = (jsonContent) => {
    if (!jsonContent) return null;
    if (jsonContent.lineGroupId) {
      const byId = lineGroups.find((group) => group.groupId === jsonContent.lineGroupId);
      if (byId) return byId;
    }
    if (jsonContent.line) {
      return lineGroups.find(
        (group) => group.lineCode && group.lineCode.toUpperCase() === jsonContent.line.toUpperCase()
      );
    }
    return null;
  };

  const closeChat = () => setChatContext({ open: false, group: null });

  const openChatForGroup = (group) => {
    setChatContext({ open: true, group });
  };

  const totalFilteredCount = inspectionRows.filter(row => {
    if (searchQuery.trim() !== "") {
      const q = searchQuery.trim().toLowerCase();
      const { id, jsonContent } = row;
      const { checkedBy, checkedDate, product, workOrder, rollNo } = jsonContent || {};
      const matchesSearch = (
        id.toString().includes(q) ||
        (checkedBy && checkedBy.toLowerCase().includes(q)) ||
        (checkedDate && checkedDate.includes(q)) ||
        (product && product.toLowerCase().includes(q)) ||
        (workOrder && workOrder.toLowerCase().includes(q)) ||
        (rollNo && rollNo.toLowerCase().includes(q))
      );
      if (!matchesSearch) return false;
    }
    if (activeFilter !== null) {
      const status = STATUS_MAP[activeFilter];
      if (row.status !== status) return false;
    }
    return true;
  }).length;

  const totalPages = Math.ceil(totalFilteredCount / itemsPerPage);

  // Apply filters, sort, paginate
  useEffect(() => {
    let result = [...inspectionRows];
    if (searchQuery.trim() !== "") {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(row => {
        const { id, jsonContent } = row;
        const { checkedBy, checkedDate, product, workOrder, rollNo } = jsonContent || {};
        return (
          id.toString().includes(q) ||
          (checkedBy && checkedBy.toLowerCase().includes(q)) ||
          (checkedDate && checkedDate.includes(q)) ||
          (product && product.toLowerCase().includes(q)) ||
          (workOrder && workOrder.toLowerCase().includes(q)) ||
          (rollNo && rollNo.toLowerCase().includes(q))
        );
      });
    }
    if (activeFilter !== null) {
      const status = STATUS_MAP[activeFilter];
      result = result.filter(row => row.status === status);
    }
    result.sort((a, b) => sortOrder === "asc" ? a.id - b.id : b.id - a.id);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedResult = result.slice(startIndex, startIndex + itemsPerPage);
    setFilteredRows(paginatedResult);
  }, [inspectionRows, activeFilter, sortOrder, searchQuery, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilter, searchQuery, sortOrder, itemsPerPage]);

  useEffect(() => {
    if (selectedFormType) {
      loadData();
    }
  }, [selectedFormType]);

  // RENDER UI - Show OperatorDashboard when production planning is clicked
  if (showOperatorDashboard) {
    return (
      <div>
        <Suspense fallback={<div className="p-6 text-center">Loading Operator Dashboard...</div>}>
          <OperatorDashboard />
        </Suspense>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {/* Main Dashboard (Cards + Analytics) - FOR SUPERVISOR/MANAGER */}
      {!selectedFormType && !showForm && !previewData && (
        <motion.div
          key="main-dashboard"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="px-6 pt-24 pb-12 bg-gray-50 min-h-screen"
        >
          {/* Header with User Info */}
          <div className="mb-10 text-center">
            <div className="flex items-center justify-center mb-4">
              <User className="h-6 w-6 text-blue-600 mr-2" />
              <span className="text-lg font-semibold text-blue-600">
                {isHOD ? "HOD Dashboard" : "Initiator Dashboard"}
              </span>
            </div>
            <h1 className="text-3xl font-bold text-[#0D2240] mb-2">In Process FIR Dashboard</h1>
            <p className="text-gray-600">
              Select a form type to begin inspection or production planning.
            </p>
          </div>

          {/* Form Cards - Now includes 8D */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {FORM_TYPES.map((form, i) => (
              <motion.div
                key={form.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1, type: "spring", stiffness: 300, damping: 24 }}
                whileHover={{ y: -8, boxShadow: "0 12px 20px -8px rgba(0,0,0,0.12)" }}
                whileTap={{ scale: 0.99 }}
                onClick={() => handleCheckIn(form)}
                className={`bg-white rounded-xl shadow-md p-6 flex flex-col items-center justify-center text-center cursor-pointer border border-gray-200 ${
                  form.id === "formD" ? "ring-2 ring-blue-500" : 
                  form.id === "8d" ? "ring-2 ring-purple-500" : ""
                }`}
              >
                <form.icon size={40} className={`mb-4 ${
                  form.id === "formD" ? "text-blue-600" : 
                  form.id === "8d" ? "text-purple-600" : "text-blue-600"
                }`} />
                <h3 className="text-xl font-semibold text-black">{form.label}</h3>
                <p className="text-sm text-black mt-2">
                  {form.id === "formD" 
                    ? "Manage production work orders and assignments" 
                    : form.id === "8d"
                    ? "Case / Issue Management System"
                    : isHOD ? "Review submissions" : "Manage & create inspections"
                  }
                </p>
                {!isHOD && (
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCheckIn(form);
                    }}
                    className={`mt-6 px-10 py-2 text-white text-sm font-medium rounded-lg transition shadow flex items-center ${
                      form.id === "formD" 
                        ? "bg-green-600 hover:bg-green-700" 
                        : form.id === "8d"
                        ? "bg-purple-600 hover:bg-purple-700"
                        : "bg-blue-500 hover:bg-blue-600"
                    }`}
                  >
                    {form.id === "formD" ? (
                      <>
                        {/* <Play className="h-4 w-4 mr-2" /> */}
                       [✓] F A I
                      </>
                    ) : form.id === "8d" ? (
                      "Go to 8D"
                    ) : (
                      "[✓] Check In"
                    )}
                  </motion.button>
                )}
              </motion.div>
            ))}
          </div>

          {/* Analytics Section */}
          {!isHOD && (
            <div className="mb-12">
              <div className="flex items-center mb-6">
                <BarChart3 className="text-indigo-600 mr-2" size={24} />
                <h2 className="text-2xl font-bold text-[#0D2240]">Inspection Analytics</h2>
              </div>

              {/* Global Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                {[
                  { label: "Total Inspections", value: totalInspections, icon: FileText, color: "text-gray-600", bg: "bg-gray-100" },
                  { label: "Submitted", value: globalSubmitted, icon: FileText, color: "text-blue-600", bg: "bg-blue-100" },
                  { label: "Approved", value: globalApproved, icon: CheckCircle, color: "text-green-600", bg: "bg-green-100" },
                  { label: "Rejected", value: globalRejected, icon: XCircle, color: "text-red-600", bg: "bg-red-100" },
                ].map((item, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + idx * 0.1 }}
                    whileHover={{ y: -4 }}
                    className={`bg-white p-4 rounded-lg shadow text-center ${item.bg}`}
                  >
                    <div className={`mx-auto w-8 h-8 rounded-full ${item.bg} flex items-center justify-center mb-2`}>
                      <item.icon size={20} className={item.color} />
                    </div>
                    <p className="text-sm text-gray-600">{item.label}</p>
                    <p className="text-2xl font-bold text-gray-800">{item.value}</p>
                  </motion.div>
                ))}
              </div>

              {/* Per-Form Stats Table */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
                className="bg-white rounded-lg shadow p-6"
              >
                <h3 className="text-lg font-semibold text-gray-800 mb-4">By Inspection Type</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="pb-2 text-left">Form Type</th>
                        <th className="pb-2 text-center">Total</th>
                        <th className="pb-2 text-center">Submitted</th>
                        <th className="pb-2 text-center">Approved</th>
                        <th className="pb-2 text-center">Rejected</th>
                      </tr>
                    </thead>
                    <tbody>
                      {formStats.map((stat, idx) => (
                        <motion.tr
                          key={stat.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.8 + idx * 0.05 }}
                          className={idx < formStats.length - 1 ? "border-b hover:bg-gray-50" : "hover:bg-gray-50"}
                        >
                          <td className="py-3 font-medium text-black">{stat.label}</td>
                          <td className="py-3 text-center">{stat.total}</td>
                          <td className="py-3 text-center text-blue-600">{stat.submitted}</td>
                          <td className="py-3 text-center text-green-600">{stat.approved}</td>
                          <td className="py-3 text-center text-red-600">{stat.rejected}</td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            </div>
          )}
        </motion.div>
      )}

      {/* Form Creation View */}
      {showForm && selectedFormType && (
        <motion.div
          key="form-view"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
        >
          <Suspense fallback={<div className="p-6 text-center">Loading form...</div>}>
            <selectedFormType.component
              onClose={handleCloseForm}
              editInspectionId={editInspectionId}
              userLine={null}
            />
          </Suspense>
        </motion.div>
      )}

      {/* Preview View */}
      {previewData && (
        <motion.div
          key="preview-view"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.25 }}
        >
          <Suspense fallback={<div className="p-6 text-center">Loading preview...</div>}>
            <InspectionPreview
              formData={previewData.jsonContent}
              inspectionId={previewData.id}
              status={previewData.status}
              approvedBy={previewData.approvedBy}
              approvedAt={previewData.approvedAt}
              approvalComment={previewData.approvalComment}
              rejectedBy={previewData.rejectedBy}
              rejectedAt={previewData.rejectedAt}
              rejectionComment={previewData.rejectionComment}
              onClose={handleClosePreview}
            />
          </Suspense>
        </motion.div>
      )}

      {/* List View (After selecting a form type) */}
      {selectedFormType && !showForm && !previewData && (
        <motion.div
          key="list-view"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
          className="px-6 pt-24 pb-12 bg-gray-50 min-h-screen"
        >
          {/* Header */}
          <div className="mb-6 flex items-center justify-between">
            <motion.button
              whileHover={{ x: -4 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleBackToForms}
              className="flex items-center text-blue-600 hover:text-blue-800 font-medium"
            >
              <ArrowLeft size={18} className="mr-1" /> Back to Forms
            </motion.button>
            {/* Only show Start button for Supervisor (not HOD) */}
            {!isHOD && (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition"
                onClick={handleOpenForm}
              >
                Start {selectedFormType.label}
              </motion.button>
            )}
          </div>
          
          {/* Header Title */}
          <div className="text-center mb-6">
            <div className="flex items-center justify-center mb-4">
              <User className="h-6 w-6 text-blue-600 mr-2" />
              <span className="text-lg font-semibold text-blue-600">
                {isHOD ? "HOD Dashboard" : "Site Supervisor Dashboard"}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-[#0D2240] mb-2">{selectedFormType.label}</h2>
            <p className="text-gray-600">
              Manage and review inspection submissions.
            </p>
          </div>

          {/* Stats Cards for this form type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.id}
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                onClick={() => handleFilterClick(stat.id)}
                className={`bg-gradient-to-r ${stat.bgColor} text-black rounded-xl shadow-md p-5 flex flex-col justify-between transform hover:scale-105 hover:shadow-lg transition cursor-pointer relative ${
                  activeFilter === stat.id ? 'ring-4 ring-yellow-300' : ''
                }`}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="bg-white p-3 rounded-lg flex items-center justify-center">
                    <stat.icon size={28} className="text-[#0D2240]/90" />
                  </div>
                  <span className="text-xl font-semibold">{stat.label}</span>
                </div>
                <motion.p
                  className="text-3xl font-extrabold mb-1"
                  key={stat.value}
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 200 }}
                >
                  {stat.value}
                </motion.p>
                <p className="text-sm">{stat.description}</p>
                {activeFilter === stat.id && (
                  <span className="absolute top-2 right-2 bg-yellow-500 text-black text-xs px-2 py-1 rounded-full font-bold">
                    Active
                  </span>
                )}
              </motion.div>
            ))}
          </div>

          {activeFilter && (
            <div className="mt-4 text-center text-sm text-gray-600 mb-4">
              Showing only <strong>{stats.find(s => s.id === activeFilter)?.label}</strong> records
              <button
                className="ml-2 text-blue-600 hover:text-blue-800 underline"
                onClick={() => setActiveFilter(null)}
              >
                Clear filter
              </button>
            </div>
          )}

          {/* Filter Controls */}
          <div className="flex flex-wrap items-center gap-4 mt-6 p-4 bg-white rounded-lg shadow-sm">
            <div className="flex items-center">
              <label className="text-sm font-medium text-gray-700 mr-2 whitespace-nowrap">Search:</label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ID, Name, Product, Date..."
                className="px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-48"
              />
            </div>
            <div className="flex items-center">
              <label className="text-sm font-medium text-gray-700 mr-2 whitespace-nowrap">Rows per page:</label>
              <select
                value={itemsPerPage}
                onChange={(e) => setItemsPerPage(Number(e.target.value))}
                className="px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {PAGE_SIZES.map(size => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center">
              <label className="text-sm font-medium text-gray-700 mr-2 whitespace-nowrap">Sort by ID:</label>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="desc">Newest First</option>
                <option value="asc">Oldest First</option>
              </select>
            </div>
            <button
              onClick={loadData}
              disabled={isLoading}
              className="px-3 py-1.5 bg-gray-600 text-white rounded-md text-sm hover:bg-gray-700 transition disabled:bg-gray-400 ml-auto flex items-center gap-2"
            >
              <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
              {isLoading ? "Refreshing..." : "Refresh Data"}
            </button>
          </div>

          {/* Table */}
          <div className="bg-white shadow-md rounded-lg mt-4 overflow-hidden">
            <table className="min-w-full text-left">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-3 text-xs font-medium text-gray-700">DOC NO</th>
                  <th className="px-4 py-3 text-sm font-medium text-gray-700">Checked By</th>
                  <th className="px-4 py-3 text-sm font-medium text-gray-700">Product / Line</th>
                  <th className="px-4 py-3 text-sm font-medium text-gray-700">Created Date & Time</th>
                  <th className="px-4 py-3 text-sm font-medium text-gray-700">Status</th>
                  <th className="px-4 py-3 text-sm font-medium text-gray-700">Current Step</th>
                  <th className="px-4 py-3 text-sm font-medium text-gray-700">Reviewed By</th>
                  <th className="px-4 py-3 text-sm font-medium text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {isLoading ? (
                  <tr>
                    <td colSpan="8" className="px-4 py-8 text-center text-gray-500">
                      <div className="flex justify-center items-center gap-2">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                        Loading inspections...
                      </div>
                    </td>
                  </tr>
                ) : filteredRows.length > 0 ? (
                  filteredRows.map((row) => {
                    const { checkedBy, checkedDate, checkedTime, product, line, workOrder, rollNo } = row.jsonContent;
                    const createdAt = checkedDate && checkedTime ? `${checkedDate} ${checkedTime}` : "-";
                    const nextStep = row.status === "OPEN" ? getNextPendingStep(row.jsonContent) : null;
                    const lineGroupForRow = resolveLineGroup(row.jsonContent);
                    const canChat =
                      !!lineGroupForRow &&
                      userEmailLower &&
                      Array.isArray(lineGroupForRow.members) &&
                      lineGroupForRow.members.some(
                        (member) => (member || "").toLowerCase() === userEmailLower
                      );
                    return (
                      <tr key={row.id} className="hover:bg-gray-50">
                        <td className="px-4 py-4 font-medium">{row.id}</td>
                        <td className="px-4 py-4">{checkedBy || "-"}</td>
                        <td className="px-4 py-4">
                          <div className="text-sm">
                            <div className="font-medium">{product || "-"}</div>
                            <div className="text-gray-500">{line} • WO: {workOrder} • Roll: {rollNo}</div>
                          </div>
                        </td>
                        <td className="px-4 py-4">{createdAt}</td>
                        <td className="px-4 py-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusClasses[row.status] || 'bg-gray-100 text-gray-800'}`}>
                            {row.status}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          {!isHOD && row.status === "OPEN" && nextStep ? (
                            <button
                              onClick={() => handleEdit(row)}
                              className="px-3 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700 transition flex items-center gap-1"
                            >
                              <Edit size={12} />
                              Continue Step {nextStep}
                            </button>
                          ) : (
                            <span className="text-green-400 text-xs">Completed</span>
                          )}
                        </td>
                        <td className="px-4 py-4">{row.reviewer}</td>
                        <td className="px-4 py-4">
                          <button
                            className="px-3 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-700 transition flex items-center gap-1"
                            onClick={() => handleView(row)}
                          >
                            <Eye size={12} />
                            Preview
                          </button>
                          {canChat && (
                            <button
                              className="mt-2 px-3 py-1 bg-purple-500 text-white rounded text-xs hover:bg-purple-600 transition flex items-center gap-1"
                              onClick={() => handleChatClick(row)}
                            >
                              <MessageCircle size={12} />
                              Chat
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="8" className="px-4 py-8 text-center text-gray-500 italic">
                      No inspection records found.
                      {/* Only show "Start new inspection" for Supervisor, not HOD */}
                      {!isHOD && (
                        <button
                          className="ml-2 text-blue-600 hover:text-blue-800 underline"
                          onClick={handleOpenForm}
                        >
                          Start new inspection
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {filteredRows.length > 0 && (
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 px-4">
              <div className="text-sm text-gray-600">
                Showing {((currentPage - 1) * itemsPerPage) + 1}–
                {Math.min(currentPage * itemsPerPage, totalFilteredCount)} of {totalFilteredCount} results
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1.5 rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Previous
                </button>
                <div className="flex items-center gap-1">
                  {currentPage > 2 && (
                    <>
                      <button
                        onClick={() => setCurrentPage(1)}
                        className="px-3 py-1.5 rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                      >
                        1
                      </button>
                      {currentPage > 3 && <span className="px-1 text-gray-500">...</span>}
                    </>
                  )}
                  {currentPage > 1 && (
                    <button
                      onClick={() => setCurrentPage(currentPage - 1)}
                      className="px-3 py-1.5 rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                    >
                      {currentPage - 1}
                    </button>
                  )}
                  <button
                    className="px-3 py-1.5 rounded-md bg-blue-600 text-white"
                    disabled
                  >
                    {currentPage}
                  </button>
                  {currentPage < totalPages && (
                    <button
                      onClick={() => setCurrentPage(currentPage + 1)}
                      className="px-3 py-1.5 rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                    >
                      {currentPage + 1}
                    </button>
                  )}
                  {currentPage < totalPages - 1 && (
                    <>
                      {currentPage < totalPages - 2 && <span className="px-1 text-gray-500">...</span>}
                      <button
                        onClick={() => setCurrentPage(totalPages)}
                        className="px-3 py-1.5 rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                      >
                        {totalPages}
                      </button>
                    </>
                  )}
                </div>
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1.5 rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  Next
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          <div className="mt-4 text-sm text-gray-600 text-center">
            Showing {filteredRows.length} of {inspectionRows.length} total inspections
            {filteredRows.length > 0 && (
              <span className="ml-2">
                • Last updated: {new Date().toLocaleTimeString()}
              </span>
            )}
          </div>
        </motion.div>
      )}
      {chatContext.open && chatContext.group && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-400">Line Chat</p>
                <h3 className="text-lg font-semibold text-gray-900">
                  {chatContext.group.lineName ||
                    chatContext.group.groupName ||
                    chatContext.group.lineCode ||
                    "Line Group"}
                </h3>
              </div>
              <button
                onClick={closeChat}
                className="text-sm text-gray-500 hover:text-gray-800 px-3 py-1 rounded-md border border-gray-200"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <Suspense fallback={<div className="p-6 text-center text-gray-500">Loading chat...</div>}>
                <ForumThreadView
                  groupId={chatContext.group.groupId}
                  groupName={chatContext.group.lineName || chatContext.group.groupName}
                  isInDrawer
                  setForumDrawerOpen={closeChat}
                  username={user?.email || user?.username}
                  currentUser={user}
                  allUsers={allUsersDirectory}
                  onBack={closeChat}
                  memberEmails={chatContext.group?.members}
                />
              </Suspense>
            </div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}