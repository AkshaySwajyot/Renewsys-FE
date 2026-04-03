// import React, { useState, useEffect, useMemo } from "react";
// import {
//   Hash,
//   Factory,
//   Package,
//   Barcode,
//   AlertCircle,
//   CalendarDays,
//   User,
//   Info,
//   X,
// } from "lucide-react";
// import Tippy from "@tippyjs/react";
// import "tippy.js/dist/tippy.css";
// import PhoneInput from "react-phone-input-2";
// import "react-phone-input-2/lib/style.css";
// import Drawer from "../Drawer";
// import axios from "axios";

// export default function D0PlanContain({ rows = [], updateParent }) {
//   const [formData, setFormData] = useState({
//     eventNo: "",
//     plantLine: "",
//     partName: "",
//     lotSerial: "",
//     defectCode: "",
//     dateDiscovered: "",
//     reportedBy: "",
//     personName: "",
//     department: "",
//     companyName: "",
//     contactPerson: "",
//     phone: "",
//     email: "",
//     countryCode: "+91",
//     pictures: [],
//   });

//   const [errors, setErrors] = useState({});
//   const [drawerOpen, setDrawerOpen] = useState(false);
//   const [submitted, setSubmitted] = useState(false);

//   const API_URL = "https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data";

//   // ---------------- Initialize from parent rows (only on mount) ----------------
//   useEffect(() => {
//     if (rows && rows.length > 0) {
//       setFormData(rows[0]);
//     }
//   }, []); // empty deps, only on mount

//   // ---------------- Handlers ----------------
//   const handleChange = (e) => {
//     const { name, value } = e.target;
//     setFormData((prev) => ({ ...prev, [name]: value }));
//   };

//   const handleFileUpload = (e) => {
//     const files = Array.from(e.target.files);
//     const newPics = files.map((file) => URL.createObjectURL(file));
//     setFormData((prev) => ({ ...prev, pictures: [...prev.pictures, ...newPics] }));
//   };

//   const removePicture = (index) => {
//     setFormData((prev) => ({
//       ...prev,
//       pictures: prev.pictures.filter((_, i) => i !== index),
//     }));
//   };

//   const validateField = (name, value) => {
//     if (!value?.trim()) {
//       setErrors((prev) => ({ ...prev, [name]: "This field is required" }));
//       return false;
//     } else {
//       setErrors((prev) => {
//         const newErrors = { ...prev };
//         delete newErrors[name];
//         return newErrors;
//       });
//       return true;
//     }
//   };

//   const validateForm = () => {
//     const requiredFields = ["eventNo", "plantLine", "partName", "defectCode"];
//     return requiredFields.every((field) => validateField(field, formData[field] || ""));
//   };

//   // ---------------- Submit to backend ----------------
//   const handleSubmit = async () => {
//     if (!validateForm()) return alert("Please fill all required fields!");
//     setSubmitted(true);
//     try {
//       const payload = { content: { d0: [formData] } };
//       const res = await axios.post(API_URL, payload);
//       if (res.data.success) alert("D0 form submitted successfully!");
//       // Optional: reset form after submission
//       // setFormData({ ...initial state here });
//       if (updateParent) updateParent([formData]);
//     } catch (err) {
//       console.error(err);
//       alert("Failed to save form. Check console for details.");
//     } finally {
//       setSubmitted(false);
//     }
//   };

//   // ---------------- Drawer Preview ----------------
//   const columns = [
//     { header: "Event No", accessorKey: "eventNo" },
//     { header: "Plant / Line", accessorKey: "plantLine" },
//     { header: "Part No / Name", accessorKey: "partName" },
//     { header: "Lot / Serial(s)", accessorKey: "lotSerial" },
//     { header: "Defect Code / Type", accessorKey: "defectCode" },
//     { header: "Date Discovered", accessorKey: "dateDiscovered" },
//     { header: "Reported By", accessorKey: "reportedBy" },
//     {
//       header: "Pictures",
//       accessorKey: "pictures",
//       Cell: ({ cell }) => (
//         <div className="flex flex-wrap gap-1">
//           {Array.isArray(cell.getValue()) &&
//             cell.getValue().map((pic, idx) => (
//               <img
//                 key={idx}
//                 src={pic}
//                 alt={`Upload ${idx + 1}`}
//                 className="w-16 h-16 object-cover rounded-md border"
//               />
//             ))}
//         </div>
//       ),
//     },
//   ];

