// src/components/forum/Api/forumapi.js
import { API_ORIGIN } from '../../../config/apiConfig';
import axios from "axios";

const forumApi = axios.create({
  baseURL: `${API_ORIGIN}/api`,
  headers: { "Content-Type": "application/json" },
});

// ===== SMART API DETECTION =====
const getApiBase = (groupId) => {
  // Convert to string for detection
  const groupIdStr = String(groupId);
  
  // If it's numeric, use MAIN forum
  if (!isNaN(groupIdStr) && groupIdStr !== '') {
    return '/forum';
  }
  
  // If it contains "EVT-" or is string, use 8D forum
  return '/forum/8d';
};

// ===== SMART API FUNCTIONS =====

// Group creation - MAIN FORUM ONLY (masters create numeric groups)
export const createForumGroup = (groupData) => forumApi.post('/forum/groups', groupData);

// Get threads/posts - SMART DETECTION
export const fetchGroupThreads = (groupId) => {
  const base = getApiBase(groupId);
  // Main forum uses /posts, 8D forum uses /threads
  const endpoint = base === '/forum' ? 'posts' : 'threads';
  return forumApi.get(`${base}/groups/${encodeURIComponent(groupId)}/${endpoint}`).then(r => r.data);
};

// Create post/thread - SMART DETECTION  
export const createForumPost = (groupId, postData) => {
  const base = getApiBase(groupId);
  const endpoint = base === '/forum' ? 'posts' : 'threads';
  return forumApi.post(`${base}/groups/${groupId}/${endpoint}`, postData).then(r => r.data);
};

// Upload attachment - SMART DETECTION
export const uploadForumAttachment = (groupId, file) => {
  const base = getApiBase(groupId);
  const endpoint = base === '/forum' ? 'posts/upload' : 'threads/upload';
  
  const formData = new FormData();
  formData.append('file', file);
  
  return forumApi.post(`${base}/groups/${groupId}/${endpoint}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data);
};

// ===== EXISTING MAIN FORUM APIS (UNCHANGED) =====
export const sendCallNotification = async (groupId, action, caller, callerName, targetUser = null) => {
  const response = await fetch(`${API_ORIGIN}/api/forum/call-notification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ groupId, action, caller, callerName, targetUser, timestamp: new Date().toISOString() }),
  });
  if (!response.ok) throw new Error('Failed to send call notification');
  return await response.json();
};

export const checkActiveCalls = async (groupId) => {
  const response = await fetch(`${API_ORIGIN}/api/forum/active-calls?groupId=${groupId}`);
  if (!response.ok) throw new Error('Failed to check active calls');
  return await response.json();
};

export const deleteForumGroup = (groupId, requestedBy) =>
  forumApi.delete(`/forum/groups/${groupId}`, { params: { requestedBy } }).then(r => r.data);

export const updateForumGroup = (groupId, updates) =>
  forumApi.put(`/forum/groups/${groupId}`, updates).then(r => r.data);

export const fetchAllGroups = () => forumApi.get('/forum/groups/all').then(r => r.data);

export const fetchUserGroups = (email) => forumApi.get('/forum/groups', { params: { email } }).then(r => r.data);

export const downloadForumAttachment = (attachmentId, responseType = 'blob') =>
  forumApi.get(`/forum/attachments/${attachmentId}`, { responseType }).then(r => r.data);

export const fetchLineGroups = () => forumApi.get('/forum/groups/lines').then(r => r.data);

export const fetchLineGroupByCode = (lineCode) =>
  forumApi.get(`/forum/groups/line/${encodeURIComponent(lineCode)}`).then(r => r.data);

// Add these functions to your forumapi.js

// Member Management APIs
export const addGroupMembers = (groupId, newMembers) => {
  return forumApi.post(`/forum/8d/groups/${groupId}/members`, {
    newMembers: newMembers
  }).then(r => r.data);
};

export const removeGroupMembers = (groupId, membersToRemove) => {
  return forumApi.delete(`/forum/8d/groups/${groupId}/members`, {
    data: { membersToRemove: membersToRemove }
  }).then(r => r.data);
};

export const getGroupMembers = (groupId) => {
  return forumApi.get(`/forum/8d/groups/${groupId}/members`).then(r => r.data);
};

export const getGroupMembersWithDetails = (groupId, currentUser) => {
  return forumApi.get(`/forum/8d/groups/${groupId}/members/details`, {
    params: { currentUser }
  }).then(r => r.data);
};

export const checkGroupMembership = (groupId, userEmail) => {
  return forumApi.get(`/forum/8d/groups/${groupId}/members/check`, {
    params: { userEmail }
  }).then(r => r.data);
};

// Delete Post API
export const deleteForumPost = (postId, requester) => {
  return forumApi.delete(`/forum/posts/${postId}`, {
    params: { requester }
  }).then(r => r.data);
};

// Transcribe audio using backend Whisper/OpenAI/Groq service
export const transcribeAudio = async (audioBlob) => {
  const formData = new FormData();
  formData.append('file', audioBlob, `voice-${Date.now()}.wav`);
  const res = await forumApi.post('/forum/transcribe', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

// Quoted Reply Helpers (Interoperable with RenPPC-Mobile)
export function encodeReplyContent(replyToPost, text) {
  if (!replyToPost) return text;
  const author = replyToPost.createdByName || replyToPost.createdBy || "Unknown";
  let summary = replyToPost.content || "";
  if (typeof summary === "string" && summary.startsWith("REPLY::")) {
    const dec = decodeReplyMessage(summary);
    if (dec) summary = dec.text;
  }
  if (!summary || !summary.trim()) {
    const firstAtt = replyToPost.attachments?.[0];
    summary = firstAtt ? (firstAtt.fileName || firstAtt.attachmentType || "Attachment") : "Message";
  }
  const payload = {
    author: String(author),
    text: String(summary).trim().replace(/\s+/g, " ").slice(0, 120),
    type: String(replyToPost.messageType || "TEXT").toUpperCase(),
    postKey: String(replyToPost.id || replyToPost.postId || ""),
  };
  return `REPLY::${JSON.stringify(payload)}\n${text}`;
}

export function decodeReplyMessage(text) {
  if (!text || typeof text !== "string" || !text.startsWith("REPLY::")) return null;
  const firstBreak = text.indexOf("\n");
  const payloadText = firstBreak >= 0 ? text.slice(7, firstBreak) : text.slice(7);
  try {
    const parsed = JSON.parse(payloadText);
    if (!parsed.author || !parsed.text) return null;
    return {
      reply: {
        author: String(parsed.author),
        text: String(parsed.text),
        type: parsed.type ? String(parsed.type) : "TEXT",
        postKey: parsed.postKey ? String(parsed.postKey) : "",
      },
      text: firstBreak >= 0 ? text.slice(firstBreak + 1) : "",
    };
  } catch {
    return null;
  }
}