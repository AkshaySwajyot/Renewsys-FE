// faceRecognitionService.js - Client-Side Free AI Face Recognition Service using @vladmandic/face-api
import { API_ORIGIN } from '../../config/apiConfig';
import * as faceapi from '@vladmandic/face-api';
import { apiClient } from './api';

let modelsLoadedPromise = null;

/**
 * Loads the face detection, landmark, and recognition models from /models
 * Caches the promise so it only loads once across the session.
 */
export async function loadFaceModels() {
  if (modelsLoadedPromise) {
    return modelsLoadedPromise;
  }

  modelsLoadedPromise = (async () => {
    const MODEL_URL = '/models';
    try {
      console.log('⏳ Loading Face-API models from', MODEL_URL);

      // Initialize WebGL GPU acceleration if available
      if (faceapi.tf && faceapi.tf.setBackend) {
        try {
          await faceapi.tf.setBackend('webgl');
          await faceapi.tf.ready();
          console.log('⚡ Face-API TF backend initialized:', faceapi.tf.getBackend());
        } catch (tfErr) {
          console.warn('WebGL backend not available, using default backend:', tfErr);
        }
      }

      await Promise.all([
        // Fast, accurate Tiny Face Detector (~190 KB)
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        // Standard 68 facial landmarks model (~356 KB) — essential for accurate 128-D face descriptors
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        // 128-dimensional face recognition descriptor model (~6 MB)
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      ]);
      console.log('✅ Face-API models loaded successfully!');
      return true;
    } catch (err) {
      console.error('❌ Failed to load Face-API models:', err);
      modelsLoadedPromise = null;
      throw new Error('Could not load face recognition models. Please check network connection.');
    }
  })();

  return modelsLoadedPromise;
}

/**
 * Detects a face from a video element, extracts landmarks and 128-D descriptor
 */
export async function extractFaceDescriptorFromVideo(videoEl) {
  if (!videoEl || videoEl.paused || videoEl.ended || videoEl.readyState < 2 || !videoEl.videoWidth) {
    return null;
  }

  await loadFaceModels();

  // Use TinyFaceDetector with 320 input size and 0.30 scoreThreshold for fast 30-50ms inference
  const options = new faceapi.TinyFaceDetectorOptions({
    inputSize: 320,
    scoreThreshold: 0.30,
  });

  const detection = await faceapi
    .detectSingleFace(videoEl, options)
    .withFaceLandmarks(false)
    .withFaceDescriptor();

  if (!detection || !detection.descriptor) {
    return null;
  }

  return {
    detection: detection.detection,
    descriptor: Array.from(detection.descriptor), // 128 numbers
    score: detection.detection.score,
  };
}

/**
 * Computes Euclidean Distance between two 128-D descriptors.
 * Lower distance = closer match.
 * Typically:
 * < 0.40: High confidence same person
 * 0.40 - 0.48: Standard match
 * > 0.48: Different person (impostor/friend)
 */
export function computeFaceDistance(descA, descB) {
  if (!descA || !descB) return 1.0;
  const a = Array.isArray(descA) ? descA : JSON.parse(descA);
  const b = Array.isArray(descB) ? descB : JSON.parse(descB);
  return faceapi.euclideanDistance(a, b);
}

/**
 * Fetch face profile for an operator by username or role
 */
export async function fetchFaceProfile({ username, role }) {
  const params = new URLSearchParams();
  if (username) params.append('username', username);
  if (role) params.append('role', role);

  const res = await apiClient.get(`${API_ORIGIN}/api/users/face-profile?${params.toString()}`);
  return res.data;
}

/**
 * Fetch all enrolled active operator face profiles for 1:N automatic identification
 */
export async function fetchAllEnrolledFaceProfiles() {
  const res = await apiClient.get(`${API_ORIGIN}/api/users/enrolled-face-profiles`);
  return res.data || [];
}

/**
 * Register/enroll an operator's face descriptor
 */
export async function enrollFaceDescriptor(userId, descriptorArray) {
  const descriptorJson = JSON.stringify(descriptorArray);
  const res = await apiClient.put(`${API_ORIGIN}/api/users/${userId}/face-login`, {
    enabled: true,
    faceDescriptor: descriptorJson,
  });

  // Also cache locally for fast client-side offline check
  try {
    const cached = JSON.parse(localStorage.getItem('renppc_enrolled_face_descriptors') || '{}');
    cached[userId] = descriptorArray;
    localStorage.setItem('renppc_enrolled_face_descriptors', JSON.stringify(cached));
  } catch (_) {}

  return res.data;
}

/**
 * Perform login using Face Recognition
 */
export async function loginWithFace({ username, role, faceDescriptor, forceLogout, clientSessionId, deviceInfo }) {
  const payload = {
    username,
    role,
    faceDescriptor: Array.isArray(faceDescriptor) ? JSON.stringify(faceDescriptor) : faceDescriptor,
    forceLogout: !!forceLogout,
    clientSessionId,
    deviceInfo,
  };

  const res = await apiClient.post(`${API_ORIGIN}/api/users/face-login`, payload);
  return res.data;
}

/**
 * Fetch face login status for a specific user ID
 */
export async function getFaceLoginStatus(userId) {
  const res = await apiClient.get(`${API_ORIGIN}/api/users/${userId}/face-login-status`);
  return res.data;
}

/**
 * Disables face login and removes the stored face descriptor from the database
 */
export async function removeFaceDescriptor(userId) {
  const res = await apiClient.put(`${API_ORIGIN}/api/users/${userId}/face-login`, {
    enabled: false,
    faceDescriptor: null,
  });

  try {
    const cached = JSON.parse(localStorage.getItem('renppc_enrolled_face_descriptors') || '{}');
    delete cached[userId];
    localStorage.setItem('renppc_enrolled_face_descriptors', JSON.stringify(cached));
  } catch (_) {}

  return res.data;
}
