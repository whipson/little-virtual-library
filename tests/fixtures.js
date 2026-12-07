/* Made-up books. Never put a real library in this folder. */
export const COLUMNS = ['Title', 'Spine Title', 'Author', 'Publication Year', 'Page Count', 'Date Read', 'Star Rating'];

const NAMED = [
  ['The Lighthouse Ledger', 'Lighthouse Ledger', 'Ada Quill', '1871', '1040', '2020/01/15', '4.5'],
  ['A Very Long Title About the Habits of Migratory Teacups', 'Migratory Teacups', 'Bartholomew Fennimore-Oakes', '-380', '96', '2019/03/02', '3'],
  ['Salt & "Vinegar" <Notes>', '', 'Carmen García Márquez', '1999', '', '2021/07/30', '5'],
  ['Onyx', 'Onyx', 'Dee', '', '212', '', ''],
  ['An Atlas of Quiet Rooms', 'Quiet Rooms', 'Egon van der Meer Jr.', '2015', '388', '2022/11/09', '2.5'],
  ['The Brass Orchard', 'Brass Orchard', 'Fern Holloway', '1962', '544', '2018/05/21', '1']
];
const A = ['Marsh', 'Copper', 'Winter', 'Harbour', 'Violet', 'Granite', 'Ember', 'Willow', 'Cobalt', 'Juniper'];
const B = ['Letters', 'Almanac', 'Crossing', 'Garden', 'Signal'];
const SURNAMES = ['Abara', 'Brandt', 'Castell', 'Dunmore', 'Ellery', 'Foss', 'Grieve', 'Hartley', 'Ibsley', 'Jarvis', 'Keane'];

export function records(count = 60) {
  const rows = NAMED.slice();
  for (let i = 0; rows.length < count; i++) {
    const title = `${A[i % A.length]} ${B[Math.floor(i / A.length) % B.length]}` + (i >= 50 ? ` ${i}` : '');
    rows.push([title, title, `${'LMNOPRSTW'[i % 9]}. ${SURNAMES[i % SURNAMES.length]}`, String(1850 + (i * 7) % 170),
      String(120 + (i * 83) % 700), `20${10 + i % 15}/0${1 + i % 9}/1${i % 10}`, String(1 + (i % 9) / 2)]);
  }
  return rows.slice(0, count);
}

export function csv(rows = records()) {
  const quote = v => /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  return [COLUMNS, ...rows].map(r => r.map(quote).join(',')).join('\n') + '\n';
}

/* the key the app derives from title and author, which is also the id when there is no Book Id */
export function idOf(row) {
  const norm = s => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
  return 't:' + norm(row[0]) + '|' + norm(row[2]);
}
