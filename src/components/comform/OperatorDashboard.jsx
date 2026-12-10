import { API_ORIGIN, SOCKJS_OPTIONS } from '../../config/apiConfig';
import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";
import {
  ClipboardList,
  Play,
  Pause,
  CheckCircle,
  Clock,
  User,
  Factory,
  RefreshCw,
  Edit,
  Plus,
  AlertCircle,
  TrendingUp,
  Target,
  Users,
  Eye,
  BarChart3,
  List,
  Calendar,
  MessageCircle,
  X,
  Database,
  Search,
  Bell,
  BellRing,
  ArrowRightCircle
} from "lucide-react";
import ForumThreadView from "../forum/ForumThreadView";
import { fetchLineGroups } from "../forum/Api/forumapi";
import { userAPI } from "../dashboards/admin/userAPI";
import ProductionPlanningForm from "./ProductionPlanningForm";
import EditFormOperator from "./Editformoperator";
import WorkOrderDetailsModal from './WorkOrderDetailsModal';
import AnalyticsDashboard from './AnalyticsDashboard';
import SapSyncDialog from "./SapSyncDialog";
import SapAssignmentForm from "./SapAssignmentForm";
import SapListDashboard from "./SapListDashboard";

const statusClasses = {
  'UPCOMING': 'bg-gray-100 text-gray-800',
  'RUNNING': 'bg-blue-100 text-blue-800',
  'PAUSED': 'bg-yellow-100 text-yellow-800',
  'COMPLETED': 'bg-green-100 text-green-800',
  'FINISHED': 'bg-purple-100 text-purple-800'
};

const statusIcons = {
  'UPCOMING': Clock,
  'RUNNING': Play,
  'PAUSED': Pause,
  'COMPLETED': CheckCircle,
  'FINISHED': CheckCircle
};

// Component for Card View Input
const CardInputField = ({ order, onSave, displayRemainingQty }) => {
  const [inputValue, setInputValue] = useState('');

  const handleSave = () => {
    if (inputValue && inputValue > 0) {
      onSave(order.id, inputValue);
      setInputValue(''); // Clear only after successful save
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSave();
    }
  };

  return (
    <div className="w-full mt-3">
      <div className="flex flex-col gap-2">
        <input 
          type="number" 
          min="1" 
          max={displayRemainingQty}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Update quantity" 
          className="w-full px-2 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
        />
        
        <button 
          onClick={handleSave}
          disabled={!inputValue}
          className="w-full bg-green-500 text-white px-2 py-2 rounded-lg text-sm hover:bg-green-600 disabled:bg-gray-400 transition-colors"
        >
          Save Hourly Update
        </button>
      </div>
    </div>
  );
};

// Component for Table View Input  
const TableInputField = ({ order, onSave, lineRemainingQty }) => {
  const [inputValue, setInputValue] = useState('');

  const handleSave = () => {
    if (inputValue && inputValue > 0) {
      onSave(order.id, inputValue);
      setInputValue(''); // Clear only after successful save
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSave();
    }
  };

  return (
    <div className="flex gap-2 mt-2">
      {order.status !== 'PAUSED' && (
        <>
          <input 
            type="number" 
            min="1" 
            max={lineRemainingQty}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Add quantity" 
            className="flex-1 px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
          />
          <button 
            onClick={handleSave}
            disabled={!inputValue}
            className="bg-green-500 text-white px-2 py-1 rounded text-xs hover:bg-green-600 disabled:bg-gray-400 transition-colors"
          >
            Save
          </button>
        </>
      )}
    </div>
  );
};

