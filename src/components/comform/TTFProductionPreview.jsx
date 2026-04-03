// src/components/TTFProductionPreview.jsx
import React, { useRef, useEffect, useState } from "react";
import axios from "axios";
import logo from "../../assets/RenewsysLogo.png";
const TTFProductionPreview = ({ shift = "DAY", onClose }) => {
  const modalRef = useRef();
  const [dayWeight, setDayWeight] = useState(0);
  const [nightWeight, setNightWeight] = useState(0);
  const [totalWeight, setTotalWeight] = useState(0);

  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0]; // default today
  });

  const handlePrint = () => {
    window.print();
  };

  const handleOverlayClick = (e) => {
    if (modalRef.current && !modalRef.current.contains(e.target)) {
      onClose();
    }
  };

  const [groups, setGroups] = useState(
    Array.from({ length: 11 }, (_, i) => ({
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
    }))
  );

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(
          "https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/ttf/json-data/filter",
          {
            params: {
              date: selectedDate, // ✅ use selectedDate
              shift: shift,
            },
          }
        );

        if (res.data && res.data.success) {
          const mappedData = res.data.data.map((item) => {
            const content = JSON.parse(item.jsonContent);
            return {
              ttfNo: content.group.name,
              subRows: content.group.rows.map((row) => ({
                size1: row.size1,
                size2: row.size2,
                size3: row.size3,
                firstTemp: row.firstTemp,
                firstTime: row.firstTime,
                shockingTime1: row.shockingTime1,
                secondTemp: row.secondTemp,
                finalTime: row.finalTime,
                shockingTime2: row.shockingTime2,
                totalTime: row.totalTime,
                weight: row.weight,
              })),
            };
          });

          // ✅ Merge backend data by ttfNo (append rows if multiple IDs exist)
          setGroups((prevGroups) =>
            prevGroups.map((grp) => {
              const matchingGroups = mappedData.filter(
                (d) => d.ttfNo === grp.ttfNo
              );
              if (matchingGroups.length > 0) {
                return {
                  ...grp,
                  subRows: matchingGroups.flatMap((mg) => mg.subRows),
                };
              }
              return grp;
            })
          );
        }
      } catch (error) {
        console.error("Error fetching filtered JSON data:", error);
      }
    };

    fetchData();
  }, [shift, selectedDate]); // ✅ refetch when date or shift changes

  useEffect(() => {
    const fetchWeights = async () => {
      try {
        const res = await axios.get(
          "https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/ttf/json-data/weight-summary",
          {
            params: { date: selectedDate }, // ✅ use selectedDate
          }
        );

        if (res.data && res.data.success) {
          setDayWeight(res.data.dayWeight || 0);
          setNightWeight(res.data.nightWeight || 0);
          setTotalWeight(res.data.totalWeight || 0);
        }
      } catch (error) {
        console.error("Error fetching weight summary:", error);
      }
    };

    fetchWeights();
  }, [selectedDate]); // ✅ refetch when date changes

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 print:static print:bg-white print:p-0"
      onClick={handleOverlayClick}
    >
      <div
        ref={modalRef}
        className="bg-white w-[210mm] h-[297mm] max-h-[90vh] overflow-y-auto shadow-lg p-6 text-xs relative rounded border border-black "
      >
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
  T.T.F PRODUCTION
</h1>

 <div className="flex justify-between text-sm mb-2">
          <div>
            <span className="font-semibold">Start Date:</span>{" "}
            {new Date(selectedDate).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "2-digit",
            })}
          </div>
          <div>
            <span className="font-semibold">Reporting Date:</span>{" "}
            {new Date(new Date(selectedDate).getTime() + 24 * 60 * 60 * 1000).toLocaleDateString(
              "en-GB",
              {
                day: "2-digit",
                month: "short",
                year: "2-digit",
              }
            )}
          </div>
          <div>
            <span className="font-semibold">Shift:</span> {shift}
          </div>
        </div>

        {/* --- Table Section (unchanged) --- */}
        <div className="w-full">
          <table className="w-full table-fixed border border-black text-[11px]">
            <thead className="bg-gray-100 border border-black">
              <tr className="text-center">
                <th rowSpan={2} className="border">
                  TTF No
                </th>
                <th colSpan={3} className="border">
                  Size
                </th>
                <th rowSpan={2} className="border">
                  1st Temp
                </th>
                <th rowSpan={2} className="border">
                  1st Time
                </th>
                <th rowSpan={2} className="border">
                  Shocking Time 1
                </th>
                <th rowSpan={2} className="border">
                  2nd Temp
                </th>
                <th rowSpan={2} className="border">
                  Final Time
                </th>
                <th rowSpan={2} className="border">
                  Shocking Time 2
                </th>
                <th rowSpan={2} className="border">
                  Total Time
                </th>
                <th rowSpan={2} className="border">
                  Weight
                </th>
              </tr>
              <tr className="text-center">
                <th className="border">Size 1</th>
                <th className="border">Size 2</th>
                <th className="border">Size 3</th>
              </tr>
            </thead>

            <tbody>
              {groups.map((group, gIdx) =>
                group.subRows.map((r, rIdx) => (
                  <tr key={`${gIdx}-${rIdx}`} className="text-center h-6">
                    {rIdx === 0 && (
                      <td
                        className="border font-semibold align-middle"
                        rowSpan={group.subRows.length}
                      >
                        {group.ttfNo}
                      </td>
                    )}
                    <td className="border">{r.size1}</td>
                    <td className="border">{r.size2}</td>
                    <td className="border">{r.size3}</td>
                    <td className="border">{r.firstTemp}</td>
                    <td className="border">{r.firstTime}</td>
                    <td className="border">{r.shockingTime1}</td>
                    <td className="border">{r.secondTemp}</td>
                    <td className="border">{r.finalTime}</td>
                    <td className="border">{r.shockingTime2}</td>
                    <td className="border">{r.totalTime}</td>
                    {rIdx === 0 && (
                      <td
                        className="border font-semibold align-middle"
                        rowSpan={group.subRows.length}
                      >
                        {group.subRows.reduce(
                          (sum, row) => sum + (parseFloat(row.weight) || 0),
                          0
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Totals + Grits Section (unchanged) */}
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

          <table className="w-full border mb-1 border-black text-[11px]">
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
      </div>
    </div>
  );
};

export default TTFProductionPreview;
