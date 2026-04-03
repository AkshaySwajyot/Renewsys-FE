// src/components/comform/AnalyticsDashboard.jsx
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area,
  ScatterChart,
  Scatter,
  ComposedChart,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis
} from 'recharts';
import {
  TrendingUp,
  Users,
  Clock,
  Target,
  Award,
  Calendar,
  RefreshCw,
  AlertTriangle,
  Trophy,
  TrendingDown,
  Zap,
  Factory,
  CheckCircle,
  PlayCircle,
  PauseCircle,
  PieChart as PieIcon,
  BarChart3,
  ScatterChart as ScatterIcon,
  Activity,
  Download,
  Filter,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Layers
} from 'lucide-react';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#FF6B6B', '#4ECDC4', '#A28CF7', '#FFA07A'];

const AnalyticsDashboard = ({ workOrders, onRefresh, isLoading }) => {
  const [timeRange, setTimeRange] = useState('week');
  const [analyticsData, setAnalyticsData] = useState(null);
  const [selectedLines, setSelectedLines] = useState([]);
  const [darkMode, setDarkMode] = useState(false);
  // Carousel state
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const pauseAutoSlide = () => setIsPaused(true);
  const resumeAutoSlide = () => setIsPaused(false);

  // Toggle dark mode
  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  // Apply dark mode class to body
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    if (workOrders.length > 0) {
      calculateAnalytics();
    }
  }, [workOrders, timeRange, selectedLines]);

  // Enhanced time range filtering with actual data structure
  const filterWorkOrdersByTimeRange = (orders) => {
    const now = new Date();
    const startDate = new Date();
    switch (timeRange) {
      case 'today':
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'quarter':
        startDate.setMonth(now.getMonth() - 3);
        break;
      default:
        startDate.setDate(now.getDate() - 7);
    }
    return orders.filter(order => {
      let orderDate;
      const jsonContent = order.jsonContent || {};
      if (jsonContent.checkedDate) {
        orderDate = new Date(jsonContent.checkedDate);
      } else if (order.createdAt) {
        orderDate = new Date(order.createdAt);
      } else {
        return false;
      }
      return orderDate >= startDate && orderDate <= now;
    });
  };

  const calculateAnalytics = () => {
    const filteredWorkOrders = filterWorkOrdersByTimeRange(workOrders);
    const lineData = {};

    filteredWorkOrders.forEach(order => {
      const jsonContent = order.jsonContent || {};
      const lineContributions = jsonContent.lineContributions || [];

      lineContributions.forEach(contribution => {
        const line = contribution.line;
        if (!lineData[line]) {
          lineData[line] = {
            line,
            totalOrders: 0,
            completedOrders: 0,
            runningOrders: 0,
            pausedOrders: 0,
            upcomingOrders: 0,
            totalCompletedQty: 0,
            totalAssignedQty: 0,
            totalTimeTaken: 0,
            completedTasks: 0,
            pendingQty: 0,
            operators: new Set()
          };
        }
        lineData[line].totalOrders++;
        lineData[line].totalAssignedQty += parseInt(contribution.assignedQty) || 0;
        lineData[line].totalCompletedQty += parseInt(contribution.completedQty) || 0;
        lineData[line].pendingQty += Math.max(0, (parseInt(contribution.assignedQty) || 0) - (parseInt(contribution.completedQty) || 0));
        if (contribution.operator && contribution.operator !== 'To be assigned') {
          lineData[line].operators.add(contribution.operator);
        }

        const status = contribution.status || 'UPCOMING';
        if (status === 'COMPLETED') {
          lineData[line].completedOrders++;
        } else if (status === 'RUNNING') {
          lineData[line].runningOrders++;
        } else if (status === 'PAUSED') {
          lineData[line].pausedOrders++;
        } else if (status === 'UPCOMING') {
          lineData[line].upcomingOrders++;
        }

        if (status === 'COMPLETED' && contribution.dateStarted && contribution.dateCompleted) {
          try {
            const startTime = new Date(contribution.dateStarted);
            const endTime = new Date(contribution.dateCompleted);
            if (endTime > startTime) {
              const timeTaken = (endTime - startTime) / (1000 * 60 * 60);
              lineData[line].totalTimeTaken += timeTaken;
              lineData[line].completedTasks++;
            }
          } catch (e) {
            console.warn('Time calc error', e);
          }
        }
      });
    });

    const lines = Object.values(lineData).map(line => {
      const efficiency = line.totalAssignedQty > 0 ? (line.totalCompletedQty / line.totalAssignedQty) * 100 : 0;
      const avgCompletionTime = line.completedTasks > 0 ? line.totalTimeTaken / line.completedTasks : 0;
      const completionRate = line.totalOrders > 0 ? (line.completedOrders / line.totalOrders) * 100 : 0;
      const utilization = line.totalOrders > 0 ? ((line.completedOrders + line.runningOrders) / line.totalOrders) * 100 : 0;
      const timeScore = avgCompletionTime > 0 ? Math.max(0, 100 - (avgCompletionTime * 0.5)) : 80;
      const productivityScore = (Math.min(efficiency, 100) * 0.4) + (Math.min(completionRate, 100) * 0.3) + (Math.min(utilization, 100) * 0.2) + (timeScore * 0.1);

      const scatterData = line.completionTimes?.map(t => ({
        timeTaken: t.timeTaken,
        quantity: t.quantity,
        orderId: t.orderId,
        line
      })) || [];

      return {
        ...line,
        efficiency: Math.round(efficiency * 10) / 10,
        avgCompletionTime: Math.round(avgCompletionTime * 100) / 100,
        completionRate: Math.round(completionRate * 10) / 10,
        utilization: Math.round(utilization * 10) / 10,
        productivity: line.totalCompletedQty / (line.totalOrders || 1),
        productivityScore: Math.round(productivityScore),
        operatorCount: line.operators.size,
        performance: getPerformanceLevel(efficiency, completionRate, avgCompletionTime),
        scatterData
      };
    });

    const filteredLines = selectedLines.length > 0 
      ? lines.filter(line => selectedLines.includes(line.line))
      : lines;

    const rankedLines = filteredLines.sort((a, b) => b.productivityScore - a.productivityScore)
      .map((line, index) => ({
        ...line,
        rank: index + 1,
        isTopPerformer: index === 0 && filteredLines.length > 1,
        needsImprovement: index === filteredLines.length - 1 && filteredLines.length > 1
      }));

    const totalCompleted = rankedLines.reduce((sum, line) => sum + line.totalCompletedQty, 0);
    const totalAssigned = rankedLines.reduce((sum, line) => sum + line.totalAssignedQty, 0);
    const overallEfficiency = totalAssigned > 0 ? (totalCompleted / totalAssigned) * 100 : 0;
    const bestPerformer = rankedLines[0];
    const needsImprovement = rankedLines[rankedLines.length - 1];

    setAnalyticsData({
      lines: rankedLines,
      bestPerformer,
      needsImprovement,
      overallMetrics: {
        totalLines: rankedLines.length,
        totalOrders: filteredWorkOrders.length,
        totalCompleted,
        totalAssigned,
        overallEfficiency: Math.round(overallEfficiency * 10) / 10,
        activeOrders: rankedLines.reduce((sum, line) => sum + line.runningOrders, 0),
        completedOrders: rankedLines.reduce((sum, line) => sum + line.completedOrders, 0),
        pausedOrders: rankedLines.reduce((sum, line) => sum + line.pausedOrders, 0),
        upcomingOrders: rankedLines.reduce((sum, line) => sum + line.upcomingOrders, 0),
        totalOperators: rankedLines.reduce((sum, line) => sum + line.operatorCount, 0),
        filteredOrderCount: filteredWorkOrders.length,
        totalOrderCount: workOrders.length
      },
      chartData: prepareChartData(rankedLines, filteredWorkOrders),
      timeRangeInfo: {
        range: timeRange,
        filteredCount: filteredWorkOrders.length,
        totalCount: workOrders.length
      }
    });
  };

  const generateTimeSeriesData = (workOrders) => {
    const days = timeRange === 'today' ? 1 : timeRange === 'week' ? 7 : timeRange === 'month' ? 30 : 90;
    const dailyData = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      let dayCompleted = 0, dayAssigned = 0, dayOrders = 0, dayRunning = 0;

      workOrders.forEach(order => {
        const jsonContent = order.jsonContent || {};
        const lineContributions = jsonContent.lineContributions || [];
        const orderDate = jsonContent.checkedDate ? new Date(jsonContent.checkedDate).toISOString().split('T')[0] : null;
        if (orderDate === dateStr) dayOrders++;

        lineContributions.forEach(contribution => {
          const lastUpdated = contribution.lastUpdated ? new Date(contribution.lastUpdated).toISOString().split('T')[0] : null;
          if (lastUpdated === dateStr) {
            dayCompleted += parseInt(contribution.completedQty) || 0;
            dayAssigned += parseInt(contribution.assignedQty) || 0;
            if (contribution.status === 'RUNNING') dayRunning++;
          }
        });
      });

      const efficiency = dayAssigned > 0 ? (dayCompleted / dayAssigned) * 100 : 0;
      dailyData.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        fullDate: dateStr,
        completed: dayCompleted,
        assigned: dayAssigned,
        efficiency: Math.round(efficiency),
        totalOrders: dayOrders,
        running: dayRunning,
        productivity: dayOrders > 0 ? Math.round((dayCompleted / dayAssigned) * 100) || 0 : 0
      });
    }
    return dailyData;
  };

  const getPerformanceLevel = (efficiency, completionRate, avgTime) => {
    if (efficiency >= 90 && completionRate >= 90 && (avgTime <= 8 || avgTime === 0)) return 'excellent';
    if (efficiency >= 75 && completionRate >= 75 && (avgTime <= 12 || avgTime === 0)) return 'good';
    if (efficiency >= 60 && completionRate >= 60) return 'average';
    return 'needs_improvement';
  };

  const prepareNestedPieData = (lines) => {
    const outerData = [
      { name: 'Completed', value: lines.reduce((sum, line) => sum + line.completedOrders, 0), color: '#00C49F' },
      { name: 'Running', value: lines.reduce((sum, line) => sum + line.runningOrders, 0), color: '#0088FE' },
      { name: 'Paused', value: lines.reduce((sum, line) => sum + line.pausedOrders, 0), color: '#FFBB28' },
      { name: 'Upcoming', value: lines.reduce((sum, line) => sum + line.upcomingOrders, 0), color: '#8884D8' }
    ];

    const innerData = lines.flatMap(line => [
      { name: `${line.line} - Completed`, value: line.completedOrders, color: '#00C49F' },
      { name: `${line.line} - Running`, value: line.runningOrders, color: '#0088FE' },
      { name: `${line.line} - Paused`, value: line.pausedOrders, color: '#FFBB28' },
      { name: `${line.line} - Upcoming`, value: line.upcomingOrders, color: '#8884D8' }
    ]);

    return { outerData, innerData };
  };

  const prepareChartData = (lines, workOrders) => {
    const timeSeriesData = generateTimeSeriesData(workOrders);
    const efficiencyData = lines.map(line => ({
      name: line.line,
      Efficiency: line.efficiency,
      'Completion Rate': line.completionRate,
      'Utilization Rate': line.utilization
    }));
    const statusData = lines.map(line => ({ name: line.line, Completed: line.completedOrders, Running: line.runningOrders, Paused: line.pausedOrders, Upcoming: line.upcomingOrders }));
    const utilizationData = lines.map(line => ({ name: line.line, 'Utilization %': Math.round(line.utilization) }));
    const scatterData = lines.flatMap(line => line.scatterData.map(point => ({ ...point, line: line.line, performance: line.performance })));
    const donutData = [
      { name: 'Completed', value: lines.reduce((sum, line) => sum + line.completedOrders, 0), color: '#00C49F' },
      { name: 'Running', value: lines.reduce((sum, line) => sum + line.runningOrders, 0), color: '#0088FE' },
      { name: 'Paused', value: lines.reduce((sum, line) => sum + line.pausedOrders, 0), color: '#FFBB28' },
      { name: 'Upcoming', value: lines.reduce((sum, line) => sum + line.upcomingOrders, 0), color: '#8884D8' }
    ];
    const operatorData = lines.map(line => ({
      subject: line.line,
      Efficiency: line.efficiency,
      'Completion Rate': line.completionRate,
      Productivity: line.productivityScore,
      Utilization: line.utilization,
      fullMark: 100
    }));
    const quantityData = lines.map(line => ({
      name: line.line,
      Assigned: line.totalAssignedQty,
      Completed: line.totalCompletedQty,
      Pending: line.pendingQty
    }));
    const nestedPieData = prepareNestedPieData(lines);

    return {
      efficiencyData,
      statusData,
      utilizationData,
      scatterData,
      donutData,
      operatorData,
      quantityData,
      timeSeriesData,
      nestedPieData
    };
  };

  const exportToCSV = () => {
    if (!analyticsData) return;
    const headers = ['Line', 'Efficiency%', 'Completion%', 'Utilization%', 'Productivity Score', 'Completed Qty', 'Pending Qty', 'Status'];
    const csvData = analyticsData.lines.map(line => [
      line.line,
      line.efficiency,
      line.completionRate,
      line.utilization,
      line.productivityScore,
      line.totalCompletedQty,
      line.pendingQty,
      line.performance
    ]);
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `production-analytics-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const uniqueLines = [...new Set(workOrders.flatMap(order => 
    (order.jsonContent?.lineContributions || []).map(cont => cont.line)
  ))].filter(Boolean).sort();

  // Carousel Logic (Auto Slide + Pause on Hover)
  useEffect(() => {
    if (!analyticsData) return;
    if (isPaused) return;

    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % getChartSlides().length);
    }, 3000);

    return () => clearInterval(interval);
  }, [analyticsData, isPaused, currentSlide]);

  const getChartSlides = () => {
    if (!analyticsData) return [];
    const slides = [];

    // Nested Pie Chart (Hierarchical View)
    slides.push(
      <div key="nested-pie" className={`p-6 rounded-2xl shadow-lg w-full max-w-2xl mx-auto ${
        darkMode ? 'bg-gray-800 text-white' : 'bg-white'
      }`}>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Layers className="h-5 w-5 text-purple-500" />
          Production Hierarchy
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            {/* Outer Ring - Overall Status */}
            <Pie
              data={analyticsData.chartData.nestedPieData.outerData}
              dataKey="value"
              cx="50%"
              cy="50%"
              outerRadius={80}
              fill="#8884d8"
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            >
              {analyticsData.chartData.nestedPieData.outerData.map((entry, index) => (
                <Cell key={`outer-cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            
            {/* Inner Ring - Line-wise Breakdown */}
            <Pie
              data={analyticsData.chartData.nestedPieData.innerData}
              dataKey="value"
              cx="50%"
              cy="50%"
              innerRadius={85}
              outerRadius={110}
              fill="#82ca9d"
              label={({ name, value }) => value > 0 ? name.split(' - ')[0] : ''}
            >
              {analyticsData.chartData.nestedPieData.innerData.map((entry, index) => (
                <Cell key={`inner-cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
        <div className="text-xs text-center mt-2 text-gray-500 dark:text-gray-400">
          Outer: Overall Status | Inner: Line-wise Breakdown
        </div>
      </div>
    );

    // Donut Chart
    slides.push(
      <div key="donut" className={`p-6 rounded-2xl shadow-lg w-full max-w-2xl mx-auto ${
        darkMode ? 'bg-gray-800 text-white' : 'bg-white'
      }`}>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <PieIcon className="h-5 w-5 text-purple-500" />
          Order Status Distribution
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={analyticsData.chartData.donutData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={5}
              dataKey="value"
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            >
              {analyticsData.chartData.donutData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );

    // Line Chart
    slides.push(
      <div key="line" className={`p-6 rounded-2xl shadow-lg w-full max-w-2xl mx-auto ${
        darkMode ? 'bg-gray-800 text-white' : 'bg-white'
      }`}>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Activity className="h-5 w-5 text-blue-500" />
          Daily Production Trend
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={analyticsData.chartData.timeSeriesData}>
            <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#4B5563' : '#e5e7eb'} />
            <XAxis dataKey="date" stroke={darkMode ? '#9CA3AF' : '#374151'} />
            <YAxis stroke={darkMode ? '#9CA3AF' : '#374151'} />
            <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
            <Legend />
            <Line type="monotone" dataKey="completed" stroke="#00C49F" strokeWidth={2} name="Completed Units" />
            <Line type="monotone" dataKey="assigned" stroke="#0088FE" strokeWidth={2} name="Assigned Units" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );

    // Radar Chart
    slides.push(
      <div key="radar" className={`p-6 rounded-2xl shadow-lg w-full max-w-2xl mx-auto ${
        darkMode ? 'bg-gray-800 text-white' : 'bg-white'
      }`}>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Target className="h-5 w-5 text-green-500" />
          Line Performance Radar
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <RadarChart data={analyticsData.chartData.operatorData}>
            <PolarGrid stroke={darkMode ? '#4B5563' : '#e5e7eb'} />
            <PolarAngleAxis dataKey="subject" stroke={darkMode ? '#9CA3AF' : '#374151'} />
            <PolarRadiusAxis angle={30} domain={[0, 100]} stroke={darkMode ? '#9CA3AF' : '#374151'} />
            <Radar name="Efficiency" dataKey="Efficiency" stroke="#0088FE" fill="#0088FE" fillOpacity={0.6} />
            <Radar name="Productivity" dataKey="Productivity" stroke="#00C49F" fill="#00C49F" fillOpacity={0.6} />
            <Legend />
            <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    );

    // Bar: Efficiency
    slides.push(
      <div key="eff-bar" className={`p-6 rounded-2xl shadow-lg w-full max-w-2xl mx-auto ${
        darkMode ? 'bg-gray-800 text-white' : 'bg-white'
      }`}>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-blue-500" />
          Line Efficiency Comparison
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={analyticsData.chartData.efficiencyData}>
            <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#4B5563' : '#e5e7eb'} />
            <XAxis dataKey="name" stroke={darkMode ? '#9CA3AF' : '#374151'} />
            <YAxis stroke={darkMode ? '#9CA3AF' : '#374151'} />
            <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
            <Legend />
            <Bar dataKey="Efficiency" fill="#0088FE" name="Efficiency %" />
            <Bar dataKey="Completion Rate" fill="#00C49F" name="Completion Rate %" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );

    // Scatter (conditionally)
    if (analyticsData.chartData.scatterData.length > 0) {
      slides.push(
        <div key="scatter" className={`p-6 rounded-2xl shadow-lg w-full max-w-2xl mx-auto ${
          darkMode ? 'bg-gray-800 text-white' : 'bg-white'
        }`}>
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <ScatterIcon className="h-5 w-5 text-orange-500" />
            Time vs Quantity Analysis
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart data={analyticsData.chartData.scatterData}>
              <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#4B5563' : '#e5e7eb'} />
              <XAxis type="number" dataKey="timeTaken" name="Time Taken" unit="h" stroke={darkMode ? '#9CA3AF' : '#374151'} />
              <YAxis type="number" dataKey="quantity" name="Quantity" unit="units" stroke={darkMode ? '#9CA3AF' : '#374151'} />
              <Tooltip content={<ScatterTooltip darkMode={darkMode} />} />
              <Scatter name="Orders" data={analyticsData.chartData.scatterData} fill="#8884d8" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      );
    }

    // Add more chart slides as needed...

    return slides;
  };

  const goToSlide = (index) => {
    setCurrentSlide(index);
  };

  const goToNext = () => {
    setCurrentSlide((prev) => (prev + 1) % getChartSlides().length);
  };

  const goToPrev = () => {
    setCurrentSlide((prev) => (prev - 1 + getChartSlides().length) % getChartSlides().length);
  };

  if (!analyticsData) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Analyzing production data...</span>
      </div>
    );
  }

  const chartSlides = getChartSlides();
  const totalSlides = chartSlides.length;

  // Dark mode classes
  const bgClass = darkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900';
  const cardClass = darkMode ? 'bg-gray-800 text-white' : 'bg-white text-gray-900';
  const borderClass = darkMode ? 'border-gray-700' : 'border-gray-200';
  const textMutedClass = darkMode ? 'text-gray-400' : 'text-gray-600';

  return (
    <div className={`min-h-screen transition-colors duration-300 ${bgClass}`}>
      <div className="space-y-6 p-6">
        {/* Header Controls */}
        <div className={`flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 p-6 rounded-2xl shadow-lg ${cardClass} ${borderClass} border`}>
          <div className="flex flex-wrap gap-3">
            {['today', 'week', 'month', 'quarter'].map(range => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${
                  timeRange === range
                    ? 'bg-blue-600 text-white shadow-md'
                    : darkMode 
                    ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {range === 'today' ? 'Today' : 
                 range === 'week' ? 'This Week' : 
                 range === 'month' ? 'This Month' : 'This Quarter'}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span className={`text-sm ${textMutedClass}`}>
              Showing {analyticsData.timeRangeInfo.filteredCount} of {analyticsData.timeRangeInfo.totalCount} orders
            </span>
            <div className="flex gap-2">
              <button
                onClick={toggleDarkMode}
                className={`p-2 rounded-lg transition-all ${
                  darkMode 
                    ? 'bg-yellow-500 text-gray-900 hover:bg-yellow-400' 
                    : 'bg-gray-700 text-white hover:bg-gray-600'
                }`}
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                onClick={exportToCSV}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2 transition-all text-sm"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </button>
              <button
                onClick={onRefresh}
                disabled={isLoading}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 flex items-center gap-2 transition-all text-sm"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                {isLoading ? 'Refreshing...' : 'Refresh Data'}
              </button>
            </div>
          </div>
        </div>

        {/* Performance Highlights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {analyticsData.bestPerformer && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className={`bg-gradient-to-r from-green-50 to-emerald-100 p-6 rounded-2xl shadow-lg border border-green-300 ${
                darkMode ? 'from-green-900 to-emerald-900 border-green-700' : ''
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-green-800 flex items-center gap-2 dark:text-green-200">
                  <Trophy className="h-5 w-5" />
                  🏆 Best Performing Line
                </h3>
                <PerformanceBadge 
                  performance={analyticsData.bestPerformer.performance} 
                  rank={analyticsData.bestPerformer.rank} 
                  darkMode={darkMode}
                />
              </div>
              <div className="space-y-3">
                <p className="text-2xl font-bold text-green-900 dark:text-green-100">{analyticsData.bestPerformer.line}</p>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><span className={textMutedClass}>Efficiency:</span> <span className="ml-2 font-semibold text-green-700 dark:text-green-300">{analyticsData.bestPerformer.efficiency}%</span></div>
                  <div><span className={textMutedClass}>Completion Rate:</span> <span className="ml-2 font-semibold text-green-700 dark:text-green-300">{analyticsData.bestPerformer.completionRate}%</span></div>
                  <div><span className={textMutedClass}>Operators:</span> <span className="ml-2 font-semibold text-green-700 dark:text-green-300">{analyticsData.bestPerformer.operatorCount}</span></div>
                  <div><span className={textMutedClass}>Productivity Score:</span> <span className="ml-2 font-semibold text-green-700 dark:text-green-300">{analyticsData.bestPerformer.productivityScore}</span></div>
                </div>
              </div>
            </motion.div>
          )}
          {analyticsData.needsImprovement && analyticsData.lines.length > 1 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className={`bg-gradient-to-r from-orange-50 to-red-100 p-6 rounded-2xl shadow-lg border border-orange-300 ${
                darkMode ? 'from-orange-900 to-red-900 border-orange-700' : ''
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-orange-800 flex items-center gap-2 dark:text-orange-200">
                  <AlertTriangle className="h-5 w-5" />
                  ⚠️ Needs Attention
                </h3>
                <PerformanceBadge 
                  performance={analyticsData.needsImprovement.performance} 
                  rank={analyticsData.needsImprovement.rank} 
                  darkMode={darkMode}
                />
              </div>
              <div className="space-y-3">
                <p className="text-2xl font-bold text-orange-900 dark:text-orange-100">{analyticsData.needsImprovement.line}</p>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><span className={textMutedClass}>Efficiency:</span> <span className="ml-2 font-semibold text-orange-700 dark:text-orange-300">{analyticsData.needsImprovement.efficiency}%</span></div>
                  <div><span className={textMutedClass}>Completion Rate:</span> <span className="ml-2 font-semibold text-orange-700 dark:text-orange-300">{analyticsData.needsImprovement.completionRate}%</span></div>
                  <div><span className={textMutedClass}>Pending Qty:</span> <span className="ml-2 font-semibold text-orange-700 dark:text-orange-300">{analyticsData.needsImprovement.pendingQty.toLocaleString()}</span></div>
                  <div><span className={textMutedClass}>Utilization:</span> <span className="ml-2 font-semibold text-orange-700 dark:text-orange-300">{Math.round(analyticsData.needsImprovement.utilization)}%</span></div>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }} 
            className={`p-6 rounded-2xl shadow-lg border ${cardClass} ${borderClass}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{analyticsData.overallMetrics.overallEfficiency}%</p>
                <p className={textMutedClass}>Overall Efficiency</p>
              </div>
              <TrendingUp className="h-8 w-8 text-blue-500" />
            </div>
          </motion.div>
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ delay: 0.1 }} 
            className={`p-6 rounded-2xl shadow-lg border ${cardClass} ${borderClass}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">{analyticsData.overallMetrics.totalCompleted.toLocaleString()}</p>
                <p className={textMutedClass}>Total Completed</p>
              </div>
              <Target className="h-8 w-8 text-green-500" />
            </div>
          </motion.div>
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ delay: 0.2 }} 
            className={`p-6 rounded-2xl shadow-lg border ${cardClass} ${borderClass}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{analyticsData.overallMetrics.activeOrders}</p>
                <p className={textMutedClass}>Active Orders</p>
              </div>
              <PlayCircle className="h-8 w-8 text-purple-500" />
            </div>
          </motion.div>
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ delay: 0.3 }} 
            className={`p-6 rounded-2xl shadow-lg border ${cardClass} ${borderClass}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{analyticsData.overallMetrics.totalOperators}</p>
                <p className={textMutedClass}>Active Operators</p>
              </div>
              <Users className="h-8 w-8 text-orange-500" />
            </div>
          </motion.div>
        </div>

        {/* Horizontal Carousel with Left/Right Previews */}
        <div className={`relative h-[450px] w-full overflow-visible rounded-2xl flex items-center justify-center gap-4 ${
          darkMode ? 'bg-gray-800' : 'bg-gray-50'
        }`}>

          {/* Previous Slide (Left Preview) */}
          <div className="w-1/3 opacity-40 scale-90">
            {chartSlides[(currentSlide - 1 + totalSlides) % totalSlides]}
          </div>

          {/* Current Slide (Centered Full) */}
          <motion.div
            key={`chart-${currentSlide}`}
            className="w-1/2 z-20"
            initial={{ scale: 0.95, opacity: 0.9 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 2 }}
            onMouseEnter={pauseAutoSlide}
            onMouseLeave={resumeAutoSlide}
          >
            {chartSlides[currentSlide]}
          </motion.div>

          {/* Next Slide (Right Preview) */}
          <div className="w-1/3 opacity-40 scale-90">
            {chartSlides[(currentSlide + 1) % totalSlides]}
          </div>

          {/* Navigation Arrows */}
          <button
            onClick={goToPrev}
            className={`absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full shadow-md ${
              darkMode ? 'bg-gray-700 bg-opacity-80 hover:bg-opacity-100' : 'bg-white bg-opacity-80 hover:bg-opacity-100'
            }`}
          >
            <ChevronLeft className={`h-5 w-5 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`} />
          </button>

          <button
            onClick={goToNext}
            className={`absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full shadow-md ${
              darkMode ? 'bg-gray-700 bg-opacity-80 hover:bg-opacity-100' : 'bg-white bg-opacity-80 hover:bg-opacity-100'
            }`}
          >
            <ChevronRight className={`h-5 w-5 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`} />
          </button>

          {/* Pagination Dots */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">
            {Array.from({ length: totalSlides }).map((_, index) => (
              <button
                key={index}
                onClick={() => goToSlide(index)}
                className={`w-2.5 h-2.5 rounded-full transition-all ${
                  index === currentSlide 
                    ? 'bg-blue-600' 
                    : darkMode 
                    ? 'bg-gray-600' 
                    : 'bg-gray-300'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Performance Ranking Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-2xl shadow-lg overflow-hidden ${cardClass}`}
        >
          <div className={`px-6 py-4 border-b ${
            darkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'
          }`}>
            <h3 className="text-lg font-semibold">Line Performance Ranking</h3>
            <p className={`text-sm ${textMutedClass}`}>Real-time performance comparison across all production lines</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className={darkMode ? 'bg-gray-700' : 'bg-gray-100'}>
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Rank</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Line</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Performance</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Efficiency</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Completion</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Utilization</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Score</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Operators</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Status</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${
                darkMode ? 'divide-gray-700' : 'divide-gray-200'
              }`}>
                {analyticsData.lines.map((line) => (
                  <tr 
                    key={line.line} 
                    className={`hover:${darkMode ? 'bg-gray-700' : 'bg-gray-50'} ${
                      line.isTopPerformer 
                        ? darkMode ? 'bg-green-900' : 'bg-green-50' 
                        : line.needsImprovement 
                        ? darkMode ? 'bg-orange-900' : 'bg-orange-50' 
                        : ''
                    }`}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        {line.rank === 1 && <Trophy className="h-4 w-4 text-yellow-500 mr-2" />}
                        <span className={`font-bold ${
                          line.rank === 1 ? 'text-yellow-600 dark:text-yellow-400' : 
                          line.rank <= 3 ? 'text-green-600 dark:text-green-400' : 'text-gray-600 dark:text-gray-400'
                        }`}>
                          #{line.rank}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4"><span className="font-semibold">{line.line}</span></td>
                    <td className="px-6 py-4"><PerformanceBadge performance={line.performance} rank={line.rank} darkMode={darkMode} /></td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className={`w-16 rounded-full h-2 ${
                          darkMode ? 'bg-gray-600' : 'bg-gray-200'
                        }`}>
                          <div className={`h-2 rounded-full ${
                            line.efficiency >= 80 ? 'bg-green-500' :
                            line.efficiency >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                          }`} style={{ width: `${Math.min(line.efficiency, 100)}%` }}></div>
                        </div>
                        <span className={
                          line.efficiency >= 80 ? 'text-green-600 dark:text-green-400 font-semibold' : 
                          line.efficiency >= 60 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'
                        }>
                          {line.efficiency}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">{line.completionRate}%</td>
                    <td className="px-6 py-4">{line.utilization}%</td>
                    <td className="px-6 py-4"><span className="font-semibold text-blue-600 dark:text-blue-400">{line.productivityScore}</span></td>
                    <td className="px-6 py-4"><span className="font-semibold text-purple-600 dark:text-purple-400">{line.operatorCount}</span></td>
                    <td className="px-6 py-4">
                      <div className="flex gap-1 text-xs">
                        <span className={`px-2 py-1 rounded flex items-center gap-1 ${
                          darkMode ? 'bg-green-900 text-green-300' : 'bg-green-100 text-green-800'
                        }`}>
                          <CheckCircle className="h-3 w-3" />{line.completedOrders}
                        </span>
                        <span className={`px-2 py-1 rounded flex items-center gap-1 ${
                          darkMode ? 'bg-blue-900 text-blue-300' : 'bg-blue-100 text-blue-800'
                        }`}>
                          <PlayCircle className="h-3 w-3" />{line.runningOrders}
                        </span>
                        <span className={`px-2 py-1 rounded flex items-center gap-1 ${
                          darkMode ? 'bg-yellow-900 text-yellow-300' : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          <PauseCircle className="h-3 w-3" />{line.pausedOrders}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

// === TOOLTIPS ===
const CustomTooltip = ({ active, payload, label, darkMode }) => {
  if (active && payload && payload.length) {
    return (
      <div className={`p-3 border rounded-lg shadow-lg ${
        darkMode ? 'bg-gray-800 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'
      }`}>
        <p className="font-semibold">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            <strong>{entry.name}:</strong> {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const ScatterTooltip = ({ active, payload, label, darkMode }) => {
  if (active && payload && payload.length) {
    const data = payload[0]?.payload;
    return (
      <div className={`p-3 border rounded-lg shadow-lg ${
        darkMode ? 'bg-gray-800 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'
      }`}>
        <p className="font-semibold">Order: {data?.orderId}</p>
        <p className="text-blue-600 dark:text-blue-400">Time Taken: {data?.timeTaken?.toFixed(1)} hours</p>
        <p className="text-green-600 dark:text-green-400">Quantity: {data?.quantity?.toLocaleString()} units</p>
        <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Line: {data?.line}</p>
      </div>
    );
  }
  return null;
};

// === PERFORMANCE BADGE ===
const PerformanceBadge = ({ performance, rank, darkMode }) => {
  const config = {
    excellent: { 
      color: darkMode ? 'bg-green-900 text-green-300 border-green-700' : 'bg-green-100 text-green-800 border-green-300', 
      icon: Trophy, 
      text: 'Excellent' 
    },
    good: { 
      color: darkMode ? 'bg-blue-900 text-blue-300 border-blue-700' : 'bg-blue-100 text-blue-800 border-blue-300', 
      icon: TrendingUp, 
      text: 'Good' 
    },
    average: { 
      color: darkMode ? 'bg-yellow-900 text-yellow-300 border-yellow-700' : 'bg-yellow-100 text-yellow-800 border-yellow-300', 
      icon: Zap, 
      text: 'Average' 
    },
    needs_improvement: { 
      color: darkMode ? 'bg-red-900 text-red-300 border-red-700' : 'bg-red-100 text-red-800 border-red-300', 
      icon: AlertTriangle, 
      text: 'Needs Improve' 
    }
  };
  const { color, icon: Icon, text } = config[performance] || config.average;
  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${color}`}>
      <Icon className="h-3 w-3 mr-1" />
      {text} #{rank}
    </span>
  );
};

export default AnalyticsDashboard;