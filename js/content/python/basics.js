// Python, first part: print, calculations, variables, keyboard input,
// conversions and f-strings, reading an error, if / elif / else, logic.
// Every template is a function of rng giving the spec of a question
// (js/content/python/kit.js); numbers and names change at each draw.

import { predict, hole, bug, write, ask, pick, NAMES, code, t } from './kit.js';

const P = (f) => (s, l, r) => predict(s, l, r, f(r));
const T = (f) => (s, l, r) => predict(s, l, r, { ...f(r), typed: true });
const H = (f) => (s, l, r) => hole(s, l, r, f(r));
const B = (f) => (s, l, r) => bug(s, l, r, f(r));
const W = (f) => (s, l, r) => write(s, l, r, f(r));
const A = (f) => (s, l, r) => { const [q, right, wrongs, why] = f(r); return ask(s, l, r, q, right, wrongs, why); };

export const POOLS = {};

// ---------- print ----------
POOLS['py-print'] = {
  1: [
    P((r) => { const n = pick(r, NAMES); return { src: `print("Bonjour")\nprint("${n}")`, wrong: [{ lines: [`Bonjour ${n}`] }, { lines: ['"Bonjour"', `"${n}"`] }], why: t('Chaque print écrit une ligne. Les guillemets ne s\'affichent pas : ils disent seulement « ceci est un texte ».') }; }),
    P((r) => { const a = r.int(2, 9); const b = r.int(2, 9); return { src: `print(${a} + ${b})`, wrong: [{ lines: [`${a} + ${b}`], rule: 'py_quotes' }, { lines: [`${a}${b}`] }], why: t('Sans guillemets, Python calcule : il affiche le résultat.') }; }),
    P((r) => { const a = r.int(2, 9); const b = r.int(2, 9); return { src: `print("${a} + ${b}")`, wrong: [{ lines: [`${a + b}`], rule: 'py_quotes' }, { lines: [`"${a} + ${b}"`] }], why: t('Entre guillemets, c\'est un texte : Python l\'affiche tel quel, sans calculer.') }; }),
  ],
  2: [
    P((r) => { const n = pick(r, NAMES); const a = r.int(10, 15); return { src: `print("${n}", "a", ${a}, "ans")`, wrong: [{ lines: [`${n}a${a}ans`] }, { lines: [`"${n}", "a", ${a}, "ans"`] }], why: t('print accepte plusieurs valeurs, séparées par des virgules : il les affiche sur une ligne, avec un espace entre elles.') }; }),
    P((r) => { const a = r.int(2, 6); return { src: `print("Résultat :", ${a} * ${a})\nprint()\nprint("Fin")`, wrong: [{ lines: [`Résultat : ${a} * ${a}`, '', 'Fin'], rule: 'py_quotes' }, { lines: [`Résultat : ${a * a}`, 'Fin'] }], why: t('print() sans rien écrit une ligne vide.') }; }),
    A(() => [t('À quoi servent les guillemets dans {c} ?', { c: code('print("Salut")') }), t('À dire que Salut est un texte, à afficher tel quel.'), [t('À afficher des guillemets à l\'écran.'), [t('À dire que Salut est le nom d\'une variable.'), 'py_quotes'], t('À rien : on peut les enlever.')], t('Un texte s\'écrit entre guillemets (simples ou doubles). Sans guillemets, Python chercherait une variable nommée Salut.')]),
  ],
  3: [
    H((r) => { const n = pick(r, NAMES); return { goal: t('Le programme doit afficher : Bonjour {n}', { n }), source: `print(???)`, answer: `"Bonjour ${n}"`, options: [`Bonjour ${n}`, { text: `"Bonjour" "${n}"` }, `Bonjour, ${n}`], why: t('Un texte entre guillemets ; sans eux, Python cherche des variables.') }; }),
    H((r) => { const a = r.int(11, 30); const b = r.int(2, 9); return { goal: t('Le programme doit afficher le résultat de {a} fois {b}.', { a, b }), source: `print(???)`, answer: `${a} * ${b}`, options: [{ text: `"${a} * ${b}"`, rule: 'py_quotes' }, `${a} x ${b}`, `${a} + ${b}`], why: t('La multiplication s\'écrit avec une étoile, sans guillemets.') }; }),
  ],
  4: [
    B((r) => { const n = pick(r, NAMES); return { goal: t('Ce programme devrait saluer {n}.', { n }), src: `print("Bonjour")\nprint(${n.normalize('NFD').replace(/[^A-Za-z]/g, '')})\nprint("Bienvenue !")`, line: 2, fix: `print("${n}")`, rule: 'py_quotes', why: t('Sans guillemets, Python cherche une variable de ce nom : NameError. Le message donne la ligne.') }; }),
    B(() => ({ goal: t('Ce programme devrait afficher trois lignes.'), src: 'print("Un")\nprint("Deux"\nprint("Trois")', line: 2, fix: 'print("Deux")', why: t('Il manque la parenthèse fermante. Python s\'en aperçoit souvent une ligne plus loin : regarde aussi la ligne d\'avant.') })),
    T((r) => { const a = r.int(3, 9); return { src: `print("Table de ${a}")\nprint(${a}, "x 2 =", ${a} * 2)\nprint(${a}, "x 3 =", ${a} * 3)` }; }),
  ],
  5: [
    W((r) => { const n = pick(r, NAMES); const age = r.int(11, 15); return { task: t('Écris un programme qui affiche trois lignes : « Je m\'appelle {n} », puis « J\'ai {age} ans », puis le nombre de jours que cela fait (l\'âge fois 365, calculé par Python).', { n, age }), starter: '', solution: `print("Je m'appelle ${n}")\nprint("J'ai ${age} ans")\nprint(${age} * 365)`, tests: [{ stdin: [], has: [n, String(age), String(age * 365)] }], hint: t('Trois print, un par ligne. Le dernier calcule : pas de guillemets autour du calcul.') }; }),
  ],
};

