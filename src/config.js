// Online accounts. Both values come from the Firebase console (Project settings, Your apps) and are
// public by design: firestore.rules is what keeps each save private. Leave them empty to switch accounts off.
export const FIREBASE = { apiKey: 'AIzaSyDfVUbupRdfbHyTYASjSXKVD3qdcfEo4B8', projectId: 'dead-sector-749c7' };
// Co-op: ws introduces the players to each other (PeerJS's free public service), ice lets them find a direct
// path through their routers. Game traffic goes straight between the players. Empty ws switches co-op off.
export const COOP = { ws: 'wss://0.peerjs.com/peerjs', ice: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] };
