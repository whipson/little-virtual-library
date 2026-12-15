import {flushSync} from 'svelte';

import {wake} from './idle.js';
import {app} from './store.svelte.js';

/* the message line at the bottom of the page */
export function say(t){app.message={text:t};flushSync();wake();}
