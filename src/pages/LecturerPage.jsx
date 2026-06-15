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