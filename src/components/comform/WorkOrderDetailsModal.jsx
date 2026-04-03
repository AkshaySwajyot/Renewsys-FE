import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { X, ClipboardList, Factory, User, Calendar, Target, TrendingUp, Clock, BarChart3 } from "lucide-react";

const WorkOrderDetailsModal = ({ isOpen, onClose, workOrder }) => {
  if (!isOpen || !workOrder) return null;

  // Add user context and filtering logic
  const [user, setUser] = useState(null);
  const [filteredLineContributions, setFilteredLineContributions] = useState([]);
  const [selectedLine, setSelectedLine] = useState(null);

  useEffect(() => {
    // Get user from localStorage
    const userData = JSON.parse(localStorage.getItem("user"));
    setUser(userData);
  }, []);

  useEffect(() => {
    if (workOrder && user) {
      filterLineContributions();
    }
  }, [workOrder, user]);

  const filterLineContributions = () => {
    if (!workOrder.lineContributions) {
      setFilteredLineContributions([]);
      setSelectedLine(null);
      return;
    }

    const userLine = user?.field?.toUpperCase() || "";
    const isSupervisor = user?.field === 'site-supervisor';

    // If supervisor clicked on a specific line in table, show that line
    // Otherwise, show all lines for supervisor or user's line for operator
    if (isSupervisor) {
      // For supervisor, if workOrder has assignedLine (from table click), show that specific line
      if (workOrder.assignedLine && workOrder.assignedLine !== 'SITE_SUPERVISOR') {
        const specificLine = workOrder.lineContributions.find(
          contribution => contribution.line === workOrder.assignedLine
        );
        setFilteredLineContributions(specificLine ? [specificLine] : []);
        setSelectedLine(workOrder.assignedLine);
      } else {
        // Show all lines for supervisor when no specific line is selected
        setFilteredLineContributions(workOrder.lineContributions);
        setSelectedLine(null);
      }
    } else {
      // For operators, show only their line
      const userLineData = workOrder.lineContributions.filter(
        contribution => contribution.line === userLine
      );
      setFilteredLineContributions(userLineData);
      setSelectedLine(userLine);
    }
  };

  const getDisplayStatus = (status) => {
    const statusMap = {
      'UPCOMING': 'Open',
      'RUNNING': 'In Progress',
      'COMPLETED': 'Closed',
      'FINISHED': 'Closed',
      'PAUSED': 'Paused'
    };
    return statusMap[status] || status;
  };

  // Calculate per-line analytics with filtering
  const calculateLineAnalytics = () => {
    if (filteredLineContributions.length === 0) {
      return [];
    }

    return filteredLineContributions.map(contribution => {
      const assignedQty = parseInt(contribution.assignedQty) || parseInt(workOrder.estimatedQty) || 0;
      const completedQty = parseInt(contribution.completedQty) || 0;
      const progressPercentage = assignedQty > 0 ? (completedQty / assignedQty) * 100 : 0;
      
      let timeTaken = null;
      if (contribution.dateStarted && contribution.dateCompleted) {
        const startTime = new Date(contribution.dateStarted);
        const endTime = new Date(contribution.dateCompleted);
        timeTaken = (endTime - startTime) / (1000 * 60 * 60); // hours
      }

      return {
        ...contribution,
        assignedQty,
        completedQty,
        progressPercentage,
        timeTaken,
        efficiency: timeTaken && completedQty > 0 ? completedQty / timeTaken : 0 // units per hour
      };
    });
  };

  const lineAnalytics = calculateLineAnalytics();

  // Calculate overall analytics based on filtered data
  const totalAssigned = lineAnalytics.reduce((sum, line) => sum + line.assignedQty, 0);
  const totalCompleted = lineAnalytics.reduce((sum, line) => sum + line.completedQty, 0);
  const overallProgress = totalAssigned > 0 ? (totalCompleted / totalAssigned) * 100 : 0;
  const completedLines = lineAnalytics.filter(line => line.status === 'COMPLETED' || line.status === 'FINISHED').length;
  const activeLines = lineAnalytics.filter(line => line.status === 'RUNNING' || line.status === 'PAUSED').length;

  const isSupervisor = user?.field === 'site-supervisor';
  const userLine = user?.field?.toUpperCase() || "";

  // Determine what to show in the header
  const getViewDescription = () => {
    if (isSupervisor) {
      if (selectedLine) {
        return `Viewing specific line: ${selectedLine}`;
      } else {
        return 'Complete production overview - All lines';
      }
    } else {
      return `Your line (${userLine}) performance`;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold">Work Order Details & Analytics</h2>
              <p className="text-blue-100">
                {getViewDescription()}
              </p>
              <div className="flex items-center mt-2 text-sm text-blue-200">
                <User className="h-4 w-4 mr-1" />
                <span>
                  {user?.name || user?.username} 
                  <span className="ml-2 px-2 py-1 bg-blue-500 rounded-full text-xs">
                    {isSupervisor ? 'Site-1 Supervisor' : `Line ${userLine}`}
                  </span>
                </span>
              </div>
            </div>
            
            <div className="text-right">
              <h3 className="text-lg font-semibold">Order No. {workOrder.orderNo}</h3>
              {selectedLine && (
                <p className="text-blue-200 text-sm mt-1">Line: {selectedLine}</p>
              )}
            </div>
            
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto max-h-[70vh]">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                <ClipboardList className="h-5 w-5 mr-2" />
                Order Information
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Product:</span>
                  <span className="font-semibold">{workOrder.productName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Customer:</span>
                  <span className="font-semibold">{workOrder.customer || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Created By:</span>
                  <span className="font-semibold">{workOrder.createdBy}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Created Date:</span>
                  <span className="font-semibold">
                    {new Date(workOrder.createdAt).toLocaleDateString()}
                  </span>
                </div>
                
                {/* Updated Status Display */}
                <div className="flex justify-between">
                  <span className="text-gray-600">Status:</span>
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${
                    workOrder.status === 'COMPLETED' || workOrder.status === 'FINISHED' ? 'bg-green-100 text-green-800' :
                    workOrder.status === 'RUNNING' ? 'bg-blue-100 text-blue-800' :
                    workOrder.status === 'PAUSED' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {getDisplayStatus(workOrder.status)}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                <Factory className="h-5 w-5 mr-2" />
                {selectedLine ? `Line ${selectedLine} Overview` : (isSupervisor ? 'Production Overview' : 'Your Work Overview')}
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {selectedLine ? 'Line Target:' : (isSupervisor ? 'Total Target:' : 'Your Target:')}
                  </span>
                  <span className="font-semibold">
                    {isSupervisor && !selectedLine 
                      ? (workOrder.estimatedQty || 0).toLocaleString() 
                      : totalAssigned.toLocaleString()
                    } units
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {selectedLine ? 'Line Completed:' : (isSupervisor ? 'Total Completed:' : 'You Completed:')}
                  </span>
                  <span className="font-semibold text-green-600">
                    {isSupervisor && !selectedLine 
                      ? (workOrder.currentCompletedQty || 0).toLocaleString() 
                      : totalCompleted.toLocaleString()
                    } units
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {selectedLine ? 'Line Remaining:' : (isSupervisor ? 'Remaining:' : 'Your Remaining:')}
                  </span>
                  <span className="font-semibold text-orange-600">
                    {isSupervisor && !selectedLine 
                      ? (workOrder.remainingQty || 0).toLocaleString() 
                      : Math.max(0, totalAssigned - totalCompleted).toLocaleString()
                    } units
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {selectedLine ? 'Line Progress:' : (isSupervisor ? 'Overall Progress:' : 'Your Progress:')}
                  </span>
                  <span className="font-semibold">
                    {overallProgress.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-8">
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>
                {selectedLine 
                  ? `Line ${selectedLine} Progress` 
                  : (isSupervisor ? 'Overall Production Progress' : 'Your Personal Progress')
                }
              </span>
              <span>
                {overallProgress.toFixed(1)}% Complete ({totalCompleted.toLocaleString()}/{totalAssigned.toLocaleString()})
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-4">
              <div 
                className="bg-gradient-to-r from-green-500 to-green-600 h-4 rounded-full transition-all duration-500"
                style={{ 
                  width: `${Math.min(overallProgress, 100)}%` 
                }}
              ></div>
            </div>
          </div>

          {/* Line Contributions & Analytics */}
          <div className="bg-blue-50 p-6 rounded-lg border border-blue-200 mb-6">
            <h3 className="font-semibold text-blue-800 mb-4 flex items-center">
              <User className="h-5 w-5 mr-2" />
              {selectedLine 
                ? `Line ${selectedLine} Performance Analytics` 
                : (isSupervisor ? 'Line Contributions & Performance Analytics' : 'Your Performance Analytics')
              }
            </h3>
            
            {lineAnalytics.length > 0 ? (
              <div className="space-y-4">
                {lineAnalytics.map((line, index) => (
                  <div key={index} className="bg-white rounded-lg p-4 border border-gray-200">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="font-semibold text-gray-900 text-lg">
                          Line {line.line}
                          {selectedLine && line.line === selectedLine && (
                            <span className="ml-2 text-sm text-blue-600 bg-blue-100 px-2 py-1 rounded">
                              Selected Line
                            </span>
                          )}
                          {!isSupervisor && !selectedLine && (
                            <span className="ml-2 text-sm text-blue-600 bg-blue-100 px-2 py-1 rounded">
                              Your Line
                            </span>
                          )}
                        </h4>
                        <p className="text-sm text-gray-600">
                          Operator: {line.operator || 'Not assigned'}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        {/* Updated Line Status Display */}
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          line.status === 'COMPLETED' || line.status === 'FINISHED' ? 'bg-green-100 text-green-800' :
                          line.status === 'RUNNING' ? 'bg-blue-100 text-blue-800' :
                          line.status === 'PAUSED' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {getDisplayStatus(line.status)}
                        </span>
                      </div>
                    </div>

                    {/* Line Performance Metrics */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                      <div className="text-center p-3 bg-gray-50 rounded">
                        <div className="text-2xl font-bold text-blue-600">{line.assignedQty.toLocaleString()}</div>
                        <div className="text-xs text-gray-600">Assigned</div>
                      </div>
                      <div className="text-center p-3 bg-green-50 rounded">
                        <div className="text-2xl font-bold text-green-600">{line.completedQty.toLocaleString()}</div>
                        <div className="text-xs text-gray-600">Completed</div>
                      </div>
                      <div className="text-center p-3 bg-orange-50 rounded">
                        <div className="text-2xl font-bold text-orange-600">
                          {Math.max(0, line.assignedQty - line.completedQty).toLocaleString()}
                        </div>
                        <div className="text-xs text-gray-600">Remaining</div>
                      </div>
                      <div className="text-center p-3 bg-purple-50 rounded">
                        <div className="text-2xl font-bold text-purple-600">{line.progressPercentage.toFixed(1)}%</div>
                        <div className="text-xs text-gray-600">Progress</div>
                      </div>
                    </div>

                    {/* Individual Progress Bar */}
                    <div className="mb-3">
                      <div className="flex justify-between text-xs text-gray-600 mb-1">
                        <span>Line Progress</span>
                        <span>{line.progressPercentage.toFixed(1)}% ({line.completedQty.toLocaleString()}/{line.assignedQty.toLocaleString()})</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(line.progressPercentage, 100)}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Time Analytics */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                      <div>
                        <span className="text-gray-600">Started:</span>
                        <p className="font-semibold">
                          {line.dateStarted ? new Date(line.dateStarted).toLocaleString() : 'Not started'}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-600">Completed:</span>
                        <p className="font-semibold">
                          {line.dateCompleted ? new Date(line.dateCompleted).toLocaleString() : 'In Progress'}
                        </p>
                      </div>
                      {line.timeTaken && (
                        <div>
                          <span className="text-gray-600">Time Taken:</span>
                        <p className="font-semibold text-green-600">
                            {line.timeTaken.toFixed(2)} hours
                          </p>
                        </div>
                      )}
                      {line.efficiency > 0 && (
                        <div className="md:col-span-3">
                          <span className="text-gray-600">Efficiency:</span>
                          <p className="font-semibold text-purple-600">
                            {line.efficiency.toFixed(1)} units/hour
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Calendar className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                <p>
                  {selectedLine 
                    ? `No data available for Line ${selectedLine}`
                    : (isSupervisor 
                      ? 'No line contributions recorded yet.' 
                      : `No work assigned to your line (${userLine}) for this order.`
                      )
                  }
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
            <div className="flex justify-between items-center">
              <div className="text-sm text-gray-600">
                Last updated: {new Date().toLocaleString()}
              </div>
              <button
                onClick={onClose}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default WorkOrderDetailsModal;