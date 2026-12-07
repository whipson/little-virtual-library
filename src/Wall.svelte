<script>
  import Bookcase from './Bookcase.svelte';
  /* renamed: a variable called `state` would clash with the $state rune */
  import {state as layout} from './store.svelte.js';
</script>

{#each layout.cases as bookcase, c (bookcase.id)}
  <Bookcase {bookcase} {c}/>
{/each}
