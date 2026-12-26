const special = [
  { date: '2026-03-02', customer: 'Smith, Lee & Co', region: 'North', amount: 1200.5 },
  { date: '2026-03-03', customer: '=HYPERLINK("http://example.com","Click")', region: 'North', amount: 80 },
  { date: '2026-03-04', customer: 'The "Blue" Door', region: 'North', amount: -45.25 },
  { date: '2026-03-05', customer: '+44 Trading', region: 'South', amount: 310 },
  { date: '2026-02-11', customer: 'Café Zoë', region: 'North', amount: 95 }
];
const names = ['Acme', 'Birch', 'Cobalt', 'Delta', 'Elm', 'Fable'];
const regular = Array.from({ length: 90 }, (_, i) => ({
  date: `2026-0${1 + (i % 3)}-${String(6 + (i % 22)).padStart(2, '0')}`,
  customer: `${names[i % 6]} ${i + 1}`,
  region: i % 2 ? 'South' : 'North',
  amount: 100 + i * 7
}));
module.exports = { sales: [...special, ...regular] };
