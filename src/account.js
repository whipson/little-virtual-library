import {say} from './status.js';
import {app} from './store.svelte.js';
import {startSync, stopSync} from './sync.js';

/* ---------- signing in ---------- */
/* Signing in starts syncing (sync.js); signing out stops it and leaves the library here. */
var SIGNED_IN='virtual-library-signed-in';
var sdk=null, loading=null;

/* Fetch the sign-in code before it is wanted: a pop-up asked for after a wait gets blocked. */
export function prepareAccount(){
  if(loading)return loading;
  app.account='loading';
  loading=import('./firebase.js').then(function(module){
    sdk=module;
    sdk.watch(function(user){
      app.user=user?{email:user.email||'your Google account',uid:user.uid}:null;
      if(user)startSync(sdk,user.uid);else stopSync();
      app.account='ready';
      try{if(user)localStorage.setItem(SIGNED_IN,'1');else localStorage.removeItem(SIGNED_IN);}catch(e){}
    });
  }).catch(function(){app.account='failed';});
  return loading;
}
/* At start-up, load it only for someone who was signed in: others never need it. */
export function setupAccount(){
  var was=null;try{was=localStorage.getItem(SIGNED_IN);}catch(e){}
  if(was)prepareAccount();
}

var REASONS={
  'auth/popup-blocked':'The browser blocked the sign-in window.',
  'auth/popup-closed-by-user':'The sign-in window was closed before finishing.',
  'auth/network-request-failed':'There is no connection.',
  'auth/unauthorized-domain':'This web address is not allowed to sign in.'
};
function why(error){var code=error&&error.code||'unknown';return (REASONS[code]||'Something went wrong.')+' ('+code+')';}

export function signIn(){
  if(!sdk)return;
  sdk.signIn().then(function(result){
    say('Signed in as '+(result.user.email||'your Google account')+'.');
  },function(error){
    /* a second click replaces the first window; that is not a failure */
    if(error&&error.code==='auth/cancelled-popup-request')return;
    say('Sign-in failed. '+why(error));
  });
}
export function signOut(){
  if(!sdk)return;
  sdk.leave().then(function(){say('Signed out. Your library stays in this browser.');},function(error){say('Sign-out failed. '+why(error));});
}
