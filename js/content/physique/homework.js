// Skills from the personalised homework of 2026-11 (four students, 9H-11H):
// quantities, symbols and units; significant figures; is it plausible?;
// checking an isolated formula with simple numbers. Also new items in
// existing skills: what a unit check cannot see (ph-dimcheck), the energy
// to carry the class's schoolbags upstairs (ph-estimate), the smallest and
// largest area of a rectangle measured with uncertainties (rg-compute).

import { t } from '../../i18n.js';
import { answerItem, mcqItem, stepsItem } from '../items.js';
import { algHtml } from '../../math/algebra.js';
import { F, num, nice, fix } from './format.js';
import { physItem, mcq } from './outils.js';
import { GEN as OUTILS } from './outils.js';
import { GEN as INCERTITUDES } from './incertitudes.js';

export const GEN = {};
const m = (s) => `<span class="m">${s}</span>`;
const V = (s) => `<i class="m-var">${s}</i>`;

// ---------- ph-quantities: quantity, symbol, unit ----------

// [quantity, symbol, unit]
const QUANT = [
  ['la masse', 'm', 'kg'], ['la vitesse', 'v', 'm/s'], ['l\'énergie', 'E', 'J'], ['la puissance', 'P', 'W'],
  ['la masse volumique', 'ρ', 'kg/m³'], ['la durée', 't', 's'], ['la force', 'F', 'N'], ['le volume', 'V', 'm³'],
  ['la hauteur', 'h', 'm'], ['l\'écart de température', 'ΔT', 'K (ou °C)'],
];
// Look-alikes: [symbol, its quantity, the symbol it is mistaken for].
const LOOKALIKE = [['ρ', 'la masse volumique', 'P'], ['P', 'la puissance', 'ρ'], ['v', 'la vitesse', 'V'], ['V', 'le volume', 'v']];
// [question, right, wrongs [[text, rule]]]
const UNIT_OF = [
  ['J/s est l\'unité de…', 'la puissance (W)', [['l\'énergie', 'ph_watt_is_joule'], ['la vitesse', null], ['la force', null]]],
  ['kg/m³ est l\'unité de…', 'la masse volumique', [['la masse', null], ['le volume', null], ['la puissance', 'ph_symbol_lookalike']]],
  ['W·s (watt fois seconde) est équivalent à…', 'J (une énergie)', [['W (une puissance)', 'ph_watt_is_joule'], ['N (une force)', null], ['m/s (une vitesse)', null]]],
  ['N·m (newton fois mètre) est équivalent à…', 'J (une énergie)', [['W (une puissance)', 'ph_watt_is_joule'], ['N (une force)', null], ['kg (une masse)', null]]],
  ['m/s est l\'unité de…', 'la vitesse', [['la durée', null], ['la distance', null], ['la puissance', null]]],
  ['kWh (kilowattheure) est l\'unité de…', 'l\'énergie', [['la puissance', 'ph_watt_is_joule'], ['la durée', null], ['la vitesse', null]]],
];
// Answers with the wrong unit: [symbol = value unit, the right unit].
const WRONG_UNIT = [['t', '12', 'm/s', 's'], ['v', '3,5', 'kg/m', 'm/s'], ['m', '40', 'J', 'kg'], ['P', '200', 's', 'W'], ['E', '450', 'W', 'J'], ['ρ', '920', 'W', 'kg/m³'], ['h', '25', 's', 'm']];

