# EduCast — Live Classroom Broadcasting System

A real-time, WebRTC-powered live lecture broadcasting platform built with React, Firebase, and Tailwind CSS.

---

## Architecture Overview

```
Admin  ──creates session──▶  Firestore
                                │
Lecturer ──WebRTC offer──▶  Firestore ◀──── Viewers pull offer
         ◀──WebRTC answer──    │                 │
                           Signalling         answer/ICE
```

**Roles:**
- **Admin** — Creates sessions, starts/ends them, monitors classrooms
- **Lecturer** — Joins a live session, broadcasts camera/screen via WebRTC
- **Classroom Viewer** — Joins a live session, watches the stream (no login required)

---

## Quick Start

### 1. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project (e.g. `educast-demo`)
3. Enable **Authentication → Email/Password**
4. Create a **Firestore Database** (start in test mode)
5. Copy your config from: **Project Settings → General → Your Apps → Web**

### 2. Configure the App

Edit `src/firebase/config.js`:

```js
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### 3. Install & Run

```bash
npm install
npm run dev
```

Open: http://localhost:3000

### 4. Create Accounts

Navigate to `/setup` to create your admin and lecturer accounts.
**Important:** Disable this route after creating accounts for security.

---

## Firestore Security Rules

Paste these into Firebase Console → Firestore → Rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Admins collection — only admins can read/write
    match /admins/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }

    // Lecturers collection
    match /lecturers/{uid} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == uid;
    }

    // Sessions — authenticated users read; admins/lecturers write
    match /sessions/{sessionId} {
      allow read: if true; // viewers can read without login
      allow write: if request.auth != null;

      // WebRTC signalling subcollections
      match /answers/{viewerId} {
        allow read, write: if true;
      }
      match /lecturerCandidates/{candidateId} {
        allow read, write: if true;
      }
      match /viewerCandidates/{viewerId}/candidates/{candidateId} {
        allow read, write: if true;
      }
    }

    // Classrooms registry
    match /classrooms/{classroomId} {
      allow read, write: if true;
    }
  }
}
```

---

## Usage Flow

### Admin
1. Sign in at `/login` with admin credentials
2. Go to **New Session** → fill title & description → **Create Session**
3. Click **Start Session** when the lecturer is ready
4. Monitor connected classrooms in **Active Classrooms**
5. **End Session** when done

### Lecturer
1. Sign in at `/login` with lecturer credentials (redirects to `/lecturer`)
2. Allow camera & microphone access
3. Select the live session from the dropdown
4. Click **Go Live** to start broadcasting
5. Use controls to mute/unmute, hide camera, or share screen

### Classroom
1. Open `/classroom` (no login required)
2. Select a live session from the list
3. Enter your classroom name (e.g. "Room 301")
4. Watch the live stream in full screen

---

## Project Structure

```
src/
├── components/
│   ├── admin/
│   │   ├── Sidebar.jsx          — Navigation sidebar
│   │   ├── SessionCard.jsx      — Session card with start/end controls
│   │   └── CreateSessionForm.jsx — New session form
│   ├── lecturer/
│   │   ├── VideoPreview.jsx     — Local camera preview
│   │   └── ControlBar.jsx       — Mic/cam/screen/broadcast controls
│   ├── classroom/
│   │   ├── VideoPlayer.jsx      — Remote stream player with fullscreen
│   │   └── SessionList.jsx      — Live session picker
│   └── shared/
│       ├── Logo.jsx             — EduCast logo
│       ├── LoadingScreen.jsx    — Full-screen loader
│       ├── StatusBadge.jsx      — Live/Idle/Ended badge
│       ├── Modal.jsx            — Reusable modal
│       └── Toast.jsx            — Toast notifications
├── context/
│   └── AuthContext.jsx          — Auth state provider
├── hooks/
│   └── useToast.js              — Toast state hook
├── pages/
│   ├── LoginPage.jsx            — Login screen
│   ├── AdminPage.jsx            — Admin dashboard (all 4 views)
│   ├── LecturerPage.jsx         — Broadcaster panel
│   ├── ClassroomPage.jsx        — Viewer panel
│   └── SetupPage.jsx            — Account creation utility
├── services/
│   ├── authService.js           — Firebase Auth helpers
│   ├── sessionService.js        — Firestore session + signalling
│   └── webrtcService.js         — WebRTC broadcaster & viewer
├── firebase/
│   └── config.js                — Firebase initialization
├── main.jsx                     — App entry point + routing
└── index.css                    — Tailwind + custom CSS
```

---

## WebRTC Signalling Flow

```
Lecturer                    Firestore                    Viewer
   │                           │                            │
   │── createOffer() ─────────▶│                            │
   │── saveOffer(sdp) ─────────▶│                            │
   │                           │◀── subscribeToOffer() ─────│
   │                           │─── offer event ───────────▶│
   │                           │                     createAnswer()
   │                           │◀── saveAnswer(sdp) ────────│
   │◀── subscribeToAnswers() ──│                            │
   │── setRemoteDescription() ─│                            │
   │                           │                            │
   │── addLecturerICE() ───────▶│                            │
   │                           │◀── subscribeToLecturerICE()│
   │                           │─── ice candidates ────────▶│
   │                           │                     addIceCandidate()
   │                           │                            │
   │◀══════════════════════ Stream ══════════════════════════│
```

---

## Deployment

### Firebase Hosting

```bash
npm install -g firebase-tools
firebase login
firebase init hosting
npm run build
firebase deploy
```

### Vercel

```bash
npm install -g vercel
vercel --prod
```

Add environment variables if you move config to `.env`:
```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_PROJECT_ID=...
```

---

## Known Limitations (Demo)

- WebRTC works best on the **same local network** for demos
- For production across the internet, add **TURN servers** (e.g. Metered, Twilio)
- One active session at a time is recommended for this demo
- The `/setup` route should be removed or protected after initial setup

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS |
| Auth | Firebase Authentication |
| Database / Signalling | Cloud Firestore |
| Real-time Video | WebRTC (native browser API) |
| Routing | React Router v6 |
| Icons | Lucide React |