// ---------- calculations ----------
POOLS['py-calc'] = {
  1: [
    P((r) => { const a = r.int(2, 9); const b = r.int(2, 9); const c = r.int(2, 9); return { src: `print(${a} + ${b} * ${c})`, wrong: [{ lines: [`${(a + b) * c}`] }, { lines: [`${a + b + c}`] }], why: t('Comme en maths : la multiplication d\'abord.') }; }),
    P((r) => { const b = pick(r, [2, 4, 5]); const a = b * r.int(2, 6); return { src: `print(${a} / ${b})`, wrong: [{ lines: [`${a / b}`], rule: 'py_int_division' }, { lines: [`${a}/${b}`] }], why: t('« / » donne toujours un nombre à virgule, même quand ça tombe juste.') }; }),
    P((r) => { const a = r.int(3, 6); return { src: `print(${a} ** 2)\nprint(${a} * 2)`, wrong: [{ lines: [`${a * 2}`, `${a * 2}`] }, { lines: [`${a * a}`, `${a * a}`] }], why: t('« ** » est la puissance : a ** 2 est a au carré.') }; }),
  ],
  2: [
    P((r) => { const b = pick(r, [3, 4, 5, 7]); const a = b * r.int(2, 5) + r.int(1, b - 1); return { src: `print(${a} // ${b})\nprint(${a} % ${b})`, wrong: [{ lines: [`${a % b}`, `${Math.floor(a / b)}`] }, { src: `print(${a} / ${b})\nprint(${a} % ${b})`, rule: 'py_int_division' }], why: t('« // » : combien de fois ça rentre (le quotient). « % » : ce qui reste.') }; }),
    P((r) => { const a = r.int(2, 9); const b = r.int(2, 9); const c = r.int(2, 5); return { src: `print((${a} + ${b}) * ${c})\nprint(${a} + ${b} * ${c})`, wrong: [{ lines: [`${(a + b) * c}`, `${(a + b) * c}`] }, { lines: [`${a + b * c}`, `${(a + b) * c}`] }], why: t('Les parenthèses changent l\'ordre du calcul.') }; }),
    A((r) => { const n = pick(r, [17, 23, 38, 45]); return [t('Un nombre est pair si le reste de sa division par 2 vaut 0. Quel calcul donne ce reste pour {n} ?', { n }), code(`${n} % 2`), [code(`${n} / 2`), code(`${n} // 2`), code(`${n} ** 2`)], t('« % » donne le reste de la division entière : {n} % 2 vaut {v}.', { n, v: n % 2 })]; }),
  ],
  3: [
    H((r) => { const h = r.int(2, 5); const m = r.int(5, 55); return { goal: t('Le programme doit afficher le nombre de minutes dans {h} heures et {m} minutes.', { h, m }), source: `print(???)`, answer: `${h} * 60 + ${m}`, options: [`${h} + ${m} * 60`, `${h}${m}`, `(${h} + ${m}) * 60`], why: t('Une heure fait 60 minutes : heures × 60, plus les minutes.') }; }),
    H((r) => { const q = r.int(3, 8); const n = 7 * q + pick(r, [1, 2, 3, 4, 5, 6].filter((x) => x !== q)); return { goal: t('{n} bonbons à partager entre 7 enfants : le programme doit afficher combien il en reste.', { n }), source: `print(${n} ??? 7)`, answer: '%', options: [{ text: '//' }, { text: '/', rule: 'py_int_division' }, '-'], why: t('Le reste d\'un partage : « % ».') }; }),
  ],
  4: [
    T((r) => { const a = r.int(11, 19); const b = pick(r, [2, 4, 5]); return { src: `print(${a} // ${b}, ${a} % ${b})\nprint(${a} / ${b})\nprint(2 ** 3 + 1)` }; }),
    B((r) => { const a = r.int(3, 9); return { goal: t('Ce programme devrait afficher l\'aire d\'un rectangle de {a} sur 4, puis son périmètre.', { a }), src: `print("Aire :", ${a} * 4)\nprint("Périmètre :", 2 * ${a} + 4)`, line: 2, fix: `print("Périmètre :", 2 * (${a} + 4))`, why: t('Pas de message d\'erreur ici : le programme tourne, mais le calcul est faux. Sans parenthèses, seul le premier nombre est doublé.') }; }),
  ],
  5: [
    W((r) => { const s = r.int(4000, 9000); return { task: t('Un film dure {s} secondes. Écris un programme qui affiche le nombre d\'heures entières, puis les minutes restantes, puis les secondes restantes (trois lignes, calculées par Python).', { s }), solution: `print(${s} // 3600)\nprint(${s} % 3600 // 60)\nprint(${s} % 60)`, tests: [{ stdin: [], stdout: `${Math.floor(s / 3600)}\n${Math.floor((s % 3600) / 60)}\n${s % 60}` }], hint: t('« // 3600 » donne les heures ; « % 3600 » donne les secondes qui restent, à partager en minutes.') }; }),
  ],
};