GEN['ph-quantities'] = (level, rng) => {
  if (level === 1) {
    const pool = rng.shuffle(QUANT.slice(0, 8)).slice(0, 5);
    return {
      skill: 'ph-quantities', level, type: 'match',
      prompt: t('Relie chaque grandeur à son unité.'),
      pairs: pool.map(([q, , u]) => [t(q), m(u)]),
      baits: [],
      solution: pool.map(([q, s, u]) => ({ html: `${t(q)} : ${m(V(s))} ${t('en')} ${m(u)}`, note: '' })),
      expectedSec: 30, key: `ph-quantities:match:${pool.map((p) => p[1]).join()}`,
    };
  }
  if (level === 2) {
    // The letter of a formula: which quantity, which unit?
    const [f, sym, q, u, decoy] = rng.pick([
      ['E = m g h', 'm', 'la masse', 'kg', 'le mètre'], ['E = m g h', 'h', 'la hauteur', 'm', 'l\'heure'], ['P = E/t', 't', 'la durée', 's', 'la tonne'],
      ['E = 1/2 m v^2', 'v', 'la vitesse', 'm/s', 'le volume'], ['ρ = m/V', 'V', 'le volume', 'm³', 'la vitesse'], ['P = E/t', 'P', 'la puissance', 'W', 'la masse volumique'],
    ]);
    const options = [
      { html: `${t(q)}, ${t('en')} ${u}`, correct: true },
      { html: t(decoy), rule: 'ph_symbol_lookalike' },
      ...rng.shuffle(QUANT.filter(([x]) => x !== q && x !== decoy)).slice(0, 2).map(([x, , y]) => ({ html: `${t(x)}, ${t('en')} ${y}` })),
    ];
    return mcq('ph-quantities', level, t('Dans la formule {f}, que représente la lettre {s} ? Quelle est son unité ?', { f: F(f), s: m(V(sym)) }), options, rng, {
      solution: [{ html: `${m(V(sym))} : ${t(q)}, ${t('en')} ${u}`, note: t('Une lettre de formule est une grandeur, pas une unité : le m de E = mgh est une masse, en kg.') }],
      key: `q2:${f}:${sym}`,
    });
  }
  if (level === 3) {
    const [q, right, wrongs] = rng.pick(UNIT_OF);
    return mcq('ph-quantities', level, t(q), [{ html: t(right), correct: true }, ...wrongs.map(([w, rule]) => ({ html: t(w), rule }))], rng, {
      solution: [{ html: t(right), note: t('1 W = 1 J/s : une puissance est une énergie par seconde. Donc 1 W · 1 s = 1 J.') }],
      key: `q3:${q}`,
    });
  }
  if (level === 4) {
    const [sym, val, bad, good] = rng.pick(WRONG_UNIT);
    const others = rng.shuffle(['s', 'm/s', 'kg', 'W', 'J', 'm', 'kg/m³'].filter((x) => x !== good && x !== bad)).slice(0, 2);
    return mcq('ph-quantities', level, t('Une réponse dit {r}. L\'unité est fausse : quelle unité faut-il ?', { r: m(`${V(sym)} = ${val} ${bad}`) }),
      [{ html: m(good), correct: true }, { html: m(bad), rule: 'ph_symbol_lookalike' }, ...others.map((x) => ({ html: m(x) }))], rng, {
        solution: [{ html: m(`${V(sym)} = ${val} ${good}`), note: t('Chaque symbole a son unité : t en s, v en m/s, m en kg, E en J, P en W, ρ en kg/m³.') }],
        key: `q4:${sym}:${bad}`,
      });
  }
  const [sym, q, other] = rng.pick(LOOKALIKE);
  const qOther = LOOKALIKE.find(([s]) => s === other)[1];
  const unit = QUANT.find(([x]) => x === q)[2];
  return mcq('ph-quantities', level, t('Quelle grandeur est notée {s} ?', { s: m(V(sym)) }),
    [{ html: `${t(q)} (${unit})`, correct: true }, { html: `${t(qOther)} (${QUANT.find(([x]) => x === qOther)[2]})`, rule: 'ph_symbol_lookalike' },
      ...rng.shuffle(QUANT.filter(([x]) => x !== q && x !== qOther)).slice(0, 2).map(([x, , u]) => ({ html: `${t(x)} (${u})` }))], rng, {
      solution: [{ html: `${m(V('ρ'))} : ${t('la masse volumique')} (kg/m³) · ${m(V('P'))} : ${t('la puissance')} (W) · ${m(V('v'))} : ${t('la vitesse')} (m/s) · ${m(V('V'))} : ${t('le volume')} (m³)`, note: t('Des lettres qui se ressemblent, des grandeurs très différentes : écris-les bien, et vérifie l\'unité.') }],
      key: `q5:${sym}`,
    });
};

