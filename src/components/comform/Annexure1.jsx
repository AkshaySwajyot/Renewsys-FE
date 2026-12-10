import { API_ORIGIN } from '../../config/apiConfig';
import React, { useEffect, useState } from "react";
import { MaterialReactTable } from "material-react-table";
import axios from "axios";
import TTFProductionForm from "./TTFProductionForm";
import TTFProductionView from "./TTFProductionView";
import {
  Calendar,
  LayoutGrid,
  Sun,
  Moon,
  Scale,
  Clock,
  Table,
  Eye,
  Plus,
  Filter,
  BarChart3,
  Search,
  X
} from "lucide-react";

// Recharts imports for LineChart
import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

// import DrawerWrapper from "./DrawerWrapper";
const TTFProductionTable = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("card");
  const [date, setDate] = useState("");
  const [shift, setShift] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [viewData, setViewData] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const getDateOnly = (dateStr) => {
    if (!dateStr) return null;
    return dateStr.substring(0, 10);
  };


// ✅ Fix: Add this line here
const lineChartData = [...data]
  .sort((a, b) => new Date(a.date) - new Date(b.date))
  .map((item) => ({
    date: getDateOnly(item.date),
    totalWeight: item.totalWeight,
    dayWeight: item.dayWeight,
    nightWeight: item.nightWeight,
  }));

  const formatDateTime = (dateStr) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    if (isNaN(d)) return "-";
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const url = `${API_ORIGIN}/api/public/ttf/json-data/merged-all-dates`;
      const res = await axios.get(url);

      const mapped = res.data.data.map((item) => {
        const content = item.jsonContent ? JSON.parse(item.jsonContent) : {};
        return {
          id: item.id,
          date: content.date,
          dayWeight: content.dayWeight || 0,
          nightWeight: content.nightWeight || 0,
          totalWeight: (content.dayWeight || 0) + (content.nightWeight || 0),
          createdAt: content.createdAt || item.createdAt,
          updatedAt: content.updatedAt || item.updatedAt,
          raw: content,
        };
      });

      const filtered = mapped.filter((item) => {
        const itemDateOnly = getDateOnly(item.date);
        const matchDate = date ? itemDateOnly === date : true;
        const matchShift = shift
          ? shift === "DAY"
            ? item.dayWeight > 0
            : item.nightWeight > 0
          : true;
        const matchSearch = searchTerm 
          ? formatDateTime(item.date).toLowerCase().includes(searchTerm.toLowerCase()) || 
            item.dayWeight.toString().includes(searchTerm) ||
            item.nightWeight.toString().includes(searchTerm)
          : true;
        return matchDate && matchShift && matchSearch;
      });

      setData(filtered.sort((a, b) => new Date(b.date) - new Date(a.date)));
    } catch (err) {
      console.error("Error fetching data:", err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [date, shift, searchTerm]);

  const [dataMap, setDataMap] = useState(new Map());

  useEffect(() => {
    const map = new Map();
    data.forEach((item) => {
      const formattedKey = `${formatDateTime(item.date)}-${item.dayWeight}-${item.nightWeight}`;
      map.set(formattedKey, item);
    });
    setDataMap(map);
  }, [data]);

  const totalProduction = data.reduce((sum, item) => sum + item.totalWeight, 0);
  const avgProduction = data.length > 0 ? totalProduction / data.length : 0;
  const dayShiftTotal = data.reduce((sum, item) => sum + item.dayWeight, 0);
  const nightShiftTotal = data.reduce((sum, item) => sum + item.nightWeight, 0);
  const recordCount = data.length;

  const tableData = data.map((item) => ({
    ...item,
    date: formatDateTime(item.date),
    createdAt: formatDateTime(item.createdAt),
    updatedAt: formatDateTime(item.updatedAt),
    dayWeight: item.dayWeight.toString(),
    nightWeight: item.nightWeight.toString(),
    totalWeight: item.totalWeight.toString(),
  }));

  const columns = [
     {
      header: "Actions",
      id: "actions",
      Cell: ({ row }) => {
        const formattedDate = row.original.date;
        const dayWeight = row.original.dayWeight;
        const nightWeight = row.original.nightWeight;
        const key = `${formattedDate}-${dayWeight}-${nightWeight}`;
        const originalData = dataMap.get(key);

        return (
          <button
            className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-white bg-[#2242a1] rounded-lg hover:bg-[#005797] transition-colors"
            onClick={() => setViewData(originalData)}
          >
            <Eye size={16} /> Preview
          </button>
        );
      },
    },
    {
      accessorKey: "date",
      header: "Date",
      Cell: ({ cell }) => {
        const value = cell.getValue();
        const dateObj = new Date(value);
        const now = new Date();
        const diffDays = Math.floor((now - dateObj) / (1000 * 60 * 60 * 24));
        let colorClass = "text-gray-500";
        if (diffDays === 0) colorClass = "text-green-500";
        else if (diffDays <= 7) colorClass = "text-yellow-500";
        else colorClass = "text-red-500";

        return (
          <div className="flex items-center gap-2">
            <Calendar className={`w-4 h-4 ${colorClass}`} />
            <span className="font-medium">{value}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "dayWeight",
      header: "Day Weight",
      Cell: ({ cell }) => (
        <div className="flex items-center gap-2">
          <Sun
            className={`w-4 h-4 ${
              parseInt(cell.getValue()) > 50 ? "text-yellow-500" : "text-gray-400"
            }`}
          />
          <span className="font-semibold">{cell.getValue()}</span>
        </div>
      ),
    },
    {
      accessorKey: "nightWeight",
      header: "Night Weight",
      Cell: ({ cell }) => (
        <div className="flex items-center gap-2">
          <Moon
            className={`w-4 h-4 ${
              parseInt(cell.getValue()) > 50 ? "text-blue-500" : "text-gray-400"
            }`}
          />
          <span className="font-semibold">{cell.getValue()}</span>
        </div>
      ),
    },
    {
      accessorKey: "totalWeight",
      header: "Total Weight",
      Cell: ({ cell }) => (
        <div className="flex items-center gap-2">
          <Scale
            className={`w-4 h-4 ${
              parseInt(cell.getValue()) > 100 ? "text-green-600" : "text-gray-400"
            }`}
          />
          <span className="font-semibold">{cell.getValue()}</span>
        </div>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Created At",
    }
   
  ];

  if (showForm) return <TTFProductionForm onClose={() => setShowForm(false)} />;
  if (viewData) return <TTFProductionView date={viewData.date} onClose={() => setViewData(null)} />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-cyan-50 p-6">
      {/* Header Section */}
      <div className="mb-8 text-center">
        <h1 className="text-3xl  text-gray-800 mb-2">TTF Production Dashboard</h1>
        <p className="text-gray-600">Monitor and manage production records efficiently</p>
      </div>

      {/* Stats Overview */}
     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
  {/* Total Production */}
  <div className="bg-white p-6 rounded-xl shadow-md border border-indigo-100 transform transition-transform duration-300 hover:scale-95">
    <div className="flex items-center">
      <div className="p-3 rounded-lg bg-indigo-100 text-indigo-600"><Scale size={24} /></div>
      <div className="ml-4">
        <h3 className="text-sm font-medium text-gray-500">Total Production Weight</h3>
        <p className="text-2xl  text-indigo-800">{totalProduction}</p>
      </div>
    </div>
  </div>

  {/* Day Shift */}
  <div className="bg-white p-6 rounded-xl shadow-md border border-amber-100 transform transition-transform duration-300 hover:scale-95">
    <div className="flex items-center">
      <div className="p-3 rounded-lg bg-amber-100 text-amber-600"><Sun size={24} /></div>
      <div className="ml-4">
        <h3 className="text-sm font-medium text-gray-500">Day Shift Total Weight</h3>
        <p className="text-2xl  text-amber-700">{dayShiftTotal}</p>
      </div>
    </div>
  </div>

  {/* Night Shift */}
  <div className="bg-white p-6 rounded-xl shadow-md border border-blue-100 transform transition-transform duration-300 hover:scale-95">
    <div className="flex items-center">
      <div className="p-3 rounded-lg bg-blue-100 text-blue-600"><Moon size={24} /></div>
      <div className="ml-4">
        <h3 className="text-sm font-medium text-gray-500">Night Shift Total Weight</h3>
        <p className="text-2xl  text-blue-700">{nightShiftTotal}</p>
      </div>
    </div>
  </div>

  {/* Records Count */}
  <div className="bg-white p-6 rounded-xl shadow-md border border-green-100 transform transition-transform duration-300 hover:scale-95">
    <div className="flex items-center">
      <div className="p-3 rounded-lg bg-green-100 text-green-600"><BarChart3 size={24} /></div>
      <div className="ml-4">
        <h3 className="text-sm font-medium text-gray-500">Records Count</h3>
        <p className="text-2xl text-green-700">{recordCount}</p>
      </div>
    </div>
  </div>
</div>


      {/* New Chart Section: Line + Bar Side-by-Side */}
{/* Charts Section */}
<div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">

  {/* Line Chart Card */}
  <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
    <h3 className="text-lg font-semibold text-gray-700 mb-4">Line Chart: Production Trend</h3>
    {lineChartData.length === 0 ? (
      <p className="text-center text-gray-500">No data available for line chart</p>
    ) : (
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={lineChartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
          <XAxis
            dataKey="date"
            tick={{ fill: "#4b5563", fontSize: 12 }}
            tickFormatter={(str) => {
              const date = new Date(str);
              return date.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
              });
            }}
          />
          <YAxis
            tick={{ fill: "#4b5563", fontSize: 12 }}
            allowDecimals={false}
            domain={[0, "dataMax + 50"]}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#f9fafb",
              borderRadius: 8,
              border: "none",
            }}
            labelFormatter={(label) => {
              const date = new Date(label);
              return date.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              });
            }}
          />
          <Line
            type="monotone"
            dataKey="totalWeight"
            stroke="#553d1eff"
            strokeWidth={3}
            dot={{ r: 4, strokeWidth: 2, fill: "#4f46e5" }}
            activeDot={{ r: 6 }}
            name="Total Weight"
          />
          <Line
            type="monotone"
            dataKey="dayWeight"
            stroke="#2242a1"
            strokeWidth={2}
            name="Day Weight"
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="nightWeight"
            stroke="#d6252eff"
            strokeWidth={2}
            name="Night Weight"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    )}
  </div>

  {/* Bar Chart Card */}
  <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
    <h3 className="text-lg font-semibold text-gray-700 mb-4">Bar Chart: Shift-wise Weight</h3>
    {lineChartData.length === 0 ? (
      <p className="text-center text-gray-500">No data available for bar chart</p>
    ) : (
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={lineChartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
          <XAxis
            dataKey="date"
            tick={{ fill: "#4b5563", fontSize: 12 }}
            tickFormatter={(str) => {
              const date = new Date(str);
              return date.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
              });
            }}
          />
          <YAxis tick={{ fill: "#4b5563", fontSize: 12 }} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#f9fafb",
              borderRadius: 8,
              border: "none",
            }}
            labelFormatter={(label) => {
              const date = new Date(label);
              return date.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              });
            }}
          />
          <Bar dataKey="dayWeight" fill="#e02b34ff" name="Day Shift" />
          <Bar dataKey="nightWeight" fill="#2242a1" name="Night Shift" />
        </BarChart>
      </ResponsiveContainer>
    )}
  </div>

