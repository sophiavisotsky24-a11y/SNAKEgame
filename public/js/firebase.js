// Firebase access: anonymous auth + leaderboard in Firestore.
// The SDK is loaded lazily so the game stays playable if Firebase is unreachable.

import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.0';
const COLLECTION = 'scores';
const TOP_N = 10;

let fb = null;      // loaded SDK functions
let auth = null;
let db = null;

/** Load the SDK and sign in anonymously. Resolves with the user's uid. */
export async function initFirebase() {
  const [appMod, authMod, fsMod] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-firestore.js`),
  ]);
  fb = { ...authMod, ...fsMod };
  const app = appMod.initializeApp(firebaseConfig);
  auth = authMod.getAuth(app);
  db = fsMod.getFirestore(app);

  // Reuse an existing anonymous session if the browser has one.
  await auth.authStateReady();
  if (!auth.currentUser) await authMod.signInAnonymously(auth);
  return auth.currentUser.uid;
}

export function currentUid() {
  return auth?.currentUser?.uid ?? null;
}

/** The signed-in player's stored best score, or 0. */
export async function getMyBest() {
  const uid = currentUid();
  if (!uid) return 0;
  const snap = await fb.getDoc(fb.doc(db, COLLECTION, uid));
  return snap.exists() ? snap.data().score : 0;
}

/**
 * Save a finished game. Keeps only the player's best score; the nickname is
 * refreshed even when the score is not a new best.
 * @returns {Promise<{best: number, isNewBest: boolean}>}
 */
export async function saveScore(nickname, score) {
  const uid = currentUid();
  if (!uid) throw new Error('not signed in');
  const ref = fb.doc(db, COLLECTION, uid);

  return fb.runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const prev = snap.exists() ? snap.data() : null;
    const prevBest = prev ? prev.score : -1;
    const isNewBest = score > prevBest;
    const best = Math.max(score, prevBest);

    if (isNewBest || prev.nickname !== nickname) {
      tx.set(ref, {
        nickname,
        score: best,
        updatedAt: fb.serverTimestamp(),
      });
    }
    return { best, isNewBest };
  });
}

/**
 * Live top-10 subscription.
 * @param {(rows: {uid:string, nickname:string, score:number}[]) => void} onRows
 * @param {(err: Error) => void} onError
 * @returns {() => void} unsubscribe
 */
export function subscribeTop10(onRows, onError) {
  const q = fb.query(fb.collection(db, COLLECTION), fb.orderBy('score', 'desc'), fb.limit(TOP_N));
  return fb.onSnapshot(
    q,
    (snap) => onRows(snap.docs.map((d) => ({ uid: d.id, ...d.data() }))),
    onError,
  );
}