// ---------- variables ----------
POOLS['py-vars'] = {
  1: [
    P((r) => { const a = r.int(3, 20); return { src: `age = ${a}\nprint(age)`, wrong: [{ lines: ['age'], rule: 'py_quotes' }, { lines: [`age = ${a}`] }], why: t('Une variable est une boîte avec un nom. print(age) affiche ce qu\'il y a dans la boîte.') }; }),
    P((r) => { const a = r.int(3, 9); const b = r.int(2, 9); return { src: `x = ${a}\ny = ${b}\nprint(x + y)`, wrong: [{ lines: ['x + y'], rule: 'py_quotes' }, { lines: [`${a}${b}`] }], why: t('Python remplace chaque nom par sa valeur, puis calcule.') }; }),
    P((r) => { const a = r.int(3, 9); const b = r.int(11, 19); return { src: `x = ${a}\nx = ${b}\nprint(x)`, wrong: [{ lines: [`${a}`], rule: 'py_assign_order' }, { lines: [`${a + b}`] }], why: t('Une boîte ne garde qu\'une valeur : la nouvelle remplace l\'ancienne.') }; }),
  ],
  2: [
    P((r) => { const a = r.int(3, 9); return { src: `score = ${a}\nscore = score + 1\nprint(score)`, wrong: [{ lines: [`${a}`], rule: 'py_assign_order' }, { lines: ['score + 1'] }], why: t('Python calcule d\'abord ce qui est à droite du = (l\'ancienne valeur + 1), puis range le résultat dans la boîte.') }; }),
    P((r) => { const a = r.int(2, 9); const b = r.int(11, 19); return { src: `a = ${a}\nb = a\na = ${b}\nprint(a, b)`, wrong: [{ lines: [`${b} ${b}`], rule: 'py_assign_order' }, { lines: [`${a} ${a}`] }, { lines: [`${a} ${b}`] }], why: t('« b = a » copie la valeur de a à ce moment-là. Changer a ensuite ne change pas b.') }; }),
    P((r) => { const p = r.int(3, 9); const q = r.int(2, 5); return { src: `prix = ${p}\nquantite = ${q}\ntotal = prix * quantite\nprint("Total :", total)`, wrong: [{ lines: ['Total : total'], rule: 'py_quotes' }, { lines: [`Total : ${p + q}`] }], why: t('Les noms de variables disent ce que contiennent les boîtes : le programme se lit presque comme une phrase.') }; }),
  ],
  3: [
    H((r) => { const a = r.int(5, 15); return { goal: t('Le programme doit afficher le double du nombre rangé dans n.'), source: `n = ${a}\ndouble = ???\nprint(double)`, answer: 'n * 2', options: [{ text: '"n * 2"', rule: 'py_quotes' }, 'n2', 'double * 2'], why: t('À droite du =, on utilise le nom de la variable ; Python le remplace par sa valeur.') }; }),
    H((r) => { const a = r.int(3, 9); return { goal: t('Le programme doit ajouter 10 points au score, puis afficher {v}.', { v: a + 10 }), source: `score = ${a}\n???\nprint(score)`, answer: 'score = score + 10', options: ['score + 10', { text: '10 = score', rule: 'py_assign_order' }, 'score == score + 10'], why: t('Pour changer une variable, il faut lui redonner une valeur avec =. « score + 10 » tout seul calcule, puis oublie le résultat.') }; }),
  ],
  4: [
    T((r) => { const a = r.int(2, 6); return { src: `x = ${a}\ny = x * 2\nx = x + y\nprint(x)\nprint(y)` }; }),
    B((r) => { const a = r.int(11, 15); return { goal: t('Ce programme devrait afficher l\'âge de l\'an prochain.'), src: `age = ${a}\nsuivant = Age + 1\nprint(suivant)`, line: 2, fix: 'suivant = age + 1', why: t('Python distingue les majuscules : Age et age sont deux noms différents. NameError : ce nom n\'existe pas.') }; }),
    B((r) => { const a = r.int(3, 9); return { goal: t('Ce programme devrait échanger les valeurs de a et b, puis afficher {b} {a}.', { a, b: a + 5 }), src: `a = ${a}\nb = ${a + 5}\na = b\nb = a\nprint(a, b)`, line: 3, fix: 'temp = a   # puis a = b, puis b = temp', rule: 'py_assign_order', why: t('Après « a = b », l\'ancienne valeur de a est perdue. Il faut d\'abord la mettre de côté dans une troisième variable.') }; }),
  ],
  5: [
    W((r) => { const L = r.int(4, 12); const l = r.int(2, 9); return { task: t('Range la longueur {L} et la largeur {l} d\'un rectangle dans deux variables, puis affiche son aire et son périmètre (deux lignes), calculés à partir des variables.', { L, l }), starter: `longueur = ${L}\nlargeur = ${l}\n`, solution: `longueur = ${L}\nlargeur = ${l}\nprint(longueur * largeur)\nprint(2 * (longueur + largeur))`, tests: [{ stdin: [], has: [String(L * l), String(2 * (L + l))] }], hint: t('aire = longueur * largeur ; périmètre = 2 * (longueur + largeur).') }; }),
  ],
};

// ---------- input ----------
POOLS['py-input'] = {
  1: [
    P((r) => { const n = pick(r, NAMES); return { src: 'prenom = input("Ton prénom ? ")\nprint("Salut", prenom)', stdin: [n], wrong: [{ lines: [`Ton prénom ? ${n}`, 'Salut prenom'], rule: 'py_quotes' }, { lines: [`Salut ${n}`] }], why: t('input affiche la question, attend qu\'on tape une ligne et Entrée, puis range le texte tapé dans la variable.') }; }),
    A(() => [t('Que fait {c} ?', { c: code('ville = input("Ta ville ? ")') }), t('Il affiche la question, attend une réponse au clavier, et la range dans ville.'), [t('Il affiche « Ta ville ? » et continue sans attendre.'), t('Il range le texte « Ta ville ? » dans ville.'), t('Il demande à Python de deviner la ville.')], t('Le programme s\'arrête à input() jusqu\'à ce qu\'on appuie sur Entrée.')]),
  ],
  2: [
    P((r) => { const a = pick(r, NAMES); const b = pick(r, ['Lausanne', 'Sion', 'Genève', 'Bulle', 'Nyon']); return { src: 'nom = input("Nom ? ")\nville = input("Ville ? ")\nprint(nom, "habite à", ville)', stdin: [a, b], wrong: [{ lines: [`Nom ? ${a}`, `Ville ? ${b}`, `${b} habite à ${a}`] }, { lines: [`Nom ? ${a}`, `Ville ? ${b}`, 'nom habite à ville'], rule: 'py_quotes' }], why: t('Les réponses sont lues dans l\'ordre où le programme les demande.') }; }),
    P((r) => { const a = r.int(2, 9); return { src: 'n = input("Un nombre ? ")\nprint(n + n)', stdin: [String(a)], wrong: [{ lines: [`Un nombre ? ${a}`, `${2 * a}`], rule: 'py_input_text' }, { lines: [`Un nombre ? ${a}`, 'n + n'] }], why: t('input donne un texte. « + » entre deux textes les colle : "{a}" + "{a}" donne "{a}{a}".', { a }) }; }),
  ],
  3: [
    H((r) => { const n = pick(r, NAMES); return { goal: t('Le programme doit demander un prénom, puis afficher : Bienvenue {n}', { n }), source: 'prenom = ???\nprint("Bienvenue", prenom)', answer: 'input("Prénom ? ")', stdin: [n], options: ['print("Prénom ? ")', '"Prénom ? "', 'prenom'], why: t('C\'est input qui lit le clavier ; print ne fait qu\'afficher.') }; }),
    H((r) => { const n = pick(r, NAMES); return { goal: t('Le programme doit afficher le prénom tapé, suivi d\'un point d\'exclamation, sans espace : {n}!', { n }), source: 'prenom = input("Prénom ? ")\nprint(???)', answer: 'prenom + "!"', stdin: [n], options: [{ text: '"prenom!"', rule: 'py_quotes' }, 'prenom - "!"', 'prenom!'], why: t('« + » colle deux textes sans espace ; la virgule de print en met un.') }; }),
  ],
  4: [
    T((r) => { const n = pick(r, NAMES); return { src: 'a = input("Prénom ? ")\nprint("Bonjour " + a + " !")\nprint(a + a)', stdin: [n] }; }),
    B(() => ({ goal: t('Ce programme devrait demander un animal et dire : J\'aime les chats (si on tape chats).'), src: 'animal = input("Ton animal préféré ? ")\nprint("J\'aime les", "animal")', stdin: ['chats'], line: 2, fix: 'print("J\'aime les", animal)', rule: 'py_quotes', why: t('Entre guillemets, "animal" est le mot animal, pas la variable.') })),
  ],
  5: [
    W(() => ({ task: t('Écris un programme qui demande le prénom, puis la couleur préférée, et affiche une phrase qui contient les deux (par exemple : « Léa aime le bleu »).'), solution: 'prenom = input("Prénom ? ")\ncouleur = input("Couleur préférée ? ")\nprint(prenom, "aime le", couleur)', tests: [{ stdin: ['Léa', 'bleu'], has: ['Léa', 'bleu'] }, { stdin: ['Tom', 'vert'], has: ['Tom', 'vert'] }], hint: t('Deux input, chacun rangé dans sa variable, puis un print avec les deux variables.') })),
  ],
};

