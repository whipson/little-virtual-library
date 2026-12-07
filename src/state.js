/* Values that change and are shared between modules. */
export var app={
  added:[],
  books:[],
  byId:{},
  undoStack:[],
  pulled:null,
  lastStatus:'',
  S:1,
  cartClosed:false,
  rendered:false,
  editing:null,
  plEdit:null,
  redrawing:false,
  plDrag:null,
  csvRows:[],
  csvText:null,
  pending:null,
  selected:{},
  anchor:null,
  drag:null
};

/* ---------- state ---------- */
export var state={cases:[],cart:[],variants:{},formats:{},heights:{},designs:{}};
