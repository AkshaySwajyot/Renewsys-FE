import React from 'react'

export default function ProductAuditForm({ onClose, editInspectionId }) {
  console.log('Backsheet props:', { onClose, editInspectionId }); // Debug logging
  
  return (
    <div className="p-6">
      <h2>Back Sheet Inspection Report</h2>
      <p>To Do - Form under development</p>
      <button onClick={onClose} className="mt-4 px-4 py-2 bg-blue-500 text-white rounded">
        Close Form
      </button>
    </div>
  )
}