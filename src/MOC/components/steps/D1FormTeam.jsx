// import React, { useState, useEffect } from "react";
// import { Users, UserPlus, Trash2, CalendarDays, UserCircle2, Info } from "lucide-react";
// import Tippy from "@tippyjs/react";
// import "tippy.js/dist/tippy.css";
// import axios from "axios";

// export default function D1FormTeam({ eventId }) {
//   const [rows, setRows] = useState([
//     {
//       eventId: eventId || "",
//       teamLeader: "",
//       dateFormed: "",
//       responsibilities: "",
//       members: [{ name: "", role: "", department: "", contact: "" }],
//     },
//   ]);

//   const [recordId, setRecordId] = useState(null); // backend record ID
//   const [existingData, setExistingData] = useState({}); // store existing record JSON

//   // Fetch existing record
//   useEffect(() => {
//     const fetchRecord = async () => {
//       if (!eventId) return;

//       try {
//         const res = await axios.get("https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data");
//         const existing = res.data.data.find(d => {
//           try {
//             const content = JSON.parse(d.jsonContent);
//             return content.eventId === eventId;
//           } catch {
//             return false;
//           }
//         });

//         if (existing) {
//           setRecordId(existing.id);
//           const parsed = JSON.parse(existing.jsonContent || "{}");
//           setExistingData(parsed); // store existing data to merge later
//           setRows(parsed.d1Form || [
//             {
//               eventId: parsed.eventId,
//               teamLeader: "",
//               dateFormed: "",
//               responsibilities: "",
//               members: [{ name: "", role: "", department: "", contact: "" }],
//             },
//           ]);
//         }
//       } catch (err) {
//         console.error("Error fetching existing event:", err);
//       }
//     };

//     fetchRecord();
//   }, [eventId]);

//   const updateRows = (newRows) => setRows(newRows);

//   const handleChange = (index, e) => {
//     const newRows = [...rows];
//     newRows[index][e.target.name] = e.target.value;
//     updateRows(newRows);
//   };

//   const handleMemberChange = (rowIndex, memberIndex, e) => {
//     const newRows = [...rows];
//     newRows[rowIndex].members[memberIndex][e.target.name] = e.target.value;
//     updateRows(newRows);
//   };

//   const addMember = (rowIndex) => {
//     const newRows = [...rows];
//     newRows[rowIndex].members.push({ name: "", role: "", department: "", contact: "" });
//     updateRows(newRows);
//   };

//   const removeMember = (rowIndex, memberIndex) => {
//     const newRows = [...rows];
//     newRows[rowIndex].members.splice(memberIndex, 1);
//     updateRows(newRows);
//   };

//   const handleSubmit = async () => {
//   try {
//     let payload = {
//       eventId: rows[0].eventId,
//       jsonContent: JSON.stringify({
//         ...existingData,
//         eventId: rows[0].eventId,
//         d1Form: rows,
//       }),
//     };

//     if (recordId) {
//       // Update existing record via PUT
//       await axios.put(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${recordId}`, payload);
//       alert("D1 form updated successfully!");
//     } else {
//       // Create new record via POST
//       const res = await axios.post("https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data", payload);
//       if (res.data?.id) setRecordId(res.data.id);
//       alert("D1 form saved successfully!");
//     }
//   } catch (err) {
//     console.error(err);
//     alert("Failed to submit D1 form.");
//   }
// };

//   return (
//     <div className="space-y-6 w-full max-w-5xl mx-auto">
//       <div className="px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-500 rounded-t-2xl shadow-md">
//         <h2 className="text-2xl font-bold text-white flex items-center gap-3">
//           <Users className="w-7 h-7" />
//           D1 – Form the Team
//         </h2>
//       </div>