// ---------- conversions, f-strings ----------
POOLS['py-convert'] = {
  1: [
    P((r) => { const a = r.int(10, 15); return { src: 'age = int(input("Ton âge ? "))\nprint(age + 1)', stdin: [String(a)], wrong: [{ lines: [`Ton âge ? ${a}`, `${a}1`], rule: 'py_input_text' }, { lines: [`Ton âge ? ${a}`], error: 'TypeError', rule: 'py_input_text' }], why: t('int(…) transforme le texte "{a}" en nombre {a} : on peut alors calculer.', { a }) }; }),
    P((r) => { const a = r.int(10, 15); return { src: 'age = input("Ton âge ? ")\nprint(age + 1)', stdin: [String(a)], wrong: [{ lines: [`Ton âge ? ${a}`, `${a + 1}`], rule: 'py_input_text' }, { lines: [`Ton âge ? ${a}`, `${a}1`], rule: 'py_input_text' }], why: t('Sans int(…), age est le texte "{a}". Texte + nombre : Python refuse (TypeError).', { a }) }; }),
  ],
  2: [
    P((r) => { const n = pick(r, NAMES); const a = r.int(10, 15); return { src: `nom = "${n}"\nage = ${a}\nprint(f"{nom} a {age} ans")`, wrong: [{ lines: ['{nom} a {age} ans'] }, { lines: [`nom a age ans`], rule: 'py_quotes' }], why: t('Dans un texte précédé de f, chaque {…} est remplacé par la valeur de ce qu\'il contient.') }; }),
    P((r) => { const a = r.int(2, 9); const b = r.int(2, 9); return { src: `a = ${a}\nb = ${b}\nprint(f"{a} x {b} = {a * b}")`, wrong: [{ lines: [`${a} x ${b} = a * b`] }, { lines: ['{a} x {b} = {a * b}'] }], why: t('Entre les accolades, on peut mettre un calcul.') }; }),
    P((r) => { const a = r.int(2, 9); return { src: `n = ${a}\nprint("J'ai " + str(n) + " billes")\nprint("J'ai", n, "billes")`, wrong: [{ lines: [`J'ai n billes`, `J'ai ${a} billes`], rule: 'py_quotes' }, { error: 'TypeError', lines: [] }], why: t('str(n) transforme le nombre en texte, pour pouvoir le coller avec +. Avec des virgules, print s\'en charge.') }; }),
  ],
  3: [
    H((r) => { const a = r.int(3, 9); return { goal: t('Le programme doit lire un nombre et afficher son double ({v} si on tape {a}).', { a, v: 2 * a }), source: 'n = ???(input("Nombre ? "))\nprint(n * 2)', answer: 'int', stdin: [String(a)], options: [{ text: 'str', rule: 'py_input_text' }, 'print', 'input'], why: t('Sans int, "{a}" * 2 répète le texte : "{a}{a}".', { a }) }; }),
    H((r) => { const n = pick(r, NAMES); const a = r.int(11, 15); return { goal: t('Le programme doit afficher : {n} aura {v} ans l\'an prochain', { n, v: a + 1 }), source: `nom = "${n}"\nage = ${a}\nprint(???)`, answer: 'f"{nom} aura {age + 1} ans l\'an prochain"', options: ['"{nom} aura {age + 1} ans l\'an prochain"', 'f"nom aura age + 1 ans l\'an prochain"', { text: '"nom aura " + age + 1 + " ans l\'an prochain"', rule: 'py_input_text' }], why: t('Il faut le f devant les guillemets, et des accolades autour de chaque valeur.') }; }),
    H((r) => { const p = pick(r, ['2.50', '3.20', '1.80']); return { goal: t('Un prix avec des centimes ({p}) n\'est pas un entier. Le programme doit lire le prix et afficher le prix de 2 articles.', { p }), source: 'prix = ???(input("Prix ? "))\nprint(prix * 2)', answer: 'float', stdin: [p], options: ['int', 'str'], why: t('int("{p}") est une erreur : pour un nombre à virgule, c\'est float(…).', { p }) }; }),
  ],
  4: [
    B((r) => { const a = r.int(11, 15); return { goal: t('Ce programme devrait dire l\'âge dans 5 ans.'), src: 'age = input("Ton âge ? ")\nplus_tard = age + 5\nprint("Dans 5 ans :", plus_tard)', stdin: [String(a)], line: 1, fix: 'age = int(input("Ton âge ? "))', rule: 'py_input_text', why: t('L\'erreur éclate à la ligne 2, mais sa cause est à la ligne 1 : il manque int(…) autour de input.') }; }),
    B((r) => { const a = r.int(3, 9); return { goal: t('Ce programme devrait afficher : Tu as {a} points.', { a }), src: `points = ${a}\nprint("Tu as " + points + " points.")`, line: 2, fix: 'print(f"Tu as {points} points.")', rule: 'py_input_text', why: t('On ne colle pas un texte et un nombre avec +. Trois solutions : un f-string, str(points), ou des virgules.') }; }),
    T((r) => { const a = r.int(3, 9); const b = r.int(2, 9); return { src: 'a = int(input("a ? "))\nb = int(input("b ? "))\nprint(f"Somme : {a + b}")\nprint(f"Produit : {a * b}")', stdin: [String(a), String(b)] }; }),
  ],
  5: [
    W(() => ({ task: t('Écris un programme qui demande l\'année de naissance, puis affiche l\'âge en 2030 (2030 moins l\'année).'), solution: 'annee = int(input("Année de naissance ? "))\nprint(2030 - annee)', tests: [{ stdin: ['2013'], has: ['17'] }, { stdin: ['2010'], has: ['20'] }], hint: t('int(input(…)) pour lire un nombre, puis un calcul dans print.') })),
    W(() => ({ task: t('Écris un programme qui demande un prix (avec centimes) et une quantité (entière), puis affiche le total.'), solution: 'prix = float(input("Prix ? "))\nquantite = int(input("Quantité ? "))\nprint(prix * quantite)', tests: [{ stdin: ['2.5', '4'], has: ['10.0'] }, { stdin: ['1.5', '4'], has: ['6.0'] }], hint: t('float pour le prix, int pour la quantité.') })),
  ],
};