</div>


      {/* Main Card */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-[0_6px_20px_rgba(234,179,8,0.4)] hover:shadow-[0_8px_24px_rgba(234,179,8,0.5)] transition-shadow">

        {/* Updated Header */}
      
<div className="relative bg-[#2242a1]/90 text-white px-4 py-2 rounded-t-2xl border-t-[10px] border-[#ee161f]/70 shadow-md">
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
    <div>
      <h2 className="text-base font-bold tracking-wide flex items-center gap-2">
        <span className="text-lg">📋</span>
        Production Records
      </h2>
      <p className="text-gray-200 text-xs mt-1">Manage and view TTF production data</p>
    </div>

    <div className="flex items-center mt-3 sm:mt-0 space-x-2">
      {/* New Record Button */}
      <button
        onClick={() => setShowForm(true)}
        className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-[#ee161f]/70 text-white shadow-sm hover:bg-red-700 transition-colors text-sm font-semibold"
      >
        <Plus size={16} /> New Record
      </button>

      {/* Table / Card Toggle */}
      <div className="flex border border-red-600 rounded-lg overflow-hidden bg-[#2242a1] shadow-sm">
        <button
          onClick={() => setView('table')}
          className={`flex items-center gap-1.5 px-2 py-1.5 transition-colors text-sm font-medium ${
            view === 'table'
              ? 'bg-[#ee161f]/70 text-white'
              : 'text-white hover:bg-[#00497f]'
          }`}
        >
          <Table size={16} /> Table
        </button>
        <button
          onClick={() => setView('card')}
          className={`flex items-center gap-1.5 px-2 py-1.5 transition-colors text-sm font-medium ${
            view === 'card'
              ? 'bg-[#ee161f]/70 text-white'
              : 'text-white hover:bg-[#00497f]'
          }`}
        >
          <LayoutGrid size={16} /> Cards
        </button>
      </div>
    </div>
  </div>
</div>



        {/* The rest of the component remains unchanged (filters, table/card view, etc.) */}


        {/* Filters and Search */}
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex items-center">
              <Filter size={18} className="text-gray-500 mr-2" />
              <span className="text-sm font-medium text-gray-700">Filters:</span>
            </div>
            
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search records..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm("")}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                >
                  <X size={16} />
                </button>
              )}
            </div>
            
            <div className="flex gap-3">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">All Shifts</option>
                <option value="DAY">DAY</option>
                <option value="NIGHT">NIGHT</option>
              </select>
            </div>
          </div>
        </div>