//       <div className="bg-white p-6 rounded-b-2xl shadow-lg border border-gray-100 space-y-6">
//         {rows.map((row, rowIndex) => (
//           <div key={rowIndex} className="space-y-4">
//             {/* Event ID */}
//             <div>
//               <label className="font-semibold text-gray-800 flex items-center gap-2">
//                 Event ID
//                 <Tippy content="Enter the Event Number from D0 Plan">
//                   <Info className="w-4 h-4 text-gray-400 cursor-pointer" />
//                 </Tippy>
//               </label>
//               <input
//                 type="text"
//                 name="eventId"
//                 value={row.eventId}
//                 readOnly
//                 className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-100 cursor-not-allowed"
//               />
//             </div>

//             {/* Team Leader */}
//             <div>
//               <label className="font-semibold text-gray-800 flex items-center gap-2">
//                 <UserCircle2 className="w-5 h-5 text-green-600" />
//                 Team Leader
//               </label>
//               <input
//                 type="text"
//                 name="teamLeader"
//                 value={row.teamLeader}
//                 onChange={(e) => handleChange(rowIndex, e)}
//                 placeholder="Enter Team Leader Name"
//                 className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-green-500"
//               />
//             </div>

//             {/* Date Formed */}
//             <div>
//               <label className="font-semibold text-gray-800 flex items-center gap-2">
//                 <CalendarDays className="w-5 h-5 text-green-600" />
//                 Date Formed
//               </label>
//               <input
//                 type="date"
//                 name="dateFormed"
//                 value={row.dateFormed}
//                 onChange={(e) => handleChange(rowIndex, e)}
//                 className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-green-500"
//               />
//             </div>

//             {/* Responsibilities */}
//             <div>
//               <label className="font-semibold text-gray-800">Team Responsibilities</label>
//               <textarea
//                 name="responsibilities"
//                 value={row.responsibilities}
//                 onChange={(e) => handleChange(rowIndex, e)}
//                 rows="3"
//                 placeholder="Define team scope and responsibilities..."
//                 className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-green-500"
//               />
//             </div>

//             {/* Members */}
//             <div className="space-y-4">
//               <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
//                 <UserPlus className="w-5 h-5 text-green-600" />
//                 Team Members
//               </h3>
//               {row.members.map((member, memberIndex) => (
//                 <div key={memberIndex} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center bg-gray-50 p-4 rounded-lg shadow-sm border border-gray-200">
//                   <input
//                     type="text"
//                     name="name"
//                     placeholder="Name"
//                     value={member.name}
//                     onChange={(e) => handleMemberChange(rowIndex, memberIndex, e)}
//                     className="rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-green-500"
//                   />
//                   <input
//                     type="text"
//                     name="role"
//                     placeholder="Role"
//                     value={member.role}
//                     onChange={(e) => handleMemberChange(rowIndex, memberIndex, e)}
//                     className="rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-green-500"
//                   />
//                   <input
//                     type="text"
//                     name="department"
//                     placeholder="Department"
//                     value={member.department}
//                     onChange={(e) => handleMemberChange(rowIndex, memberIndex, e)}
//                     className="rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-green-500"
//                   />
//                   <div className="flex items-center gap-2">
//                     <input
//                       type="text"
//                       name="contact"
//                       placeholder="Contact"
//                       value={member.contact}
//                       onChange={(e) => handleMemberChange(rowIndex, memberIndex, e)}
//                       className="flex-1 rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-green-500"
//                     />
//                     {row.members.length > 1 && (
//                       <button type="button" onClick={() => removeMember(rowIndex, memberIndex)} className="text-red-500 hover:text-red-700">
//                         <Trash2 size={20} />
//                       </button>
//                     )}
//                   </div>
//                 </div>
//               ))}
//               <button type="button" onClick={() => addMember(rowIndex)} className="mt-2 flex items-center gap-2 text-green-600 hover:text-green-800 font-medium">
//                 <UserPlus size={18} />
//                 Add Member
//               </button>
//             </div>
//           </div>
//         ))}

//         <div className="flex justify-end">
//           <button type="button" onClick={handleSubmit} className="mt-4 px-6 py-2 bg-green-600 text-white rounded-lg shadow hover:bg-green-700">
//             Submit D1
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// }
