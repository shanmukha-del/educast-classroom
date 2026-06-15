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