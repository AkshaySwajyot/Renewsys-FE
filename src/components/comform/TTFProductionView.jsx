// src/components/TTFProductionView.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";
import logo from "../../assets/RenewsysLogo.png";


const TTFProductionView = ({ date, onClose }) => {
  const [dayWeight, setDayWeight] = useState(0);
  const [nightWeight, setNightWeight] = useState(0);
  const [totalWeight, setTotalWeight] = useState(0);
  const [selectedShift, setSelectedShift] = useState("DAY");
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  const selectedDate = date ? new Date(date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0];

  // Create default groups from F1 to F11
  const createDefaultGroups = () => {
    return Array.from({ length: 11 }, (_, i) => ({
      ttfNo: `F${i + 1}`,
      subRows: [
        {
          size1: "",
          size2: "",
          size3: "",
          firstTemp: "",
          firstTime: "",
          shockingTime1: "",
          secondTemp: "",
          finalTime: "",
          shockingTime2: "",
          totalTime: "",
          weight: "",
        },
      ],
    }));
  };

  // Fetch group data (by date and shift)
  useEffect(() => {
    if (!date) return;

    const fetchData = async () => {
      try {
        setLoading(true);
        // Start with default groups
        const defaultGroups = createDefaultGroups();
        
        // Use the correct endpoint from your backend that supports shift filtering
        const url = `https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/ttf/by-date-shift?date=${selectedDate}&shift=${selectedShift}`;
        const res = await axios.get(url);

        if (res.data && Array.isArray(res.data)) {
          // Map the fetched data
          const fetchedData = res.data.map(item => {
            try {
              const content = typeof item.jsonContent === 'string' 
                ? JSON.parse(item.jsonContent) 
                : item.jsonContent;
              
              return {
                ttfNo: content.name || content.group?.name || "Unknown",
                subRows: content.rows || content.group?.rows || []
              };
            } catch (error) {
              console.error("Error parsing JSON content:", error);
              return {
                ttfNo: "Error",
                subRows: []
              };
            }
          });

          // Merge fetched data with default groups
          const mergedGroups = defaultGroups.map(defaultGroup => {
            const foundGroup = fetchedData.find(fetchedGroup => 
              fetchedGroup.ttfNo === defaultGroup.ttfNo
            );
            
            if (foundGroup && foundGroup.subRows.length > 0) {
              // If group exists in fetched data, use its data
              return foundGroup;
            } else {
              // If group doesn't exist in fetched data, keep the default empty row
              return defaultGroup;
            }
          });

          setGroups(mergedGroups);
        } else {
          // If API call fails, show default groups
          setGroups(defaultGroups);
        }
      } catch (err) {
        console.error("Error fetching TTF data:", err);
        // On error, show default groups
        setGroups(createDefaultGroups());
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [date, selectedShift, selectedDate]);

  // Fetch weight summary for the selected date (both shifts)
  useEffect(() => {
    if (!date) return;

    const fetchWeights = async () => {
      try {
        // Fetch both day and night weights regardless of selected shift
        const res = await axios.get("https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/ttf/json-data/weight-summary", {
          params: { date: selectedDate },
        });

        if (res.data && res.data.success) {
          // Always set both day and night weights
          setDayWeight(res.data.dayWeight || 0);
          setNightWeight(res.data.nightWeight || 0);
          setTotalWeight((res.data.dayWeight || 0) + (res.data.nightWeight || 0));
        }
      } catch (err) {
        console.error("Error fetching weight summary:", err);
        // Reset weights on error
        setDayWeight(0);
        setNightWeight(0);
        setTotalWeight(0);
      }
    };

    fetchWeights();
  }, [date, selectedDate]); // Removed selectedShift from dependencies

  const formatDate = (dateString) => {
    if (!dateString) return "";
    return new Date(dateString).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "2-digit",
    });
  };

  return (
    <div className="p-6">
      <div className="bg-white w-full shadow-lg p-6  text-xs border-[1.2px] border-black">

       <div className="flex justify-between items-center mb-2">
  {/* Logo on the left */}
  <img src={logo} alt="MPME Logo" className="h-12" />

  {/* Close button on the right */}
  <button
    onClick={onClose}
    className="px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600 print:hidden"
  >
    ✖
  </button>
</div>

        
        <h1 className="text-lg font-bold text-center mb-2 underline">
          T.T.F PRODUCTION VIEW
        </h1>

        {/* Shift Selection */}
        <div className="flex justify-center gap-6 mb-3">
          <div>
            <label className="mr-2 font-semibold">Select Shift:</label>
            <select
              value={selectedShift}
              onChange={(e) => setSelectedShift(e.target.value)}
              className="border px-2 py-1 rounded"
            >
              <option value="DAY">Day</option>
              <option value="NIGHT">Night</option>
            </select>
          </div>
        </div>

        {/* Header Info */}
        <div className="flex justify-between text-sm mb-2">
          <div>
            <span className="font-semibold">Start Date:</span> {formatDate(selectedDate)}
          </div>
          <div>
            <span className="font-semibold">Shift:</span> {selectedShift}
          </div>
          <div>
            <span className="font-semibold">Reporting Date:</span>{" "}
            {selectedDate ? formatDate(new Date(new Date(selectedDate).getTime() + 24 * 60 * 60 * 1000)) : ""}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-4">Loading data...</div>
        ) : (
          <>
            {/* Production Table */}
            <div className="overflow-x-auto">
              <table className="w-full border border-gray-400 text-center text-[11px]">
                <thead className="bg-gray-200">
                  <tr>
                    <th className="border">TTF No</th>
                    <th className="border">Size1</th>
                    <th className="border">Size2</th>
                    <th className="border">Size3</th>
                    <th className="border">1st Temp</th>
                    <th className="border">1st Time</th>
                    <th className="border">Shocking Time 1</th>
                    <th className="border">2nd Temp</th>
                    <th className="border">Final Time</th>
                    <th className="border">Shocking Time 2</th>
                    <th className="border">Total Time</th>
                    <th className="border">Weight</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map((group, idx) => (
                    <React.Fragment key={idx}>
                      {group.subRows.map((row, rowIdx) => (
                        <tr key={rowIdx}>
                          {rowIdx === 0 && (
                            <td
                              className="border font-bold"
                              rowSpan={group.subRows.length}
                            >
                              {group.ttfNo}
                            </td>
                          )}
                          <td className="border">{row.size1 || ""}</td>
                          <td className="border">{row.size2 || ""}</td>
                          <td className="border">{row.size3 || ""}</td>
                          <td className="border">{row.firstTemp || ""}</td>
                          <td className="border">{row.firstTime || ""}</td>
                          <td className="border">{row.shockingTime1 || ""}</td>
                          <td className="border">{row.secondTemp || ""}</td>
                          <td className="border">{row.finalTime || ""}</td>
                          <td className="border">{row.shockingTime2 || ""}</td>
                          <td className="border">{row.totalTime || ""}</td>
                          <td className="border">{row.weight || ""}</td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Section */}
            <div className="mt-4 grid grid-cols-2 gap-6 text-sm">
              <table className="w-full border border-black text-center text-[11px]">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="border">Grit:-</th>
                    <th className="border">Size</th>
                    <th className="border">Bags</th>
                    <th className="border">Qty. (Kg)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border font-semibold align-middle" rowSpan={9}>
                      Grit:-
                    </td>
                    <td className="border">G-14</td>
                    <td className="border">15</td>
                    <td className="border">375</td>
                  </tr>
                  <tr>
                    <td className="border">G-16</td>
                    <td className="border">20</td>
                    <td className="border">500</td>
                  </tr>
                  <tr>
                    <td className="border">G-18</td>
                    <td className="border">22</td>
                    <td className="border">550</td>
                  </tr>
                  <tr>
                    <td className="border">G-25</td>
                    <td className="border">24</td>
                    <td className="border">600</td>
                  </tr>
                  <tr>
                    <td className="border">G-40</td>
                    <td className="border">10</td>
                    <td className="border">250</td>
                  </tr>
                  <tr>
                    <td className="border">G-50</td>
                    <td className="border">10</td>
                    <td className="border">250</td>
                  </tr>

                  <tr className="font-bold ">
                    <td className="border">DAY SHIFT</td>
                    <td className="border">101</td>
                    <td className="border">2525</td>
                  </tr>
                  <tr className="font-bold">
                    <td className="border">NIGHT SHIFT</td>
                    <td className="border">117</td>
                    <td className="border">2925</td>
                  </tr>
                  <tr className="font-bold">
                    <td className="border">TOTAL</td>
                    <td className="border">218</td>
                    <td className="border">5450</td>
                  </tr>
                </tbody>
              </table>

              <table className="w-full border mb-1  border-black text-[11px]">
                <tbody>
                  <tr>
                    <td className="border px-2">Total Day Weight:-</td>
                    <td className="border px-2 text-right">{dayWeight}</td>
                  </tr>
                  <tr>
                    <td className="border px-2">Total Night Weight:-</td>
                    <td className="border px-2 text-right">{nightWeight}</td>
                  </tr>
                  <tr>
                    <td className="border px-2">Total Day & Night Weight:-</td>
                    <td className="border px-2 text-right">{totalWeight}</td>
                  </tr>
                  <tr>
                    <td className="border px-2">Total Day Batch Heat:-</td>
                    <td className="border px-2 text-right">7</td>
                  </tr>
                  <tr>
                    <td className="border px-2">Total Night Batch Heat:-</td>
                    <td className="border px-2 text-right">12</td>
                  </tr>
                  <tr>
                    <td className="border px-2">
                      Total Day &amp; Night Number of Batch:-
                    </td>
                    <td className="border px-2 text-right">19</td>
                  </tr>
                  <tr>
                    <td className="border px-2 font-bold">Total No. of Tests:-</td>
                    <td className="border px-2 text-right font-bold bg-gray-100">
                      6
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default TTFProductionView;