{/* Table or Card view */}
<div className="p-6">
  {view === "table" ? (
    <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm bg-white">
      <MaterialReactTable
        columns={columns}
        data={tableData}
        state={{
          isLoading: loading,
          showProgressBars: loading,
        }}
        enableColumnOrdering={false}
        enableRowSelection={false}
        enablePagination={true}
        enableSorting={true}
        muiTablePaperProps={{
          sx: {
            boxShadow: "none",
            border: "none",
          },
        }}
        initialState={{
          pagination: { pageSize: 5, pageIndex: 0 },
        }}
        muiLinearProgressProps={({ isTopToolbar }) => ({
          sx: {
            display: isTopToolbar ? "block" : "none",
          },
        })}
      />
    </div>
  ) : (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {loading ? (
        <div className="col-span-full flex justify-center py-10">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-gray-500"></div>
        </div>
      ) : data.length === 0 ? (
        <div className="col-span-full text-center py-10">
          <div className="mx-auto h-16 w-16 text-gray-400 mb-4">
            <BarChart3 size={64} className="mx-auto" />
          </div>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No records found</h3>
          <p className="mt-1 text-sm text-gray-500">Try adjusting your search or filter criteria.</p>
          <div className="mt-6">
            <button
              onClick={() => {
                setSearchTerm("");
                setDate("");
                setShift("");
              }}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gray-700 hover:bg-gray-800 mr-3"
            >
              Clear Filters
            </button>
            <button
              onClick={() => setShowForm(true)}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-100"
            >
              <Plus size={16} className="mr-2" />
              New Record
            </button>
          </div>
        </div>
      ) : (
        data.map((item) => (
         <div
  key={item.date + item.id}
  className="bg-white border border-gray-200 rounded-xl shadow-[0_4px_12px_rgba(234,179,8,0.4)] hover:shadow-[0_6px_16px_rgba(234,179,8,0.6)] transition-shadow"
>

  {/* Navbar-style Header */}
  <div className="bg-gray-100 px-4 py-2 rounded-t-xl border-b border-gray-300 mb-4">
  <div className="flex items-center justify-center gap-2 text-gray-700 font-medium text-sm">
    <Calendar size={16} className="text-gray-600" />
    <span>{formatDateTime(item.date)}</span>
  </div>
</div>


  {/* Card Body */}
  <div className="px-5 pb-5">
    <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm text-gray-700 mb-4">
      <p className="flex items-center gap-2">
        <Sun size={16} className="text-amber-500" />
        <span className="font-medium text-gray-800">Day:</span>
        <span className="font-semibold">{item.dayWeight}</span>
      </p>

      <p className="flex items-center gap-2">
        <Moon size={16} className="text-blue-500" />
        <span className="font-medium text-gray-800">Night:</span>
        <span className="font-semibold">{item.nightWeight}</span>
      </p>

      <p className="flex items-center gap-2">
        <Scale size={16} className="text-green-600" />
        <span className="font-medium text-gray-800">Total:</span>
        <span className="font-semibold">{item.totalWeight}</span>
      </p>

      <p className="flex items-center gap-2">
        <Clock size={16} className="text-gray-500" />
        <span className="font-medium text-gray-800">Created:</span>
        <span className="text-xs">{formatDateTime(item.createdAt)}</span>
      </p>
    </div>

    {/* Centered Preview Button */}
    <div className="flex justify-center">
      <button
        onClick={() => setViewData(item)}
        className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm text-white bg-[#2242a1] rounded-md hover:bg-[#005797] transition-all"
      >
        <Eye size={14} /> Preview
      </button>
    </div>
  </div>
</div>

        ))
      )}
    </div>
  )}
</div>
 {/* <DrawerWrapper isOpen={!!viewData} onClose={() => setViewData(null)}>
        {viewData && (
          <TTFProductionView
            date={viewData.date}
            onClose={() => setViewData(null)}
            // Pass any other props your component needs
          />
        )}
      </DrawerWrapper> */}
      </div>

      {/* Footer */}
      {/* <div className="mt-8 text-center text-gray-500 text-sm">
        TTF Production Dashboard • {new Date().getFullYear()}
      </div> */}
    </div>
  );
};

export default TTFProductionTable;