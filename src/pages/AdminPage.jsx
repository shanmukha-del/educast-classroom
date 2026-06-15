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
            <span className={`px-2 py-1 rounded text-sm w-max ${s.status === 'live' ? 'bg-red-500/20 text-red-500' : 'bg-gray-700'}`}>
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