//   const tableData = useMemo(() => [formData], [formData]);

//   return (
//     <div className="space-y-6 w-full max-w-5xl mx-auto">
//       <div className="flex justify-between items-center bg-white p-4 rounded-t-2xl shadow-md border border-b-0">
//         <h2 className="text-xl font-semibold text-gray-800">D0 Form</h2>
//         <button
//           onClick={() => setDrawerOpen(true)}
//           className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
//         >
//           Preview
//         </button>
//       </div>
//       {/* Form Grid */}
//       <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-b-2xl shadow-lg border border-gray-100">
//         {/* Event No */}
//         <div>
//           <label className="flex items-center gap-2 font-semibold text-gray-800">
//             <Hash className="w-5 h-5 text-indigo-600" />
//             Event No.
//             <Tippy content="Unique identifier for the event">
//               <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 cursor-pointer" />
//             </Tippy>
//           </label>
//           <input
//             type="text"
//             name="eventNo"
//             placeholder="ACME-PNQ-25-MAJ-00417"
//             value={formData.eventNo}
//             onChange={handleChange}
//             onBlur={(e) => validateField(e.target.name, e.target.value)}
//             className={`mt-2 w-full rounded-lg border px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500 ${
//               errors.eventNo ? "border-red-500" : "border-gray-300"
//             }`}
//           />
//         </div>

//         {/* Plant / Line */}
//         <div>
//           <label className="flex items-center gap-2 font-semibold text-gray-800">
//             <Factory className="w-5 h-5 text-indigo-600" />
//             Plant / Line
//           </label>
//           <select
//             name="plantLine"
//             value={formData.plantLine}
//             onChange={handleChange}
//             onBlur={(e) => validateField(e.target.name, e.target.value)}
//             className={`mt-2 w-full rounded-lg border px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500 ${
//               errors.plantLine ? "border-red-500" : "border-gray-300"
//             }`}
//           >
//             <option value="">Select Plant Line</option>
//             <option value="Pune Plant – Threading Line 1">Pune Plant – Threading Line 1</option>
//             <option value="Pune Plant – Threading Line 2">Pune Plant – Threading Line 2</option>
//           </select>
//         </div>

//         {/* Part Name */}
//         <div>
//           <label className="flex items-center gap-2 font-semibold text-gray-800">
//             <Package className="w-5 h-5 text-indigo-600" />
//             Part No. / Name
//           </label>
//           <input
//             type="text"
//             name="partName"
//             placeholder="7C-45321 Rev D / M8 Flange Bolt"
//             value={formData.partName}
//             onChange={handleChange}
//             className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500"
//           />
//         </div>

//         {/* Lot / Serial */}
//         <div>
//           <label className="flex items-center gap-2 font-semibold text-gray-800">
//             <Barcode className="w-5 h-5 text-indigo-600" />
//             Lot / Serial(s)
//           </label>
//           <textarea
//             name="lotSerial"
//             rows="2"
//             placeholder="L0828-A, L0828-B, L0829-A"
//             value={formData.lotSerial}
//             onChange={handleChange}
//             className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500"
//           />
//         </div>

//         {/* Defect Code */}
//         <div>
//           <label className="flex items-center gap-2 font-semibold text-gray-800">
//             <AlertCircle className="w-5 h-5 text-red-500" />
//             Defect Code / Type
//           </label>
//           <input
//             type="text"
//             name="defectCode"
//             placeholder="Thread incomplete (6g GO gauge failure)"
//             value={formData.defectCode}
//             onChange={handleChange}
//             onBlur={(e) => validateField(e.target.name, e.target.value)}
//             className={`mt-2 w-full rounded-lg border px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500 ${
//               errors.defectCode ? "border-red-500" : "border-gray-300"
//             }`}
//           />
//         </div>

//         {/* Date Discovered */}
//         <div>
//           <label className="flex items-center gap-2 font-semibold text-gray-800">
//             <CalendarDays className="w-5 h-5 text-indigo-600" />
//             Date Discovered
//           </label>
//           <input
//             type="date"
//             name="dateDiscovered"
//             value={formData.dateDiscovered}
//             onChange={handleChange}
//             className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500"
//           />
//         </div>