// ---------- reading an error ----------
const ERRS = [
  ['print(prnom)', 'prenom = "Léa"\nprint(prnom)', 'NameError', 'Un nom que Python ne connaît pas : souvent une faute de frappe, ou des guillemets oubliés.'],
  ['"3" + 4', 'n = "3"\nprint(n + 4)', 'TypeError', 'Une opération entre deux types qui ne vont pas ensemble : ici un texte et un nombre.'],
  ['int("douze")', 'n = int("douze")\nprint(n)', 'ValueError', 'Le bon type (un texte), mais une valeur impossible à convertir.'],
  ['10 / 0', 'a = 10\nb = 0\nprint(a / b)', 'ZeroDivisionError', 'Une division par zéro.'],
  ['print("a"', 'print("a"\nprint("b")', 'SyntaxError', 'Le programme est mal écrit : Python ne peut même pas commencer. Souvent une parenthèse, un guillemet ou un « : » oublié.'],
];
POOLS['py-errors'] = {
  1: [
    A((r) => { const e = pick(r, ERRS); return [t('Quelle erreur donne ce programme ?') + `<pre class="code-block py">${e[1].replace(/</g, '&lt;')}</pre>`, code(e[2]), ERRS.filter((x) => x[2] !== e[2]).slice(0, 3).map((x) => code(x[2])), t(e[3])]; }),
    A(() => [t('Un programme s\'arrête avec un message qui finit par {c}. Que faire en premier ?', { c: code('line 7') }), t('Regarder la ligne 7 du programme, et lire la dernière ligne du message.'), [t('Relancer le programme : l\'erreur va peut-être disparaître.'), t('Effacer le programme et recommencer.'), t('Chercher l\'erreur à la ligne 1.')], t('Un message d\'erreur se lit par la fin : la dernière ligne dit quelle erreur, « line … » dit où.')]),
  ],
  2: [
    P(() => ({ src: 'print("Début")\nprint(resultat)\nprint("Fin")', wrong: [{ lines: ['Début', 'resultat', 'Fin'], rule: 'py_quotes' }, { lines: [], error: 'NameError' }, { lines: ['Début', 'Fin'] }], why: t('Python exécute les lignes dans l\'ordre : ce qui précède l\'erreur s\'affiche, puis le programme s\'arrête. La suite n\'est jamais exécutée.') })),
    A(() => [t('Que veut dire {c} ?', { c: code('NameError') }), t('Le programme utilise un nom que Python ne connaît pas.'), [t('Le prénom tapé au clavier est faux.'), t('Le fichier porte un mauvais nom.'), t('Deux variables ont le même nom.')], t('Vérifie l\'orthographe du nom, les majuscules, et si la variable a bien reçu une valeur avant.')]),
  ],
  3: [
    B(() => ({ goal: t('Ce programme devrait afficher le prix de 3 pommes.'), src: 'prix = 2\nquantite = 3\nprint("Total :", prix * quantité)', line: 3, fix: 'print("Total :", prix * quantite)', why: t('quantité (avec accent) et quantite sont deux noms différents.') })),
    B(() => ({ goal: t('Ce programme devrait demander un nombre et afficher sa moitié.'), src: 'n = int(input("Nombre ? "))\nmoitie = n / 2\nprint("Moitié : " + moitie)', stdin: ['10'], line: 3, fix: 'print("Moitié :", moitie)', rule: 'py_input_text', why: t('TypeError à la ligne 3 : un texte et un nombre collés avec +.') })),
  ],
  4: [
    B(() => ({ goal: t('Ce programme devrait afficher Bonjour, puis Salut.'), src: 'print("Bonjour")\nprint("Salut)\nprint("Fin")', line: 2, fix: 'print("Salut")', why: t('Un guillemet ouvert doit être refermé sur la même ligne.') })),
    B(() => ({ goal: t('Ce programme devrait afficher la moyenne de 12 et 15.'), src: 'a = 12\nb = 15\nmoyenne = a + b / 2\nprint(moyenne)', line: 3, fix: 'moyenne = (a + b) / 2', why: t('Pas de message : le programme tourne et affiche 19.5. C\'est une erreur de logique, la plus sournoise : il faut vérifier le résultat soi-même.') })),
  ],
  5: [
    W(() => ({ task: t('Ce programme a trois erreurs. Corrige-le : il doit demander un nombre et afficher son triple.'), starter: 'nombre = input("Un nombre ? ")\ntriple = nombre * 3\nprint("Le triple est " + Triple)\n', solution: 'nombre = int(input("Un nombre ? "))\ntriple = nombre * 3\nprint("Le triple est", triple)', tests: [{ stdin: ['4'], has: ['12'] }, { stdin: ['10'], has: ['30'] }], hint: t('Lance-le et lis chaque message. Il manque une conversion, un nom a une majuscule en trop, et un texte est collé à un nombre.') })),
  ],
};

