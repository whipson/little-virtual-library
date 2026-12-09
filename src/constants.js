/* ---------- constants (all sizes in "units"; multiplied by zoom S for pixels) ---------- */
export var SH=214, PLANK=15, FLOOR=26, PLATE=34, SIDE=12, TOP=18, FILL=.85;
export var STORE='virtual-library-v3', OLD_STORE='virtual-library-v2', DATA='virtual-library-csv', ADDED='virtual-library-added';
/* which synced revision this device last matched */
export var SYNC='virtual-library-sync';
/* Height limits for a spine: the tallest still clears the shelf above (214 less 8 of headroom). */
export var MIN_H=140, MAX_H=206, TICK_H=6;
/* Text size for a book's spine and cover: seven steps, the middle one being the usual size. */
/* 2: spine typesetting and author name are separate choices (v0.0.25); saved designs without it are upgraded when loaded */
export var DESIGNS_V=2;
export var TEXT_SIZES=[.6,.75,.9,1,1.15,1.3,1.5], TEXT_DEFAULT=3;
/* Space between a book's title and author: seven steps from tight (-3) to wide (+3), the middle one being the usual layout. */
export var GAP_STEPS=[-3,-2,-1,0,1,2,3], GAP_DEFAULT=3;
/* phones: held upright, or on their side. styles.css uses the same two queries. */
export var UPRIGHT='(max-width:640px)', SIDEWAYS='(orientation:landscape) and (max-height:500px) and (pointer:coarse)';
/* where the folded-or-open choice for the unshelved panel is kept */
export var CART_PREF='virtual-library-cart-closed';
