import { API_ORIGIN } from '../../config/apiConfig';
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import logoUrl from '../../assets/RenewsysLogo.png';
import { calendarAPI } from '../services/calendarApi';
import {
  Database,
  ClipboardList,
  Save,
  ArrowLeft,
  Users,
  Divide,
  Target,
  Plus,
  Trash2,
  Clock,
  Calendar,
  CheckCircle,
  AlertCircle,
  Repeat,
  X
} from "lucide-react";

// SAP Assignment Form Component
const SapAssignmentForm = ({ onClose, sapData, editMode = false, existingOrderId = null }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [dynamicLogo, setDynamicLogo] = useState(null);
  const [errors, setErrors] = useState({});
  const [showSuccess, setShowSuccess] = useState(false);
  const navigate = useNavigate();

  // State for editable fields
  const [enableSplit, setEnableSplit] = useState(false);
  const [distributionLines, setDistributionLines] = useState([{ line: "BE1", quantity: 0 }]);
  const [totalPlannedQty, setTotalPlannedQty] = useState(0);
  
  // Scheduling fields
  const [eventTitle, setEventTitle] = useState('');
  const [eventStart, setEventStart] = useState(new Date().toISOString().slice(0, 16));
  const [eventEnd, setEventEnd] = useState(new Date(Date.now() + 2 * 3600000).toISOString().slice(0, 16));
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrencePattern, setRecurrencePattern] = useState('daily');
  const [remarks, setRemarks] = useState('');
  
  // SAP reference
  const [sapReferenceId, setSapReferenceId] = useState('');
  const [productionOrder, setProductionOrder] = useState('');
  const [sapSourceData, setSapSourceData] = useState(null);

  const user = JSON.parse(localStorage.getItem("user"));
  const isSupervisor = user?.field === 'site-supervisor';

  // Load SAP data when component mounts
  useEffect(() => {
    if (sapData) {
      console.log('📋 SAP Data received in Assignment Form:', sapData);
      loadSapData(sapData);
    }
    
    const fetchLogo = async () => {
      try {
        const response = await fetch(`${API_ORIGIN}/api/logo`);
        if (response.ok) {
          const blob = await response.blob();
          setDynamicLogo(URL.createObjectURL(blob));
        }
      } catch (err) {
        console.warn('Failed to load dynamic logo:', err);
      }
    };
    fetchLogo();
  }, [sapData]);

  // Load and process SAP data
  const loadSapData = (data) => {
    try {
      setIsLoading(true);
      
      // Check if sapData is the full response or just data object
      const sapDataObj = data.data || data;
      setSapSourceData(sapDataObj);
      
      if (sapDataObj.jsonContent) {
        const sapJson = typeof sapDataObj.jsonContent === 'string' 
          ? JSON.parse(sapDataObj.jsonContent) 
          : sapDataObj.jsonContent;
        
        console.log('📋 Parsed SAP JSON for assignment:', sapJson);
        
        // Set SAP reference
        setSapReferenceId(sapDataObj.sapReferenceId || sapJson.sapReferenceId || '');
        setProductionOrder(sapDataObj.productionOrder || sapJson.productionOrder || '');
        
        // Set event title from production order
        setEventTitle(sapDataObj.productionOrder || sapJson.productionOrder || '');
        
        // Set the planned quantity for distribution
        const plannedQty = parseInt(sapJson.orderQuantity || sapJson.plannedQty || "0");
        setTotalPlannedQty(plannedQty);
        
        // Set initial distribution
        setDistributionLines([{ 
          line: "", 
          quantity: plannedQty,
          completedQty: 0,
          status: "UPCOMING"
        }]);
        
        console.log('✅ SAP data loaded for assignment');
      } else {
        console.warn('No jsonContent in SAP data:', sapDataObj);
      }
    } catch (error) {
      console.error('Error loading SAP data:', error);
      alert('Failed to load SAP data. Please check console for details.');
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate remaining quantity for distribution
  const calculateRemainingQty = () => {
    const assignedQty = distributionLines.reduce((sum, dist) => sum + (parseInt(dist.quantity) || 0), 0);
    return Math.max(0, totalPlannedQty - assignedQty);
  };

  const remainingQty = calculateRemainingQty();

  // Smart split quantity helper
  const smartSplitQuantity = (totalQty, numLines) => {
    const total = parseInt(totalQty) || 0;
    if (total <= 0 || numLines <= 0) return Array(numLines).fill(0);
    const baseQty = Math.floor(total / numLines);
    const remainder = total % numLines;
    const distribution = Array(numLines).fill(baseQty);
    for (let i = 0; i < remainder; i++) {
      distribution[i] += 1;
    }
    return distribution;
  };

  // Get next available line
  const getNextAvailableLine = (currentLines) => {
    const availableLines = ["BE1", "BE2", "BE6"];
    const usedLines = currentLines.map(line => line.line);
    const nextLine = availableLines.find(line => !usedLines.includes(line));
    return nextLine || "BE1";
  };

  // Apply smart split
  const applySmartSplit = () => {
    if (totalPlannedQty <= 0) {
      alert("No planned quantity available for distribution!");
      return;
    }
    if (distributionLines.length === 0) {
      alert("Please add at least one distribution line!");
      return;
    }
    const numLines = distributionLines.length;
    const smartDistribution = smartSplitQuantity(totalPlannedQty, numLines);
    const updatedLines = distributionLines.map((line, index) => ({
      ...line,
      quantity: smartDistribution[index] || 0
    }));
    setDistributionLines(updatedLines);
  };

  // Add distribution line (allowed up to 3 lines even before reallocating quantities)
  const handleAddDistributionLine = () => {
    if (distributionLines.length >= 3) {
      alert("Maximum 3 production lines (BE1, BE2, BE6) can be assigned.");
      return;
    }

    const nextLine = getNextAvailableLine(distributionLines);
    setEnableSplit(true);
    setDistributionLines(prev => [...prev, {
      line: nextLine,
      quantity: remainingQty > 0 ? remainingQty : 0,
      completedQty: 0,
      status: "UPCOMING"
    }]);
  };

  // Remove distribution line
  const handleRemoveDistributionLine = (index) => {
    if (distributionLines.length <= 1) {
      alert("At least one distribution line is required!");
      return;
    }
    setDistributionLines(prev => prev.filter((_, i) => i !== index));
  };

  // Handle distribution line changes
  const handleDistributionLineChange = (index, field, value) => {
    setDistributionLines(prev => {
      const updated = [...prev];
      
      if (field === 'line') {
        const isLineUsed = prev.some((dist, i) => i !== index && dist.line === value);
        if (isLineUsed) {
          alert(`Line ${value} is already assigned to another distribution!`);
          return prev;
        }
        updated[index] = { ...updated[index], [field]: value };
      } 
      else if (field === 'quantity') {
        const newQty = parseInt(value) || 0;
        const currentAssigned = prev.reduce((sum, dist, i) => 
          i !== index ? sum + (parseInt(dist.quantity) || 0) : sum, 0
        );
        
        if (currentAssigned + newQty > totalPlannedQty) {
          alert(`Total assigned quantity (${currentAssigned + newQty}) cannot exceed planned quantity (${totalPlannedQty})`);
          return prev;
        }
        updated[index] = { ...updated[index], [field]: newQty };
      } 
      else {
        updated[index] = { ...updated[index], [field]: value };
      }
      
      return updated;
    });
  };

  // Toggle split distribution
  const handleEnableSplit = (enabled) => {
    setEnableSplit(enabled);
    if (!enabled && distributionLines.length > 1) {
      const totalAssigned = distributionLines.reduce((sum, dist) => sum + (parseInt(dist.quantity) || 0), 0);
      setDistributionLines([{ line: distributionLines[0]?.line || "", quantity: totalAssigned || totalPlannedQty, completedQty: 0, status: "UPCOMING" }]);
    } else if (enabled && totalPlannedQty > 0) {
      const splitQty = smartSplitQuantity(totalPlannedQty, 2);
      const initialDistribution = [
        { line: "BE1", quantity: splitQty[0] || 0, completedQty: 0, status: "UPCOMING" },
        { line: "BE2", quantity: splitQty[1] || 0, completedQty: 0, status: "UPCOMING" }
      ];
      setDistributionLines(initialDistribution);
    }
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};
    
    if (!eventStart) {
      newErrors.eventStart = "Start time is required";
    }
    
    if (!eventEnd) {
      newErrors.eventEnd = "End time is required";
    }
    
    if (eventStart && eventEnd) {
      const start = new Date(eventStart);
      const end = new Date(eventEnd);
      if (end <= start) {
        newErrors.eventEnd = "End time must be after start time";
      }
    }
    
    if (distributionLines.length === 0) {
      newErrors.distribution = "At least one distribution line is required";
    }
    
    if (distributionLines.some(dist => !dist.line || dist.line === "")) {
      newErrors.distribution = "All distribution lines must have a line selected";
    }
    
    if (distributionLines.some(dist => (parseInt(dist.quantity) || 0) <= 0)) {
      newErrors.distribution = "All distribution lines must have a quantity greater than 0";
    }
    
    const assignedQty = distributionLines.reduce((sum, dist) => sum + (parseInt(dist.quantity) || 0), 0);
    if (assignedQty !== totalPlannedQty) {
      newErrors.distribution = `Total assigned quantity (${assignedQty}) must equal planned quantity (${totalPlannedQty})`;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Format SAP data for display
  const formatSapValue = (key, value) => {
    if (!value || value === "") return "—";
    
    if (key.toLowerCase().includes('date')) {
      try {
        return new Date(value).toLocaleDateString();
      } catch {
        return value;
      }
    }
    
    if (key.toLowerCase().includes('quantity') || key.toLowerCase().includes('qty')) {
      return parseInt(value).toLocaleString();
    }
    
    return value;
  };

  // Handle form submission
  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }
    
    try {
      setIsLoading(true);
      
      const assignedQty = distributionLines.reduce((sum, dist) => sum + (parseInt(dist.quantity) || 0), 0);
      
      if (assignedQty !== totalPlannedQty) {
        alert(`Total assigned quantity (${assignedQty}) must equal planned quantity (${totalPlannedQty})`);
        return;
      }
      
      // Create the payload
      const now = new Date();
      const user = JSON.parse(localStorage.getItem("user"));
      
      // Map distribution lines to contributions
      const lineContributions = distributionLines.map(dist => ({
        line: dist.line,
        operator: "To be assigned",
        completedQty: 0,
        assignedQty: dist.quantity,
        dateStarted: now.toISOString(),
        status: 'UPCOMING'
      }));
      
      // Create named rows from SAP data
      const namedRows = {};
      if (sapSourceData?.jsonContent) {
        const sapJson = typeof sapSourceData.jsonContent === 'string' 
          ? JSON.parse(sapSourceData.jsonContent) 
          : sapSourceData.jsonContent;
        
        // Map SAP fields
        namedRows.customer = sapJson.customer || "";
        namedRows.productionOrder = sapJson.productionOrder || sapSourceData.productionOrder || "";
        namedRows.orderDate = sapJson.orderDate || new Date().toISOString().split('T')[0];
        namedRows.itemCode = sapJson.materialNumber || sapJson.itemCode || "";
        namedRows.plannedQty = sapJson.orderQuantity || sapJson.plannedQty || totalPlannedQty.toString();
        namedRows.productLine = distributionLines.length === 1 ? distributionLines[0].line : "MULTI";
        namedRows.description = sapJson.materialDescription || sapJson.description || "";
        namedRows.completedQty = "0";
        namedRows.status = "UPCOMING";
        namedRows.grossWidth = sapJson.grossWidth || "";
        namedRows.remarks = remarks || "";
      }
      
      const payload = {
        rows: namedRows,
        checkedBy: user?.name || user?.username || "",
        role: user?.role || "SITE_SUPERVISOR",
        checkedDate: now.toISOString().split('T')[0],
        checkedTime: now.toLocaleTimeString('en-GB', { hour12: false, hour: '2-digit', minute: '2-digit' }),
        startTime: now.toISOString(),
        formName: "Production Planning Form",
        status: "OPEN",
        lineContributions: lineContributions,
        distributionLines: distributionLines,
        totalPlannedQty: totalPlannedQty,
        source: "SAP",
        sapReferenceId: sapReferenceId,
        sapData: sapSourceData // Store the original SAP data for reference
      };
      
      console.log('📦 SAP Assignment Payload:', payload);
      
      // Save to database
      let productionId = existingOrderId;
      if (!existingOrderId) {
        const res = await axios.post(`${API_ORIGIN}/api/public/json-data`, payload);
        if (res.data.success) {
          productionId = res.data.data.id;
          console.log('✅ Created new production plan with ID:', productionId);
        }
      } else {
        await axios.put(`${API_ORIGIN}/api/public/json-data/${existingOrderId}`, payload);
        console.log('✅ Updated existing production plan:', existingOrderId);
      }

      // Acknowledge receipt to live SAP backend (best-effort)
      if (namedRows.productionOrder) {
        try {
          await axios.post(
            `${API_ORIGIN}/api/sap/acknowledge/${encodeURIComponent(namedRows.productionOrder)}`,
            {
              mesWorkOrderId: `RNW-WO-${productionId || namedRows.productionOrder}`,
              status: 'RECEIVED_BY_MES',
              remarks: `Assigned to lines: ${distributionLines.map((d) => `${d.line}(${d.quantity})`).join(', ')}`
            }
          );
        } catch (ackErr) {
          console.warn('SAP acknowledgment notice (non-blocking):', ackErr?.message);
        }
      }
      
      // Create calendar events for each distribution line
      const createdEvents = [];
      for (const distribution of distributionLines) {
        const eventPayload = {
          title: eventTitle || namedRows.productionOrder || `SAP Order #${productionId}`,
          start: eventStart,
          end: eventEnd,
          location: distribution.line,
          category: 'work',
          priority: 'medium',
          isAllDay: false,
          isRecurring: isRecurring,
          recurrencePattern: isRecurring ? recurrencePattern : null,
          attendees: [],
          reminders: [{ type: 'popup', minutes: 15 }],
          assignedLine: distribution.line,
          productionOrderId: productionId.toString(),
          status: 'UPCOMING',
          description: `SAP Order: ${namedRows.productionOrder} | ${namedRows.description} | Assigned Qty: ${distribution.quantity}`
        };

        try {
          const event = await calendarAPI.createEvent(eventPayload);
          createdEvents.push(event);
          console.log(`✅ Calendar event created for line ${distribution.line}`);
        } catch (eventError) {
          console.error(`Failed to create event for line ${distribution.line}:`, eventError);
        }
      }
      
      // Show success message
      setShowSuccess(true);
      
      // Wait a moment then close or navigate
      setTimeout(() => {
        if (onClose) {
          onClose();
        } else {
          navigate('/dashboard');
        }
      }, 2000);
      
    } catch (error) {
      console.error('Error submitting SAP assignment:', error);
      alert(`Failed to assign job: ${error.response?.data?.message || error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Render SAP data fields (read-only)
  const renderSapDataSection = () => {
    if (!sapSourceData) return null;
    
    const sapJson = sapSourceData.jsonContent 
      ? (typeof sapSourceData.jsonContent === 'string' 
          ? JSON.parse(sapSourceData.jsonContent) 
          : sapSourceData.jsonContent)
      : {};
    
    const sapFields = [
      { label: "Production Order", value: sapSourceData.productionOrder || sapJson.productionOrder },
      { label: "Customer", value: sapJson.customer },
      { label: "Material Number", value: sapJson.materialNumber },
      { label: "Material Description", value: sapJson.materialDescription },
      { label: "Order Quantity", value: sapJson.orderQuantity },
      { label: "Order Date", value: sapJson.orderDate },
      { label: "Plant", value: sapJson.plant },
      { label: "Storage Location", value: sapJson.storageLocation },
      { label: "Gross Width", value: sapJson.grossWidth },
      { label: "SAP Reference", value: sapReferenceId }
    ].filter(field => field.value); // Only show fields with values
    
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <Database className="h-6 w-6 text-blue-600" />
          <h3 className="text-xl font-bold text-blue-900">SAP Source Data</h3>
          <span className="ml-auto bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded">
            Read-Only
          </span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {sapFields.map((field, index) => (
            <div key={index} className="bg-white p-3 rounded-lg border border-blue-100">
              <div className="text-xs text-blue-600 font-medium mb-1">{field.label}</div>
              <div className="text-sm font-semibold text-gray-900">
                {formatSapValue(field.label, field.value)}
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-4 pt-4 border-t border-blue-200">
          <div className="flex items-center text-sm text-blue-700">
            <AlertCircle className="h-4 w-4 mr-2" />
            This data is fetched from SAP and cannot be modified. You can only assign it to production lines below.
          </div>
        </div>
      </div>
    );
  };

  // Render distribution section
  const renderDistributionSection = () => (
  <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4 shadow-sm">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
      <div className="flex items-center gap-2">
        <Users className="h-5 w-5 text-purple-600" />
        <div>
          <h3 className="text-lg font-bold text-gray-900">Line Assignment</h3>
          <p className="text-xs text-gray-500">Assign SAP order to production lines</p>
        </div>
      </div>
      
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="enableSplit"
          checked={enableSplit}
          onChange={(e) => handleEnableSplit(e.target.checked)}
          className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
        />
        <label htmlFor="enableSplit" className="text-xs text-gray-600 flex items-center gap-1">
          <Divide className="h-3.5 w-3.5" /> Split to multiple lines
        </label>
      </div>
    </div>
    
    {/* Distribution Controls */}
    <div className="mb-4">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-3">
        <h4 className="text-sm font-semibold text-gray-800">
          Distribution Lines ({distributionLines.length}/3)
        </h4>
        <div className="flex gap-2">
          <button
            onClick={applySmartSplit}
            disabled={totalPlannedQty <= 0 || distributionLines.length === 0}
            className="bg-blue-600 text-white px-2.5 py-1.5 rounded text-xs hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-1 min-w-[100px]"
          >
            <Target className="h-3 w-3" /> Smart Split
          </button>
          <button
            onClick={handleAddDistributionLine}
            disabled={distributionLines.length >= 3}
            className="bg-green-600 text-white px-2.5 py-1.5 rounded text-xs hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-1 min-w-[85px]"
          >
            <Plus className="h-3 w-3" /> Add Line
          </button>
        </div>
      </div>
      
      {/* Main Distribution Layout - Left: Summary, Right: Distribution Lines */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Left Side - Distribution Summary */}
        <div className="lg:w-1/3">
          <div className="bg-purple-50 p-4 rounded-lg border border-purple-200 h-full">
            <h5 className="text-sm font-semibold text-purple-700 mb-3">Distribution Summary</h5>
            <div className="space-y-3">
              <div>
                <div className="text-xs text-purple-600 font-medium mb-1">Total Planned</div>
                <div className="text-lg font-bold text-purple-800">{totalPlannedQty.toLocaleString()}</div>
              </div>
              
              <div>
                <div className="text-xs text-purple-600 font-medium mb-1">Assigned</div>
                <div className="text-lg font-bold text-purple-800">
                  {distributionLines.reduce((sum, dist) => sum + (parseInt(dist.quantity) || 0), 0).toLocaleString()}
                </div>
              </div>
              
              <div>
                <div className="text-xs text-purple-600 font-medium mb-1">Remaining</div>
                <div className="text-lg font-bold text-purple-800">{remainingQty.toLocaleString()}</div>
              </div>
            </div>
            
            {errors.distribution && (
              <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                {errors.distribution}
              </div>
            )}
          </div>
        </div>
        
        {/* Right Side - Distribution Lines */}
        <div className="lg:w-2/3">
          <div className="space-y-3">
            {distributionLines.map((distribution, index) => (
              <div key={index} className="flex items-center gap-2 bg-gray-50 p-3 rounded-lg border border-gray-200">
                <div className="w-6 h-6 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {index + 1}
                </div>
                
                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Production Line</label>
                    <select
                      value={distribution.line}
                      onChange={(e) => handleDistributionLineChange(index, 'line', e.target.value)}
                      className="w-full border border-gray-300 p-1.5 rounded text-xs focus:ring-1 focus:ring-purple-500 focus:border-transparent"
                    >
                      <option value="">Select Line</option>
                      {["BE1", "BE2", "BE6"].map(opt => (
                        <option 
                          key={opt} 
                          value={opt}
                          disabled={distributionLines.some((dist, i) => i !== index && dist.line === opt)}
                        >
                          {opt} {distributionLines.some((dist, i) => i !== index && dist.line === opt) ? '(Used)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Quantity</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        max={totalPlannedQty}
                        value={distribution.quantity}
                        onChange={(e) => handleDistributionLineChange(index, 'quantity', e.target.value)}
                        className="w-full border border-gray-300 p-1.5 rounded text-xs focus:ring-1 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Qty"
                      />
                      <span className="text-xs text-gray-500 whitespace-nowrap flex-shrink-0">
                        of {totalPlannedQty.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
                
                {distributionLines.length > 1 && (
                  <button
                    onClick={() => handleRemoveDistributionLine(index)}
                    className="bg-red-100 text-red-600 p-1.5 rounded-lg hover:bg-red-200 transition-colors flex-shrink-0 ml-2"
                    title="Remove this line"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

  // Render scheduling section
  // Render scheduling section
const renderSchedulingSection = () => (
  <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4 shadow-sm">
    <div className="flex items-center justify-between gap-2 mb-4">
      <div>
      {/* <Calendar className="h-5 w-5 text-green-600 justify-self-start" /> */}
        <h3 className="text-lg font-bold text-gray-900 justify-start">Job Scheduling</h3>
        <p className="text-xs text-gray-500 justify-start">Set when this job should be executed</p>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="recurringJob"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
            />
            <label htmlFor="recurringJob" className="ml-2 text-sm font-medium text-gray-700 flex items-center gap-2">
              <Repeat className="h-4 w-4" />
              Recurring Job 
            </label>
          </div>
        </div>
        
        {isRecurring && (
          <div>
            <label className="text-xs font-medium text-gray-600 mr-2"> -- Recurrence Pattern:</label>
            <select
              value={recurrencePattern}
              onChange={(e) => setRecurrencePattern(e.target.value)}
              className="border border-gray-300 p-1.5 rounded text-xs focus:ring-1 focus:ring-green-500 focus:border-transparent"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        )}
      
      
    </div>
    </div>
    
    
   
    
    {/* Row 1: Start & End Date/Time */}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Start Date & Time <span className="text-red-500">*</span>
        </label>
        <input
          type="datetime-local"
          value={eventStart}
          onChange={(e) => setEventStart(e.target.value)}
          className={`w-full border p-2 rounded text-sm focus:ring-1 focus:ring-green-500 focus:border-transparent ${
            errors.eventStart ? 'border-red-500' : 'border-gray-300'
          }`}
        />
        {errors.eventStart && (
          <p className="mt-0.5 text-xs text-red-600">{errors.eventStart}</p>
        )}
      </div>
      
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          End Date & Time <span className="text-red-500">*</span>
        </label>
        <input
          type="datetime-local"
          value={eventEnd}
          onChange={(e) => setEventEnd(e.target.value)}
          className={`w-full border p-2 rounded text-sm focus:ring-1 focus:ring-green-500 focus:border-transparent ${
            errors.eventEnd ? 'border-red-500' : 'border-gray-300'
          }`}
        />
        {errors.eventEnd && (
          <p className="mt-0.5 text-xs text-red-600">{errors.eventEnd}</p>
        )}
      </div>
    </div>
    
    {/* Row 2: Job Title & Remarks */}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Job Title
        </label>
        <input
          type="text"
          value={eventTitle}
          onChange={(e) => setEventTitle(e.target.value)}
          className="w-full border border-gray-300 p-2 rounded text-sm focus:ring-1 focus:ring-green-500 focus:border-transparent"
          placeholder="Enter job title"
          maxLength={50}
        />
        <div className="text-xs text-gray-400 text-right mt-0.5">
          {eventTitle.length}/50
        </div>
      </div>
      
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Remarks (Optional)
        </label>
        <textarea
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          className="w-full border border-gray-300 p-2 rounded text-sm focus:ring-1 focus:ring-green-500 focus:border-transparent"
          placeholder="Add job notes or instructions..."
          rows="2"
          maxLength={250}
        />
        <div className="text-xs text-gray-400 text-right mt-0.5">
          {remarks.length}/250 characters
        </div>
      </div>
    </div>
  </div>
);

  // Success message
  if (showSuccess) {
    return (
      <div className="max-w-4xl mx-auto p-6 min-h-screen flex items-center justify-center">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white rounded-2xl shadow-2xl p-8 text-center"
        >
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-10 w-10 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Job Assigned Successfully!</h2>
          <p className="text-gray-600 mb-6">
            The SAP order has been assigned to production lines and scheduled.
          </p>
          <div className="text-sm text-gray-500">
            Redirecting to dashboard...
          </div>
        </motion.div>
      </div>
    );
  }

  if (isLoading && !sapSourceData) {
    return (
      <div className="max-w-4xl mx-auto p-6 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading SAP data...</p>
        </div>
      </div>
    );
  }

  if (!sapSourceData) {
    return (
      <div className="max-w-4xl mx-auto p-6 min-h-screen flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
          <Database className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-3">No SAP Data Available</h2>
          <p className="text-gray-600 mb-6">
            Please fetch SAP data first before assigning to production lines.
          </p>
          <button
            onClick={onClose}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-blue-50 p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={onClose}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium"
          >
            <ArrowLeft className="h-5 w-5" />
            Back to Dashboard
          </button>
          
          <div className="text-center">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              {editMode ? 'Edit SAP Job Assignment' : 'Assign SAP Order to Production'}
            </h1>
            <p className="text-gray-600 text-sm mt-1">
              Review SAP data and assign to production lines
            </p>
          </div>
          
          <div className="w-24">
            <div className="bg-green-100 text-green-800 text-xs font-semibold px-3 py-1 rounded-full">
              SAP DATA
            </div>
          </div>
        </div>

        {/* Main Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* SAP Data Section (Read-only) */}
          {renderSapDataSection()}
          
          {/* Line Assignment Section */}
          {renderDistributionSection()}
          
          {/* Scheduling Section */}
          {renderSchedulingSection()}
          
          {/* Action Buttons */}
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <div className="flex justify-between items-center">
              <div className="text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4" />
                  SAP Reference: <span className="font-semibold">{sapReferenceId || 'Not specified'}</span>
                </div>
                <div className="mt-1">
                  Total Planned Quantity: <span className="font-bold text-blue-700">{totalPlannedQty.toLocaleString()}</span>
                </div>
              </div>
              
              <div className="flex gap-4">
                <button
                  onClick={onClose}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50"
                  disabled={isLoading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isLoading}
                  className="px-8 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 flex items-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      <Save className="h-5 w-5" />
                      {editMode ? 'Update Assignment' : 'Assign Job'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default SapAssignmentForm;