// ---------- if / else ----------
POOLS['py-if'] = {
  1: [
    P((r) => { const a = pick(r, [8, 11, 14, 16, 20]); return { src: `age = ${a}\nif age >= 12:\n    print("Tu peux entrer")\nelse:\n    print("Trop jeune")`, wrong: [{ lines: [a >= 12 ? 'Trop jeune' : 'Tu peux entrer'] }, { lines: ['Tu peux entrer', 'Trop jeune'], rule: 'py_elif_first' }], why: t('La condition est testée : si elle est vraie, le bloc du if s\'exécute ; sinon, celui du else. Jamais les deux.') }; }),
    P((r) => { const a = r.int(1, 9); return { src: `n = ${a}\nif n > 5:\n    print("grand")\nprint("fin")`, wrong: [{ lines: a > 5 ? ['fin'] : ['grand', 'fin'] }, { lines: a > 5 ? ['grand'] : [], rule: 'py_indent' }], why: t('« fin » n\'est pas décalé : il ne dépend pas du if, il s\'affiche toujours.') }; }),
  ],
  2: [
    P((r) => { const a = pick(r, [3, 5, 7]); const b = pick(r, [3, 5, 7]); return { src: `a = ${a}\nb = ${b}\nif a == b:\n    print("égaux")\nelse:\n    print("différents")`, wrong: [{ lines: [a === b ? 'différents' : 'égaux'] }, { lines: [], error: 'SyntaxError', rule: 'py_eq_assign' }], why: t('« == » compare deux valeurs et répond True ou False.') }; }),
    P((r) => { const a = r.int(1, 9); return { src: `n = ${a}\nif n > 5:\n    print("A")\n    print("B")\nprint("C")`, wrong: [{ lines: a > 5 ? ['C'] : ['A', 'B', 'C'] }, { lines: a > 5 ? ['A', 'B'] : ['B', 'C'], rule: 'py_indent' }, { lines: a > 5 ? ['A', 'C'] : ['B', 'C'], rule: 'py_indent' }], why: t('Les deux lignes décalées forment le bloc du if : elles s\'exécutent ensemble, ou pas du tout.') }; }),
    A(() => [t('Quel signe compare deux valeurs pour savoir si elles sont égales ?'), code('=='), [[code('='), 'py_eq_assign'], code('=>'), code('equals')], t('Un seul = range une valeur ; == pose la question « est-ce égal ? ». Différent s\'écrit !=.')]),
  ],
  3: [
    H((r) => { const s = pick(r, [40, 50, 60]); return { goal: t('Le programme doit afficher « Gagné » si le score atteint au moins {s}, sinon « Perdu ».', { s }), source: `score = int(input("Score ? "))\nif ???:\n    print("Gagné")\nelse:\n    print("Perdu")`, answer: `score >= ${s}`, cases: [[String(s)], [String(s - 1)], [String(s + 20)]], options: [`score > ${s}`, { text: `score = ${s}`, rule: 'py_eq_assign' }, `score <= ${s}`], why: t('« au moins {s} » : {s} compte aussi, donc >=.', { s }) }; }),
    H(() => ({ goal: t('Le programme doit dire « pair » ou « impair ».'), source: 'n = int(input("Nombre ? "))\nif ???:\n    print("pair")\nelse:\n    print("impair")', answer: 'n % 2 == 0', cases: [['4'], ['7'], ['10']], options: ['n / 2 == 0', { text: 'n % 2 = 0', rule: 'py_eq_assign' }, 'n == 2'], why: t('Pair : le reste de la division par 2 est 0.') })),
  ],
  4: [
    B(() => ({ goal: t('Ce programme devrait dire si le mot de passe est bon.'), src: 'mot = input("Mot de passe ? ")\nif mot = "python":\n    print("Bienvenue")\nelse:\n    print("Refusé")', stdin: ['python'], line: 2, fix: 'if mot == "python":', rule: 'py_eq_assign', why: t('Pour comparer : deux signes égal.') })),
    B(() => ({ goal: t('Ce programme devrait afficher « Il gèle » seulement quand la température est négative.'), src: 'temp = int(input("Température ? "))\nif temp < 0:\n    print("Attention")\nprint("Il gèle")', stdin: ['12'], line: 4, fix: '    print("Il gèle")', rule: 'py_indent', why: t('La ligne 4 n\'est pas décalée : elle ne fait pas partie du if et s\'affiche toujours.') })),
    B(() => ({ goal: t('Ce programme devrait dire si on est majeur.'), src: 'age = int(input("Âge ? "))\nif age >= 18\n    print("Majeur")\nelse:\n    print("Mineur")', stdin: ['20'], line: 2, fix: 'if age >= 18:', why: t('La ligne d\'un if se termine par deux points.') })),
  ],
  5: [
    W(() => ({ task: t('Écris un programme qui demande un nombre et affiche « positif » s\'il est plus grand que 0, sinon « pas positif ».'), solution: 'n = int(input("Nombre ? "))\nif n > 0:\n    print("positif")\nelse:\n    print("pas positif")', tests: [{ stdin: ['5'], stdout: 'positif' }, { stdin: ['-3'], stdout: 'pas positif' }, { stdin: ['0'], stdout: 'pas positif' }], hint: t('if n > 0: puis un print décalé ; else: puis l\'autre print décalé.') })),
    W(() => ({ task: t('Écris un programme qui demande deux nombres et affiche le plus grand des deux.'), solution: 'a = int(input("a ? "))\nb = int(input("b ? "))\nif a > b:\n    print(a)\nelse:\n    print(b)', tests: [{ stdin: ['3', '8'], stdout: '8' }, { stdin: ['9', '2'], stdout: '9' }, { stdin: ['5', '5'], stdout: '5' }] })),
  ],
};

