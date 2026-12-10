// src/components/forum/ThreadCard.jsx
import { API_ORIGIN } from '../../config/apiConfig';
import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  User,
  MapPin,
  Calendar,
  Download,
  FileText,
  Check,
  CheckCheck,
  RefreshCw,
  Mic,
  AlertCircle,
  Eye,
  ExternalLink,
  Reply,
  Smile,
  MoreVertical,
  Trash2,
  Copy,
  Info,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Play,
  Pause,
  BarChart2,
  X,
  Ban,
} from "lucide-react";
import { downloadForumAttachment, decodeReplyMessage } from "./Api/forumapi";

const API_BASE_URL = API_ORIGIN;

const formatTime = (dateString) => {
  let date;
  try {
    date = new Date(dateString);
    if (isNaN(date.getTime())) throw new Error("Invalid date");
  } catch (e) {
    date = new Date();
  }
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const formatFileSize = (bytes) => {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
};

const base64ToBlobUrl = (base64, mimeType) => {
  if (!base64) return "";
  try {
    const byteString = atob(base64);
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([ab], { type: mimeType });
    return URL.createObjectURL(blob);
  } catch (e) {
    return "";
  }
};

// Document Preview Component
const DocumentPreview = ({ attachment, onDownload }) => {
  const isPdf = attachment.fileType?.includes("pdf") || attachment.fileName?.endsWith(".pdf");

  const getFileIcon = (fileName) => {
    const ext = fileName?.split(".").pop()?.toLowerCase();
    const icons = {
      pdf: "📕",
      doc: "📘",
      docx: "📘",
      txt: "📄",
      xls: "📊",
      xlsx: "📊",
      ppt: "📑",
      pptx: "📑",
    };
    return icons[ext] || "📎";
  };

  const handlePreview = () => {
    if (attachment.fileData) {
      const mimeType = attachment.fileType || "application/octet-stream";
      const blobUrl = base64ToBlobUrl(attachment.fileData, mimeType);
      if (blobUrl) window.open(blobUrl, "_blank");
    } else if (attachment.id) {
      window.open(`${API_BASE_URL}/api/forum/attachments/${attachment.id}`, "_blank");
    }
  };

  return (
    <div className="mt-2 p-2.5 bg-gray-50/90 rounded-xl border border-gray-200 hover:bg-gray-100 transition-colors">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="text-xl flex-shrink-0">{getFileIcon(attachment.fileName)}</span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-gray-800 truncate">{attachment.fileName || "Document"}</p>
            <p className="text-[10px] text-gray-500">{formatFileSize(attachment.fileSize)}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          {isPdf && (
            <button
              type="button"
              onClick={handlePreview}
              className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-white rounded-lg transition-colors"
              title="Preview PDF"
            >
              <Eye size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={onDownload}
            className="p-1.5 text-gray-500 hover:text-green-600 hover:bg-white rounded-lg transition-colors"
            title="Download"
          >
            <Download size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

// Voice Note Player Component
const VoiceNotePlayer = ({ srcUrl }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const audioRef = useRef(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onLoadedMetadata = () => setDuration(audio.duration || 0);
    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", onEnded);
    };
  }, []);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const handleSeek = (e) => {
    if (!audioRef.current || !duration) return;
    const seekTime = parseFloat(e.target.value);
    audioRef.current.currentTime = seekTime;
    setCurrentTime(seekTime);
  };

  const toggleRate = () => {
    if (!audioRef.current) return;
    const rates = [1, 1.5, 2];
    const nextRate = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
    audioRef.current.playbackRate = nextRate;
    setPlaybackRate(nextRate);
  };

  const formatAudioTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="flex items-center gap-2.5 p-2 bg-emerald-50/80 rounded-xl border border-emerald-200 mt-2 min-w-[220px] max-w-xs">
      <audio ref={audioRef} src={srcUrl} preload="metadata" />
      <button
        type="button"
        onClick={togglePlay}
        className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center hover:bg-emerald-700 shadow-sm flex-shrink-0 transition-transform active:scale-95"
      >
        {isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
      </button>

      <div className="flex-1 flex flex-col gap-1">
        <input
          type="range"
          min="0"
          max={duration || 1}
          step="0.1"
          value={currentTime}
          onChange={handleSeek}
          className="w-full h-1 bg-emerald-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
        />
        <div className="flex justify-between text-[10px] text-emerald-800 font-mono">
          <span>{formatAudioTime(currentTime)}</span>
          <span>{duration ? formatAudioTime(duration) : "--:--"}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={toggleRate}
        className="text-[10px] font-bold text-emerald-700 bg-emerald-200/60 px-1.5 py-0.5 rounded hover:bg-emerald-200"
        title="Playback Speed"
      >
        {playbackRate}x
      </button>
    </div>
  );
};

// Interactive Poll Card Component
const PollCard = ({ thread, currentUser, pollData }) => {
  const pollKey = `poll_vote_${thread.id || thread.postId || 0}`;
  const [userVote, setUserVote] = useState(() => {
    try {
      return localStorage.getItem(pollKey);
    } catch {
      return null;
    }
  });

  const [votesState, setVotesState] = useState(() => {
    try {
      const stored = localStorage.getItem(`poll_counts_${thread.id || 0}`);
      return stored ? JSON.parse(stored) : (pollData?.votes || {});
    } catch {
      return pollData?.votes || {};
    }
  });

  const question = pollData?.question || "Poll";
  const options = pollData?.options || [];

  const totalVotes = useMemo(() => {
    return Object.values(votesState).reduce((acc, voters) => {
      return acc + (Array.isArray(voters) ? voters.length : (typeof voters === "number" ? voters : 0));
    }, 0);
  }, [votesState]);

  const handleVote = (optionIdx) => {
    const userIdentifier = currentUser?.email || currentUser?.username || "user";
    const currentOptionVotes = votesState[optionIdx] || [];
    const isAlreadyVoted = Array.isArray(currentOptionVotes) && currentOptionVotes.includes(userIdentifier);

    const updatedVotes = { ...votesState };
    // Remove previous vote from all options
    Object.keys(updatedVotes).forEach((key) => {
      if (Array.isArray(updatedVotes[key])) {
        updatedVotes[key] = updatedVotes[key].filter((id) => id !== userIdentifier);
      }
    });

    if (!isAlreadyVoted) {
      if (!Array.isArray(updatedVotes[optionIdx])) {
        updatedVotes[optionIdx] = [];
      }
      updatedVotes[optionIdx].push(userIdentifier);
      setUserVote(String(optionIdx));
      try { localStorage.setItem(pollKey, String(optionIdx)); } catch (_) {}
    } else {
      setUserVote(null);
      try { localStorage.removeItem(pollKey); } catch (_) {}
    }

    setVotesState(updatedVotes);
    try {
      localStorage.setItem(`poll_counts_${thread.id || 0}`, JSON.stringify(updatedVotes));
    } catch (_) {}
  };

  return (
    <div className="bg-indigo-50/90 border border-indigo-200 rounded-2xl p-3 mt-2 min-w-[240px] max-w-sm shadow-sm">
      <div className="flex items-center gap-1.5 text-indigo-700 font-bold text-xs mb-1.5">
        <BarChart2 size={14} />
        <span>POLL</span>
      </div>
      <p className="font-semibold text-gray-800 text-sm mb-3">{question}</p>

      <div className="space-y-2">
        {options.map((option, idx) => {
          const voters = votesState[idx] || [];
          const count = Array.isArray(voters) ? voters.length : (typeof voters === "number" ? voters : 0);
          const percent = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
          const isSelected = userVote === String(idx);

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleVote(idx)}
              className={`w-full text-left relative overflow-hidden rounded-xl border p-2 text-xs transition-all ${
                isSelected
                  ? "border-indigo-500 bg-indigo-100/70 font-semibold"
                  : "border-gray-200 bg-white hover:border-indigo-300"
              }`}
            >
              <div
                className="absolute inset-y-0 left-0 bg-indigo-200/40 transition-all duration-300 pointer-events-none"
                style={{ width: `${percent}%` }}
              />
              <div className="relative flex justify-between items-center z-10 gap-2">
                <span className="truncate flex-1 text-gray-800">{option}</span>
                <span className="font-mono text-[11px] text-gray-600 flex-shrink-0">
                  {percent}% ({count})
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-2.5 text-[11px] text-gray-500 flex justify-between">
        <span>{totalVotes} {totalVotes === 1 ? "vote" : "votes"}</span>
        <span className="text-indigo-600">Click to {userVote !== null ? "change vote" : "vote"}</span>
      </div>
    </div>
  );
};

export default function ThreadCard({
  thread,
  currentUsername,
  currentUser,
  onRetry,
  onReply,
  onDeleteForMe,
  onDeleteForEveryone,
  isDeleted: isDeletedProp = false,
}) {
  const [imageModal, setImageModal] = useState({ open: false, url: "", zoom: 1 });
  const [avatarError, setAvatarError] = useState(false);
  const [showReactionsBar, setShowReactionsBar] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [copied, setCopied] = useState(false);

  // Reactions state
  const reactionKey = `post_reactions_${thread.id || thread.postId || 0}`;
  const [reactions, setReactions] = useState(() => {
    try {
      const stored = localStorage.getItem(reactionKey);
      return stored ? JSON.parse(stored) : (thread.reactions || {});
    } catch {
      return thread.reactions || {};
    }
  });

  const userIdentifier = currentUser?.email || currentUsername || "";
  const isOwnMessage =
    thread.createdBy === userIdentifier ||
    thread.createdBy === currentUser?.username ||
    (thread.createdById && currentUser?.id && thread.createdById === currentUser.id);

  const canDeleteForEveryone =
    isOwnMessage ||
    currentUser?.role === "ADMIN" ||
    currentUser?.role === "MASTER" ||
    currentUser?.role === "SUPERADMIN";

  // Process attachments
  const processedAttachments = useMemo(() => {
    if (!thread.attachments) return [];
    return thread.attachments.map((att) => {
      let srcUrl = "";
      if (att.srcUrl) srcUrl = att.srcUrl;
      else if (att.fileData) {
        srcUrl = `data:${att.fileType || "application/octet-stream"};base64,${att.fileData}`;
      } else if (att.id) {
        srcUrl = `${API_BASE_URL}/api/forum/attachments/${att.id}`;
      }
      return { ...att, srcUrl };
    });
  }, [thread.attachments]);

  // Decode reply metadata if message content starts with REPLY::
  const decodedReply = useMemo(() => {
    return decodeReplyMessage(thread.content);
  }, [thread.content]);

  const displayContent = decodedReply ? decodedReply.text : thread.content;
  const replyInfo = decodedReply ? decodedReply.reply : thread.replyTo;

  const isDeleted =
    isDeletedProp ||
    thread.isDeleted === true ||
    thread.content === "This message was deleted" ||
    thread.content === "This message is deleted";

  const pollAttachment = useMemo(() => {
    if (thread.messageType === "POLL" && thread.pollData) return thread.pollData;
    const att = processedAttachments.find((a) => a.attachmentType === "POLL");
    if (!att) return null;
    if (att.pollData) return att.pollData;
    if (att.fileData) {
      try {
        return JSON.parse(atob(att.fileData));
      } catch {
        return null;
      }
    }
    return null;
  }, [thread, processedAttachments]);

  const handleDownloadAttachment = async (att) => {
    if (att.fileData) {
      const blobUrl = base64ToBlobUrl(att.fileData, att.fileType || "application/octet-stream");
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = att.fileName || "attachment";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } else if (att.id) {
      try {
        const blob = await downloadForumAttachment(att.id, "blob");
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = att.fileName || `attachment_${att.id}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      } catch (err) {
        console.error("Download failed:", err);
      }
    }
  };

  const handleCopyText = () => {
    const textToCopy = thread.content || "";
    if (!textToCopy) return;
    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      setShowMoreMenu(false);
    });
  };

  const handleReactionClick = (emoji) => {
    const updated = { ...reactions };
    const currentList = updated[emoji] || [];
    if (currentList.includes(userIdentifier)) {
      updated[emoji] = currentList.filter((id) => id !== userIdentifier);
      if (updated[emoji].length === 0) delete updated[emoji];
    } else {
      updated[emoji] = [...currentList, userIdentifier];
    }

    setReactions(updated);
    try {
      localStorage.setItem(reactionKey, JSON.stringify(updated));
    } catch (_) {}
    setShowReactionsBar(false);
  };

  const renderAttachment = (attachment, index) => {
    const { attachmentType, fileName, srcUrl, fileData } = attachment;

    switch (attachmentType) {
      case "IMAGE":
        return (
          <div key={index} className="mt-2 group relative">
            <img
              src={srcUrl}
              alt={fileName || "Attachment"}
              className="max-w-[280px] max-h-72 rounded-xl cursor-pointer border border-gray-200/60 object-cover shadow-sm hover:opacity-95 transition-all"
              onClick={() => setImageModal({ open: true, url: srcUrl, zoom: 1 })}
            />
          </div>
        );

      case "VIDEO":
        return (
          <div key={index} className="mt-2">
            <video controls className="max-w-[280px] max-h-64 rounded-xl border border-gray-200" src={srcUrl} />
          </div>
        );

      case "AUDIO":
        return <VoiceNotePlayer key={index} srcUrl={srcUrl} />;

      case "POLL":
        return null; // Rendered by main card

      case "LOCATION": {
        let locData = null;
        if (fileData) {
          try { locData = JSON.parse(atob(fileData)); } catch (_) {}
        }
        const mapUrl = locData?.url || attachment.locationUrl || "#";
        return (
          <div key={index} className="mt-2 p-3 bg-red-50/80 rounded-xl border border-red-200 max-w-xs">
            <div className="flex items-center gap-2 text-red-700 font-semibold text-xs">
              <MapPin size={16} /> Shared Location
            </div>
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium underline"
            >
              Open in Google Maps <ExternalLink size={12} />
            </a>
          </div>
        );
      }

      case "EVENT": {
        let eventData = null;
        if (fileData) {
          try { eventData = JSON.parse(atob(fileData)); } catch (_) {}
        }
        const title = eventData?.title || "Event";
        const datetime = eventData?.datetime ? new Date(eventData.datetime).toLocaleString() : "TBD";
        const desc = eventData?.description || "";
        const googleCalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&details=${encodeURIComponent(desc)}`;

        return (
          <div key={index} className="mt-2 p-3 bg-purple-50/90 rounded-xl border border-purple-200 max-w-xs shadow-sm">
            <div className="flex items-center gap-2 text-purple-700 font-bold text-xs mb-1">
              <Calendar size={15} /> MEETING / EVENT
            </div>
            <h4 className="font-semibold text-gray-800 text-sm">{title}</h4>
            <p className="text-xs text-gray-600 mt-1 font-mono">{datetime}</p>
            {desc && <p className="text-xs text-gray-500 mt-1">{desc}</p>}
            <a
              href={googleCalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs text-purple-600 hover:text-purple-800 font-semibold"
            >
              + Add to Google Calendar <ExternalLink size={12} />
            </a>
          </div>
        );
      }

      default:
        return (
          <DocumentPreview
            key={index}
            attachment={attachment}
            onDownload={() => handleDownloadAttachment(attachment)}
          />
        );
    }
  };

  const avatarSrc = isOwnMessage ? currentUser?.profileImage : thread.createdByProfileImage;
  const avatarAlt = isOwnMessage ? "You" : (thread.createdByName || thread.createdBy || "User");

  return (
    <>
      {/* Lightbox Media Modal with Zoom */}
      {imageModal.open && (
        <div
          className="fixed inset-0 bg-black/90 flex flex-col items-center justify-center z-50 p-4"
          onClick={() => setImageModal({ open: false, url: "", zoom: 1 })}
        >
          {/* Controls Bar */}
          <div
            className="flex items-center gap-3 bg-black/60 backdrop-blur-md px-4 py-2 rounded-full mb-4 text-white z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setImageModal((prev) => ({ ...prev, zoom: Math.min(prev.zoom + 0.25, 4) }))}
              className="p-1.5 hover:bg-white/20 rounded-full transition-colors"
              title="Zoom In"
            >
              <ZoomIn size={18} />
            </button>
            <span className="text-xs font-mono">{Math.round(imageModal.zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setImageModal((prev) => ({ ...prev, zoom: Math.max(prev.zoom - 0.25, 0.5) }))}
              className="p-1.5 hover:bg-white/20 rounded-full transition-colors"
              title="Zoom Out"
            >
              <ZoomOut size={18} />
            </button>
            <button
              type="button"
              onClick={() => setImageModal((prev) => ({ ...prev, zoom: 1 }))}
              className="p-1.5 hover:bg-white/20 rounded-full transition-colors"
              title="Reset Zoom"
            >
              <RotateCcw size={16} />
            </button>
            <a
              href={imageModal.url}
              download
              target="_blank"
              rel="noreferrer"
              className="p-1.5 hover:bg-white/20 rounded-full transition-colors text-white"
              title="Download"
            >
              <Download size={18} />
            </a>
            <button
              type="button"
              onClick={() => setImageModal({ open: false, url: "", zoom: 1 })}
              className="p-1.5 hover:bg-red-500 rounded-full transition-colors text-white ml-2"
              title="Close (Esc)"
            >
              <X size={18} />
            </button>
          </div>

          <div
            className="relative max-w-5xl max-h-[80vh] overflow-auto flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={imageModal.url}
              alt="Fullscreen Media"
              className="max-h-full max-w-full object-contain rounded-lg transition-transform duration-200"
              style={{ transform: `scale(${imageModal.zoom})` }}
            />
          </div>
        </div>
      )}

      {/* Message Info Modal */}
      {showInfoModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowInfoModal(false)}
        >
          <div
            className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowInfoModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1"
            >
              <X size={18} />
            </button>
            <div className="flex items-center gap-2 mb-3">
              <Info size={18} className="text-blue-600" />
              <h3 className="font-bold text-gray-900 text-sm">Message Details</h3>
            </div>
            <div className="space-y-2 text-xs text-gray-600">
              <div className="flex justify-between py-1 border-b">
                <span className="text-gray-400">Sender</span>
                <span className="font-medium text-gray-800">{thread.createdByName || thread.createdBy}</span>
              </div>
              <div className="flex justify-between py-1 border-b">
                <span className="text-gray-400">Timestamp</span>
                <span className="font-medium text-gray-800">
                  {thread.createdAt ? new Date(thread.createdAt).toLocaleString() : "Just now"}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b">
                <span className="text-gray-400">Message ID</span>
                <span className="font-mono text-gray-500">#{thread.id || thread.postId || "local"}</span>
              </div>
              <div className="flex justify-between py-1 border-b">
                <span className="text-gray-400">Type</span>
                <span className="font-medium text-gray-800">{thread.messageType || "TEXT"}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-gray-400">Status</span>
                <span className="text-emerald-600 font-semibold">Delivered</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Message Bubble Row */}
      <div
        className={`flex ${isOwnMessage ? "justify-end" : "justify-start"} mb-3 px-3 group relative`}
        onMouseLeave={() => {
          setShowReactionsBar(false);
          setShowMoreMenu(false);
        }}
      >
        <div className={`max-w-[78%] sm:max-w-[70%] flex ${isOwnMessage ? "flex-row-reverse" : "flex-row"} gap-2 items-end`}>
          {/* Avatar */}
          <div className="flex-shrink-0 mb-1">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center overflow-hidden shadow-sm text-white font-bold text-xs">
              {avatarSrc && !avatarError ? (
                <img
                  src={avatarSrc}
                  alt={avatarAlt}
                  className="w-full h-full object-cover"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <span>{(avatarAlt || "U").charAt(0).toUpperCase()}</span>
              )}
            </div>
          </div>

          {/* Bubble Container */}
          <div className="relative flex flex-col">
            {/* Quick Actions Hover Bar */}
            {!isDeleted && (
              <div
                className={`absolute -top-7 ${
                  isOwnMessage ? "right-0" : "left-0"
                } hidden group-hover:flex items-center gap-1 bg-white/95 backdrop-blur-md border border-gray-200/80 rounded-full px-2 py-0.5 shadow-md z-20 transition-all`}
              >
              <button
                type="button"
                onClick={() => onReply && onReply(thread)}
                className="p-1 text-gray-500 hover:text-blue-600 hover:bg-gray-100 rounded-full transition-colors"
                title="Reply"
              >
                <Reply size={13} />
              </button>
              <button
                type="button"
                onClick={() => setShowReactionsBar(!showReactionsBar)}
                className="p-1 text-gray-500 hover:text-amber-500 hover:bg-gray-100 rounded-full transition-colors"
                title="React"
              >
                <Smile size={13} />
              </button>
              <button
                type="button"
                onClick={handleCopyText}
                className="p-1 text-gray-500 hover:text-green-600 hover:bg-gray-100 rounded-full transition-colors"
                title={copied ? "Copied!" : "Copy Text"}
              >
                <Copy size={13} />
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowMoreMenu(!showMoreMenu)}
                  className="p-1 text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-full transition-colors"
                  title="More Options"
                >
                  <MoreVertical size={13} />
                </button>

                {showMoreMenu && (
                  <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl py-1 z-30 min-w-[140px] text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onReply && onReply(thread);
                        setShowMoreMenu(false);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-gray-50 flex items-center gap-2 text-gray-700 font-medium"
                    >
                      <Reply size={13} /> Reply
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowInfoModal(true);
                        setShowMoreMenu(false);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                    >
                      <Info size={13} /> Info
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteForMe && onDeleteForMe(thread.id || thread.postId);
                        setShowMoreMenu(false);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                    >
                      <Trash2 size={13} /> Delete for me
                    </button>
                    {canDeleteForEveryone && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteForEveryone && onDeleteForEveryone(thread.id || thread.postId);
                          setShowMoreMenu(false);
                        }}
                        className="w-full text-left px-3 py-1.5 hover:bg-red-50 flex items-center gap-2 text-red-600 font-medium"
                      >
                        <Trash2 size={13} /> Delete for everyone
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
            )}

            {/* Floating Reaction Picker Bar */}
            {!isDeleted && showReactionsBar && (
              <div
                className={`absolute -top-11 ${
                  isOwnMessage ? "right-0" : "left-0"
                } flex items-center gap-1 bg-white border border-gray-200 rounded-full px-2 py-1 shadow-xl z-30 animate-fadeIn`}
              >
                {["👍", "❤️", "😂", "😮", "😢", "🔥"].map((emoji, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleReactionClick(emoji)}
                    className="w-6 h-6 flex items-center justify-center text-sm hover:scale-125 transition-transform"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            {/* Bubble Content */}
            <div
              className={`rounded-2xl px-3.5 py-2 break-words shadow-sm ${
                isDeleted
                  ? "bg-gray-100/90 border border-gray-200/80 text-gray-500 rounded-br-xs"
                  : isOwnMessage
                  ? "bg-[#DCF8C6] border border-[#C6EBAC] text-gray-900 rounded-br-xs"
                  : "bg-white border border-gray-200 text-gray-900 rounded-bl-xs"
              }`}
            >
              {/* Sender Name */}
              {!isOwnMessage && !isDeleted && (
                <div className="text-[11px] text-blue-700 font-bold mb-1">
                  {thread.createdByName || thread.createdBy}
                </div>
              )}

              {isDeleted ? (
                <div className="flex items-center gap-1.5 py-1 text-gray-500 italic text-[13px] select-none">
                  <Ban size={14} className="text-gray-400 shrink-0" />
                  <span>This message was deleted</span>
                </div>
              ) : (
                <>
                  {/* Quoted Message / Reply Preview */}
                  {replyInfo && (
                    <div className="mb-2 p-2 bg-black/5 border-l-4 border-blue-500 rounded-r-lg text-xs">
                      <span className="font-semibold text-blue-700 flex items-center gap-1 text-[11px]">
                        <Reply size={11} /> {replyInfo.author || replyInfo.createdBy}
                      </span>
                      <span className="text-gray-600 line-clamp-2 text-[11px] mt-0.5">
                        {replyInfo.text || replyInfo.content}
                      </span>
                    </div>
                  )}

                  {/* Attachments */}
                  {processedAttachments.map(renderAttachment)}

                  {/* Poll Rendering */}
                  {pollAttachment && (
                    <PollCard thread={thread} currentUser={currentUser} pollData={pollAttachment} />
                  )}

                  {/* Text content */}
                  {displayContent && !pollAttachment && (
                    <div
                      className="whitespace-pre-wrap break-words text-sm leading-relaxed"
                      style={{ wordBreak: "break-word" }}
                    >
                      {displayContent}
                    </div>
                  )}
                </>
              )}

              {/* Timestamp & Delivery Status */}
              <div
                className={`flex items-center gap-1 mt-1 text-[10px] ${
                  isDeleted
                    ? "justify-end text-gray-400 italic"
                    : isOwnMessage
                    ? "justify-end text-emerald-700 font-medium"
                    : "justify-start text-gray-400"
                }`}
              >
                <span>{formatTime(thread.createdAt)}</span>
                {isOwnMessage && !isDeleted && (
                  <span>
                    {thread.failed ? (
                      <button
                        type="button"
                        onClick={() => onRetry && onRetry(thread)}
                        className="text-red-500 hover:text-red-700"
                        title="Retry sending"
                      >
                        <RefreshCw size={11} />
                      </button>
                    ) : (
                      <CheckCheck size={13} className="text-blue-500" />
                    )}
                  </span>
                )}
              </div>
            </div>

            {/* Reactions Pills Below Bubble */}
            {!isDeleted && Object.keys(reactions).length > 0 && (
              <div className={`flex flex-wrap gap-1 mt-1 ${isOwnMessage ? "justify-end" : "justify-start"}`}>
                {Object.entries(reactions).map(([emoji, voters]) => {
                  const count = Array.isArray(voters) ? voters.length : (typeof voters === "number" ? voters : 1);
                  const isUserReacted = Array.isArray(voters) && voters.includes(userIdentifier);

                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => handleReactionClick(emoji)}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[11px] border shadow-xs transition-all ${
                        isUserReacted
                          ? "bg-blue-50 border-blue-300 text-blue-700 font-bold"
                          : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                      }`}
                      title={Array.isArray(voters) ? voters.join(", ") : ""}
                    >
                      <span>{emoji}</span>
                      <span>{count}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}