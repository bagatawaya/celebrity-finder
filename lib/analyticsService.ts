import { db } from './firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

// Get or create a unique visitor ID and store it in localStorage
const getVisitorId = (): string => {
  let visitorId = localStorage.getItem('visitorId');
  if (!visitorId) {
    visitorId = crypto.randomUUID();
    localStorage.setItem('visitorId', visitorId);
  }
  return visitorId;
};

/**
 * Logs a custom event to the 'analytics' collection in Firestore.
 * @param stage - The name of the event/stage (e.g., 'email_sent').
 * @param additionalData - An object of key-value pairs to send with the event.
 */
export const logAnalyticsEvent = async (stage: string, additionalData: Record<string, any> = {}) => {
  try {
    const eventData = {
      stage,
      ...additionalData,
      visitorId: getVisitorId(),
      userAgent: navigator.userAgent,
      timestamp: serverTimestamp(),
      // Location data (city, country, region) as seen in the screenshot is typically
      // derived from the user's IP address on the server-side (e.g., in a Cloud Function).
      // We will omit it here as it cannot be reliably obtained on the client-side without
      // asking for permissions and using a separate reverse geocoding service.
      location: {
        city: "unknown",
        country: "unknown",
        region: "unknown"
      },
    };

    await addDoc(collection(db, 'analytics'), eventData);
  } catch (error) {
    // Fail silently so analytics errors don't break the app
    console.error('Failed to log analytics event:', error);
  }
};