// ---------- ph-sigfig: significant figures ----------

// [as written, significant figures, all digits written]
const COUNT = [
  ['3,20', 3, 3], ['0,0045', 2, 5], ['9,81', 3, 3], ['2,0×10^3', 2, 2], ['0,50', 2, 3], ['25,0', 3, 3], ['0,00340', 3, 6],
  ['1,05', 3, 3], ['100,0', 4, 4], ['0,020', 2, 4], ['4,500', 4, 4], ['0,7', 1, 2], ['6,02×10^23', 3, 3], ['0,105', 3, 4],
];
const shown = (s) => m(s.replace(/×10\^(-?\d+)/, (x, e) => `·10<sup>${e}</sup>`));
// How a number with `sig` figures is written: the zeros that count are
// kept (0,30), and a power of ten when zeros would be ambiguous (2,6×10^3).
export function sigText(v, sig) {
  // Halves round up (7,85 → 7,9) despite the binary floats.
  const r = Number((v * (1 + 1e-12)).toPrecision(sig));
  if (r === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(r)));
  if (e >= sig) return `${(r / 10 ** e).toFixed(sig - 1).replace('.', ',')}×10^${e}`;
  return r.toFixed(Math.max(0, sig - 1 - e)).replace('.', ',');
}
const sigHtml = (v, sig) => shown(sigText(v, sig));
// The significant figures of a typed number.
const sigOf = (s) => {
  const mant = s.split('×')[0].replace(',', '');
  return mant.replace(/^0+/, '').length;
};

function productItem(level, rng) {
  for (let k = 0; k < 50; k++) {
    const a = rng.pick(['3,2', '1,25', '12,0', '2,46', '4,5', '0,82', '7,1', '2,50', '9,81', '1,3']);
    const b = rng.pick(['1,25', '3,0', '1,3', '2,4', '0,65', '5,12', '3,14', '12', '8,0']);
    const div = rng.chance(0.35);
    const x = Number(a.replace(',', '.'));
    const y = Number(b.replace(',', '.'));
    const v = div ? x / y : x * y;
    const sig = Math.min(sigOf(a), sigOf(b));
    const right = sigText(v, sig);
    const raw = String(fix(Number(v.toPrecision(7)))).replace('.', ',');
    const opts = [{ html: shown(right), correct: true }, { html: shown(raw), rule: 'ph_too_many_digits' }, { html: sigHtml(v, sig + 1), rule: 'ph_too_many_digits' }];
    if (sig > 1) opts.push({ html: sigHtml(v, sig - 1) });
    const htmls = opts.map((o) => o.html);
    if (new Set(htmls).size !== htmls.length) continue;
    return mcq('ph-sigfig', level, t('Calcule {e} et donne le résultat avec le bon nombre de chiffres significatifs.', { e: m(`${a} ${div ? '÷' : '×'} ${b}`) }), opts, rng, {
      solution: [{ html: m(`${a} ${div ? '÷' : '×'} ${b} = ${raw} → <b>${shown(sigText(v, sig))}</b>`), note: t('{a} a {na} chiffres significatifs, {b} en a {nb} : le résultat en garde {n}, comme la donnée qui en a le moins.', { a, b, na: sigOf(a), nb: sigOf(b), n: sig }) }],
      key: `s2:${a}${div ? '/' : '*'}${b}`, sec: 40,
    });
  }
  return countItem(level, rng);
}

function countItem(level, rng) {
  const [s, n, all] = rng.pick(COUNT);
  return answerItem('ph-sigfig', level, t('Combien de chiffres significatifs a {x} ?', { x: shown(s) }), String(n), {
    keys: 'int', traps: all !== n ? [{ value: [all, 1], rule: 'ph_sig_leading_zeros' }] : [],
    solution: [{ html: shown(s), note: t('Tous les chiffres comptent, sauf les zéros du début : ils servent seulement à placer la virgule. Les zéros de la fin, après la virgule, comptent.') }],
    key: `s1:${s}`, expectedSec: 15,
  });
}