// ---------- elif ----------
const ticket = (age) => (age < 6 ? 'gratuit' : age < 16 ? 'tarif réduit' : 'plein tarif');
POOLS['py-elif'] = {
  1: [
    P((r) => { const a = pick(r, [4, 9, 15, 16, 30]); return { src: `age = ${a}\nif age < 6:\n    print("gratuit")\nelif age < 16:\n    print("tarif réduit")\nelse:\n    print("plein tarif")`, wrong: [{ lines: [ticket(a < 6 ? 10 : a < 16 ? 30 : 10)] }, { lines: a < 6 ? ['gratuit', 'tarif réduit'] : ['tarif réduit', 'plein tarif'], rule: 'py_elif_first' }], why: t('Python teste les conditions dans l\'ordre et exécute seulement le premier bloc dont la condition est vraie.') }; }),
  ],
  2: [
    P((r) => { const n = pick(r, [3, 12, 25]); return { src: `n = ${n}\nif n > 0:\n    print("positif")\nelif n > 10:\n    print("grand")\nelse:\n    print("autre")`, wrong: [{ lines: n > 10 ? ['positif', 'grand'] : ['autre'], rule: 'py_elif_first' }, { lines: ['grand'], rule: 'py_elif_first' }], why: t('n > 0 est vrai : Python s\'arrête là. Le elif n\'est même pas testé. L\'ordre des conditions compte !') }; }),
    P((r) => { const n = pick(r, [3, 12, 25]); return { src: `n = ${n}\nif n > 0:\n    print("positif")\nif n > 10:\n    print("grand")`, wrong: [{ lines: ['positif'], rule: 'py_elif_first' }, { lines: ['grand'] }, { lines: ['positif', 'grand'] }, { lines: [] }], why: t('Deux if séparés sont deux questions indépendantes : les deux sont testés. Avec elif, la deuxième n\'est posée que si la première est fausse.') }; }),
    P((r) => { const y = pick(r, [2023, 2024, 2025, 2028]); return { src: `annee = ${y}\nif annee % 4 == 0:\n    print("bissextile")\nelse:\n    print("normale")`, wrong: [{ lines: [y % 4 === 0 ? 'normale' : 'bissextile'] }], why: t('{y} % 4 vaut {v}.', { y, v: y % 4 }) }; }),
  ],
  3: [
    H(() => ({ goal: t('Le programme doit afficher « froid » en dessous de 10, « doux » de 10 à 24, « chaud » à partir de 25.'), source: 'temp = int(input("Température ? "))\nif temp < 10:\n    print("froid")\n???:\n    print("doux")\nelse:\n    print("chaud")', answer: 'elif temp < 25', cases: [['5'], ['10'], ['24'], ['25'], ['30']], options: ['if temp < 25', 'elif temp > 10', 'else temp < 25'], why: t('elif : « sinon, si… ». On arrive là seulement si temp n\'est pas en dessous de 10 ; il reste à vérifier qu\'il est en dessous de 25.') })),
    H(() => ({ goal: t('Note sur 6 : « très bien » dès 5, « suffisant » dès 4, sinon « insuffisant ». Complète la première condition.'), source: 'note = float(input("Note ? "))\nif ???:\n    print("très bien")\nelif note >= 4:\n    print("suffisant")\nelse:\n    print("insuffisant")', answer: 'note >= 5', cases: [['5.5'], ['5'], ['4.5'], ['3']], options: [{ text: 'note >= 4', rule: 'py_elif_first' }, 'note > 5', 'note == 5'], why: t('La condition la plus exigeante en premier : sinon « note >= 4 » attraperait aussi les 5.') })),
  ],
  4: [
    B(() => ({ goal: t('Ce programme devrait donner la mention : « excellent » dès 90, « bien » dès 50, sinon « à revoir ».'), src: 'score = int(input("Score ? "))\nif score >= 50:\n    print("bien")\nelif score >= 90:\n    print("excellent")\nelse:\n    print("à revoir")', stdin: ['95'], line: 2, fix: 'if score >= 90:   # et « bien » dans le elif', rule: 'py_elif_first', why: t('95 >= 50 est vrai : Python s\'arrête au premier bloc et n\'atteint jamais « excellent ». Il faut tester 90 d\'abord.') })),
    T((r) => { const n = pick(r, [7, 15, 30]); return { src: `n = ${n}\nif n % 15 == 0:\n    print("FizzBuzz")\nelif n % 3 == 0:\n    print("Fizz")\nelif n % 5 == 0:\n    print("Buzz")\nelse:\n    print(n)` }; }),
  ],
  5: [
    W(() => ({ task: t('Prix du billet : gratuit avant 6 ans, 8 francs de 6 à 15 ans, 12 francs dès 16 ans. Écris un programme qui demande l\'âge et affiche le prix (0, 8 ou 12).'), solution: 'age = int(input("Âge ? "))\nif age < 6:\n    print(0)\nelif age < 16:\n    print(8)\nelse:\n    print(12)', tests: [{ stdin: ['4'], stdout: '0' }, { stdin: ['6'], stdout: '8' }, { stdin: ['15'], stdout: '8' }, { stdin: ['16'], stdout: '12' }, { stdin: ['40'], stdout: '12' }], hint: t('if age < 6, elif age < 16, else.') })),
    W(() => ({ task: t('Une année est bissextile si elle est divisible par 4, sauf les années divisibles par 100, qui ne le sont que si elles sont divisibles par 400. Écris un programme qui demande une année et affiche « oui » ou « non ».'), solution: 'a = int(input("Année ? "))\nif a % 400 == 0:\n    print("oui")\nelif a % 100 == 0:\n    print("non")\nelif a % 4 == 0:\n    print("oui")\nelse:\n    print("non")', tests: [{ stdin: ['2024'], stdout: 'oui' }, { stdin: ['2023'], stdout: 'non' }, { stdin: ['1900'], stdout: 'non' }, { stdin: ['2000'], stdout: 'oui' }], hint: t('Teste le cas le plus particulier en premier : % 400, puis % 100, puis % 4.') })),
  ],
};

