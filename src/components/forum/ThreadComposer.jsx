// src/components/forum/ThreadComposer.jsx
import React, { useState, useRef, useEffect } from "react";
import {
  Paperclip,
  Send,
  X,
  ImageIcon,
  VideoIcon,
  FileText,
  MapPin,
  Calendar,
  Mic,
  StopCircle,
  AlertCircle,
  Camera,
  BarChart2,
  Smile,
  Reply,
  Sparkles,
  Plus,
} from "lucide-react";
import { transcribeAudio, encodeReplyContent, decodeReplyMessage } from "./Api/forumapi";

const QUICK_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🔥", "🎉", "👏", "✅", "❌", "⚠️", "📦", "🏭", "🔍", "📌", "💡"];

const ThreadComposer = ({
  groupId,
  onThreadCreated,
  onInputStart,
  onInputEnd,
  username,
  replyToPost = null,
  onCancelReply = null,
}) => {
  const [content, setContent] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [audioRecordingTime, setAudioRecordingTime] = useState(0);
  const [micError, setMicError] = useState(false);
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [cameraStream, setCameraStream] = useState(null);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [previewMedia, setPreviewMedia] = useState(null);
  const [eventForm, setEventForm] = useState({ open: false, title: "", datetime: "", description: "" });
  const [pollForm, setPollForm] = useState({ open: false, question: "", options: ["", ""] });
  const [error, setError] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const videoChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const audioTimerRef = useRef(null);
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const voiceChunks = useRef([]);
  const voiceRecorderRef = useRef(null);
  const voiceStreamRef = useRef(null);
  const speechRecognitionRef = useRef(null);
  const baseContentRef = useRef("");
  const finalTranscriptRef = useRef("");
  const textareaRef = useRef(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (cameraStream) cameraStream.getTracks().forEach((t) => t.stop());
      if (voiceStreamRef.current) voiceStreamRef.current.getTracks().forEach((t) => t.stop());
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (audioTimerRef.current) clearInterval(audioTimerRef.current);
      if (speechRecognitionRef.current) {
        try { speechRecognitionRef.current.stop(); } catch (_) {}
      }
    };
  }, [cameraStream]);

  // Bind camera stream
  useEffect(() => {
    if (cameraModalOpen && cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraModalOpen, cameraStream]);

  // Focus textarea when replying
  useEffect(() => {
    if (replyToPost && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [replyToPost]);

  // Camera handling
  const openCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      setCameraStream(stream);
      setCameraModalOpen(true);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Camera access denied. Please allow camera permissions in your browser.");
    }
  };

  const closeCamera = () => {
    if (cameraStream) cameraStream.getTracks().forEach((t) => t.stop());
    setCameraStream(null);
    setCameraModalOpen(false);
    setIsRecordingVideo(false);
    if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setRecordingTime(0);
  };

  const takePhoto = () => {
    if (!videoRef.current || !cameraStream) return;
    const canvas = document.createElement("canvas");
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0);
    canvas.toBlob(async (blob) => {
      const file = new File([blob], `photo-${Date.now()}.jpg`, { type: "image/jpeg" });
      const base64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(",")[1]);
        reader.readAsDataURL(blob);
      });

      setPreviewMedia({
        type: "image",
        blob,
        base64,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
      });
      closeCamera();
    }, "image/jpeg");
  };

  const startVideoRecording = async () => {
    if (!cameraStream) return;
    try {
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioTrack = audioStream.getAudioTracks()[0];
      cameraStream.addTrack(audioTrack);
    } catch (_) {}

    setRecordingTime(0);
    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    const startTime = Date.now();
    recordingTimerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      setRecordingTime(elapsed);
      if (elapsed >= 60) stopVideoRecording();
    }, 1000);

    videoChunksRef.current = [];
    const recorder = new MediaRecorder(cameraStream);
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) videoChunksRef.current.push(e.data);
    };
    recorder.onstop = async () => {
      const blob = new Blob(videoChunksRef.current, { type: "video/webm" });
      const file = new File([blob], `video-${Date.now()}.webm`, { type: "video/webm" });
      const base64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(",")[1]);
        reader.readAsDataURL(blob);
      });
      setPreviewMedia({
        type: "video",
        blob,
        base64,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
      });
      closeCamera();
    };
    recorder.start();
    setMediaRecorder(recorder);
    setIsRecordingVideo(true);
  };

  const stopVideoRecording = () => {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
    }
  };

  // File uploads
  const handleFileUpload = (files) => {
    const newAttachments = Array.from(files).map((file) => {
      let type = "FILE";
      if (file.type.startsWith("image/")) type = "IMAGE";
      else if (file.type.startsWith("video/")) type = "VIDEO";
      else if (file.type.startsWith("audio/")) type = "AUDIO";
      return {
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        attachmentType: type,
        file,
      };
    });
    setAttachments((prev) => [...prev, ...newAttachments]);
    setShowAttachmentMenu(false);
  };

  const triggerFileInput = (accept) => {
    fileInputRef.current.accept = accept;
    fileInputRef.current.click();
  };

  // Location
  const handleLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          const url = `https://www.google.com/maps?q=${latitude},${longitude}`;
          setContent("📍 Shared current location");
          setAttachments((prev) => [
            ...prev,
            {
              fileName: "location.json",
              fileType: "application/json",
              fileSize: 0,
              attachmentType: "LOCATION",
              locationUrl: url,
            },
          ]);
          setShowAttachmentMenu(false);
        },
        () => setError("Location access denied")
      );
    }
  };

  // Event creation
  const handleEventSubmit = (e) => {
    e.preventDefault();
    if (!eventForm.title || !eventForm.datetime) return;
    const eventData = {
      title: eventForm.title,
      datetime: eventForm.datetime,
      description: eventForm.description || "",
    };
    setContent(`📅 ${eventForm.title} @ ${new Date(eventForm.datetime).toLocaleString()}`);
    setAttachments((prev) => [
      ...prev,
      {
        fileName: "event.json",
        fileType: "application/json",
        fileSize: JSON.stringify(eventData).length,
        attachmentType: "EVENT",
        eventData,
      },
    ]);
    setEventForm({ open: false, title: "", datetime: "", description: "" });
  };

  // Poll creation
  const handleAddPollOption = () => {
    if (pollForm.options.length < 6) {
      setPollForm((prev) => ({ ...prev, options: [...prev.options, ""] }));
    }
  };

  const handleRemovePollOption = (idx) => {
    if (pollForm.options.length > 2) {
      setPollForm((prev) => ({
        ...prev,
        options: prev.options.filter((_, i) => i !== idx),
      }));
    }
  };

  const handlePollOptionChange = (idx, val) => {
    setPollForm((prev) => {
      const updated = [...prev.options];
      updated[idx] = val;
      return { ...prev, options: updated };
    });
  };

  const handlePollSubmit = (e) => {
    e.preventDefault();
    const cleanQuestion = pollForm.question.trim();
    const cleanOptions = pollForm.options.map((o) => o.trim()).filter(Boolean);
    if (!cleanQuestion || cleanOptions.length < 2) {
      setError("Poll must have a question and at least 2 options.");
      return;
    }

    const pollData = {
      question: cleanQuestion,
      options: cleanOptions,
      votes: {}, // key: optionIndex, value: [userId/email]
      createdAt: new Date().toISOString(),
    };

    setContent(`📊 Poll: ${cleanQuestion}`);
    setAttachments((prev) => [
      ...prev,
      {
        fileName: "poll.json",
        fileType: "application/json",
        fileSize: JSON.stringify(pollData).length,
        attachmentType: "POLL",
        pollData,
      },
    ]);
    setPollForm({ open: false, question: "", options: ["", ""] });
    setError("");
  };

  // Voice recording
  const startVoiceRecording = async () => {
    if (isRecordingVoice) {
      voiceRecorderRef.current?.stop();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceStreamRef.current = stream;
      voiceChunks.current = [];
      const recorder = new MediaRecorder(stream);
      voiceRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) voiceChunks.current.push(e.data);
      };

      recorder.onstop = async () => {
        if (audioTimerRef.current) {
          clearInterval(audioTimerRef.current);
          audioTimerRef.current = null;
        }
        setAudioRecordingTime(0);

        const blob = new Blob(voiceChunks.current, { type: "audio/webm" });
        const file = new File([blob], `voice-${Date.now()}.webm`, { type: "audio/webm" });

        const base64 = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(",")[1]);
          reader.readAsDataURL(blob);
        });

        setPreviewMedia({
          type: "audio",
          blob,
          base64,
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
        });

        setIsRecordingVoice(false);
        setMicError(false);

        if (voiceStreamRef.current) {
          voiceStreamRef.current.getTracks().forEach((t) => t.stop());
          voiceStreamRef.current = null;
        }
      };

      setAudioRecordingTime(0);
      if (audioTimerRef.current) clearInterval(audioTimerRef.current);
      const startTime = Date.now();
      audioTimerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        setAudioRecordingTime(elapsed);
        if (elapsed >= 60) voiceRecorderRef.current?.stop();
      }, 1000);

      recorder.start();
      setIsRecordingVoice(true);
      setMicError(false);
      setError("");
    } catch (err) {
      console.error("Mic error:", err);
      setMicError(true);
      setError("Microphone access denied. Please allow microphone permissions.");
    }
  };

  // Speech-to-Text / Voice Dictation (Web Speech API)
  const toggleSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in this browser. You can record a voice note instead.");
      return;
    }

    if (isListening) {
      try {
        speechRecognitionRef.current?.stop();
      } catch (_) {}
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      // Initialize base content and reset session transcript so words are never duplicated
      baseContentRef.current = content;
      finalTranscriptRef.current = "";

      recognition.onstart = () => {
        setIsListening(true);
        setError("");
      };

      recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          if (res.isFinal) {
            finalTranscriptRef.current += (finalTranscriptRef.current ? " " : "") + res[0].transcript.trim();
          } else {
            interim += res[0].transcript;
          }
        }

        const spoken = [finalTranscriptRef.current, interim.trim()].filter(Boolean).join(" ");
        const base = baseContentRef.current.trim();
        const nextContent = base ? `${base} ${spoken}` : spoken;
        setContent(nextContent);
      };

      recognition.onerror = (event) => {
        console.warn("Speech recognition error:", event.error);
        if (event.error !== "no-speech") {
          setError(`Speech recognition: ${event.error}`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      speechRecognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error("Speech recognition start failed:", err);
      setIsListening(false);
      setError("Failed to start speech recognition.");
    }
  };

  // Transcribe recorded preview audio via backend
  const handleTranscribePreview = async () => {
    if (!previewMedia?.blob) return;
    try {
      setIsTranscribing(true);
      setError("");
      const result = await transcribeAudio(previewMedia.blob);
      if (result?.text) {
        setContent((prev) => (prev ? `${prev} ${result.text}` : result.text));
      }
    } catch (err) {
      console.error("Transcription error:", err);
      setError("Audio transcription failed. Ensure microphone audio is clear.");
    } finally {
      setIsTranscribing(false);
    }
  };

  const removeAttachment = (index) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleEmojiClick = (emoji) => {
    setContent((prev) => prev + emoji);
    setShowEmojiPicker(false);
    textareaRef.current?.focus();
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() && attachments.length === 0) return;

    let messageType = "TEXT";
    if (attachments.length > 0) {
      messageType = attachments[0].attachmentType;
    }

    const attachmentPromises = attachments.map(async (att) => {
      if (att.file) {
        const base64 = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(",")[1]);
          reader.readAsDataURL(att.file);
        });
        return {
          fileName: att.fileName,
          fileType: att.fileType,
          fileSize: att.fileSize,
          attachmentType: att.attachmentType,
          fileData: base64,
        };
      } else if (att.attachmentType === "LOCATION") {
        return {
          fileName: "location.json",
          fileType: "application/json",
          fileSize: 0,
          attachmentType: "LOCATION",
          fileData: btoa(JSON.stringify({ url: att.locationUrl })),
        };
      } else if (att.attachmentType === "EVENT") {
        return {
          fileName: "event.json",
          fileType: "application/json",
          fileSize: JSON.stringify(att.eventData).length,
          attachmentType: "EVENT",
          fileData: btoa(JSON.stringify(att.eventData)),
        };
      } else if (att.attachmentType === "POLL") {
        return {
          fileName: "poll.json",
          fileType: "application/json",
          fileSize: JSON.stringify(att.pollData).length,
          attachmentType: "POLL",
          fileData: btoa(JSON.stringify(att.pollData)),
          pollData: att.pollData,
        };
      }
      return att;
    });

    const resolvedAttachments = await Promise.all(attachmentPromises);
    const userEmail = username || "anonymous@renewsys.com";

    const cleanRawContent = content.trim() || (resolvedAttachments.length > 0 ? "" : " ");
    const finalContent = replyToPost
      ? encodeReplyContent(replyToPost, cleanRawContent)
      : cleanRawContent;

    const payload = {
      content: finalContent,
      createdBy: userEmail,
      messageType,
      attachments: resolvedAttachments,
      replyTo: replyToPost
        ? {
            id: replyToPost.id,
            createdBy: replyToPost.createdByName || replyToPost.createdBy,
            content: replyToPost.content || (replyToPost.attachments?.[0]?.attachmentType || "Attachment"),
          }
        : null,
    };

    onThreadCreated(payload);
    setContent("");
    setAttachments([]);
    setError("");
    setShowAttachmentMenu(false);
    setShowEmojiPicker(false);
    onCancelReply?.();

    if (isListening) {
      try { speechRecognitionRef.current?.stop(); } catch (_) {}
      setIsListening(false);
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setContent(val);
    if (val.trim()) onInputStart?.();
    else onInputEnd?.();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="w-full relative">
      {error && (
        <div className="flex items-center gap-1 text-red-500 text-xs mb-2 px-2 animate-fadeIn">
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {/* Reply Banner */}
      {replyToPost && (
        <div className="flex items-center justify-between bg-blue-50 border-l-4 border-blue-500 px-3 py-2 rounded-t-lg mb-1 shadow-sm">
          <div className="flex flex-col flex-1 min-w-0 pr-2">
            <span className="font-semibold text-xs text-blue-700 flex items-center gap-1">
              <Reply size={12} /> Replying to {replyToPost.createdByName || replyToPost.createdBy}
            </span>
            <span className="text-xs text-gray-600 truncate mt-0.5">
              {(() => {
                let text = replyToPost.content || "";
                if (typeof text === "string" && text.startsWith("REPLY::")) {
                  const dec = decodeReplyMessage(text);
                  if (dec) text = dec.text;
                }
                return text || (replyToPost.attachments?.[0]?.fileName || "Attachment");
              })()}
            </span>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            className="text-gray-400 hover:text-gray-700 p-1 rounded-full hover:bg-blue-100 transition-colors"
            title="Cancel reply"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Attachment Chips */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2 px-1">
          {attachments.map((att, i) => (
            <div key={i} className="relative bg-gray-100 border border-gray-300 rounded-lg py-1 px-3 text-xs flex items-center gap-1.5 shadow-sm">
              {att.attachmentType === "IMAGE" && <span>📷 Image</span>}
              {att.attachmentType === "VIDEO" && <span>🎥 Video</span>}
              {att.attachmentType === "AUDIO" && <span>🎤 Voice Note</span>}
              {att.attachmentType === "LOCATION" && <span>📍 Location</span>}
              {att.attachmentType === "EVENT" && <span>📅 {att.eventData?.title || "Event"}</span>}
              {att.attachmentType === "POLL" && <span>📊 Poll: {att.pollData?.question || "Poll"}</span>}
              {att.attachmentType === "FILE" && <span>📄 {att.fileName}</span>}
              <button
                type="button"
                onClick={() => removeAttachment(i)}
                className="text-gray-400 hover:text-red-500 rounded-full ml-1"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Voice Dictation (Listening) Indicator */}
      {isListening && (
        <div className="flex items-center justify-between bg-emerald-50 border border-emerald-300 rounded-xl px-4 py-2 mb-2 shadow-sm animate-pulse">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></span>
            <span className="text-xs font-semibold text-emerald-800">
              Listening... Speak now to transcribe to text
            </span>
          </div>
          <button
            type="button"
            onClick={toggleSpeechRecognition}
            className="px-2.5 py-1 bg-emerald-600 text-white text-xs font-medium rounded-lg hover:bg-emerald-700"
          >
            Done
          </button>
        </div>
      )}

      {/* Voice Recording Indicator */}
      {isRecordingVoice && (
        <div className="flex justify-between items-center bg-red-50 border border-red-300 rounded-xl px-4 py-2 mb-2 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse"></div>
            <span className="text-xs font-medium text-red-600">Recording Audio Note...</span>
            <span className="text-xs font-mono font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded">
              00:{String(audioRecordingTime % 60).padStart(2, "0")}
            </span>
          </div>
          <button
            type="button"
            onClick={() => voiceRecorderRef.current?.stop()}
            className="px-3 py-1 bg-red-500 text-white text-xs rounded-lg hover:bg-red-600 flex items-center gap-1 shadow-sm font-medium"
          >
            <StopCircle size={14} /> Stop
          </button>
        </div>
      )}

      {/* Preview Media Modal */}
      {previewMedia && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-5 w-full max-w-md shadow-2xl relative max-h-[85vh] overflow-auto">
            <h3 className="text-center font-bold text-gray-800 mb-3 text-base">
              Preview {previewMedia.type.toUpperCase()}
            </h3>

            {previewMedia.type === "image" && (
              <img
                src={URL.createObjectURL(previewMedia.blob)}
                alt="Preview"
                className="w-full mb-4 rounded-xl object-contain max-h-64 border border-gray-200"
              />
            )}

            {previewMedia.type === "audio" && (
              <div className="mb-4">
                <audio controls className="w-full">
                  <source src={URL.createObjectURL(previewMedia.blob)} type={previewMedia.fileType} />
                  Your browser does not support audio playback.
                </audio>
                <div className="mt-3 flex justify-center">
                  <button
                    type="button"
                    onClick={handleTranscribePreview}
                    disabled={isTranscribing}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-lg border border-purple-200 transition-colors"
                  >
                    <Sparkles size={14} className="text-purple-600" />
                    {isTranscribing ? "Transcribing speech..." : "Convert Audio to Text"}
                  </button>
                </div>
              </div>
            )}

            {previewMedia.type === "video" && (
              <video controls className="w-full mb-4 rounded-xl max-h-64" autoPlay muted>
                <source src={URL.createObjectURL(previewMedia.blob)} type={previewMedia.fileType} />
                Your browser does not support video playback.
              </video>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setAttachments((prev) => [
                    ...prev,
                    {
                      fileName: previewMedia.fileName,
                      fileType: previewMedia.fileType,
                      fileSize: previewMedia.fileSize,
                      attachmentType: previewMedia.type.toUpperCase(),
                      fileData: previewMedia.base64,
                    },
                  ]);
                  setPreviewMedia(null);
                }}
                className="flex-1 bg-blue-600 text-white font-medium py-2 rounded-xl hover:bg-blue-700 text-sm shadow-sm"
              >
                Attach
              </button>
              <button
                type="button"
                onClick={() => setPreviewMedia(null)}
                className="flex-1 bg-gray-100 text-gray-700 font-medium py-2 rounded-xl hover:bg-gray-200 text-sm"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Camera Modal */}
      {cameraModalOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-5 w-full max-w-md shadow-2xl relative">
            <button
              type="button"
              onClick={closeCamera}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1"
            >
              <X size={20} />
            </button>
            <h3 className="font-bold text-gray-800 text-base mb-3 text-center">Capture Photo or Video</h3>
            <div className="relative bg-black rounded-xl overflow-hidden aspect-video mb-4">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              {isRecordingVideo && (
                <div className="absolute top-3 left-3 bg-red-600 text-white px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1.5 animate-pulse">
                  <span className="w-2 h-2 bg-white rounded-full"></span>
                  00:{String(recordingTime % 60).padStart(2, "0")}
                </div>
              )}
            </div>
            <div className="flex gap-2 justify-center">
              {!isRecordingVideo ? (
                <>
                  <button
                    type="button"
                    onClick={takePhoto}
                    className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl font-medium text-sm hover:bg-blue-700 flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Camera size={16} /> Take Photo
                  </button>
                  <button
                    type="button"
                    onClick={startVideoRecording}
                    className="flex-1 bg-red-600 text-white py-2.5 rounded-xl font-medium text-sm hover:bg-red-700 flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <VideoIcon size={16} /> Record Video
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={stopVideoRecording}
                  className="w-full bg-red-600 text-white py-2.5 rounded-xl font-medium text-sm hover:bg-red-700 flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <StopCircle size={16} /> Stop Recording
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Poll Creation Modal */}
      {pollForm.open && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-5 w-full max-w-md shadow-2xl relative">
            <button
              type="button"
              onClick={() => setPollForm({ open: false, question: "", options: ["", ""] })}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1"
            >
              <X size={20} />
            </button>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
                <BarChart2 size={18} />
              </div>
              <h3 className="font-bold text-gray-800 text-base">Create a Poll</h3>
            </div>
            <form onSubmit={handlePollSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Poll Question</label>
                <input
                  type="text"
                  placeholder="Ask a question..."
                  value={pollForm.question}
                  onChange={(e) => setPollForm({ ...pollForm, question: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Options</label>
                <div className="space-y-2">
                  {pollForm.options.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-xs font-mono text-gray-400 w-4">{idx + 1}.</span>
                      <input
                        type="text"
                        placeholder={`Option ${idx + 1}`}
                        value={opt}
                        onChange={(e) => handlePollOptionChange(idx, e.target.value)}
                        className="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                      {pollForm.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemovePollOption(idx)}
                          className="text-gray-400 hover:text-red-500 p-1"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {pollForm.options.length < 6 && (
                  <button
                    type="button"
                    onClick={handleAddPollOption}
                    className="mt-2 text-xs font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                  >
                    <Plus size={14} /> Add option
                  </button>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 text-white font-medium py-2 rounded-xl hover:bg-indigo-700 text-sm shadow-sm"
                >
                  Post Poll
                </button>
                <button
                  type="button"
                  onClick={() => setPollForm({ open: false, question: "", options: ["", ""] })}
                  className="flex-1 bg-gray-100 text-gray-700 font-medium py-2 rounded-xl hover:bg-gray-200 text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Event Form Modal */}
      {eventForm.open && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-5 w-full max-w-md shadow-2xl relative">
            <button
              type="button"
              onClick={() => setEventForm({ open: false, title: "", datetime: "", description: "" })}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1"
            >
              <X size={20} />
            </button>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center text-purple-600">
                <Calendar size={18} />
              </div>
              <h3 className="font-bold text-gray-800 text-base">Schedule Event / Meeting</h3>
            </div>
            <form onSubmit={handleEventSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Event Title</label>
                <input
                  type="text"
                  placeholder="e.g. Line Review Meeting"
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Date & Time</label>
                <input
                  type="datetime-local"
                  value={eventForm.datetime}
                  onChange={(e) => setEventForm({ ...eventForm, datetime: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Description (Optional)</label>
                <textarea
                  placeholder="Details, agenda, location..."
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                  rows={2}
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-purple-600 text-white font-medium py-2 rounded-xl hover:bg-purple-700 text-sm shadow-sm"
                >
                  Share Event
                </button>
                <button
                  type="button"
                  onClick={() => setEventForm({ open: false, title: "", datetime: "", description: "" })}
                  className="flex-1 bg-gray-100 text-gray-700 font-medium py-2 rounded-xl hover:bg-gray-200 text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Composer Form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-2xl p-1.5 shadow-sm">
        {/* Camera Button */}
        <button
          type="button"
          onClick={openCamera}
          className="p-2 text-gray-500 hover:text-blue-600 hover:bg-gray-200/60 rounded-xl transition-colors"
          title="Take Photo / Video"
        >
          <Camera size={19} />
        </button>

        {/* Attachment Menu Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowAttachmentMenu(!showAttachmentMenu);
              setShowEmojiPicker(false);
            }}
            className={`p-2 rounded-xl transition-colors ${
              showAttachmentMenu ? "bg-blue-100 text-blue-600" : "text-gray-500 hover:text-blue-600 hover:bg-gray-200/60"
            }`}
            title="Attach Media or Documents"
          >
            <Paperclip size={19} />
          </button>

          {showAttachmentMenu && (
            <div className="absolute bottom-full mb-3 left-0 bg-white border border-gray-200 rounded-2xl shadow-xl p-2 flex flex-col gap-1 z-30 min-w-[170px] animate-fadeIn">
              <button
                type="button"
                onClick={() => triggerFileInput("image/*")}
                className="flex items-center gap-2.5 px-3 py-2 hover:bg-blue-50 text-gray-700 hover:text-blue-700 rounded-xl text-xs font-medium transition-colors"
              >
                <ImageIcon size={16} className="text-blue-500" /> Image
              </button>
              <button
                type="button"
                onClick={() => triggerFileInput("video/*")}
                className="flex items-center gap-2.5 px-3 py-2 hover:bg-purple-50 text-gray-700 hover:text-purple-700 rounded-xl text-xs font-medium transition-colors"
              >
                <VideoIcon size={16} className="text-purple-500" /> Video
              </button>
              <button
                type="button"
                onClick={() => triggerFileInput(".pdf,.doc,.docx,.txt,.xls,.xlsx,.ppt,.pptx")}
                className="flex items-center gap-2.5 px-3 py-2 hover:bg-amber-50 text-gray-700 hover:text-amber-700 rounded-xl text-xs font-medium transition-colors"
              >
                <FileText size={16} className="text-amber-500" /> Document / PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAttachmentMenu(false);
                  setPollForm({ open: true, question: "", options: ["", ""] });
                }}
                className="flex items-center gap-2.5 px-3 py-2 hover:bg-indigo-50 text-gray-700 hover:text-indigo-700 rounded-xl text-xs font-medium transition-colors"
              >
                <BarChart2 size={16} className="text-indigo-500" /> Create Poll
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAttachmentMenu(false);
                  setEventForm({ open: true, title: "", datetime: "", description: "" });
                }}
                className="flex items-center gap-2.5 px-3 py-2 hover:bg-emerald-50 text-gray-700 hover:text-emerald-700 rounded-xl text-xs font-medium transition-colors"
              >
                <Calendar size={16} className="text-emerald-500" /> Schedule Event
              </button>
              <button
                type="button"
                onClick={handleLocation}
                className="flex items-center gap-2.5 px-3 py-2 hover:bg-red-50 text-gray-700 hover:text-red-700 rounded-xl text-xs font-medium transition-colors"
              >
                <MapPin size={16} className="text-red-500" /> Share Location
              </button>
            </div>
          )}
        </div>

        {/* Emoji Picker Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowEmojiPicker(!showEmojiPicker);
              setShowAttachmentMenu(false);
            }}
            className={`p-2 rounded-xl transition-colors ${
              showEmojiPicker ? "bg-amber-100 text-amber-600" : "text-gray-500 hover:text-amber-600 hover:bg-gray-200/60"
            }`}
            title="Insert Emoji"
          >
            <Smile size={19} />
          </button>

          {showEmojiPicker && (
            <div className="absolute bottom-full mb-3 left-0 bg-white border border-gray-200 rounded-2xl shadow-xl p-2.5 z-30 w-64 animate-fadeIn">
              <div className="text-xs font-semibold text-gray-500 mb-2 px-1">Quick Emojis</div>
              <div className="grid grid-cols-8 gap-1.5">
                {QUICK_EMOJIS.map((emoji, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleEmojiClick(emoji)}
                    className="w-7 h-7 flex items-center justify-center hover:bg-gray-100 rounded-lg text-base transition-transform hover:scale-125"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => handleFileUpload(e.target.files)}
          className="hidden"
          multiple
        />

        {/* Text Input */}
        <textarea
          ref={textareaRef}
          value={content}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={isListening ? "Listening... speak now" : "Type a message... (Press Enter to send)"}
          className="flex-1 bg-transparent border-none outline-none resize-none max-h-24 text-sm py-1.5 px-2 text-gray-800 placeholder-gray-400"
          rows={1}
        />

        {/* Live Speech-to-Text Dictation Button */}
        <button
          type="button"
          onClick={toggleSpeechRecognition}
          className={`p-2 rounded-xl transition-colors ${
            isListening
              ? "bg-emerald-500 text-white animate-pulse"
              : "text-gray-500 hover:text-emerald-600 hover:bg-gray-200/60"
          }`}
          title={isListening ? "Stop Voice Dictation" : "Live Speech-to-Text (Dictation)"}
        >
          <Sparkles size={18} />
        </button>

        {/* Voice Note Audio Recording Button */}
        <button
          type="button"
          onClick={startVoiceRecording}
          className={`p-2 rounded-xl transition-colors ${
            isRecordingVoice
              ? "bg-red-500 text-white animate-pulse"
              : "text-gray-500 hover:text-red-600 hover:bg-gray-200/60"
          }`}
          disabled={micError}
          title={isRecordingVoice ? "Stop Audio Recording" : "Record Voice Note"}
        >
          {isRecordingVoice ? <StopCircle size={19} /> : <Mic size={19} />}
        </button>

        {/* Send Button */}
        <button
          type="submit"
          disabled={!content.trim() && attachments.length === 0}
          className={`p-2.5 rounded-xl transition-all shadow-sm ${
            content.trim() || attachments.length > 0
              ? "bg-blue-600 text-white hover:bg-blue-700"
              : "text-gray-300 bg-gray-100 cursor-not-allowed"
          }`}
          title="Send Message"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};

export default ThreadComposer;