GEN['ph-sigfig'] = (level, rng) => {
  if (level === 1) return countItem(level, rng);
  if (level === 2) return rng.chance(0.5) ? countItem(level, rng) : productItem(level, rng);
  if (level === 3) {
    // The calculator shows many digits; the data had n figures.
    const v = rng.pick([2648.7, 1534.2, 87.346, 0.045672, 3.14159, 12.5509, 9876.1, 0.30449]);
    const sig = rng.pick([2, 3]);
    const raw = String(v).replace('.', ',');
    const opts = [{ html: sigHtml(v, sig), correct: true }, { html: m(raw), rule: 'ph_too_many_digits' }, { html: sigHtml(v, sig + 1), rule: 'ph_too_many_digits' }];
    // Cutting the digits off instead of rounding, or losing the power of ten.
    const cut = Number(String(v).replace('.', '').slice(0, sig));
    if (cut !== Number(sigText(v, sig).replace(',', '').split('×')[0])) opts.push({ html: m(String(cut)) });
    const htmls = opts.map((o) => o.html);
    const uniq = opts.filter((o, i) => htmls.indexOf(o.html) === i);
    return mcq('ph-sigfig', level, t('Ta calculatrice affiche {x}. Les données avaient {n} chiffres significatifs. Que dois-tu écrire ?', { x: `<code>${String(v)}</code>`, n: sig }), uniq, rng, {
      solution: [{ html: sigHtml(v, sig), note: t('On arrondit (pas on coupe) à {n} chiffres significatifs, sans perdre l\'ordre de grandeur : 2648,7 devient 2,6·10³, pas 26.', { n: sig }) }],
      key: `s3:${v}:${sig}`, sec: 30,
    });
  }
  if (level === 4) return productItem(level, rng);
  // A chain of three data: the least precise decides.
  const [a, b, c] = rng.pick([['450', '9,81', '12'], ['2,5', '9,81', '1,80'], ['1,20', '9,81', '3,5'], ['0,450', '4180', '25,0'], ['75', '9,8', '2,40'], ['1,5', '4180', '65']]);
  const x = [a, b, c].map((s) => Number(s.replace(',', '.')));
  const v = x[0] * x[1] * x[2];
  const sig = Math.min(...[a, b, c].map(sigOf));
  const raw = String(fix(Number(v.toPrecision(7)))).replace('.', ',');
  const opts = [{ html: sigHtml(v, sig), correct: true }, { html: m(raw), rule: 'ph_too_many_digits' }, { html: sigHtml(v, sig + 1), rule: 'ph_too_many_digits' }];
  if (sig > 1) opts.push({ html: sigHtml(v, sig - 1) });
  const htmls = opts.map((o) => o.html);
  return mcq('ph-sigfig', level, t('Calcule {e} et donne le résultat avec le bon nombre de chiffres significatifs.', { e: m(`${a} × ${b} × ${c}`) }), opts.filter((o, i) => htmls.indexOf(o.html) === i), rng, {
    solution: [{ html: m(`${a} × ${b} × ${c} = ${raw} → <b>${shown(sigText(v, sig))}</b>`), note: t('Le résultat garde autant de chiffres significatifs que la donnée la moins précise.') }],
    key: `s5:${a}:${b}:${c}`, sec: 45,
  });
};

// ---------- ph-plausible ----------

