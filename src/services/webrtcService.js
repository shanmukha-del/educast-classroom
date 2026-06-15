import { db } from '../firebase/config';
import { collection, doc, setDoc, getDoc, onSnapshot, updateDoc, addDoc, getDocs } from 'firebase/firestore';

// The solution for the user's issue: Add robust STUN and TURN servers here
const configuration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
    // A public test TURN server (Metered Open Relay)
    {
      urls: 'turn:openrelay.metered.ca:80',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    },
    {
      urls: 'turn:openrelay.metered.ca:443',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    },
    {
      urls: 'turn:openrelay.metered.ca:443?transport=tcp',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    }
  ]
};

export class WebRTCService {
  constructor() {
    this.peerConnection = null;
    this.localStream = null;
    this.remoteStream = null;
  }

  async initializeLecturer(sessionId, stream) {
    this.localStream = stream;
    this.peerConnection = new RTCPeerConnection(configuration);

    // Add local tracks to peer connection
    stream.getTracks().forEach(track => {
      this.peerConnection.addTrack(track, stream);
    });

    const sessionRef = doc(db, 'sessions', sessionId);
    const lecturerCandidatesCollection = collection(sessionRef, 'lecturerCandidates');

    // Collect ICE candidates
    this.peerConnection.onicecandidate = event => {
      if (event.candidate) {
        addDoc(lecturerCandidatesCollection, event.candidate.toJSON());
      }
    };

    // Create Offer
    const offer = await this.peerConnection.createOffer();
    await this.peerConnection.setLocalDescription(offer);

    const roomWithOffer = {
      offer: {
        type: offer.type,
        sdp: offer.sdp,
      },
    };
    await updateDoc(sessionRef, roomWithOffer);

    const pendingCandidates = [];

    // Listen for remote answers
    onSnapshot(sessionRef, async snapshot => {
      const data = snapshot.data();
      if (!this.peerConnection.currentRemoteDescription && data && data.answer) {
        const rtcSessionDescription = new RTCSessionDescription(data.answer);
        await this.peerConnection.setRemoteDescription(rtcSessionDescription);
        // Flush pending candidates once remote description is set
        pendingCandidates.forEach(c => this.peerConnection.addIceCandidate(new RTCIceCandidate(c)));
        pendingCandidates.length = 0;
      }
    });

    // Listen for remote ICE candidates
    const viewerCandidatesCollection = collection(sessionRef, 'viewerCandidates'); // Note: Multi-viewer needs a more complex structure, but this is a simplified 1-to-many demo approach where viewers pull the offer.
    // In a real 1-to-many WebRTC, an SFU is needed, or the lecturer needs a PeerConnection PER viewer.
    // Assuming the original demo created an answer from the first viewer that connects, we'll keep it simple:
    onSnapshot(viewerCandidatesCollection, snapshot => {
      snapshot.docChanges().forEach(async change => {
        if (change.type === 'added') {
          let data = change.doc.data();
          if (this.peerConnection.remoteDescription) {
            await this.peerConnection.addIceCandidate(new RTCIceCandidate(data));
          } else {
            pendingCandidates.push(data);
          }
        }
      });
    });
  }

  async joinClassroom(sessionId) {
    this.peerConnection = new RTCPeerConnection(configuration);
    
    // Create a stream to hold incoming tracks
    this.remoteStream = new MediaStream();

    this.peerConnection.ontrack = event => {
      event.streams[0].getTracks().forEach(track => {
        this.remoteStream.addTrack(track);
      });
    };

    const sessionRef = doc(db, 'sessions', sessionId);
    const viewerCandidatesCollection = collection(sessionRef, 'viewerCandidates');
    const lecturerCandidatesCollection = collection(sessionRef, 'lecturerCandidates');

    this.peerConnection.onicecandidate = event => {
      if (event.candidate) {
        addDoc(viewerCandidatesCollection, event.candidate.toJSON());
      }
    };

    const sessionSnapshot = await getDoc(sessionRef);
    const sessionData = sessionSnapshot.data();

    if (sessionData && sessionData.offer) {
      const offerDescription = new RTCSessionDescription(sessionData.offer);
      await this.peerConnection.setRemoteDescription(offerDescription);

      const answer = await this.peerConnection.createAnswer();
      await this.peerConnection.setLocalDescription(answer);

      const roomWithAnswer = {
        answer: {
          type: answer.type,
          sdp: answer.sdp,
        },
      };
      await updateDoc(sessionRef, roomWithAnswer);
    }

    onSnapshot(lecturerCandidatesCollection, snapshot => {
      snapshot.docChanges().forEach(async change => {
        if (change.type === 'added') {
          let data = change.doc.data();
          if (this.peerConnection.remoteDescription) {
            await this.peerConnection.addIceCandidate(new RTCIceCandidate(data));
          }
        }
      });
    });

    return this.remoteStream;
  }

  hangUp() {
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }
    if (this.remoteStream) {
      this.remoteStream.getTracks().forEach(track => track.stop());
      this.remoteStream = null;
    }
  }
}

export const webrtcService = new WebRTCService();