export default function OperatorDashboard() {
  const [workOrders, setWorkOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editOrderId, setEditOrderId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'active', 'completed', 'finished'
  const [viewType, setViewType] = useState('table');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [currentView, setCurrentView] = useState('jobs'); // 'jobs' or 'analytics'

  // === SAP Form State ===
  const [sapDataForForm, setSapDataForForm] = useState(null);

  // === Chat & Line Group State (Your Feature) ===
  const [lineGroups, setLineGroups] = useState([]);
  const [lineGroupsLoading, setLineGroupsLoading] = useState(false);
  const [chatContext, setChatContext] = useState({ open: false, group: null, lineLabel: "" });
  const [allUsersDirectory, setAllUsersDirectory] = useState([]);

  const user = JSON.parse(localStorage.getItem("user"));
  const userName = user?.username || user?.name || '';
  const userField = user?.field || '';
  const userRole = user?.role || '';
  const userEmailLower = (user?.email || "").toLowerCase();
  const isSupervisor =
    userField?.toLowerCase() === 'site-supervisor' ||
    userRole?.toUpperCase() === 'SITE_SUPERVISOR';
  const roleToLineMap = { OPERATOR_POE: 'BE1', OPERATOR_EPE: 'BE2', OPERATOR_BE: 'BE6' };
  const userLine = isSupervisor
    ? 'SITE_SUPERVISOR'
    : (userField ? userField.toUpperCase() : (roleToLineMap[userRole?.toUpperCase()] || ''));

  // === SAP Assignment State ===
const [showSapAssignmentForm, setShowSapAssignmentForm] = useState(false);
const [sapAssignmentData, setSapAssignmentData] = useState(null);

  // Add with other state declarations
const [showSapSyncDialog, setShowSapSyncDialog] = useState(false);
const [showSapListDashboard, setShowSapListDashboard] = useState(false);
const [sapNotifications, setSapNotifications] = useState([]);
const [liveSapToast, setLiveSapToast] = useState(null);
const sapStompClientRef = useRef(null);

const loadSapNotifications = async () => {
  try {
    const res = await axios.get(`${API_ORIGIN}/api/sap/notifications?unreadOnly=true`);
    if (res.data?.success && Array.isArray(res.data.notifications)) {
      setSapNotifications(res.data.notifications);
    }
  } catch (err) {
    console.warn('SAP notifications fetch warning:', err?.message);
  }
};

const dismissSapNotification = async (notifId) => {
  setSapNotifications((prev) => prev.filter((n) => n.id !== notifId));
  if (liveSapToast?.id === notifId) {
    setLiveSapToast(null);
  }
  try {
    await axios.post(`${API_ORIGIN}/api/sap/notifications/${notifId}/read`);
  } catch (err) {
    console.warn('Failed to mark SAP notification read:', err?.message);
  }
};

const dismissAllSapNotifications = async () => {
  setSapNotifications([]);
  setLiveSapToast(null);
  try {
    await axios.post(`${API_ORIGIN}/api/sap/notifications/read-all`);
  } catch (err) {
    console.warn('Failed to mark all SAP notifications read:', err?.message);
  }
};

const handleAssignFromNotification = async (notif) => {
  const po = notif.productionOrder;
  try {
    const res = await axios.get(`${API_ORIGIN}/api/sap/data/order/${encodeURIComponent(po)}`);
    if (res.data?.success && res.data?.data) {
      await dismissSapNotification(notif.id);
      setSapAssignmentData(res.data.data);
      setShowSapAssignmentForm(true);
    } else {
      alert(res.data?.message || `Unable to load SAP details for order ${po}. Check SAP connectivity.`);
    }
  } catch (err) {
    console.error('Failed to open SAP order from notification:', err);
    alert(
      err.response?.data?.message ||
        `Unable to fetch order ${po} from SAP server. Ensure Renewsys Backend is updated and connected to SAP.`
    );
  }
};

useEffect(() => {
  if (!isSupervisor) return;

  loadSapNotifications();
  const pollInterval = setInterval(loadSapNotifications, 30000);

  let client = null;
  try {
    client = new Client({
      webSocketFactory: () => new SockJS(`${API_ORIGIN}/ws`, null, SOCKJS_OPTIONS),
      reconnectDelay: 5000,
      onConnect: () => {
        client.subscribe('/topic/sap-notifications', (msg) => {
          try {
            const payload = JSON.parse(msg.body);
            const notif = payload?.notification;
            if (payload?.type === 'SAP_ORDER_RELEASED' && notif) {
              setSapNotifications((prev) => {
                if (prev.some((x) => x.id === notif.id)) return prev;
                return [notif, ...prev];
              });
              setLiveSapToast(notif);
            }
          } catch (parseErr) {
            console.error('Error parsing SAP notification WebSocket event:', parseErr);
          }
        });
      },
      onStompError: (frame) => {
        console.warn('SAP WebSocket STOMP error:', frame);
      },
    });
    client.activate();
    sapStompClientRef.current = client;
  } catch (wsErr) {
    console.warn('Failed to connect SAP notification WebSocket:', wsErr);
  }

  return () => {
    clearInterval(pollInterval);
    if (client) {
      client.deactivate();
      sapStompClientRef.current = null;
    }
  };
}, [isSupervisor]);

  // === Load Line Groups ===
  useEffect(() => {
    const loadLineGroups = async () => {
      try {
        setLineGroupsLoading(true);
        const groups = await fetchLineGroups();
        setLineGroups(Array.isArray(groups) ? groups : []);
      } catch (error) {
        console.error("Failed to load line groups", error);
      } finally {
        setLineGroupsLoading(false);
      }
    };
    loadLineGroups();
  }, []);

  // === Load User Directory ===
  useEffect(() => {
    const loadUsersDirectory = async () => {
      try {
        const res = await userAPI.getAll();
        setAllUsersDirectory(res.data || []);
      } catch (error) {
        console.error("Failed to load users directory", error);
      }
    };
    loadUsersDirectory();
  }, []);

  // === FIXED: Improved Line Matching Helpers ===
  const normalizeLineKey = (value = "") =>
    value?.toString().replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

  const buildGroupKeySet = (group) => {
    const rawKeys = [group.lineCode, group.groupName, group.lineName, group.description];
    return new Set(rawKeys.map(normalizeLineKey).filter(Boolean));
  };

  // ✅ FIXED: Better line group matching that handles BE-1, BE1, BE-2, BE2, etc.
  const findGroupForSpecificLine = (line) => {
    if (!line) return null;
    
    const normalizedLine = normalizeLineKey(line);
    console.log(`🔍 Looking for group for line: ${line} (normalized: ${normalizedLine})`);
    
    const group = lineGroups.find(candidateGroup => {
      const groupKeys = buildGroupKeySet(candidateGroup);
      const hasMatch = groupKeys.has(normalizedLine);
      
      if (hasMatch) {
        console.log(`✅ Found matching group:`, candidateGroup);
      }
      
      return hasMatch;
    });
    
    if (!group) {
      console.log(`❌ No group found for line: ${line} (normalized: ${normalizedLine})`);
      console.log(`Available groups:`, lineGroups.map(g => ({
        lineCode: g.lineCode,
        groupName: g.groupName,
        lineName: g.lineName,
        keys: Array.from(buildGroupKeySet(g))
      })));
    }
    
    return group;
  };

  const userHasChatAccess = (group) => {
    if (!group) return false;
    if (isSupervisor) return true;
    if (!userEmailLower) return false;
    
    const hasAccess = (group.members || []).some(member => 
      (member || "").toLowerCase() === userEmailLower
    );
    
    console.log(`🔐 User ${userEmailLower} access to group ${group.groupName}: ${hasAccess}`);
    console.log(`Group members:`, group.members);
    
    return hasAccess;
  };

  // ✅ FIXED: handleChatLaunch with better error handling and logging
  const handleChatLaunch = (order, specificLine = null) => {
    let group = null;
    let displayLine = "";

    console.log(`💬 Chat launch triggered:`, { 
      orderId: order?.id, 
      specificLine, 
      userLine, 
      userEmail: userEmailLower 
    });

    if (specificLine) {
      // Use specific line (e.g., BE1 or BE2 from card/table row)
      group = findGroupForSpecificLine(specificLine);
      displayLine = specificLine;
    } else {
      // Fallback to order's assigned line
      const lineToUse = order?.assignedLine || userLine;
      group = findGroupForSpecificLine(lineToUse);
      displayLine = lineToUse;
    }

    console.log(`📞 Chat group result:`, { group, displayLine });

    if (!group) {
      const lineLabel = displayLine ? `line ${displayLine}` : "this work order";
      alert(`No chat group configured for ${lineLabel}. Please contact administrator.`);
      return;
    }

    if (!userHasChatAccess(group)) {
      alert(`You do not have access to ${group.lineName || group.groupName || displayLine}'s chat group.`);
      return;
    }

    setChatContext({
      open: true,
      group,
      lineLabel: group.lineName || group.groupName || displayLine || "Line Group",
    });
    
    console.log(`✅ Chat opened successfully for: ${displayLine}`);
  };

  const closeChat = () => setChatContext({ open: false, group: null, lineLabel: "" });

  // === Filters ===
  const [dateFilter, setDateFilter] = useState('today'); // 'all', 'today', 'tomorrow', 'thisWeek', 'nextWeek'
  const [selectedLineFilter, setSelectedLineFilter] = useState('all');
  const [availableLines, setAvailableLines] = useState([]);

  // ✅ NEW: Helper function to check if start button should be enabled based on job start date
  const canStartWorkBasedOnDate = (order) => {
    if (!order.jobStartDate) return true; // If no start date, allow starting
    
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Start of today
    
    const jobStartDate = new Date(order.jobStartDate);
    jobStartDate.setHours(0, 0, 0, 0); // Start of job start date
    
    // Allow if job start date is today or in the past
    // Disable if job start date is tomorrow or in the future
    return jobStartDate <= today;
  };

  // ✅ NEW: Format date for display
  // ✅ UPDATED: Format date for display - SHOW ACTUAL DATE ONLY
  const formatJobStartDate = (dateString) => {
    if (!dateString) return 'Not set';
    
    try {
      const date = new Date(dateString);
      // Return just the date in locale format (e.g., "11/24/2024")
      return date.toLocaleDateString();
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Invalid date';
    }
  };

  // === Load Work Orders (Merged Logic) ===
  const loadWorkOrders = async () => {
    try {
      setIsLoading(true);
      const res = await axios.get(`${API_ORIGIN}/api/public/json-data`);
      if (res.data.success) {
        let allOrders = res.data.data
          .map(item => {
            try {
              const json = JSON.parse(item.jsonContent);
              if (json.formName === "Production Planning Form") {
                const lineContributions = json.lineContributions || [];
                const plannedQty = parseInt(json.rows?.plannedQty || json.rows?.["7"] || json.totalPlannedQty || "0");
                const completedQty = parseInt(json.rows?.completedQty || json.rows?.["8"] || "0");
                const totalCompletedFromLines = lineContributions.reduce((sum, cont) => sum + (parseInt(cont.completedQty) || 0), 0);
                const totalAssignedFromLines = lineContributions.reduce((sum, cont) => sum + (parseInt(cont.assignedQty) || parseInt(cont.completedQty) || 0), 0);
                const finalPlannedQty = plannedQty > 0 ? plannedQty : (totalAssignedFromLines > 0 ? totalAssignedFromLines : 1000);
                const finalCompletedQty = totalCompletedFromLines > 0 ? totalCompletedFromLines : completedQty;
                const allLinesCompleted = lineContributions.length > 0 && 
                  lineContributions.every(cont => {
                    const assigned = parseInt(cont.assignedQty) || parseInt(cont.completedQty) || 0;
                    const completed = parseInt(cont.completedQty) || 0;
                    return completed >= assigned && assigned > 0;
                  });
                const hasRunningLines = lineContributions.some(cont => cont.status === 'RUNNING');
                const hasPausedLines = lineContributions.some(cont => cont.status === 'PAUSED');
                const hasCompletedLines = lineContributions.some(cont => cont.status === 'COMPLETED' || cont.status === 'FINISHED');
                let mainOrderStatus = json.rows?.status || json.rows?.["9"] || "UPCOMING";
                if (allLinesCompleted) mainOrderStatus = "FINISHED";
                else if (hasRunningLines) mainOrderStatus = "RUNNING";
                else if (hasPausedLines) mainOrderStatus = "PAUSED";
                else if (hasCompletedLines) mainOrderStatus = "COMPLETED";
                else mainOrderStatus = "UPCOMING";
                if (finalCompletedQty >= finalPlannedQty && finalPlannedQty > 0) mainOrderStatus = "FINISHED";

                // ✅ FLATTEN: One entry per line contribution
                return lineContributions.map(contribution => {
                  const assigned = parseInt(contribution.assignedQty) || parseInt(contribution.completedQty) || 100;
                  const completed = parseInt(contribution.completedQty) || 0;
                  let lineStatus = contribution.status || "UPCOMING";
                  if (completed >= assigned && assigned > 0) lineStatus = "COMPLETED";

                  // ✅ FIXED: Extract job start date from the JSON data
                  // Try multiple possible fields where start date might be stored
                  const jobStartDate = json.rows?.jobStartDate || 
                                     json.rows?.startDate || 
                                     json.rows?.["10"] || // Field 10 might be start date
                                     json.rows?.orderDate || // Order date as fallback
                                     json.jobStartDate ||
                                     json.startDate ||
                                     json.eventStart || // From calendar integration
                                     json.checkedDate || // Creation date as last resort
                                     new Date().toISOString(); // Final fallback

                  return {
                    id: item.id,
                    orderNo: json.rows?.productionOrder || json.rows?.["2"] || `PP-${item.id}`,
                    productName: json.rows?.description || json.rows?.["5"] || "N/A",
                    customer: json.rows?.customer || "N/A",
                    estimatedQty: assigned,
                    assignedLine: contribution.line || "BE1",
                    status: mainOrderStatus,
                    currentCompletedQty: completed,
                    createdBy: json.checkedBy || "Unknown",
                    createdAt: json.checkedDate || new Date().toISOString(),
                    jobStartDate: jobStartDate, // ✅ ADD THIS LINE
                    jsonContent: json,
                    lineContributions: lineContributions,
                    operatorAssignedQty: assigned,
                    operatorCompletedQty: completed,
                    operatorStatus: lineStatus,
                    remainingQty: Math.max(0, assigned - completed),
                    isFullyCompleted: allLinesCompleted,
                    lineId: `${item.id}_${contribution.line}`
                  };
                });
              }
              return null;
            } catch (e) {
              console.error("❌ Error parsing item:", e);
              return null;
            }
          })
          .filter(Boolean)
          .flat();

        if (!isSupervisor) {
          allOrders = allOrders.filter(order => order.assignedLine === userLine);
        }

        allOrders.sort((a, b) => b.id - a.id);
        setWorkOrders(allOrders);
        applyFilters(allOrders, activeTab);
        if (allOrders.length > 0) {
          const lines = [...new Set(allOrders.map(order => order.assignedLine))].sort();
          setAvailableLines(lines);
        }

        // ✅ DEBUG: Log job start dates to see what we're getting
        console.log('📅 Job Start Dates Found:');
        allOrders.forEach(order => {
          console.log(`Order ${order.id}:`, {
            jobStartDate: order.jobStartDate,
            formatted: formatJobStartDate(order.jobStartDate),
            canStart: canStartWorkBasedOnDate(order)
          });
        });
      }
    } catch (error) {
      console.error("❌ Error loading work orders:", error);
      loadMockData();
    } finally {
      setIsLoading(false);
    }
  };

  const applyFilters = (orders, tab, lineFilter = selectedLineFilter, dateFilterType = dateFilter) => {
    let filtered = orders;
    
    // Status filtering
    if (tab === 'upcoming') {
      filtered = orders.filter(order => {
        if (isSupervisor) {
          return order.status === 'UPCOMING';
        } else {
          return order.operatorStatus === 'UPCOMING';
        }
      });
    } else if (tab === 'active') {
      filtered = orders.filter(order => {
        if (isSupervisor) {
          return order.status === 'RUNNING' || order.status === 'PAUSED';
        } else {
          return order.operatorStatus === 'RUNNING' || order.operatorStatus === 'PAUSED';
        }
      });
    } else if (tab === 'completed') {
      filtered = orders.filter(order => {
        if (isSupervisor) {
          return order.status === 'COMPLETED' || order.status === 'FINISHED' || order.isFullyCompleted;
        } else {
          return order.operatorStatus === 'COMPLETED' || order.operatorStatus === 'FINISHED';
        }
      });
    }
    
    // Line filtering (only for supervisors)
    if (lineFilter !== 'all') {
      filtered = filtered.filter(order => order.assignedLine === lineFilter);
    }
    
    // Date filtering
    if (dateFilterType !== 'all') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const nextWeek = new Date(today);
      nextWeek.setDate(nextWeek.getDate() + 7);
      const nextWeekEnd = new Date(nextWeek);
      nextWeekEnd.setDate(nextWeekEnd.getDate() + 7);
      
      filtered = filtered.filter(order => {
        const orderDate = new Date(order.createdAt);
        
        switch (dateFilterType) {
          case 'today':
            return orderDate >= today && orderDate < new Date(today.getTime() + 24 * 60 * 60 * 1000);
          case 'tomorrow':
            return orderDate >= tomorrow && orderDate < new Date(tomorrow.getTime() + 24 * 60 * 60 * 1000);
          case 'thisWeek':
            return orderDate >= today && orderDate <= nextWeek;
          case 'nextWeek':
            return orderDate >= nextWeek && orderDate <= nextWeekEnd;
          default:
            return true;
        }
      });
    }
    
    setFilteredOrders(filtered);
  };

  // === Mock Data ===
  const loadMockData = () => {
    const mockData = [
      {
        id: 937,
        orderNo: '937',
        productName: '$55 - $1hp',
        customer: 'Acme Corp',
        estimatedQty: 1000,
        assignedLine: 'BE1',
        status: 'UPCOMING',
        currentCompletedQty: 0,
        createdBy: 'supervisor',
        createdAt: new Date().toISOString(),
        jobStartDate: new Date().toISOString(), // Add jobStartDate to mock data
        lineContributions: [
          { line: 'BE1', assignedQty: 500, completedQty: 0, status: 'UPCOMING' },
          { line: 'BE2', assignedQty: 500, completedQty: 0, status: 'UPCOMING' }
        ],
        remainingQty: 1000,
        isFullyCompleted: false,
        operatorAssignedQty: 500,
        operatorCompletedQty: 0,
        operatorStatus: 'UPCOMING',
        lineId: '937_BE1'
      },
      {
        id: 938,
        orderNo: '938',
        productName: 'Test Product',
        customer: 'Test Corp',
        estimatedQty: 500,
        assignedLine: 'BE2',
        status: 'UPCOMING',
        currentCompletedQty: 0,
        createdBy: 'supervisor',
        createdAt: new Date().toISOString(),
        jobStartDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow's date
        lineContributions: [
          { line: 'BE2', assignedQty: 500, completedQty: 0, status: 'UPCOMING' }
        ],
        remainingQty: 500,
        isFullyCompleted: false,
        operatorAssignedQty: 500,
        operatorCompletedQty: 0,
        operatorStatus: 'UPCOMING',
        lineId: '938_BE2'
      }
    ];
    let filtered = mockData;
    if (!isSupervisor) {
      filtered = mockData.filter(order => order.assignedLine === userLine);
    }
    setWorkOrders(mockData);
    applyFilters(filtered, activeTab);
  };

  // === Core Effects ===
  useEffect(() => {
    loadWorkOrders();
  }, [isSupervisor, userLine]);

  useEffect(() => {
    if (workOrders.length > 0) {
      const lines = [...new Set(workOrders.map(order => order.assignedLine))].sort();
      setAvailableLines(lines);
    }
  }, [workOrders]);

  useEffect(() => {
    applyFilters(workOrders, activeTab, selectedLineFilter, dateFilter);
  }, [activeTab, workOrders, selectedLineFilter, dateFilter]);

  // === Action Logic (unchanged) ===
  const getCurrentActiveWork = () => {
    if (!isSupervisor) return workOrders.find(order => order.operatorStatus === 'RUNNING');
    return null;
  };

  const currentActiveWork = getCurrentActiveWork();
  const canStartNewWork = () => isSupervisor || !workOrders.some(order => order.operatorStatus === 'RUNNING');
  const canStartThisWork = (order) => {
    if (isSupervisor) return false;
    const displayStatus = order.operatorStatus;
    return canStartNewWork() && (displayStatus === 'UPCOMING' || displayStatus === 'PAUSED');
  };

  const canEditWorkOrder = (order) => {
    if (isSupervisor) return order.status !== 'FINISHED' && !order.isFullyCompleted;
    return order.operatorStatus !== 'COMPLETED' && order.operatorStatus !== 'FINISHED';
  };

  const handleCloseProductionForm = () => { 
    setShowCreateForm(false); 
    setEditOrderId(null); 
    setSapDataForForm(null); // Clear SAP data
    loadWorkOrders(); 
  };
  
  const handleCloseOperatorEditForm = () => { 
    setShowEditForm(false); 
    setEditOrderId(null); 
    loadWorkOrders(); 
  };

  const handleEditWorkOrder = (orderId) => {
    const order = workOrders.find(o => o.id === orderId);
    if (!order) return alert("❌ Order not found");
    if (!canEditWorkOrder(order)) return alert(isSupervisor ? "❌ This work is fully completed (FINISHED) and cannot be edited" : "❌ This work is already completed and cannot be edited");
    if (isSupervisor) { setEditOrderId(orderId); setShowCreateForm(true); setShowEditForm(false); }
    else { setEditOrderId(orderId); setShowEditForm(true); setShowCreateForm(false); }
  };

  const updateOrderStatus = async (orderId, newStatus, additionalData = {}) => {
    const order = workOrders.find(o => o.id === orderId);
    if (!order) return;
    const updatedJsonContent = {
      ...order.jsonContent,
      rows: { ...order.jsonContent.rows, status: newStatus, "9": newStatus, completedQty: additionalData.completedQty?.toString() || order.jsonContent.rows?.completedQty || order.jsonContent.rows?.["8"] },
      lineContributions: additionalData.lineContributions || order.jsonContent.lineContributions
    };
    await axios.put(`${API_ORIGIN}/api/public/json-data/${orderId}`, { jsonContent: JSON.stringify(updatedJsonContent) });
  };

  const handleSaveHourlyUpdate = async (orderId, newCompletedQty) => {
  if (!newCompletedQty || newCompletedQty <= 0) return alert("❌ Please enter a valid quantity");
  
  const order = workOrders.find(o => o.id === orderId);
  if (!order) return alert("❌ Order not found");

  const newCompleted = parseInt(newCompletedQty);
  const currentCompleted = order.operatorCompletedQty || 0;
  const totalCompleted = currentCompleted + newCompleted;
  const assignedQty = order.operatorAssignedQty || order.estimatedQty;

  if (totalCompleted > assignedQty) {
    return alert(`❌ Cannot exceed assigned quantity of ${assignedQty}. You can only add up to ${assignedQty - currentCompleted}`);
  }

  const updatedContributions = order.lineContributions.map(contribution =>
    contribution.line === userLine 
      ? { ...contribution, completedQty: totalCompleted }
      : contribution
  );

  const totalOrderCompleted = updatedContributions.reduce((sum, cont) => sum + (parseInt(cont.completedQty) || 0), 0);
  
  // ================================================
  // ✅ STEP 1: UPDATE MAIN TABLE (JsonData table)
  // ================================================
  await updateOrderStatus(orderId, order.status, { 
    completedQty: totalOrderCompleted, 
    lineContributions: updatedContributions 
  });

  // ================================================
  // ✅ STEP 2: UPDATE SAP TABLE (SapData table)
  // ================================================
  try {
    // Get the production order number (like RNW001, RNW002, etc.)
    const productionOrder = order.orderNo;
    
    if (productionOrder && productionOrder.trim() !== '') {
      console.log(`🔄 Updating SAP table for: ${productionOrder} with quantity: ${newCompleted}`);
      
      // Call SAP API to update completed quantity in SapData table
      const sapResponse = await axios.post(
        `${API_ORIGIN}/api/sap/update-completed/${productionOrder}`,
        {
          completedQty: newCompleted  // Send the NEW quantity added
        }
      );
      
      if (sapResponse.data.success) {
        console.log(`✅ Successfully updated SAP table:`, sapResponse.data);
      } else {
        console.warn(`⚠️ SAP update failed:`, sapResponse.data.message);
      }
    } else {
      console.warn(`⚠️ Not a valid SAP production order: ${productionOrder}`);
    }
  } catch (sapError) {
    console.error("❌ Error updating SAP table:", sapError);
    // Don't block the user, but log the error
  }

  // ================================================
  // ✅ STEP 3: RELOAD BOTH TABLES
  // ================================================
  loadWorkOrders(); // This reloads main table data
  
  alert(`✅ Hourly update saved to BOTH tables! Added: ${newCompleted}. Total: ${totalCompleted}/${assignedQty}`);
};

  const handleStartWork = async (orderId) => {
    if (!canStartNewWork()) return alert("❌ You already have an active work...");
    const order = workOrders.find(o => o.id === orderId);
    if (!order) return alert("❌ Order not found");
    
    // ✅ NEW: Check if start date is valid
    if (!canStartWorkBasedOnDate(order)) {
      alert(`⏳ This job is scheduled to start on ${new Date(order.jobStartDate).toLocaleDateString()}. You cannot start it yet.`);
      return;
    }
    
    const ordersToPause = workOrders.filter(o => o.assignedLine === userLine && o.operatorStatus === 'RUNNING' && o.id !== orderId);
    for (let o of ordersToPause) {
      const updated = o.lineContributions.map(c => c.line === userLine && c.status === 'RUNNING' ? { ...c, status: 'PAUSED' } : c);
      await updateOrderStatus(o.id, 'PAUSED', { lineContributions: updated });
    }
    const updated = order.lineContributions.map(c => c.line === userLine ? { ...c, status: 'RUNNING' } : c);
    await updateOrderStatus(orderId, 'RUNNING', { lineContributions: updated });
    loadWorkOrders();
    alert("✅ Work started successfully!");
  };

  const handlePauseWork = async (orderId) => {
    const order = workOrders.find(o => o.id === orderId);
    if (!order) return alert("❌ Order not found");
    const updated = order.lineContributions.map(c => c.line === userLine && c.status === 'RUNNING' ? { ...c, status: 'PAUSED' } : c);
    await updateOrderStatus(orderId, 'PAUSED', { lineContributions: updated });
    loadWorkOrders();
    alert("⏸️ Work paused successfully!");
  };

  const handleCompleteWork = async (orderId) => {
  const order = workOrders.find(o => o.id === orderId);
  if (!order) return;
  
  const updated = order.lineContributions.map(c => c.line === userLine && c.status === 'RUNNING' 
    ? { ...c, status: 'COMPLETED' } 
    : c);
  
  const allLinesCompleted = updated.every(cont => {
    const assigned = parseInt(cont.assignedQty) || 0;
    const completed = parseInt(cont.completedQty) || 0;
    return completed >= assigned;
  });
  
  const newMainStatus = allLinesCompleted ? 'FINISHED' : order.status;
  
  // ================================================
  // ✅ STEP 1: UPDATE MAIN TABLE (JsonData table)
  // ================================================
  await updateOrderStatus(orderId, newMainStatus, { lineContributions: updated });

  // ================================================
  // ✅ STEP 2: UPDATE SAP TABLE (SapData table)
  // ================================================
  try {
    const productionOrder = order.orderNo;
    
    if (productionOrder && productionOrder.trim() !== '') {
      // Calculate remaining quantity to complete (if any)
      const assigned = order.operatorAssignedQty || 0;
      const current = order.operatorCompletedQty || 0;
      const remainingQty = Math.max(0, assigned - current);
      
      if (remainingQty > 0) {
        console.log(`🔄 Completing SAP order ${productionOrder} with remaining: ${remainingQty}`);
        
        await axios.post(
          `${API_ORIGIN}/api/sap/update-completed/${productionOrder}`,
          { completedQty: remainingQty }
        );
        console.log(`✅ Final completion synced to SAP table for ${productionOrder}`);
      }
      
      // Also mark as COMPLETED in SAP if all done
      if (allLinesCompleted) {
        console.log(`🔄 Marking SAP order ${productionOrder} as COMPLETED`);
        
        await axios.post(
          `${API_ORIGIN}/api/sap/data`,
          {
            productionOrder: productionOrder,
            status: "COMPLETED"
          }
        );
      }
    }
  } catch (sapError) {
    console.error("❌ SAP table update failed on completion:", sapError);
  }

  // ================================================
  // ✅ STEP 3: RELOAD BOTH TABLES
  // ================================================
  loadWorkOrders();
  
  alert(allLinesCompleted ? 
    "✅ All work completed! Updated BOTH tables. Order marked as FINISHED." : 
    "✅ Your work completed! Updated BOTH tables."
  );
};

  const calculateStats = () => {
    if (isSupervisor) {
      const totalOrders = workOrders.length;
      const runningOrders = workOrders.filter(o => o.status === 'RUNNING').length;
      const pausedOrders = workOrders.filter(o => o.status === 'PAUSED').length;
      const completedOrders = workOrders.filter(o => o.status === 'COMPLETED').length;
      const finishedOrders = workOrders.filter(o => o.status === 'FINISHED' || o.isFullyCompleted).length;
      const upcomingOrders = workOrders.filter(o => o.status === 'UPCOMING').length;
      const totalEstimated = workOrders.reduce((sum, order) => sum + (order.estimatedQty || 0), 0);
      const totalCompleted = workOrders.reduce((sum, order) => sum + (order.currentCompletedQty || 0), 0);
      const overallProgress = totalEstimated > 0 ? Math.min(100, (totalCompleted / totalEstimated) * 100) : 0;
      return {
        userRole: 'supervisor',
        orderNo: 'Multiple Orders',
        status: 'OVERSEEING',
        estimatedQty: totalEstimated,
        completedQty: totalCompleted,
        progress: overallProgress,
        totalOrders,
        completedOrders,
        runningOrders,
        pausedOrders,
        finishedOrders,
        upcomingOrders,
        inProgressOrders: runningOrders + pausedOrders
      };
    } else {
      const totalOrders = filteredOrders.length;
      const completedOrders = filteredOrders.filter(o => o.operatorStatus === 'COMPLETED').length;
      const runningOrders = filteredOrders.filter(o => o.operatorStatus === 'RUNNING').length;
      const pausedOrders = filteredOrders.filter(o => o.operatorStatus === 'PAUSED').length;
      const estimatedQty = currentActiveWork?.operatorAssignedQty || 0;
      const completedQty = currentActiveWork?.operatorCompletedQty || 0;
      const progress = estimatedQty > 0 ? Math.min(100, (completedQty / estimatedQty) * 100) : 0;
      return {
        userRole: 'operator',
        orderNo: currentActiveWork?.orderNo || 'No Active Work',
        status: currentActiveWork?.operatorStatus || 'UPCOMING',
        estimatedQty: estimatedQty,
        completedQty: completedQty,
        progress: progress,
        totalOrders,
        completedOrders,
        runningOrders,
        pausedOrders
      };
    }
  };

  const stats = calculateStats();

  // === CardView ===
  const CardView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {filteredOrders.map((order) => {
        const displayEstimatedQty = order.operatorAssignedQty || order.estimatedQty || 0;
        const displayCompletedQty = order.operatorCompletedQty || order.currentCompletedQty || 0;
        const displayRemainingQty = order.remainingQty || Math.max(0, displayEstimatedQty - displayCompletedQty);
        const displayStatus = order.operatorStatus || order.status;
        const progressPercentage = displayEstimatedQty > 0 ? Math.min(100, (displayCompletedQty / displayEstimatedQty) * 100) : 0;
        
        let finalDisplayStatus = displayStatus;
        let displayText = finalDisplayStatus;

        // Map status to display text
        if (finalDisplayStatus === 'COMPLETED' || finalDisplayStatus === 'FINISHED') displayText = 'CLOSED';
        else if (finalDisplayStatus === 'RUNNING') displayText = 'IN-PROGRESS';
        else if (finalDisplayStatus === 'UPCOMING') displayText = 'OPEN';
        else if (finalDisplayStatus === 'PAUSED') displayText = 'PAUSED';

        // Auto-correct status based on progress
        if (progressPercentage >= 100 && finalDisplayStatus === 'UPCOMING') { 
          finalDisplayStatus = 'COMPLETED'; 
          displayText = 'CLOSED'; 
        }
        if (progressPercentage > 0 && progressPercentage < 100 && finalDisplayStatus === 'UPCOMING') { 
          finalDisplayStatus = 'RUNNING'; 
          displayText = 'IN-PROGRESS'; 
        }
        if (order.isFullyCompleted && finalDisplayStatus === 'UPCOMING') { 
          finalDisplayStatus = 'COMPLETED'; 
          displayText = 'CLOSED'; 
        }

        const canStartLine = !isSupervisor && canStartThisWork(order);
        const canResumeLine = !isSupervisor && finalDisplayStatus === 'PAUSED' && canStartNewWork();
        const canPauseLine = !isSupervisor && finalDisplayStatus === 'RUNNING';
        const canUpdateLine = !isSupervisor && (finalDisplayStatus === 'RUNNING' || finalDisplayStatus === 'PAUSED');
        const canCompleteLine = !isSupervisor && finalDisplayStatus === 'RUNNING';
        
        // ✅ NEW: Check if start button should be enabled based on job start date
        const isStartDateValid = canStartWorkBasedOnDate(order);
        
        // Chat access check with specific line
        const cardChatGroup = findGroupForSpecificLine(order.assignedLine);
        const cardChatAllowed = cardChatGroup ? userHasChatAccess(cardChatGroup) : false;
        const cardChatDisabled = lineGroupsLoading || !cardChatGroup || !cardChatAllowed;

        // Supervisor edit check
        const canSupervisorEdit = isSupervisor && order.status !== 'FINISHED' && !order.isFullyCompleted;

        return (
          <motion.div 
            key={order.lineId} 
            initial={{ opacity: 0, scale: 0.9 }} 
            animate={{ opacity: 1, scale: 1 }} 
            className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden hover:shadow-xl transition-all duration-300"
          >
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">#{order.id}</h3>
                  <p className="text-xs text-gray-500">{order.customer}</p>
                  <p className="text-sm text-gray-700 mt-1">{order.productName}</p>
                </div>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${statusClasses[finalDisplayStatus] || statusClasses.UPCOMING}`}>
                  {statusIcons[finalDisplayStatus] && React.createElement(statusIcons[finalDisplayStatus], { className: "h-3 w-3 mr-1" })}
                  {displayText}
                </span>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Line:</span>
                  <span className="font-semibold">{order.assignedLine}</span>
                </div>
                
                {/* ✅ NEW: Job Start Date Row */}
                {/* ✅ UPDATED: Job Start Date Row - Show date only */}
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Start Date:</span>
                  <span className="font-semibold text-gray-900">
                    {formatJobStartDate(order.jobStartDate)}
                  </span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Target:</span>
                  <span className="font-semibold">{displayEstimatedQty.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Completed:</span>
                  <span className="font-semibold text-green-600">{displayCompletedQty.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Remaining:</span>
                  <span className="font-semibold text-orange-600">{displayRemainingQty.toLocaleString()}</span>
                </div>
              </div>
              
              <div className="mt-4">
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>Progress</span>
                  <span>{progressPercentage.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-green-600 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${progressPercentage}%` }}
                  ></div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {/* Supervisor Edit Button */}
                {canSupervisorEdit && (
                  <button 
                    onClick={() => handleEditWorkOrder(order.id)} 
                    className="bg-blue-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-blue-600 transition-colors flex items-center"
                  >
                    <Edit className="h-4 w-4 mr-1" /> Edit
                  </button>
                )}
                
                {/* Operator Update Progress Button */}
                {canUpdateLine && (
                  <button 
                    onClick={() => handleEditWorkOrder(order.id)} 
                    className="bg-orange-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-orange-600 transition-colors flex items-center"
                  >
                    <Edit className="h-4 w-4 mr-1" /> Update Progress
                  </button>
                )}
                
                {/* Start Work Button - ✅ UPDATED: Disabled if start date is in future */}
                {canStartLine && finalDisplayStatus === 'UPCOMING' && (
                  <button 
                    onClick={() => handleStartWork(order.id)} 
                    disabled={!isStartDateValid}
                    className={`px-3 py-2 rounded-lg text-sm transition-colors flex items-center ${
                      isStartDateValid 
                        ? 'bg-green-500 text-white hover:bg-green-600' 
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                    title={!isStartDateValid ? `Job starts on ${new Date(order.jobStartDate).toLocaleDateString()}` : 'Start work'}
                  >
                    <Play className="h-4 w-4 mr-1" /> 
                    {isStartDateValid ? 'Start' : 'Future Job'}
                  </button>
                )}
                
                {/* Resume Work Button */}
                {canResumeLine && (
                  <button 
                    onClick={() => handleStartWork(order.id)} 
                    className="bg-blue-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-blue-600 transition-colors flex items-center"
                  >
                    <Play className="h-4 w-4 mr-1" /> Resume
                  </button>
                )}
                
                {/* Pause Work Button */}
                {canPauseLine && (
                  <button 
                    onClick={() => handlePauseWork(order.id)} 
                    className="bg-yellow-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-yellow-600 transition-colors flex items-center"
                  >
                    <Pause className="h-4 w-4 mr-1" /> Pause
                  </button>
                )}
                
                {/* Complete Work Button */}
                {canCompleteLine && (
                  <button 
                    onClick={() => handleCompleteWork(order.id)} 
                    className="bg-purple-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-purple-600 transition-colors flex items-center"
                  >
                    <CheckCircle className="h-4 w-4 mr-1" /> Close
                  </button>
                )}
                
                {/* View Details Button */}
                <button 
                  onClick={() => { setSelectedOrder(order); setShowDetailsModal(true); }} 
                  className="bg-gray-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-gray-600 transition-colors flex items-center"
                >
                  <Eye className="h-4 w-4 mr-1" /> View Details
                </button>
                
                {/* Chat Button */}
                <button 
                  onClick={() => handleChatLaunch(order, order.assignedLine)} 
                  className="bg-indigo-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-indigo-600 transition-colors flex items-center disabled:bg-gray-300 disabled:text-gray-600" 
                  disabled={cardChatDisabled}
                  title={cardChatDisabled ? "No chat access for this line" : `Open ${order.assignedLine} chat`}
                >
                  <MessageCircle className="h-4 w-4 mr-1" /> Chat
                </button>
              </div>

              {/* Hourly Update Input for Operators */}
              {!isSupervisor && (finalDisplayStatus === 'RUNNING' || finalDisplayStatus === 'PAUSED') && (
                <CardInputField 
                  order={order}
                  onSave={handleSaveHourlyUpdate}
                  displayRemainingQty={displayRemainingQty}
                />
              )}

              {/* ✅ NEW: Future Job Warning */}
              {!isStartDateValid && finalDisplayStatus === 'UPCOMING' && (
                <div className="mt-3 p-2 bg-yellow-50 rounded text-xs text-yellow-700 text-center border border-yellow-200">
                  ⏳ Job starts on {new Date(order.jobStartDate).toLocaleDateString()}
                </div>
              )}

              {/* Fully Completed Notice */}
              {order.isFullyCompleted && (
                <div className="mt-3 p-2 bg-green-50 rounded text-xs text-green-700 text-center">
                  ✓ Fully Completed - Cannot edit
                </div>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );

  // === TableView ===
  const TableView = () => (
    <div className="overflow-x-auto">
      <table className="min-w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Job ID</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Prod. Order</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider max-w-[120px]">Description</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">LINE</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Start Date</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">LINE QUANTITY</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PROGRESS</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">STATUS</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ACTIONS</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {isLoading ? (
            <tr>
              <td colSpan="9" className="px-6 py-12 text-center">
                <div className="flex justify-center items-center space-x-3">
                  <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
                  <span className="text-gray-600">Loading...</span>
                </div>
              </td>
            </tr>
          ) : filteredOrders.length > 0 ? (
            filteredOrders.map((order) => {
              const linePlannedQty = order.operatorAssignedQty || 0;
              const lineCompletedQty = order.operatorCompletedQty || 0;
              const lineRemainingQty = Math.max(0, linePlannedQty - lineCompletedQty);
              const lineProgressPercentage = linePlannedQty > 0 ? Math.min(100, (lineCompletedQty / linePlannedQty) * 100) : 0;
              const lineStatus = order.operatorStatus || 'UPCOMING';
              
              let finalDisplayStatus = lineStatus;
              let displayText = finalDisplayStatus;

              // Map status to display text
              if (finalDisplayStatus === 'COMPLETED' || finalDisplayStatus === 'FINISHED') displayText = 'CLOSED';
              else if (finalDisplayStatus === 'RUNNING') displayText = 'IN-PROGRESS';
              else if (finalDisplayStatus === 'UPCOMING') displayText = 'OPEN';
              else if (finalDisplayStatus === 'PAUSED') displayText = 'PAUSED';

              // Auto-correct status based on progress
              if (lineProgressPercentage >= 100 && finalDisplayStatus === 'UPCOMING') { 
                finalDisplayStatus = 'COMPLETED'; 
                displayText = 'CLOSED'; 
              }
              if (lineProgressPercentage > 0 && lineProgressPercentage < 100 && finalDisplayStatus === 'UPCOMING') { 
                finalDisplayStatus = 'RUNNING'; 
                displayText = 'IN-PROGRESS'; 
              }

              const canUpdateLine = !isSupervisor && (finalDisplayStatus === 'RUNNING' || finalDisplayStatus === 'PAUSED') && order.assignedLine === userLine;
              const canStartLine = !isSupervisor && canStartThisWork(order) && order.assignedLine === userLine;
              const canResumeLine = !isSupervisor && finalDisplayStatus === 'PAUSED' && canStartNewWork() && order.assignedLine === userLine;
              const canPauseLine = !isSupervisor && finalDisplayStatus === 'RUNNING' && order.assignedLine === userLine;
              const canCompleteLine = !isSupervisor && finalDisplayStatus === 'RUNNING' && order.assignedLine === userLine;
              
              // ✅ Check if start button should be enabled based on job start date
              const isStartDateValid = canStartWorkBasedOnDate(order);
              
              // Chat access check with specific line
              const chatGroup = findGroupForSpecificLine(order.assignedLine);
              const canOpenChat = chatGroup ? userHasChatAccess(chatGroup) : false;
              const chatButtonDisabled = lineGroupsLoading || !chatGroup || !canOpenChat;

              // Supervisor edit check
              const canSupervisorEdit = isSupervisor && order.status !== 'FINISHED' && !order.isFullyCompleted;

              return (
                <tr key={order.lineId} className="hover:bg-blue-50 transition-colors duration-200">
                  <td className="px-4 py-3">
                    <div className="text-sm  text-gray-900 font-semibold">#ORD00{order.id}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm font-semibold text-gray-900">{order.orderNo}</div>
                    <div className="text-xs text-gray-500">{order.customer}</div>
                  </td>
                  <td className="px-4 py-3 max-w-[120px]">
                    <div 
                      className="text-sm text-gray-900 truncate" 
                      title={order.productName}
                    >
                      {order.productName}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      🏭 Line {order.assignedLine}
                    </span>
                  </td>
                  
                  {/* Job Start Date Column */}
                  <td className="px-4 py-3">
                    <div className="text-sm font-medium text-gray-900">
                      {formatJobStartDate(order.jobStartDate)}
                    </div>
                  </td>
                  
                  <td className="px-4 py-3">
                    <div className="text-sm text-gray-900 space-y-1">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Planned:</span> 
                        <span className="font-semibold">{linePlannedQty.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Completed:</span> 
                        <span className="font-semibold text-green-600">{lineCompletedQty.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Remaining:</span> 
                        <span className="font-semibold text-orange-600">{lineRemainingQty.toLocaleString()}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="w-28">
                      <div className="text-sm font-medium text-gray-900">{lineProgressPercentage.toFixed(1)}%</div>
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                        <div 
                          className="bg-green-600 h-2 rounded-full transition-all duration-300" 
                          style={{ width: `${lineProgressPercentage}%` }}
                        ></div>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {lineCompletedQty.toLocaleString()}/{linePlannedQty.toLocaleString()}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${statusClasses[finalDisplayStatus] || statusClasses.UPCOMING}`}>
                      {statusIcons[finalDisplayStatus] && React.createElement(statusIcons[finalDisplayStatus], { className: "h-3 w-3 mr-1" })}
                      {displayText}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col space-y-2">
                      <div className="flex flex-wrap gap-1">
                        {/* Supervisor Edit Button */}
                        {canSupervisorEdit && (
                          <button 
                            onClick={() => handleEditWorkOrder(order.id)} 
                            className="bg-blue-500 text-white px-2 py-1 rounded text-xs hover:bg-blue-600 flex items-center"
                          >
                            <Edit className="h-3 w-3 mr-1" /> Edit
                          </button>
                        )}
                        
                        {/* Operator Update Progress Button */}
                        {canUpdateLine && (
                          <button 
                            onClick={() => handleEditWorkOrder(order.id)} 
                            className="bg-orange-500 text-white px-2 py-1 rounded text-xs hover:bg-orange-600 flex items-center"
                          >
                            <Edit className="h-3 w-3 mr-1" /> Update
                          </button>
                        )}
                        
                        {/* Start/Resume Work Button */}
                        {(canStartLine || canResumeLine) && (
                          <button 
                            onClick={() => handleStartWork(order.id)} 
                            disabled={canStartLine && !isStartDateValid}
                            className={`px-2 py-1 rounded text-xs flex items-center ${
                              canStartLine && !isStartDateValid
                                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                : 'bg-green-500 text-white hover:bg-green-600'
                            }`}
                            title={canStartLine && !isStartDateValid ? `Job starts on ${new Date(order.jobStartDate).toLocaleDateString()}` : ''}
                          >
                            <Play className="h-3 w-3 mr-1" /> 
                            {canResumeLine ? 'Resume' : (isStartDateValid ? 'Start' : 'Start')}
                          </button>
                        )}
                        
                        {/* Pause Work Button */}
                        {canPauseLine && (
                          <button 
                            onClick={() => handlePauseWork(order.id)} 
                            className="bg-yellow-500 text-white px-2 py-1 rounded text-xs hover:bg-yellow-600 flex items-center"
                          >
                            <Pause className="h-3 w-3 mr-1" /> Pause
                          </button>
                        )}
                        
                        {/* Complete Work Button */}
                        {canCompleteLine && (
                          <button 
                            onClick={() => handleCompleteWork(order.id)} 
                            className="bg-purple-500 text-white px-2 py-1 rounded text-xs hover:bg-purple-600 flex items-center"
                          >
                            <CheckCircle className="h-3 w-3 mr-1" /> Close
                          </button>
                        )}
                        
                        {/* View Details Button */}
                        <button 
                          onClick={() => { setSelectedOrder(order); setShowDetailsModal(true); }} 
                          className="bg-gray-500 text-white px-2 py-1 rounded text-xs hover:bg-gray-600 flex items-center"
                        >
                          <Eye className="h-3 w-3 mr-1" /> View
                        </button>
                        
                        {/* Chat Button */}
                        <button 
                          onClick={() => handleChatLaunch(order, order.assignedLine)} 
                          className="bg-indigo-500 text-white px-2 py-1 rounded text-xs hover:bg-indigo-600 flex items-center disabled:bg-gray-300 disabled:text-gray-600" 
                          disabled={chatButtonDisabled}
                          title={chatButtonDisabled ? "No chat access for this line" : `Open ${order.assignedLine} chat`}
                        >
                          <MessageCircle className="h-3 w-3 mr-1" /> Chat
                        </button>
                      </div>
                      
                      {/* Hourly Update Input for Operators */}
                      {!isSupervisor && (finalDisplayStatus === 'RUNNING' || finalDisplayStatus === 'PAUSED') && order.assignedLine === userLine && (
                        <TableInputField 
                          order={order}
                          onSave={handleSaveHourlyUpdate}
                          lineRemainingQty={lineRemainingQty}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan="9" className="px-6 py-12 text-center">
                <div className="text-center">
                  <ClipboardList className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No work orders available</h3>
                  <p className="text-gray-500">Try changing your filters or refresh the data.</p>
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  // === View Toggle ===
  const ViewToggle = () => (
    <div className="flex bg-gray-100 rounded-xl p-1">
      <button onClick={() => setCurrentView('analytics')} className={`px-4 py-2 rounded-md text-lg font-medium transition-all duration-300 flex items-center gap-2 ${currentView === 'analytics' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}>
        <BarChart3 className="h-4 w-4" /> Analytics
      </button>
      <button onClick={() => setCurrentView('jobs')} className={`px-4 py-2 rounded-md text-lg font-medium transition-all duration-300 flex items-center gap-2 ${currentView === 'jobs' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}>
        <List className="h-4 w-4" /> Jobs View
      </button>
    </div>
  );

  // === Modals ===
  if (showSapListDashboard) {
  return (
    <SapListDashboard
      workOrders={workOrders}
      onClose={() => {
        setShowSapListDashboard(false);
        loadWorkOrders();
      }}
      onAssignOrder={(sapData) => {
        setSapAssignmentData(sapData);
        setShowSapListDashboard(false);
        setShowSapAssignmentForm(true);
      }}
    />
  );
}

// === Modals - Check for SAP Assignment Form FIRST ===
if (showSapAssignmentForm) {
  return (
    <SapAssignmentForm
      onClose={() => {
        setShowSapAssignmentForm(false);
        setSapAssignmentData(null);
        loadWorkOrders(); // Refresh the dashboard data
      }}
      sapData={sapAssignmentData}
    />
  );
}

// === Other Modals ===
if (showCreateForm) return <ProductionPlanningForm onClose={handleCloseProductionForm} editInspectionId={editOrderId} sapData={sapDataForForm} />;
if (showEditForm && editOrderId) return <EditFormOperator onClose={handleCloseOperatorEditForm} orderId={editOrderId} />;

// === Main Render ===

  // === Main Render ===
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 p-6">
      <div className="mb-8 text-center">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-center mb-4">
          <div>
            <h1 className="text-4xl mt-6 text-gray-900 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              {isSupervisor ? 'Site 1 Dashboard' : `${userLine} Dashboard`}
            </h1>
          </div>
        </motion.div>
      </div>

      {isSupervisor && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6 flex justify-center">
          <ViewToggle />
        </motion.div>
      )}

      {/* Real-Time SAP Release Notification Banner for Site Supervisor */}
      {isSupervisor && sapNotifications.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 bg-gradient-to-r from-indigo-50 via-blue-50 to-emerald-50 border border-indigo-200 rounded-2xl p-4 shadow-md"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <span className="p-2 bg-indigo-600 text-white rounded-xl animate-pulse">
                <BellRing className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  SAP Order Release Alerts ({sapNotifications.length})
                </h3>
                <p className="text-xs text-gray-600">
                  New production orders released from SAP S/4HANA ready for Renewsys MES line assignment
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowSapListDashboard(true)}
                className="px-3 py-1.5 text-xs font-semibold bg-white border border-indigo-200 text-indigo-700 rounded-lg hover:bg-indigo-50"
              >
                Open SAP List
              </button>
              <button
                onClick={dismissAllSapNotifications}
                className="px-3 py-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900 bg-white border border-gray-200 rounded-lg"
              >
                Mark All Read
              </button>
            </div>
          </div>

          <div className="space-y-2 max-h-52 overflow-y-auto">
            {sapNotifications.map((notif) => (
              <div
                key={notif.id}
                className="bg-white border border-indigo-100 rounded-xl px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <Database className="h-5 w-5 text-indigo-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-indigo-700">
                        {notif.productionOrder}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
                        RELEASED ({notif.protocol || 'REST'})
                      </span>
                      <span className="text-xs text-gray-500">
                        Plant {notif.plant || '1000'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-800 font-medium mt-0.5">
                      {notif.materialDescription || notif.material} • Qty: {notif.quantity} {notif.unit || 'EA'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => handleAssignFromNotification(notif)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors"
                  >
                    <ArrowRightCircle className="h-4 w-4" />
                    Assign Now
                  </button>
                  <button
                    onClick={() => dismissSapNotification(notif.id)}
                    className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
                    title="Dismiss alert"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {isSupervisor && currentView === 'analytics' && (
        <AnalyticsDashboard workOrders={workOrders} onRefresh={loadWorkOrders} isLoading={isLoading} />
      )}

      {(isSupervisor && currentView === 'jobs') || !isSupervisor ? (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-2xl shadow-xl p-6 border-l-4 border-green-500 hover:shadow-2xl transition-all duration-300 col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">{isSupervisor ? 'Site 1 Target Today' : 'Today\'s Target vs Completed'}</h3>
                <Target className="h-6 w-6 text-green-500" />
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="text-center"><p className="text-xs text-gray-500">Planned</p><p className="text-2xl font-bold text-gray-900">{stats.estimatedQty.toLocaleString()}</p></div>
                <div className="text-center"><p className="text-xs text-gray-500">Completed</p><p className="text-2xl font-bold text-green-600">{stats.completedQty.toLocaleString()}</p></div>
              </div>
              <div className="mt-2">
                <div className="flex justify-end text-sm text-gray-600 mb-1"><span>{stats.progress.toFixed(1)}% {isSupervisor ? 'Completed' : 'Done'}</span></div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div className="bg-gradient-to-r items-end from-green-500 to-purple-600 h-3 rounded-full transition-all duration-500" style={{ width: `${Math.min(stats.progress, 100)}%` }}></div>
                </div>
              </div>
            </motion.div>
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-2xl shadow-xl p-6 border-l-4 border-blue-500 hover:shadow-2xl transition-all duration-300">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">{isSupervisor ? 'Overview' : 'IN-PROGRESS'}</h3>
                <ClipboardList className="h-6 w-6 text-blue-500" />
              </div>
              <div className="space-y-3">
                <div>
                  <p className="text-2xl font-bold text-gray-900">{isSupervisor ? `${stats.totalOrders} Jobs` : stats.orderNo}</p>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${isSupervisor ? 'bg-purple-100 text-purple-800' : statusClasses[stats.status]}`}>
                    {isSupervisor ? 'OVERSEEING' : 
                      stats.status?.toUpperCase() === 'COMPLETED' ? 'Closed' :
                      stats.status?.toUpperCase() === 'RUNNING' ? 'In Progress' :
                      stats.status?.toUpperCase() === 'UPCOMING' ? 'Open' :
                      stats.status
                    }
                  </span>
                </div>
                {isSupervisor ? (
                  <div className="text-sm text-gray-600 space-y-1">
                    <div className="flex justify-between"><span>Open:</span><span className="font-semibold text-yellow-600">{stats.upcomingOrders}</span></div>
                    <div className="flex justify-between"><span>In-Progress:</span><span className="font-semibold text-blue-600">{stats.runningOrders}</span></div>
                    <div className="flex justify-between"><span>Closed:</span><span className="font-semibold text-green-600">{stats.finishedOrders}</span></div>
                  </div>
                ) : currentActiveWork && (
                  <p className="text-sm text-gray-600">{stats.customer}</p>
                )}
              </div>
            </motion.div>
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="bg-white rounded-2xl shadow-xl p-6 border-l-4 border-orange-500 hover:shadow-2xl transition-all duration-300">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">{isSupervisor ? 'Management' : 'Quick Actions'}</h3>
                {isSupervisor ? <Users className="h-6 w-6 text-orange-500" /> : <AlertCircle className="h-6 w-6 text-orange-500" />}
              </div>
              {isSupervisor ? (
  <div className="space-y-3">
    <div className="space-y-3">
      <button 
        onClick={() => { 
          setEditOrderId(null); 
          setSapDataForForm(null);
          setShowCreateForm(true); 
        }} 
        className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3 px-4 rounded-lg hover:from-blue-600 hover:to-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none flex items-center justify-center font-semibold transition-all duration-300"
      >
        <Plus className="h-5 w-5 mr-2" /> Create Job (Manual)
      </button>

      {/* ✅ SAP Sync Button - Opens Dialog */}
      <button 
        onClick={() => setShowSapSyncDialog(true)}
        className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 text-white py-3 px-4 rounded-lg hover:from-purple-600 hover:to-indigo-700 flex items-center justify-center font-semibold transition-all duration-300"
      >
        <Database className="h-5 w-5 mr-2" /> Sync to SAP
      </button>

      {/* ✅ SAP List Button - Opens Live SAP Orders Dashboard (Idle / Running / Completed) */}
      <button
        onClick={() => setShowSapListDashboard(true)}
        className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white py-3 px-4 rounded-lg hover:from-emerald-600 hover:to-teal-700 flex items-center justify-center font-semibold transition-all duration-300"
      >
        <List className="h-5 w-5 mr-2" /> SAP List
      </button>
    </div>
  </div>
)  : currentActiveWork ? (
                <div className="space-y-3">
                  <CardInputField 
                    order={currentActiveWork}
                    onSave={handleSaveHourlyUpdate}
                    displayRemainingQty={Math.max(0, (currentActiveWork.operatorAssignedQty || 0) - (currentActiveWork?.operatorCompletedQty || 0))}
                  />
                </div>
              ) : (
                <div className="text-center py-4">
                  <AlertCircle className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-500 text-sm">No active work to update</p>
                </div>
              )}
            </motion.div>
          </div>

          {/* Controls */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mb-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex flex-wrap items-center gap-3">
                {/* Date Filter - Available for ALL users */}
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <select 
                    value={dateFilter} 
                    onChange={(e) => { 
                      setDateFilter(e.target.value); 
                      applyFilters(workOrders, activeTab, selectedLineFilter, e.target.value); 
                    }} 
                    className="px-2 py-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white min-w-[120px]"
                  >
                    <option value="today">Today</option>
                    <option value="tomorrow">Tomorrow</option>
                    <option value="thisWeek">This Week</option>
                    <option value="nextWeek">Next Week</option>
                    <option value="all">All</option>
                  </select>
                </div>

                {/* Line Filter - Only for Supervisors */}
                {isSupervisor && (
                  <div className="flex items-center gap-1">
                    <Factory className="h-4 w-4 text-gray-500" />
                    <select 
                      value={selectedLineFilter} 
                      onChange={(e) => { 
                        setSelectedLineFilter(e.target.value); 
                        applyFilters(workOrders, activeTab, e.target.value, dateFilter); 
                      }} 
                      className="px-2 py-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white min-w-[120px]"
                    >
                      <option value="all">All Lines</option>
                      {availableLines.map(line => <option key={line} value={line}>Line {line}</option>)}
                    </select>
                  </div>
                )}

                {/* Clear Filters Button */}
                {(selectedLineFilter !== 'all' || dateFilter !== 'all') && (
                  <button 
                    onClick={() => { 
                      setSelectedLineFilter('all'); 
                      setDateFilter('all'); 
                      applyFilters(workOrders, activeTab, 'all', 'all'); 
                    }} 
                    className="px-2 py-1 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors text-sm"
                  >
                    Clear
                  </button>
                )}

                {/* Status Tabs */}
                <div className="flex bg-gray-100 rounded-lg p-1">
                  {['all', 'upcoming', 'active', 'completed'].map((tab) => (
                    <button 
                      key={tab} 
                      onClick={() => setActiveTab(tab)} 
                      className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-300 ${
                        activeTab === tab ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      {tab === 'all' ? 'All Jobs' :
                      tab === 'upcoming' ? 'Open' :
                      tab === 'active' ? 'In-Progress' :
                      tab === 'completed' ? 'Closed' : tab}
                    </button>
                  ))}
                </div>
              </div>

              {/* View Type and Refresh Buttons */}
              <div className="flex items-center gap-3 ml-auto">
                <div className="flex gap-2">
                  <button 
                    onClick={() => setViewType('table')} 
                    className={`px-4 py-2 rounded-lg text-sm font-medium ${
                      viewType === 'table' ? 'bg-blue-500 text-white shadow-sm' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    } transition-all duration-300`}
                  >
                    Jobs Table
                  </button>
                  <button 
                    onClick={() => setViewType('card')} 
                    className={`px-4 py-2 rounded-lg text-sm font-medium ${
                      viewType === 'card' ? 'bg-blue-500 text-white shadow-sm' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    } transition-all duration-300`}
                  >
                    Job Cards
                  </button>
                </div>
                <button 
                  onClick={loadWorkOrders} 
                  disabled={isLoading} 
                  className="bg-gradient-to-r from-gray-600 to-gray-700 text-white px-4 py-2 rounded-lg hover:from-gray-700 hover:to-gray-800 flex items-center disabled:from-gray-400 disabled:to-gray-500 transition-all duration-300"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} /> 
                  {isLoading ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>
            </div>
          </motion.div>

          {/* Work Orders */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
              <h2 className="text-xl font-semibold text-gray-900">
                {isSupervisor 
                  ? (selectedLineFilter === "all" ? '📋 All Lines' : `🔧 Line ${selectedLineFilter} Jobs`)
                  : `🔧 Line ${userLine} Jobs`
                }
                <span className="ml-2 text-sm text-gray-500">({filteredOrders.length} orders)</span>
              </h2>
            </div>
            <div className="p-6">{viewType === 'card' ? <CardView /> : <TableView />}</div>
          </motion.div>
        </>
      ) : null}

{showSapAssignmentForm && (
  <SapAssignmentForm
    onClose={() => {
      setShowSapAssignmentForm(false);
      setSapAssignmentData(null);
      loadWorkOrders(); // Refresh the dashboard data
    }}
    sapData={sapAssignmentData}
  />
)}

      {/* Modals */}
      <WorkOrderDetailsModal isOpen={showDetailsModal} onClose={() => { setShowDetailsModal(false); setSelectedOrder(null); }} workOrder={selectedOrder} />

      {/* Chat Drawer */}
      <motion.div initial={{ x: "100%" }} animate={{ x: chatContext.open ? 0 : "100%" }} transition={{ type: "spring", damping: 30, stiffness: 300 }} className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl bg-white shadow-2xl border-l border-gray-200 flex flex-col">
        <div className="flex-1 overflow-hidden">
          {chatContext.group && (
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
          )}
  
        </div>
      </motion.div>

              {/* Add this right before the closing </div> */}
{showSapSyncDialog && (
  <SapSyncDialog
    isOpen={showSapSyncDialog}
    onClose={() => setShowSapSyncDialog(false)}
    productionOrder={null}
    productionId={null}
    formData={null}
    distributionLines={[]}
    lineContributions={[]}
    workOrders={workOrders}
    onSyncSuccess={() => {
      loadWorkOrders();
      loadSapNotifications();
    }}
  />
)}

      {chatContext.open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50 z-40" onClick={closeChat} />
      )}

      {/* Floating Real-Time SAP Release Toast Notification */}
      <AnimatePresence>
        {isSupervisor && liveSapToast && (
          <motion.div
            initial={{ opacity: 0, x: 80, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 80, scale: 0.95 }}
            className="fixed top-20 right-6 z-50 w-full max-w-md bg-white border-2 border-indigo-500 rounded-2xl shadow-2xl p-4"
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-indigo-600 text-white rounded-xl flex-shrink-0">
                <Bell className="h-5 w-5 animate-bounce" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    New SAP Order Released
                  </span>
                  <button
                    onClick={() => setLiveSapToast(null)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="font-mono text-base font-bold text-gray-900 mt-0.5">
                  Order #{liveSapToast.productionOrder}
                </p>
                <p className="text-sm text-gray-600 truncate">
                  {liveSapToast.materialDescription || liveSapToast.material} — Qty: {liveSapToast.quantity} {liveSapToast.unit || 'EA'}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    onClick={() => handleAssignFromNotification(liveSapToast)}
                    className="px-3.5 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 flex items-center gap-1.5"
                  >
                    <ArrowRightCircle className="h-3.5 w-3.5" />
                    Fetch & Assign Now
                  </button>
                  <button
                    onClick={() => dismissSapNotification(liveSapToast.id)}
                    className="px-3 py-1.5 border border-gray-300 text-gray-700 text-xs font-medium rounded-lg hover:bg-gray-50"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}