// [statement, plausible?, realistic value, too small, too large]
const CLAIMS = [
  ['Une voiture sur l\'autoroute roule à 259 m/s.', false, '33 m/s (120 km/h)', '3 m/s', '330 m/s'],
  ['Un cheval qui tire une charrue avance à 60 km/h.', false, '4 km/h', '0,4 km/h', '400 km/h'],
  ['Une pompe qui vide une piscine a une puissance de 0,03 W.', false, '1000 W', '0,1 W', '1 000 000 W'],
  ['Une bouilloire a une puissance de 2000 W.', true, '2000 W', '2 W', '2 000 000 W'],
  ['Un élève a une masse de 6000 kg.', false, '60 kg', '6 kg', '600 kg'],
  ['Un cycliste roule à 8 m/s.', true, '8 m/s', '0,8 m/s', '80 m/s'],
  ['Une balle lâchée de 4,5 m touche le sol à 9,5 m/s.', true, '9,5 m/s', '0,95 m/s', '95 m/s'],
  ['Un ascenseur de 800 kg monte de 30 m avec un moteur de 16 W.', false, '16 000 W', '1,6 W', '1 600 000 W'],
  ['Un fût de 300 livres d\'huile contient 39 gallons.', true, '39 gallons', '3,9 gallons', '390 gallons'],
  ['Une voiture de 1200 kg roule à 20 m/s (72 km/h).', true, '20 m/s', '2 m/s', '200 m/s'],
  ['Une personne marche à 50 m/s.', false, '1,5 m/s', '0,15 m/s', '500 m/s'],
  ['Un litre d\'eau a une masse de 1000 kg.', false, '1 kg', '0,001 kg', '1 000 000 kg'],
  ['Des freins de vélo chauffent de 300 °C en descendant un col.', false, '40 °C', '0,4 °C', '3000 °C'],
];
GEN['ph-plausible'] = (level, rng) => {
  const [claim, ok, real, small, large] = rng.pick(CLAIMS);
  const options = ok
    ? [{ html: t('Oui, c\'est plausible.'), correct: true }, { html: t('Non : plutôt {x}.', { x: small }), rule: 'ph_estimate_power10' }, { html: t('Non : plutôt {x}.', { x: large }), rule: 'ph_estimate_power10' }]
    : [{ html: t('Non : plutôt {x}.', { x: real }), correct: true }, { html: t('Oui, c\'est plausible.'), rule: 'ph_estimate_power10' }, { html: t('Non : plutôt {x}.', { x: rng.pick([small, large]) }) }];
  return mcq('ph-plausible', level, `${t(claim)} ${t('Est-ce plausible ?')}`, options, rng, {
    solution: [{ html: ok ? t('Plausible.') : t('Pas plausible : une valeur réaliste est {x}.', { x: real }), note: t('Compare avec ce que tu connais : on marche à 1,5 m/s, un vélo roule à 5-8 m/s, une voiture à 33 m/s sur l\'autoroute ; une bouilloire fait 2000 W ; un élève pèse 50 kg.') }],
    key: `p:${claim}`, sec: 20,
  });
};

// ---------- ph-iso-check: check an isolation with simple numbers ----------

