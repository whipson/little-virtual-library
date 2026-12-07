<script>
  import {setCartClosed} from './actions.js';
  import Book from './Book.svelte';
  import {render} from './render.js';
  import {sayCount} from './selection.js';
  import {placeGap, standing} from './shelved.js';
  /* renamed: a variable called `state` would clash with the $state rune */
  import {app, state as layout} from './store.svelte.js';

  let n=$derived(layout.cart.length);
  let folded=$derived(app.cartClosed||!n);
  let label=$derived(app.unshelving
    ?'Release to unshelve '+(app.unshelving>1?app.unshelving+' books':'this book')
    :'Unshelved · '+n+(n===1?' book':' books')+(app.cartClosed||!n?'':'. Drag onto a shelf.'));

  function toggle(){
    setCartClosed(!app.cartClosed);
    /* don't leave hidden books selected, where a drag would carry them along unseen */
    if(app.cartClosed)layout.cart.forEach(id=>delete app.selected[id]);
    render();
    if(app.cartClosed)sayCount();
  }
</script>

<div class={['cart',{closed:folded,target:app.unshelving>0}]} id="cart" hidden={!app.books.length}>
  <button class="cart-bar" id="cartbar" aria-expanded={!app.cartClosed} aria-controls="cartbooks"
    title={app.cartClosed?'Show unshelved books':'Hide unshelved books'} onclick={toggle}><i aria-hidden="true"></i><span id="cartlbl">{label}</span></button>
  <div class="books" id="cartbooks" hidden={folded} style={app.cartHold?'min-height:'+app.cartHold+'px':null} {@attach row=>placeGap(row,null,null)}>
    {#each standing(layout.cart) as book (book.key)}<Book id={book.id} shown={!folded}/>{/each}
  </div>
</div>
