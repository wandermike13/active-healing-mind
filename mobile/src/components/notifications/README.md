# Push Notification System — Active Healing Mind

## Files
| File | Purpose |
|------|---------|
| `services/notificationService.ts` | Core logic: permission request, token fetch, save to Base44, listeners |
| `hooks/usePushNotifications.ts` | React hook wrapping the service for easy use in any screen |
| `components/notifications/NotificationPermissionPrompt.tsx` | In-app pre-permission UI modal |

---

## How to wire it up in App.tsx

```tsx
import { useEffect } from 'react';
import { User } from '@/api/entities';
import { registerPushToken } from './src/services/notificationService';
import NotificationPermissionPrompt from './src/components/notifications/NotificationPermissionPrompt';

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [showNotifPrompt, setShowNotifPrompt] = useState(false);

  // After login — check if user already has a token
  useEffect(() => {
    if (currentUser && !currentUser.push_token) {
      // Show prompt on first login only
      setShowNotifPrompt(true);
    }
  }, [currentUser]);

  return (
    <>
      {/* Your app screens here */}

      {showNotifPrompt && currentUser && (
        <NotificationPermissionPrompt
          userId={currentUser.id}
          UserEntity={User}
          onComplete={(granted) => {
            setShowNotifPrompt(false);
            console.log('Notifications:', granted ? 'enabled' : 'skipped');
          }}
        />
      )}
    </>
  );
}
```

---

## How to unregister on logout

```tsx
import { unregisterPushToken } from './src/services/notificationService';
import { User } from '@/api/entities';

async function handleLogout(userId: string) {
  await unregisterPushToken(userId, User);
  // ... rest of logout logic
}
```

---

## Required Expo packages

```bash
npx expo install expo-notifications expo-device expo-constants
```

Add to `app.json`:
```json
{
  "expo": {
    "plugins": [
      [
        "expo-notifications",
        {
          "icon": "./assets/notification-icon.png",
          "color": "#1B4F72",
          "sounds": []
        }
      ]
    ]
  }
}
```

---

## Notification flow end-to-end

```
User opens app
      ↓
App checks: does currentUser.push_token exist?
      ↓ No
Show NotificationPermissionPrompt
      ↓ User taps "Enable Reminders"
OS permission dialog appears
      ↓ Granted
Expo push token fetched
      ↓
Saved to User.push_token + notifications_enabled: true in Base44
      ↓
Sunday 9am JST: automation fires
      ↓
sendPushNotification backend reads all users with push tokens
      ↓
Expo Push API delivers "session_reminder" notification to device
```