// f: the formula, v: the letter isolated, vals: simple numbers (v included),
// out: the letter computed by the formula, right/wrongs: [formula, value it gives, rule].
const CHECKS = [
  { f: 'x=(a+b)/c', v: 'b', out: 'x', vals: { a: 2, b: 3, c: 5 }, outV: 1,
    right: ['b=cx-a', 3], wrongs: [['b=cx+a', 7, 'eq_move_no_sign'], ['b=(x-a)/c', -0.2, 'iso_wrong_inverse'], ['b=x/c-a', -1.8, 'eq_divide_one_term']] },
  { f: 'z=a/(b-c)', v: 'c', out: 'z', vals: { a: 6, b: 5, c: 2 }, outV: 2,
    right: ['c=b-a/z', 2], wrongs: [['c=a/z-b', -2, 'eq_move_no_sign'], ['c=b-z/a', 14 / 3, 'iso_flip_quotient'], ['c=b-az', -7, 'iso_wrong_inverse']] },
  { f: 'E=1/2kx^2', v: 'x', out: 'E', vals: { k: 2, x: 3 }, outV: 9,
    right: ['x=√(2E/k)', 3], wrongs: [['x=√(E/(2k))', 1.5, 'ph_half_inverted'], ['x=2E/k', 9, 'ph_forget_sqrt'], ['x=√(2Ek)', 6, 'iso_wrong_inverse']] },
  { f: '1/f=1/a+1/b', v: 'b', out: 'f', vals: { a: 3, b: 6 }, outV: 2,
    right: ['b=af/(a-f)', 6], wrongs: [['b=f-a', -1, 'iso_sum_invert'], ['b=af/(f-a)', -6, 'eq_move_no_sign']] },
  { f: 'y=kx^2', v: 'x', out: 'y', vals: { k: 2, x: 3 }, outV: 18,
    right: ['x=√(y/k)', 3], wrongs: [['x=y/k', 9, 'ph_forget_sqrt'], ['x=√(yk)', 6, 'iso_wrong_inverse']] },
  { f: 'y=ab+c', v: 'b', out: 'y', vals: { a: 2, b: 3, c: 1 }, outV: 7,
    right: ['b=(y-c)/a', 3], wrongs: [['b=y/a-c', 2.5, 'eq_divide_one_term'], ['b=(y+c)/a', 4, 'eq_move_no_sign'], ['b=a(y-c)', 12, 'iso_wrong_inverse']] },
];
const valsText = (vals) => Object.entries(vals).map(([k, v]) => m(`${V(k)} = ${v}`)).join(', ');
const nb = (v) => num(fix(v));

GEN['ph-iso-check'] = (level, rng) => {
  const c = rng.pick(CHECKS);
  const others = Object.fromEntries(Object.entries(c.vals).filter(([k]) => k !== c.v));
  if (level === 1) {
    return answerItem('ph-iso-check', level, t('Pour tester une formule, on choisit des nombres simples. Avec {vals}, combien vaut {o} dans {f} ?', { vals: valsText(c.vals), o: m(V(c.out)), f: m(algHtml(c.f)) }), String(c.outV), {
      keys: 'int', solution: [{ html: m(algHtml(c.f)), note: t('On remplace chaque lettre par son nombre : {o} = {v}.', { o: c.out, v: c.outV }) }],
      key: `c1:${c.f}`, expectedSec: 30,
    });
  }
  const env = { ...others, [c.out]: c.outV };
  if (level <= 3) {
    const good = rng.chance(0.5);
    const [cand, gives, rule] = good ? [...c.right, null] : rng.pick(c.wrongs);
    const want = c.vals[c.v];
    const options = [
      { html: t('Juste : avec {env}, elle redonne {v} = {w}.', { env: valsText(env), v: c.v, w: nb(want) }), correct: good },
      { html: t('Fausse : avec {env}, elle donne {v} = {g} au lieu de {w}.', { env: valsText(env), v: c.v, g: nb(gives), w: nb(want) }), correct: !good },
      { html: t('On ne peut pas savoir sans refaire tout le calcul avec des lettres.'), correct: false },
    ];
    if (!good) options[0].rule = rule;
    return mcqItem('ph-iso-check', level, t('Léo isole {v} dans {f} et trouve {cand}. Teste avec {vals}.', { v: m(V(c.v)), f: m(algHtml(c.f)), cand: m(algHtml(cand)), vals: valsText(c.vals) }), options, rng, {
      keepOrder: true,
      solution: [
        { html: t('{f} donne {o} = {ov}.', { f: m(algHtml(c.f)), o: c.out, ov: c.outV }), note: '' },
        { html: t('{cand} donne {v} = {g}.', { cand: m(algHtml(cand)), v: c.v, g: nb(gives) }), note: good ? t('On retrouve le nombre de départ : la formule passe le test.') : t('Ce n\'est pas le nombre de départ : la formule est fausse.') },
      ],
      key: `c2:${c.f}:${cand}`, expectedSec: 60,
    });
  }
  // Which candidate passes the test?
  const options = [{ html: m(algHtml(c.right[0])), correct: true }, ...c.wrongs.map(([w, , rule]) => ({ html: m(algHtml(w)), rule }))];
  return mcq('ph-iso-check', level, t('Laquelle de ces formules est {v} isolé dans {f} ? Teste chacune avec {vals} : elle doit redonner {v} = {w}.', { v: m(V(c.v)), f: m(algHtml(c.f)), vals: valsText(env), w: nb(c.vals[c.v]) }), options, rng, {
    solution: [{ html: m(algHtml(c.right[0])), note: t('Avec {env}, elle redonne {v} = {w}. Les autres donnent un autre nombre.', { env: valsText(env), v: c.v, w: nb(c.vals[c.v]) }) }],
    key: `c4:${c.f}`, sec: 75,
  });
};

