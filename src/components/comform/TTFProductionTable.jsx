// // src/components/TTFProductionTable.jsx
// import React, { useEffect, useState } from "react";
// import { MaterialReactTable } from "material-react-table";
// import axios from "axios";

// const TTFProductionTable = () => {
//   const [data, setData] = useState([]);
//   const [loading, setLoading] = useState(true);

//   // Fetch JSON data from backend
//   useEffect(() => {
//     const fetchData = async () => {
//       try {
//         const res = await axios.get("https://qsutrarmsclm.hub.swajyot.co.in:8472/api/json-data"); // adjust endpoint
//         const mapped = res.data.map((item) => {
//           const parsed = JSON.parse(item.jsonContent);
//           return {
//             id: item.id,
//             createdAt: item.createdAt,
//             updatedAt: item.updatedAt,
//             shift: parsed.shift,
//             date: parsed.date,
//             groupName: parsed.group?.name,
//             totalWeight: parsed.totalWeight,
//             rows: parsed.group?.rows || [],
//           };
//         });
//         setData(mapped);
//       } catch (err) {
//         console.error("Error fetching data:", err);
//       } finally {
//         setLoading(false);
//       }
//     };
//     fetchData();
//   }, []);

//   const columns = [
//     { accessorKey: "id", header: "ID" },
//     { accessorKey: "date", header: "Date" },
//     { accessorKey: "shift", header: "Shift" },
//     { accessorKey: "groupName", header: "Group" },
//     { accessorKey: "totalWeight", header: "Total Weight" },
//     { accessorKey: "createdAt", header: "Created At" },
//     { accessorKey: "updatedAt", header: "Updated At" },
//   ];

//   return (
//     <div className="p-4">
//       <MaterialReactTable
//         columns={columns}
//         data={data}
//         state={{ isLoading: loading }}
//         enableColumnOrdering
//         enableRowSelection
//         enablePagination
//         initialState={{ pagination: { pageSize: 5 } }}
//       />
//     </div>
//   );
// };

// export default TTFProductionTable;
