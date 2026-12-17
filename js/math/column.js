// Addition in columns (addition posée): the numbers one under the other,
// units under units and commas under commas, added column by column from
// the right with carries. The model of the « column » item (js/ui/column.js).
//
// Columns are counted from the right: column 0 is the last digit (units, or
// the last decimal). A number is a string with a French comma: '47', '12,5'.

// The digits of each number, aligned: {width, decimals, rows} where rows[r][c]
// is the digit of number r in column c ('' when the number has none there).
export function layout(nums) {
  const parts = nums.map((s) => {
    const [i, d = ''] = String(s).split(',');
    return { i, d };
  });
  const decimals = Math.max(0, ...parts.map((p) => p.d.length));
  const ints = Math.max(...parts.map((p) => p.i.length));
  const width = ints + decimals;
  const rows = parts.map(({ i, d }) => {
    const row = Array(width).fill('');
    // Decimals: column decimals-1 is the first one after the comma.
    for (let k = 0; k < d.length; k++) row[decimals - 1 - k] = d[k];
    for (let k = 0; k < i.length; k++) row[decimals + k] = i[i.length - 1 - k];
    return row;
  });
  return { width, decimals, rows };
}

// The sum column by column: {digits[c], carries[c] (the carry INTO column
// c), total (string with comma), width (with a last carry)}.
export function addColumns(nums) {
  const L = layout(nums);
  const digits = [];
  const carries = [0];
  let carry = 0;
  for (let c = 0; c < L.width; c++) {
    const s = carry + L.rows.reduce((a, r) => a + Number(r[c] || 0), 0);
    digits.push(s % 10);
    carry = Math.floor(s / 10);
    carries.push(carry);
  }
  // A last carry is a new digit on the left (99 + 1 = 100: it can be 2 with
  // three numbers or more).
  let rest = carry;
  while (rest > 0) { digits.push(rest % 10); rest = Math.floor(rest / 10); carries.push(0); }
  return { ...L, digits, carries: carries.slice(0, digits.length), total: toText(digits, L.decimals), resultWidth: digits.length };
}

// The digits (column 0 first) as a number written in French.
export function toText(digits, decimals) {
  const left = [...digits].reverse().join('');
  if (!decimals) return left.replace(/^0+(?=\d)/, '');
  const i = left.slice(0, left.length - decimals).replace(/^0+(?=\d)/, '') || '0';
  const d = left.slice(left.length - decimals).replace(/0+$/, '');
  return d ? `${i},${d}` : i;
}

// The sum of one column, as said to the student: {terms, sum} where terms
// are the carry (if any) and the digits of the column.
export function columnSum(nums, c) {
  const A = addColumns(nums);
  const terms = [];
  if (A.carries[c]) terms.push(A.carries[c]);
  for (const r of A.rows) if (c < A.width && r[c] !== '') terms.push(Number(r[c]));
  const sum = terms.reduce((a, b) => a + b, 0);
  return { terms, sum, digit: A.digits[c], carryOut: A.carries[c + 1] ?? 0, carryIn: A.carries[c] };
}

// The name of a column, for the student: unités, dizaines, centaines… or
// dixièmes, centièmes for decimals.
const INT_NAMES = ['unités', 'dizaines', 'centaines', 'milliers', 'dizaines de mille', 'centaines de mille'];
const DEC_NAMES = ['dixièmes', 'centièmes', 'millièmes'];
export function columnName(c, decimals) {
  if (c < decimals) return DEC_NAMES[decimals - 1 - c] ?? '';
  return INT_NAMES[c - decimals] ?? '';
}

// What a wrong result says: the carries forgotten (a column holding its own
// digits' sum, without the carry coming in). → {rule, columns} or null.
export function diagnose(nums, typed) {
  const A = addColumns(nums);
  const L = A.width;
  // Without any carry: each column alone, mod 10.
  const bare = [];
  for (let c = 0; c < L; c++) bare.push(A.rows.reduce((a, r) => a + Number(r[c] || 0), 0) % 10);
  const forgot = [];
  for (let c = 0; c < L; c++) {
    if (typed[c] === '' || typed[c] == null) continue;
    const d = Number(typed[c]);
    if (d === A.digits[c]) continue;
    if (A.carries[c] && d === bare[c]) forgot.push(c);
    else return { rule: null, columns: [c] };
  }
  // The last carry not written down (99 + 1 = 00).
  if (!forgot.length && A.resultWidth > L && (typed[L] === '' || typed[L] == null) && typed.slice(0, L).every((d, c) => Number(d) === A.digits[c])) {
    return { rule: 'col_forget_carry', columns: [L] };
  }
  return forgot.length ? { rule: 'col_forget_carry', columns: forgot } : null;
}