// ---------- new items in existing skills ----------

// What a unit check cannot see (ph-dimcheck, levels 3-5).
const BLIND = [
  ['h = v^2/g', 'h = v^2/(2 g)'], ['E = m v^2', 'E = 1/2 m v^2'], ['t = √(h/g)', 't = √(2 h/g)'], ['A = r^2', 'A = π r^2'],
];
const dimcheck = OUTILS['ph-dimcheck'];
GEN['ph-dimcheck'] = (level, rng) => {
  if (level < 3 || !rng.chance(0.25)) return dimcheck(level, rng);
  const [wrong, right] = rng.pick(BLIND);
  const show = (s) => m(algHtml(s.replace(/ /g, '')));
  return mcq('ph-dimcheck', level, t('La formule {w} a les bonnes unités, mais la bonne formule est {r}. Que ne peut pas détecter une vérification des unités ?', { w: show(wrong), r: show(right) }), [
    { html: t('Un facteur sans unité, comme 2, ½ ou π.'), correct: true },
    { html: t('Une grandeur au carré à la place d\'une grandeur simple.'), rule: 'ph_dim_not_checked' },
    { html: t('Une division à la place d\'une multiplication.'), rule: 'ph_dim_not_checked' },
    { html: t('Rien : si les unités sont justes, la formule est juste.'), rule: 'ph_dim_not_checked' },
  ], rng, {
    solution: [{ html: show(right), note: t('Les nombres n\'ont pas d\'unité : un facteur 2 ou ½ oublié passe le test des unités. Il faut une autre vérification : l\'ordre de grandeur, ou un cas simple.') }],
    key: `blind:${wrong}`, sec: 30,
  });
};

// The schoolbags of the class carried upstairs (ph-estimate, levels 4-5).
const estimate = OUTILS['ph-estimate'];
GEN['ph-estimate'] = (level, rng) => {
  if (level < 4 || !rng.chance(0.25)) return estimate(level, rng);
  const n = rng.pick([18, 20, 22, 24, 25]);
  const bag = rng.pick([6, 7, 8, 9]);
  const floors = rng.pick([2, 3, 4]);
  const hFloor = 3;
  const E = n * bag * 10 * floors * hFloor;
  const item = physItem('ph-estimate', level, t('Estime l\'énergie qu\'il faut pour monter les sacs d\'une classe de {n} élèves (environ {b} kg par sac) du rez-de-chaussée au {f}e étage (environ 3 m par étage). Un biscuit apporte environ 200 kJ.', { n, b: bag, f: floors }), E, 'J', {
    sig: 1, minSig: 1, key: `bags:${n}:${bag}:${floors}`, sec: 90,
    traps: [[E / 10, 'ph_estimate_power10'], [E * 10, 'ph_estimate_power10'], [n * bag * floors * hFloor, 'ph_estimate_power10']],
    solution: [
      { html: m(`E = m g h ≈ ${n} · ${bag} kg · 10 N/kg · ${floors * hFloor} m ≈ <b>${nice(E, 2)} J</b>`), note: t('La masse de tous les sacs, et la hauteur de {f} étages.', { f: floors }) },
      { html: m(`${nice(E, 2)} J ≈ ${nice(E / 2e5, 1)} ${t('biscuit(s)')}`), note: t('Moins qu\'un biscuit : monter des sacs coûte peu d\'énergie, c\'est notre corps qui en gaspille beaucoup.') },
    ],
  });
  // An estimate: right within a factor 3, whatever the assumptions.
  item.factor = 3;
  return item;
};