// ---------- logic ----------
const B2 = (x) => (x ? 'True' : 'False');
POOLS['py-bool'] = {
  1: [
    P((r) => { const a = r.chance(0.5); const b = r.chance(0.5); return { src: `print(${B2(a)} and ${B2(b)})\nprint(${B2(a)} or ${B2(b)})`, wrong: [{ lines: [B2(a || b), B2(a && b)], rule: 'py_and_or' }, { lines: [B2(!(a && b)), B2(!(a || b))] }, { lines: [B2(a && b), B2(a && b)], rule: 'py_and_or' }, { lines: [B2(a || b), B2(a || b)], rule: 'py_and_or' }], why: t('and : vrai seulement si les deux le sont. or : vrai dès que l\'un des deux l\'est.') }; }),
    P((r) => { const a = r.int(1, 9); return { src: `n = ${a}\nprint(n > 3)\nprint(not n > 3)`, wrong: [{ lines: [B2(a <= 3), B2(a > 3)] }, { lines: ['n > 3', 'not n > 3'], rule: 'py_quotes' }], why: t('Une comparaison donne une valeur : True ou False. not l\'inverse.') }; }),
  ],
  2: [
    P((r) => { const age = pick(r, [10, 13, 16]); const acc = r.chance(0.5); return { src: `age = ${age}\naccompagne = ${B2(acc)}\nif age >= 12 or accompagne:\n    print("entre")\nelse:\n    print("reste dehors")`, wrong: [{ lines: [age >= 12 || acc ? 'reste dehors' : 'entre'], rule: 'py_and_or' }], why: t('or : il suffit qu\'une des deux conditions soit vraie.') }; }),
    P((r) => { const n = pick(r, [5, 15, 25]); return { src: `n = ${n}\nif n > 10 and n < 20:\n    print("entre 10 et 20")\nelse:\n    print("dehors")`, wrong: [{ lines: [n > 10 && n < 20 ? 'dehors' : 'entre 10 et 20'], rule: 'py_and_or' }], why: t('and : il faut que les deux conditions soient vraies en même temps.') }; }),
    A(() => [t('La porte est ouverte ET il fait nuit : l\'alarme sonne. Combien de lignes de la table de vérité (2 entrées) donnent « sonne » ?'), '1', [['3', 'py_and_or'], '2', '4'], t('Avec and, une seule ligne sur quatre est vraie : quand les deux entrées sont vraies. Avec or, trois lignes sur quatre.')]),
  ],
  3: [
    H(() => ({ goal: t('L\'alarme sonne si la porte est ouverte et qu\'il fait nuit. Entrées : « oui » ou « non ».'), source: 'porte = input("Porte ouverte ? ") == "oui"\nnuit = input("Nuit ? ") == "oui"\nif ???:\n    print("ALARME")\nelse:\n    print("calme")', answer: 'porte and nuit', cases: [['oui', 'oui'], ['oui', 'non'], ['non', 'oui'], ['non', 'non']], options: [{ text: 'porte or nuit', rule: 'py_and_or' }, 'not porte', 'porte == nuit'], why: t('Les quatre cas testés sont les quatre lignes de la table de vérité de and.') })),
    H(() => ({ goal: t('Le magasin est fermé le dimanche, et aussi les jours fériés. Entrées : le jour, puis « oui » ou « non » pour férié.'), source: 'jour = input("Jour ? ")\nferie = input("Férié ? ") == "oui"\nif ???:\n    print("fermé")\nelse:\n    print("ouvert")', answer: 'jour == "dimanche" or ferie', cases: [['dimanche', 'non'], ['lundi', 'oui'], ['lundi', 'non'], ['dimanche', 'oui']], options: [{ text: 'jour == "dimanche" and ferie', rule: 'py_and_or' }, 'jour == "dimanche"', 'not ferie'], why: t('Fermé dans l\'un OU l\'autre cas : or.') })),
  ],
  4: [
    T((r) => { const a = r.chance(0.5); const b = r.chance(0.5); return { src: `a = ${B2(a)}\nb = ${B2(b)}\nprint(a and b)\nprint(a or b)\nprint(not a)\nprint(a != b)` }; }),
    B(() => ({ goal: t('Ce programme devrait accepter un âge entre 6 et 12 ans compris.'), src: 'age = int(input("Âge ? "))\nif age >= 6 or age <= 12:\n    print("accepté")\nelse:\n    print("refusé")', stdin: ['40'], line: 2, fix: 'if age >= 6 and age <= 12:', rule: 'py_and_or', why: t('Avec or, la condition est toujours vraie (tout nombre est >= 6 ou <= 12). « Entre » veut dire les deux à la fois : and.') })),
  ],
  5: [
    W(() => ({ task: t('Table de vérité en programme : demande deux réponses « oui » ou « non » (bouton A, bouton B). La lampe s\'allume si un seul des deux boutons est enfoncé, pas les deux (c\'est le « ou exclusif »). Affiche « allumée » ou « éteinte ».'), solution: 'a = input("A ? ") == "oui"\nb = input("B ? ") == "oui"\nif a != b:\n    print("allumée")\nelse:\n    print("éteinte")', tests: [{ stdin: ['oui', 'non'], stdout: 'allumée' }, { stdin: ['non', 'oui'], stdout: 'allumée' }, { stdin: ['oui', 'oui'], stdout: 'éteinte' }, { stdin: ['non', 'non'], stdout: 'éteinte' }], hint: t('Écris d\'abord les quatre lignes de la table. « (a or b) and not (a and b) » marche ; « a != b » aussi.') })),
    W(() => ({ task: t('Un manège accepte les enfants qui mesurent au moins 120 cm, ou ceux d\'au moins 100 cm s\'ils sont accompagnés. Demande la taille, puis « oui » ou « non » (accompagné), et affiche « monte » ou « attends ».'), solution: 'taille = int(input("Taille ? "))\nacc = input("Accompagné ? ") == "oui"\nif taille >= 120 or (taille >= 100 and acc):\n    print("monte")\nelse:\n    print("attends")', tests: [{ stdin: ['130', 'non'], stdout: 'monte' }, { stdin: ['110', 'oui'], stdout: 'monte' }, { stdin: ['110', 'non'], stdout: 'attends' }, { stdin: ['90', 'oui'], stdout: 'attends' }] })),
  ],
};
