// deviceUtils.js - Browser and Device Identification Utility

export const getDeviceInfo = () => {

  if (typeof window === 'undefined' || !navigator) {
    return 'Web Browser';
  }

  const ua = navigator.userAgent || '';
  let browser = 'Browser';
  let os = 'Unknown OS';
 
  // Detect Operating System
  if (/Windows NT 10.0/i.test(ua)) os = 'Windows 10/11';
  else if (/Windows NT 6.3/i.test(ua)) os = 'Windows 8.1';
  else if (/Windows NT 6.1/i.test(ua)) os = 'Windows 7';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Macintosh|Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  // Detect Browser (order matters because modern Edge/Chrome/Safari share tokens)
  if (/Edg\//i.test(ua)) {
    browser = 'Microsoft Edge';
  } else if (/OPR\/|Opera\//i.test(ua)) {
    browser = 'Opera';
  } else if (/Chrome\//i.test(ua)) {
    browser = 'Google Chrome';
  } else if (/Firefox\//i.test(ua)) {
    browser = 'Mozilla Firefox';
  } else if (/Safari\//i.test(ua)) {
    browser = 'Apple Safari';
  }

  return `${browser} on ${os}`;
};

export const getClientSessionId = () => {
  if (typeof window === 'undefined' || !sessionStorage) {
    return null;
  }
  return sessionStorage.getItem('renppc_tab_session_id') || null;
};

export const setClientSessionId = (sessionId) => {
  if (typeof window !== 'undefined' && sessionStorage) {
    if (sessionId) {
      sessionStorage.setItem('renppc_tab_session_id', sessionId);
    } else {
      sessionStorage.removeItem('renppc_tab_session_id');
    }
  }
};

export const formatSessionTime = (isoString) => {
  if (!isoString) return 'Active just now';
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return 'Active recently';
    
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Active just now';
    if (diffMins < 60) return `Active ${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    
    const hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const formattedHours = hours % 12 || 12;
    
    const isToday = date.toDateString() === now.toDateString();
    if (isToday) {
      return `Today at ${formattedHours}:${minutes} ${ampm}`;
    }
    
    return `${date.toLocaleDateString()} at ${formattedHours}:${minutes} ${ampm}`;
  } catch (_) {
    return 'Active recently';
  }
};