//         {/* Reported By Section */}
//         <div className="md:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
//           <label className="flex items-center gap-2 font-semibold text-gray-800 mb-2">
//             <User className="w-5 h-5 text-indigo-600" />
//             Reported By
//           </label>
//           <select
//             name="reportedBy"
//             value={formData.reportedBy}
//             onChange={handleChange}
//             className="w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500"
//           >
//             <option value="">-- Select Source --</option>
//             <option value="customer">Customer Complaint</option>
//             <option value="self">Self Inspection</option>
//           </select>

//           {/* Conditional Fields */}
//           {formData.reportedBy === "self" && (
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
//               <InputField label="Person Name" name="personName" value={formData.personName} onChange={handleChange} />
//               <InputField label="Department" name="department" value={formData.department} onChange={handleChange} />
//             </div>
//           )}
//           {formData.reportedBy === "customer" && (
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
//               <InputField label="Company Name" name="companyName" value={formData.companyName} onChange={handleChange} />
//               <InputField label="Contact Person" name="contactPerson" value={formData.contactPerson} onChange={handleChange} />
//             </div>
//           )}

//           {/* Phone & Email */}
//           {(formData.reportedBy === "self" || formData.reportedBy === "customer") && (
//             <>
//                   <div className="flex gap-4 col-span-2">
//                 <div className="flex-1">
//                   <label className="text-sm font-medium text-gray-600">Phone Number</label>
//                   <PhoneInput
//                     country="in"
//                     value={formData.phone}
//                     onChange={(phone) => setFormData((prev) => ({ ...prev, phone }))}
//                     inputClass="w-full mt-1 rounded-lg border px-4 py-2 shadow-sm"
//                   />
//                 </div>
//                 <div className="flex-1">
//                   <label className="text-sm font-medium text-gray-600">Email</label>
//                   <input
//                     type="email"
//                     name="email"
//                     placeholder="example@domain.com"
//                     value={formData.email}
//                     onChange={handleChange}
//                     className="mt-1 w-full rounded-lg border px-3 py-2 shadow-sm"
//                   />
//                 </div>
//               </div>
//             </>
//           )}

//           {/* Upload Pictures */}
//           <div className="mt-4">
//             <label className="text-sm font-medium text-gray-600">Pictures</label>
//             <input type="file" multiple accept="image/*" onChange={handleFileUpload} className="mt-1 w-full" />
//             <div className="flex flex-wrap gap-2 mt-2">
//               {formData.pictures.map((pic, idx) => (
//                 <div key={idx} className="relative">
//                   <img src={pic} alt={`Upload ${idx + 1}`} className="w-20 h-20 object-cover rounded-md border" />
//                   <button type="button" onClick={() => removePicture(idx)} className="absolute top-0 right-0 bg-red-500 rounded-full p-1 text-white">
//                     <X size={14} />
//                   </button>
//                 </div>
//               ))}
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* Submit */}
//       <div className="md:col-span-2 flex justify-end mt-4">
//         <button
//           onClick={handleSubmit}
//           className={`px-6 py-2 rounded-xl font-medium text-white transition ${submitted ? "bg-green-600 cursor-not-allowed" : "bg-cyan-600 hover:bg-cyan-700"}`}
//           disabled={submitted}
//         >
//           {submitted ? "Submitted ✅" : "Submit Form"}
//         </button>
//       </div>

//       {/* Drawer */}
//       <Drawer
//         isOpen={drawerOpen}
//         onClose={() => setDrawerOpen(false)}
//         title="D0 Preview"
//         tableData={tableData}
//         tableColumns={columns}
//         cardContent={tableData}
//         formRenderer={(data) => (
//           <div className="space-y-2">
//             {Object.entries(data).map(([key, value]) => (
//               <p key={key}>
//                 <strong>{key}:</strong> {Array.isArray(value) ? value.join(", ") : value}
//               </p>
//             ))}
//           </div>
//         )}
//       />
//     </div>
//   );
// }

// // ---------------- Helper Input ----------------
// function InputField({ label, name, value, onChange }) {
//   return (
//     <div>
//       <label className="text-sm font-medium text-gray-600">{label}</label>
//       <input
//         type="text"
//         name={name}
//         value={value}
//         onChange={onChange}
//         className="mt-1 w-full rounded-lg border px-3 py-2 shadow-sm"
//       />
//     </div>
//   );
// }
