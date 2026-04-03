// src/components/EightDLanding.jsx
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";

import EightDStepper from "./EightDStepper";
import D0PlanContain from "./steps/D0PlanContain";
import D1FormTeam from "./steps/D1FormTeam";
import D2FormProblem from "./steps/D2FormProblem";
import D3InterimContainment from "./steps/D3InterimContainment";
import D4RootCause from "./steps/D4RootCause";
import D5CorrectiveActions from "./steps/D5CorrectiveActions";
import D6Implementation from "./steps/D6Implementation";
import D7LessonsLearned from "./steps/D7LessonsLearned";
import D8TeamReward from "./steps/D8TeamReward";
import FinalPreview from "./steps/FinalPreview";

const stepKeys = ["d0", "d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8"];

function getFirstUnfilledStep(formData) {
  for (let i = 0; i < stepKeys.length; i++) {
    if (!formData[stepKeys[i]] || formData[stepKeys[i]].length === 0) {
      return i;
    }
  }
  return stepKeys.length;
}

export default function EightDLanding() {
  const navigate = useNavigate();
  const location = useLocation();
  const { eventId, step: startStep } = location.state || {};

  const steps = [
    "D0 – Plan & Contain",
    "D1 – Form the Team",
    "D2 – Describe the Problem",
    "D3 – Interim Containment Actions",
    "D4 – Root Cause Analysis",
    "D5 – Permanent Corrective Actions",
    "D6 – Implement & Validate PCAs",
    "D7 – Prevent Recurrence",
    "D8 – Close & Recognize",
    "Final Preview",
  ];

  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(0);
  const [eventNo, setEventNo] = useState(eventId || null);
  const [approvals, setApprovals] = useState(() => {
    const saved = localStorage.getItem("8d_approvals");
    return saved ? JSON.parse(saved) : { qaApproval: false, plantMdApproval: false };
  });

  useEffect(() => {
    localStorage.setItem("8d_approvals", JSON.stringify(approvals));
  }, [approvals]);

  // 👇 ADD STATUS TRACKING
  const [documentStatus, setDocumentStatus] = useState("draft");

  const saveStep = async (currentFormData) => {
    try {
      if (!eventNo && currentFormData.d0 && currentFormData.d0.length > 0) {
        const d0Data = currentFormData.d0[0];
        if (!d0Data.eventNo || d0Data.eventNo.trim() === "") {
          alert("❌ Please enter an Event ID in D0 before proceeding.");
          return false;
        }
      }

      const payload = {};
      stepKeys.forEach(key => {
        if (currentFormData[key] && currentFormData[key].length > 0) {
          const formWithId = currentFormData[key].map(form => ({
            ...form,
            ...(key === "d0" 
              ? { eventNo: form.eventNo || eventNo }
              : { eventId: eventNo || (currentFormData.d0?.[0]?.eventNo) }
            )
          }));
          payload[key] = formWithId;
        }
      });

      const formDataToSend = new FormData();
      formDataToSend.append("jsonContent", JSON.stringify(payload));

      let response;
      if (eventNo) {
        response = await axios.put(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/eightd/data/${eventNo}`, formDataToSend);
      } else {
        response = await axios.post("https://qsutrarmsclm.hub.swajyot.co.in:8472/api/eightd/data", formDataToSend);
      }

      if (response?.data?.success) {
        const savedEventNo = response.data.data?.id;
        if (savedEventNo && !eventNo) {
          setEventNo(savedEventNo);
        }
        return true;
      }
      return false;
    } catch (err) {
      console.error("Error saving 8D step:", err);
      alert("Failed to save step. Check console for details.");
      return false;
    }
  };

  // 👇 ENHANCED NEXT STEP WITH STATUS CHECK
  const nextStep = async () => {
    // Block D0 → D1 if not approved
    if (currentStep === 0) {
      const d0Data = formData.d0[0];
      const currentStatus = d0Data?.status || documentStatus || "draft";
      
      if (currentStatus === "rejected") {
        alert("❌ This document was rejected and cannot be continued.");
        return;
      }
      
      if (currentStatus !== "in progress") {
        alert("⚠️ HOD approval is required before proceeding to D1.");
        return;
      }
    }

    const success = await saveStep(formData);
    if (success) {
      setDirection(1);
      setCurrentStep(prev => Math.min(prev + 1, steps.length - 1));
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setDirection(-1);
      setCurrentStep(prev => prev - 1);
    }
  };

  // 👇 ENHANCED GO TO STEP WITH STATUS CHECK
  const goToStep = (index) => {
    // Block navigation to D1+ if not approved
    if (index > 0) {
      const d0Data = formData.d0[0];
      const currentStatus = d0Data?.status || documentStatus || "draft";
      if (currentStatus !== "in progress") {
        alert("⚠️ You must get HOD approval before accessing steps beyond D0.");
        return;
      }
    }
    
    setDirection(index > currentStep ? 1 : -1);
    setCurrentStep(index);
  };

  const handleFinalSubmit = async () => {
    const success = await saveStep(formData);
    if (success) {
      alert("✅ 8D Report submitted successfully!");
      navigate("/");
    }
  };

  const [formData, setFormData] = useState({
    d0: [], d1: [], d2: [], d3: [], d4: [],
    d5: [], d6: [], d7: [], d8: [],
  });

  useEffect(() => {
    const fetchData = async () => {
      if (!eventNo) return;

      try {
        const response = await axios.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/eightd/data/${eventNo}`);
        if (response.data?.success && response.data.data?.content) {
          const content = response.data.data.content;
          const loadedData = {};
          stepKeys.forEach(key => {
            loadedData[key] = Array.isArray(content[key]) ? content[key] : [];
          });
          setFormData(loadedData);
          
          // 👇 SET DOCUMENT STATUS FROM BACKEND
          setDocumentStatus(response.data.data.status || "draft");
          
          if (startStep) {
            const stepIndex = stepKeys.indexOf(startStep.toLowerCase());
            if (stepIndex >= 0) setCurrentStep(stepIndex);
          } else {
            setCurrentStep(getFirstUnfilledStep(loadedData));
          }
        }
      } catch (err) {
        console.error("Error fetching 8D ", err);
      }
    };
    fetchData();
  }, [eventNo, startStep]);

  const variants = {
    enter: (direction) => ({ x: direction > 0 ? 300 : -300, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (direction) => ({ x: direction > 0 ? -300 : 300, opacity: 0 }),
  };

  return (
    <div className="flex flex-col items-center min-h-screen bg-gray-50 p-4 sm:p-6">
      <EightDStepper
  steps={steps}
  currentStep={currentStep}
  onStepClick={goToStep}
  stepData={formData}  // ✅ Pass formData directly, not formData.content
/>

      <div className="bg-white shadow rounded-2xl w-full max-w-4xl p-4 sm:p-6">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentStep}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.4 }}
          >
            {currentStep === 0 && (
              <D0PlanContain 
                eventId={eventNo} 
                updateParent={(rows) => {
                  setFormData(prev => ({ ...prev, d0: rows }));
                  // 👇 UPDATE DOCUMENT STATUS FROM D0
                  if (rows[0]?.status) {
                    setDocumentStatus(rows[0].status);
                  }
                }}
              />
            )}
            {currentStep === 1 && (
              <D1FormTeam 
                eventId={eventNo} 
                updateParent={(rows) => setFormData(prev => ({ ...prev, d1: rows }))}
              />
            )}
            {currentStep === 2 && (
              <D2FormProblem 
                eventId={eventNo} 
                updateParent={(rows) => setFormData(prev => ({ ...prev, d2: rows }))}
              />
            )}
            {currentStep === 3 && (
              <D3InterimContainment 
                eventId={eventNo} 
                updateParent={(rows) => setFormData(prev => ({ ...prev, d3: rows }))}
              />
            )}
            {currentStep === 4 && (
              <D4RootCause 
                eventId={eventNo} 
                updateParent={(rows) => setFormData(prev => ({ ...prev, d4: rows }))}
              />
            )}
            {currentStep === 5 && (
              <D5CorrectiveActions 
                eventId={eventNo} 
                updateParent={(rows) => setFormData(prev => ({ ...prev, d5: rows }))}
              />
            )}
            {currentStep === 6 && (
              <D6Implementation 
                eventId={eventNo} 
                updateParent={(rows) => setFormData(prev => ({ ...prev, d6: rows }))}
              />
            )}
            {currentStep === 7 && (
              <D7LessonsLearned 
                eventId={eventNo} 
                updateParent={(rows) => setFormData(prev => ({ ...prev, d7: rows }))}
              />
            )}
            {currentStep === 8 && (
              <D8TeamReward 
                eventId={eventNo} 
                updateParent={(rows) => setFormData(prev => ({ ...prev, d8: rows }))}
              />
            )}
            {currentStep === 9 && <FinalPreview eventId={eventNo} />}
          </motion.div>
        </AnimatePresence>

        <div className="flex flex-col sm:flex-row justify-between items-center mt-6 sm:mt-8 border-t pt-4 gap-3">
          <button 
            onClick={prevStep} 
            disabled={currentStep === 0} 
            className="px-4 py-2 w-full sm:w-auto rounded-xl font-medium bg-gray-200 text-gray-700 disabled:opacity-50 hover:bg-gray-300 transition"
          >
            ⬅ Back
          </button>
          {currentStep < steps.length - 1 ? (
            <button
              onClick={nextStep}
              className="px-4 py-2 w-full sm:w-auto rounded-xl font-medium text-white bg-cyan-600 hover:bg-cyan-700 transition"
            >
              Save & Next ➡
            </button>
          ) : (
            <button
              onClick={handleFinalSubmit}
              className="px-4 py-2 w-full sm:w-auto rounded-xl font-medium bg-green-600 text-white hover:bg-green-700 transition"
            >
              ✅ Submit
            </button>
          )}
        </div>
      </div>
    </div>
  );
}