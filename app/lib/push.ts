'use client';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

export function canEnablePush() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'Notification' in window &&
    Boolean(
      firebaseConfig.apiKey &&
        firebaseConfig.projectId &&
        firebaseConfig.messagingSenderId &&
        firebaseConfig.appId &&
        vapidKey,
    )
  );
}

export function notificationPermission(): NotificationPermission | 'unsupported' {
  return canEnablePush() ? Notification.permission : 'unsupported';
}

async function messaging() {
  const { getApps, initializeApp } = await import('firebase/app');
  const { getMessaging } = await import('firebase/messaging');
  const app = getApps()[0] || initializeApp(firebaseConfig);
  return getMessaging(app);
}

async function saveToken(token: string) {
  const response = await fetch('/api/notifications/devices', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, platform: 'WEB' }),
  });
  if (!response.ok) throw new Error('Could not save this device for alerts.');
}

// Registers the device with FCM and the API. Call from a user gesture the
// first time; later calls are safe because permission is already granted.
export async function enablePush() {
  if (!canEnablePush()) return false;
  if (Notification.permission === 'denied') return false;
  if (Notification.permission !== 'granted') {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return false;
  }
  const registration = await navigator.serviceWorker.register(
    '/firebase-messaging-sw.js',
  );
  const { getToken } = await import('firebase/messaging');
  const token = await getToken(await messaging(), {
    vapidKey,
    serviceWorkerRegistration: registration,
  });
  if (!token) return false;
  await saveToken(token);
  return true;
}

// Foreground pushes are not shown by the service worker, so display them here.
export async function listenForPush() {
  if (!canEnablePush() || Notification.permission !== 'granted') return () => {};
  const { onMessage } = await import('firebase/messaging');
  return onMessage(await messaging(), (payload) => {
    const title = payload.data?.title || 'Barwaqt Rider';
    const notification = new Notification(title, {
      body: payload.data?.body || '',
      icon: '/logo.svg',
      data: { link: payload.data?.link || '/' },
    });
    notification.onclick = () => {
      window.focus();
      window.location.assign(notification.data?.link || '/');
      notification.close();
    };
  });
}
