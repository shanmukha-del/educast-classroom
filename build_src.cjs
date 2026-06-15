const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

const files = {
  'services/authService.js': `
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "../firebase/config";

export const login = async (email, password) => {
  return await signInWithEmailAndPassword(auth, email, password);
};

export const register = async (email, password) => {
  return await createUserWithEmailAndPassword(auth, email, password);
};

export const logout = async () => {
  return await signOut(auth);
};
  `,

  'services/sessionService.js': `
import { db } from "../firebase/config";
import { collection, addDoc, getDocs, doc, updateDoc, onSnapshot, query, where } from "firebase/firestore";

export const createSession = async (title, description, adminId) => {
  return await addDoc(collection(db, "sessions"), {
    title,
    description,
    adminId,
    status: "idle",
    createdAt: new Date()
  });
};

export const getSessions = async () => {
  const q = query(collection(db, "sessions"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const updateSessionStatus = async (sessionId, status) => {
  const sessionRef = doc(db, "sessions", sessionId);
  await updateDoc(sessionRef, { status });
};
  `,

  'pages/LoginPage.jsx': `
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../services/authService';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await login(email, password);
      // AuthContext will handle redirect based on role, but we can assume /admin for now
      navigate('/admin');
    } catch (err) {
      alert("Login failed: " + err.message);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen">
      <form onSubmit={handleLogin} className="card w-96 flex flex-col gap-4">
        <h2 className="text-2xl font-bold mb-4">Login to EduCast</h2>
        <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} className="input-field" required />
        <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} className="input-field" required />
        <button type="submit" className="btn-primary mt-4">Login</button>
      </form>
    </div>
  );
}
  `,

  'pages/SetupPage.jsx': `
import React, { useState } from 'react';
import { register } from '../services/authService';
import { db } from '../firebase/config';
import { doc, setDoc } from 'firebase/firestore';

export default function SetupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin');

  const handleSetup = async (e) => {
    e.preventDefault();
    try {
      const userCred = await register(email, password);
      const user = userCred.user;
      
      const coll = role === 'admin' ? 'admins' : 'lecturers';
      await setDoc(doc(db, coll, user.uid), {
        email,
        role,
        createdAt: new Date()
      });
      alert(role + " created successfully!");
    } catch (err) {
      alert("Error: " + err.message);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen">
      <form onSubmit={handleSetup} className="card w-96 flex flex-col gap-4 border-emerald-500">
        <h2 className="text-2xl font-bold text-emerald-400">Initial Setup</h2>
        <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} className="input-field" required />
        <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} className="input-field" required />
        <select value={role} onChange={e => setRole(e.target.value)} className="input-field">
          <option value="admin">Admin</option>
          <option value="lecturer">Lecturer</option>
        </select>
        <button type="submit" className="btn-primary">Create Account</button>
      </form>
    </div>
  );
}
  `,

  'pages/AdminPage.jsx': `
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { logout } from '../services/authService';
import { useNavigate } from 'react-router-dom';
import { createSession, getSessions, updateSessionStatus } from '../services/sessionService';

export default function AdminPage() {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [title, setTitle] = useState('');

  useEffect(() => {
    if (role && role !== 'admin') {
      navigate(role === 'lecturer' ? '/lecturer' : '/classroom');
    }
    loadSessions();
  }, [role, navigate]);

  const loadSessions = async () => {
    const data = await getSessions();
    setSessions(data);
  };

  const handleCreate = async () => {
    if (!title) return;
    await createSession(title, "Classroom Broadcast", user.uid);
    setTitle('');
    loadSessions();
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-emerald-400">Admin Dashboard</h1>
        <button onClick={() => logout()} className="btn-secondary">Logout</button>
      </div>

      <div className="card mb-8 flex gap-4">
        <input type="text" placeholder="Session Title" value={title} onChange={e => setTitle(e.target.value)} className="input-field" />
        <button onClick={handleCreate} className="btn-primary">Create Session</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sessions.map(s => (
          <div key={s.id} className="card flex flex-col gap-4">
            <h3 className="text-xl font-semibold">{s.title}</h3>
            <span className={\`px-2 py-1 rounded text-sm w-max \${s.status === 'live' ? 'bg-red-500/20 text-red-500' : 'bg-gray-700'}\`}>
              {s.status.toUpperCase()}
            </span>
            <div className="flex gap-2 mt-auto">
              <button onClick={() => { updateSessionStatus(s.id, 'live'); loadSessions(); }} className="btn-primary text-sm flex-1">Start</button>
              <button onClick={() => { updateSessionStatus(s.id, 'ended'); loadSessions(); }} className="btn-danger text-sm flex-1">End</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
  `,

  'pages/LecturerPage.jsx': `
import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { logout } from '../services/authService';
import { useNavigate } from 'react-router-dom';
import { getSessions } from '../services/sessionService';
import { webrtcService } from '../services/webrtcService';

export default function LecturerPage() {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState('');
  const [isLive, setIsLive] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    if (role && role !== 'lecturer' && role !== 'admin') {
      navigate('/classroom');
    }
    loadSessions();
  }, [role, navigate]);

  const loadSessions = async () => {
    const data = await getSessions();
    setSessions(data.filter(s => s.status !== 'ended'));
  };

  const startBroadcast = async () => {
    if (!selectedSession) return alert("Select a session");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      await webrtcService.initializeLecturer(selectedSession, stream);
      setIsLive(true);
    } catch (err) {
      alert("Camera access denied or error: " + err.message);
    }
  };

  const stopBroadcast = () => {
    webrtcService.hangUp();
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsLive(false);
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-emerald-400">Lecturer Studio</h1>
        <button onClick={() => logout()} className="btn-secondary">Logout</button>
      </div>

      <div className="flex gap-4 mb-8">
        <select value={selectedSession} onChange={e => setSelectedSession(e.target.value)} className="input-field max-w-xs">
          <option value="">Select Session to Broadcast</option>
          {sessions.map(s => <option key={s.id} value={s.id}>{s.title} ({s.status})</option>)}
        </select>
        {!isLive ? (
          <button onClick={startBroadcast} className="btn-primary">Go Live</button>
        ) : (
          <button onClick={stopBroadcast} className="btn-danger">Stop Broadcast</button>
        )}
      </div>

      <div className="card aspect-video bg-black flex items-center justify-center overflow-hidden">
        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
        {!isLive && <span className="absolute text-white/50">Camera Preview (Offline)</span>}
      </div>
    </div>
  );
}
  `,

  'pages/ClassroomPage.jsx': `
import React, { useEffect, useState, useRef } from 'react';
import { getSessions } from '../services/sessionService';
import { webrtcService } from '../services/webrtcService';

export default function ClassroomPage() {
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const videoRef = useRef(null);

  useEffect(() => {
    loadSessions();
    const interval = setInterval(loadSessions, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadSessions = async () => {
    const data = await getSessions();
    setSessions(data.filter(s => s.status === 'live'));
  };

  const joinSession = async (sessionId) => {
    setActiveSession(sessionId);
    try {
      const remoteStream = await webrtcService.joinClassroom(sessionId);
      if (videoRef.current) {
        videoRef.current.srcObject = remoteStream;
      }
    } catch (err) {
      alert("Error joining stream: " + err.message);
      setActiveSession(null);
    }
  };

  if (activeSession) {
    return (
      <div className="h-screen w-screen bg-black flex flex-col">
        <div className="p-4 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent absolute top-0 w-full z-10">
          <h2 className="text-xl font-bold text-white tracking-widest uppercase flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" /> Live Broadcast
          </h2>
          <button onClick={() => { webrtcService.hangUp(); setActiveSession(null); }} className="btn-danger text-sm">Leave</button>
        </div>
        <video ref={videoRef} autoPlay playsInline className="w-full h-full object-contain" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-4xl font-black mb-8 text-center text-white/90">Available Classrooms</h1>
      {sessions.length === 0 ? (
        <div className="card text-center py-20 text-white/50">No live sessions available right now.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {sessions.map(s => (
            <div key={s.id} className="card hover:border-emerald-500 transition-colors cursor-pointer" onClick={() => joinSession(s.id)}>
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold">{s.title}</h3>
                <span className="bg-red-500/20 text-red-500 px-3 py-1 rounded-full text-xs font-bold uppercase animate-pulse">Live Now</span>
              </div>
              <p className="text-white/50">Click to join classroom broadcast</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
  `
};

for (const [relativePath, content] of Object.entries(files)) {
  const absolutePath = path.join(srcDir, relativePath);
  fs.writeFileSync(absolutePath, content.trim());
}

console.log("All UI and specific service files created.");