// The smallest and largest area of a rectangle (rg-compute).
const compute = INCERTITUDES['rg-compute'];
GEN['rg-compute'] = (level, rng) => {
  if (!rng.chance(0.25)) return compute(level, rng);
  const L = rng.pick([4.0, 3.5, 5.0, 6.0, 2.5]);
  const l = rng.pick([2.0, 1.5, 2.5, 3.0]);
  const d = rng.pick([0.1, 0.2]);
  const big = rng.chance(0.5);
  const A = big ? (L + d) * (l + d) : (L - d) * (l - d);
  return physItem('rg-compute', level, t('Un rectangle mesure {L} et {l}. Quelle est sa plus {w} aire possible ?', {
    L: m(`${V('L')} = ${num(L)} ± ${num(d)} m`), l: m(`${V('ℓ')} = ${num(l)} ± ${num(d)} m`), w: big ? t('grande') : t('petite'),
  }), fix(A), 'm^2', {
    sig: 3, key: `rect:${L}:${l}:${d}:${big}`, sec: 60,
    traps: [[L * l, 'rg_central_value']],
    solution: [{ html: m(`A = (${num(big ? L + d : L - d)} m) · (${num(big ? l + d : l - d)} m) = <b>${nice(A, 3)} m²</b>`), note: big ? t('La plus grande aire : les deux plus grandes longueurs.') : t('La plus petite aire : les deux plus petites longueurs.') }],
  });
};

// ---------- cm-physcalc: physics calculations without a calculator ----------
// (a school skill, unit « calcul »: steps items, so every line is checked)

export const PHYSCALC = {
  1: ['6÷(1/2)', '10÷0,5', '3÷0,25', '8÷(1/4)', '12÷0,5', '5÷0,25', '7÷(1/2)', '2÷0,25'],
  2: ['2×50÷0,5', '0,5×1000×4', '1/2×2×10^2', '1/2×4×3^2', '1/2×6×2^2', '1/2×8×5^2', '2×30÷0,5'],
  3: ['√(2×200÷4)', '√(2×10×5)', '√(2×50÷4)', '√(2×1000÷20)', '√(2×10×20)', '√(2×90÷5)'],
  5: ['(1/3)÷(1/2)+1/12', '(2/3)÷(1/2)-1/6', '(3/4)÷(1/2)+1/4', '(1/4)÷(1/2)+1/6', '(2/5)÷(1/2)+1/10'],
};

GEN['cm-physcalc'] = (level, rng) => {
  if (level === 4) {
    // ½ × k² against (½ × k)²: only what is just before the ² is squared.
    const k = rng.pick([3, 4, 5, 6, 8, 10]);
    const a = fix((k * k) / 2);
    const b = fix((k / 2) ** 2);
    return mcqItem('cm-physcalc', level, t('{x} et {y} : sont-ils égaux ?', { x: m(`½ × ${k}²`), y: m(`(½ × ${k})²`) }), [
      { html: t('Non : {a} et {b}.', { a: num(a), b: num(b) }), correct: true },
      { html: t('Oui : les deux valent {a}.', { a: num(a) }), rule: 'pow_before_product' },
      { html: t('Oui : les deux valent {b}.', { b: num(b) }), rule: 'pow_before_product' },
    ], rng, {
      solution: [{ math: `1/2×${k}^2`, note: `= ½ × ${k * k} = ${num(a)}` }, { math: `(1/2×${k})^2`, note: `= ${num(k / 2)}² = ${num(b)}` }],
      key: `half:${k}`, expectedSec: 30,
    });
  }
  const expr = rng.pick(PHYSCALC[level]);
  return stepsItem('cm-physcalc', level, expr, { mode: level === 1 ? 'guided' : level === 2 ? 'tap' : 'free' });
};
