/* The only file that imports the Firebase SDK. account.js loads it when it is first needed. */
import {initializeApp} from 'firebase/app';
import {GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut} from 'firebase/auth';
import config from './firebase-config.js';

var auth=getAuth(initializeApp(config));

export function watch(onUser){return onAuthStateChanged(auth,onUser);}
/* A pop-up, because the site is not on Firebase Hosting, where a redirect would work.
   Call it straight from a click, or the browser blocks the window. */
export function signIn(){
  var google=new GoogleAuthProvider();
  google.setCustomParameters({prompt:'select_account'});
  return signInWithPopup(auth,google);
}
export function leave(){return signOut(auth);}
