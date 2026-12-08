/* The only file that imports the Firebase SDK. account.js loads it when it is first needed.
   Tests swap this file for tests/fake-firebase.js, so keep the two exporting the same things. */
import {initializeApp} from 'firebase/app';
import {GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut} from 'firebase/auth';
/* the "lite" database: plain requests, no live connection and no cache of its own (the browser's library is that) */
import {doc, getDoc, getFirestore, runTransaction, serverTimestamp} from 'firebase/firestore/lite';
import config from './firebase-config.js';

var firebase=initializeApp(config), auth=getAuth(firebase), db=getFirestore(firebase);

export function watch(onUser){return onAuthStateChanged(auth,onUser);}
/* A pop-up, because the site is not on Firebase Hosting, where a redirect would work.
   Call it straight from a click, or the browser blocks the window. */
export function signIn(){
  var google=new GoogleAuthProvider();
  google.setCustomParameters({prompt:'select_account'});
  return signInWithPopup(auth,google);
}
export function leave(){return signOut(auth);}

/* ---------- the synced library: one document per person ---------- */
function place(uid){return doc(db,'libraries',uid);}
/* null if nothing has been synced yet */
export async function read(uid){
  var found=await getDoc(place(uid));
  if(!found.exists())return null;
  var d=found.data();
  return {rev:d.rev,data:d.data,saved:d.saved?d.saved.toDate():null};
}
/* Save only if the synced copy is still the revision we last saw (0: none yet).
   Returns the new revision, or null if another device got there first. */
export function write(uid,seen,data){
  return runTransaction(db,async function(change){
    var found=await change.get(place(uid)), rev=found.exists()?found.data().rev:0;
    if(rev!==seen)return null;
    change.set(place(uid),{format:1,rev:rev+1,data:data,saved:serverTimestamp()});
    return rev+1;
  });
}
