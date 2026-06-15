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