// src/components/Generate8DPdf.jsx
import { API_ORIGIN } from '../config/apiConfig';
import React, { useState, useRef } from "react";

export default function Generate8DPdf({ title, formData, eventId }) {
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const progressIntervalRef = useRef(null);

  // Simulate progress incrementally
  const simulateProgress = () => {
    clearInterval(progressIntervalRef.current);
    
    // Start from 10% to show something immediately
    setProgress(10);
    
    progressIntervalRef.current = setInterval(() => {
      setProgress(prev => {
        // Increment by random amount between 1-5% every 200-500ms
        // This makes it look more natural
        const increment = Math.floor(Math.random() * 5) + 1;
        const newProgress = Math.min(prev + increment, 90); // Cap at 90% until completion
        
        if (newProgress >= 90) {
          clearInterval(progressIntervalRef.current);
          return 90; // Wait for actual completion
        }
        
        return newProgress;
      });
    }, Math.random() * 300 + 200); // Random interval between 200-500ms
  };

  const generatePdf = async () => {
    setIsLoading(true);
    setProgress(0);
    
    try {
      // Start progress simulation
      simulateProgress();
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000);
      
      // Create a progress tracker for the actual fetch
      let hasResponded = false;
      
      // Call backend API
      const response = await fetch(`${API_ORIGIN}/api/eightd/generate-pdf`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title || "8D_Report",
          eventId: eventId,
          formData: formData
        }),
        signal: controller.signal
      });

      clearInterval(progressIntervalRef.current);
      hasResponded = true;
      setProgress(95); // Jump to 95% when response is received
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP error! status: ${response.status}: ${errorText}`);
      }
      
      // Get PDF blob
      const pdfBlob = await response.blob();
      
      // Create download link
      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      link.href = url;
      
      // Get filename
      let filename = `${title || "8D_Report"}.pdf`;
      const contentDisposition = response.headers.get("Content-Disposition");
      
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1].replace(/['"]/g, '');
        }
      }
      
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      // Animate to 100% completion
      setProgress(100);
      
      // Keep at 100% for a moment to show completion
      setTimeout(() => {
        setIsLoading(false);
        setTimeout(() => setProgress(0), 300); // Reset after fade out
      }, 800);
      
    } catch (error) {
      clearInterval(progressIntervalRef.current);
      console.error("Error generating PDF:", error);
      
      // Show error state in progress bar
      setProgress(0);
      setIsLoading(false);
      
      if (error.name === 'AbortError') {
        alert("PDF generation timed out. Please try again.");
      } else {
        alert(`Failed to generate PDF: ${error.message}`);
      }
    }
  };

  // Cleanup interval on unmount
  React.useEffect(() => {
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, []);

  return (
    <div className="flex flex-col items-start">
      <button
        onClick={generatePdf}
        disabled={isLoading}
        className="mt-4 px-6 py-3 bg-indigo-600 text-white rounded-lg shadow hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
      >
        {isLoading ? (
          <>
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Generating...
          </>
        ) : (
          <>
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
            </svg>
            Download PDF
          </>
        )}
      </button>
      
      {isLoading && (
        <div className="mt-2 w-full max-w-xs animate-fadeIn">
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span className="flex items-center">
              {progress === 100 ? (
                <>
                  <svg className="w-4 h-4 mr-1 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                  Complete!
                </>
              ) : (
                "Generating PDF..."
              )}
            </span>
            <span className="font-medium">{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
            <div 
              className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300 ease-out"
              style={{ 
                width: `${progress}%`,
                backgroundColor: progress === 100 ? '#10B981' : progress >= 90 ? '#8B5CF6' : '#4F46E5'
              }}
            ></div>
          </div>
          
          {/* Optional: Show estimated time */}
          {progress > 10 && progress < 100 && (
            <div className="text-xs text-gray-500 mt-1 text-right">
              {progress < 50 ? "Processing data..." : 
               progress < 80 ? "Generating PDF..." : 
               "Finalizing..."}
            </div>
          )}
        </div>
      )}
    </div>
  );
}