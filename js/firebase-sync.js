/**
 * Firebase Firestore sync layer for 寶貝升級計劃 (Baby Upgrade).
 * The whole app state (children/tasks/rewards/history) lives in a single
 * document so any device with the same config gets realtime updates.
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import {
    getFirestore,
    doc,
    onSnapshot,
    setDoc,
    enableIndexedDbPersistence
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyDU_YzWyM0nq9ysjBKGaiIjumbzHXCODkc",
    authDomain: "baby-upgrade.firebaseapp.com",
    projectId: "baby-upgrade",
    storageBucket: "baby-upgrade.firebasestorage.app",
    messagingSenderId: "340149498439",
    appId: "1:340149498439:web:4d6c09d946002eb6eeb762"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Lets the app keep working offline (localStorage-backed cache under the hood)
// and auto-sync once the connection comes back.
enableIndexedDbPersistence(db).catch((err) => {
    console.warn('Firestore offline persistence not available:', err.code);
});

const STATE_DOC = doc(db, 'star_reward_app', 'state');

/**
 * Subscribe to realtime state changes. Calls onChange(data) whenever the
 * document changes (locally or from another device), or onChange(null) if
 * the document doesn't exist yet (first run).
 */
export function subscribeState(onChange) {
    return onSnapshot(STATE_DOC, (snap) => {
        if (snap.exists()) {
            onChange(snap.data());
        } else if (!snap.metadata.fromCache) {
            // Only treat this as "truly doesn't exist" once we've heard from
            // the server. A cache-only empty read just means we haven't
            // synced yet (e.g. app just reopened, network not up) and must
            // never be used to overwrite real data with the seed defaults.
            onChange(null);
        }
    }, (err) => {
        console.error('Firestore sync error:', err);
    });
}

export function pushState(data) {
    return setDoc(STATE_DOC, data);
}
