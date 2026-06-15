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