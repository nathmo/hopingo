// Python, second part: loops, modules (import, dir, help, random, time),
// texts, lists, functions, one's own module, and the projects.

import { predict, hole, bug, write, ask, pick, NAMES, code, t, show } from './kit.js';

// The secret the judge's seed (99) draws for random.randint(1, 100): the
// tests of the guessing game type it.
const secretOf = () => Number(show('import random\nprint(random.randint(1, 100))', { seed: 99 }).lines[0]);
const guessTests = () => { const s = secretOf(); return [{ stdin: [String(s - 1), String(s + 1), String(s)], has: ['plus grand', 'plus petit', 'gagné', '3'] }, { stdin: [String(s)], has: ['gagné', '1'] }]; };

const P = (f) => (s, l, r) => predict(s, l, r, f(r));
const T = (f) => (s, l, r) => predict(s, l, r, { ...f(r), typed: true });
const H = (f) => (s, l, r) => hole(s, l, r, f(r));
const B = (f) => (s, l, r) => bug(s, l, r, f(r));
const W = (f) => (s, l, r) => write(s, l, r, f(r));
const A = (f) => (s, l, r) => { const [q, right, wrongs, why] = f(r); return ask(s, l, r, q, right, wrongs, why); };
const seq = (a, b) => Array.from({ length: b - a }, (_, i) => String(a + i));

export const POOLS = {};

// ---------- for ----------
POOLS['py-for'] = {
  1: [
    P((r) => { const n = r.int(3, 5); return { src: `for i in range(${n}):\n    print(i)`, wrong: [{ lines: seq(1, n + 1), rule: 'py_range_end' }, { lines: seq(0, n + 1), rule: 'py_range_end' }, { lines: [String(n)] }], why: t('range({n}) donne {n} nombres : il commence à 0 et s\'arrête juste avant {n}.', { n }) }; }),
    P((r) => { const n = r.int(2, 4); return { src: `for i in range(${n}):\n    print("Hop")\nprint("Fin")`, wrong: [{ lines: [...Array(n).fill('Hop', 0, n).flatMap((x) => [x, 'Fin'])], rule: 'py_loop_body' }, { lines: ['Hop', 'Fin'] }, { lines: [...Array(n + 1).fill('Hop'), 'Fin'], rule: 'py_range_end' }], why: t('La ligne décalée se répète {n} fois. « Fin » n\'est pas décalé : une seule fois, après la boucle.', { n }) }; }),
  ],
  2: [
    P((r) => { const a = r.int(1, 3); const b = a + r.int(3, 4); return { src: `for i in range(${a}, ${b}):\n    print(i)`, wrong: [{ lines: seq(a, b + 1), rule: 'py_range_end' }, { lines: seq(0, b), rule: 'py_range_end' }, { lines: seq(a + 1, b + 1) }], why: t('range(a, b) va de a jusqu\'à b − 1.') }; }),
    P((r) => { const n = r.int(3, 5); return { src: `total = 0\nfor i in range(1, ${n + 1}):\n    total = total + i\nprint(total)`, wrong: [{ lines: seq(1, n + 1).map((_, k) => String(((k + 1) * (k + 2)) / 2)), rule: 'py_loop_body' }, { lines: [String((n * (n - 1)) / 2)], rule: 'py_range_end' }, { lines: [String(n)] }], why: t('total garde la somme en cours : à chaque tour, on lui ajoute i. Le print est après la boucle : une seule ligne.') }; }),
    P((r) => { const k = r.int(2, 5); return { src: `for i in range(1, 4):\n    print(i, "x", ${k}, "=", i * ${k})`, wrong: [{ src: `for i in range(0, 3):\n    print(i, "x", ${k}, "=", i * ${k})`, rule: 'py_range_end' }, { src: `for i in range(1, 5):\n    print(i, "x", ${k}, "=", i * ${k})`, rule: 'py_range_end' }], why: t('La variable i change à chaque tour : 1, puis 2, puis 3.') }; }),
  ],
  3: [
    H((r) => { const n = r.int(4, 8); return { goal: t('Le programme doit afficher les nombres de 1 à {n}.', { n }), source: `for i in ???:\n    print(i)`, answer: `range(1, ${n + 1})`, options: [{ text: `range(${n})`, rule: 'py_range_end' }, { text: `range(1, ${n})`, rule: 'py_range_end' }, `${n}`], why: t('Pour finir à {n}, il faut écrire {m} : range s\'arrête juste avant.', { n, m: n + 1 }) }; }),
    H(() => ({ goal: t('Le programme doit afficher la somme des nombres tapés (5 nombres).'), source: 'total = 0\nfor i in range(5):\n    n = int(input("Nombre ? "))\n    ???\nprint(total)', answer: 'total = total + n', stdin: ['3', '4', '10', '1', '2'], options: ['total = n', 'total + n', 'n = total + n'], why: t('Un accumulateur : on part de 0 et on ajoute à chaque tour.') })),
  ],
  4: [
    T((r) => { const n = r.int(3, 4); return { src: `for i in range(${n}):\n    print("*" * (i + 1))` }; }),
    B(() => ({ goal: t('Ce programme devrait afficher « Bravo » trois fois, puis « Fin » une seule fois.'), src: 'for i in range(3):\n    print("Bravo")\n    print("Fin")', line: 3, fix: 'print("Fin")', rule: 'py_loop_body', why: t('Décalé, « Fin » fait partie de la boucle. Pour l\'en sortir, on le ramène au bord.') })),
    B(() => ({ goal: t('Ce programme devrait afficher la table de 7, de 1 × 7 à 10 × 7.'), src: 'for i in range(10):\n    print(i * 7)', line: 1, fix: 'for i in range(1, 11):', rule: 'py_range_end', why: t('range(10) va de 0 à 9 : la table commencerait à 0 et s\'arrêterait à 63.') })),
  ],
  5: [
    W(() => ({ task: t('Écris un programme qui demande un nombre n, puis affiche sa table de multiplication : les 10 résultats de 1 × n à 10 × n, un par ligne.'), solution: 'n = int(input("Nombre ? "))\nfor i in range(1, 11):\n    print(i * n)', tests: [{ stdin: ['7'], stdout: '7\n14\n21\n28\n35\n42\n49\n56\n63\n70' }, { stdin: ['3'], stdout: '3\n6\n9\n12\n15\n18\n21\n24\n27\n30' }], hint: t('for i in range(1, 11): et dans la boucle, print(i * n).') })),
    W(() => ({ task: t('Écris un programme qui demande un nombre n et affiche la somme 1 + 2 + … + n.'), solution: 'n = int(input("n ? "))\ntotal = 0\nfor i in range(1, n + 1):\n    total = total + i\nprint(total)', tests: [{ stdin: ['100'], stdout: '5050' }, { stdin: ['4'], stdout: '10' }, { stdin: ['1'], stdout: '1' }], hint: t('Un total qui commence à 0, une boucle de 1 à n compris.') })),
  ],
};

// ---------- while ----------
POOLS['py-while'] = {
  1: [
    P((r) => { const n = r.int(3, 4); return { src: `n = ${n}\nwhile n > 0:\n    print(n)\n    n = n - 1\nprint("Décollage")`, wrong: [{ lines: [...seq(0, n + 1).reverse(), 'Décollage'] }, { lines: [String(n), 'Décollage'] }, { lines: [], error: 'limit', rule: 'py_while_forever' }], why: t('Tant que n > 0 est vrai, le bloc se répète. n diminue à chaque tour : la condition finit par être fausse.') }; }),
  ],
  2: [
    P((r) => { const a = r.int(2, 3); return { src: `x = 1\nwhile x < 20:\n    x = x * ${a}\nprint(x)`, wrong: [{ lines: [String(a === 2 ? 16 : 9)] }, { lines: ['20'] }, { lines: [], error: 'limit', rule: 'py_while_forever' }], why: t('La boucle s\'arrête au premier x qui n\'est plus inférieur à 20. On ne sait pas d\'avance combien de tours : c\'est pour ça qu\'on prend while.') }; }),
    P(() => ({ src: 'n = 3\nwhile n > 0:\n    print(n)\nprint("Fin")', wrong: [{ lines: ['3', '2', '1', 'Fin'], rule: 'py_while_forever' }, { lines: ['3', 'Fin'] }], ask: t('Que fait ce programme ?'), why: t('Rien ne change n dans la boucle : n > 0 reste vrai pour toujours. Dans un terminal, on arrête avec Ctrl+C.') })),
    A(() => [t('Quand choisir {w} plutôt que {f} ?', { w: code('while'), f: code('for') }), t('Quand on ne sait pas d\'avance combien de tours il faudra.'), [t('Quand on veut répéter exactement 10 fois.'), t('Quand on veut aller plus vite.'), t('Jamais : les deux font toujours la même chose.')], t('for : un nombre de tours connu. while : « tant que… », jusqu\'à ce qu\'une condition change.')]),
  ],
  3: [
    H(() => ({ goal: t('Le programme redemande le mot de passe tant qu\'il n\'est pas « sesame ».'), source: 'mot = input("Mot de passe ? ")\nwhile ???:\n    mot = input("Faux. Encore ? ")\nprint("Ouvert")', answer: 'mot != "sesame"', cases: [['a', 'b', 'sesame'], ['sesame']], options: ['mot == "sesame"', 'mot = "sesame"'], why: t('On reste dans la boucle tant que le mot est différent du bon.') })),
    H(() => ({ goal: t('Le programme compte combien de fois on peut diviser un nombre par 2 avant d\'arriver à 1 ou moins.'), source: 'n = int(input("Nombre ? "))\nfois = 0\nwhile n > 1:\n    n = n // 2\n    ???\nprint(fois)', answer: 'fois = fois + 1', cases: [['8'], ['20'], ['1']], options: ['fois = 1', 'fois + 1', 'n = n + 1'], why: t('Un compteur : il augmente de 1 à chaque tour.') })),
  ],
  4: [
    B(() => ({ goal: t('Ce programme devrait compter de 1 à 5.'), src: 'i = 1\nwhile i <= 5:\n    print(i)\ni = i + 1', line: 4, fix: '    i = i + 1', rule: 'py_while_forever', why: t('La ligne qui fait avancer i n\'est pas dans la boucle : i reste à 1 et le programme affiche 1 sans fin.') })),
    T(() => ({ src: 'total = 0\nn = 1\nwhile total < 10:\n    total = total + n\n    n = n + 1\nprint(n, total)' })),
  ],
  5: [
    W(() => ({ task: t('Écris un programme qui demande des nombres, encore et encore, jusqu\'à ce qu\'on tape 0. Il affiche alors la somme de tous les nombres tapés.'), solution: 'total = 0\nn = int(input("Nombre ? "))\nwhile n != 0:\n    total = total + n\n    n = int(input("Nombre ? "))\nprint(total)', tests: [{ stdin: ['5', '10', '2', '0'], stdout: '17' }, { stdin: ['0'], stdout: '0' }, { stdin: ['7', '0'], stdout: '7' }], hint: t('Lis un premier nombre avant la boucle ; dans la boucle, ajoute-le puis lis le suivant.') })),
    W(() => ({ task: t('Écris un programme qui demande un âge et le redemande tant qu\'il n\'est pas entre 0 et 120. À la fin, il affiche « merci ».'), solution: 'age = int(input("Âge ? "))\nwhile age < 0 or age > 120:\n    age = int(input("Âge ? "))\nprint("merci")', tests: [{ stdin: ['-5', '200', '12'], stdout: 'merci' }, { stdin: ['30'], stdout: 'merci' }], hint: t('while age < 0 or age > 120: on redemande.') })),
  ],
};

// ---------- import ----------
POOLS['py-import'] = {
  1: [
    A(() => [t('Que fait la ligne {c} ?', { c: code('import math') }), t('Elle va chercher un fichier de code déjà écrit, nommé math, et rend ses fonctions utilisables.'), [t('Elle télécharge Python depuis Internet.'), t('Elle crée une variable vide nommée math.'), t('Elle écrit « math » à l\'écran.')], t('Un module est un fichier Python écrit par d\'autres (ou par toi). import le charge : ensuite, ses fonctions s\'appellent avec son nom devant.')]),
    P((r) => { const a = pick(r, [9, 16, 25, 49]); return { src: `import math\nprint(math.sqrt(${a}))`, wrong: [{ lines: [String(Math.sqrt(a))], rule: 'py_int_division' }, { lines: [String(a * a)] }, { lines: [], error: 'NameError', rule: 'py_no_import' }], why: t('math.sqrt est la racine carrée. Elle renvoie un nombre à virgule.') }; }),
  ],
  2: [
    P((r) => { const a = pick(r, [9, 16, 25]); return { src: `print(math.sqrt(${a}))`, wrong: [{ lines: [String(Math.sqrt(a)) + '.0'], rule: 'py_no_import' }, { lines: [], error: 'SyntaxError' }], why: t('Sans « import math », le nom math n\'existe pas : NameError.') }; }),
    P((r) => { const a = pick(r, [9, 16, 25]); return { src: `import math\nprint(sqrt(${a}))`, wrong: [{ lines: [String(Math.sqrt(a)) + '.0'], rule: 'py_no_prefix' }, { lines: [], error: 'SyntaxError' }], why: t('Après « import math », la fonction s\'appelle math.sqrt : le nom du module, un point, le nom de la fonction.') }; }),
    P((r) => { const a = pick(r, [2.3, 4.7, 7.5]); return { src: `import math\nprint(math.floor(${a}))\nprint(math.ceil(${a}))`, wrong: [{ lines: [String(Math.ceil(a)), String(Math.floor(a))] }, { lines: [String(Math.round(a)), String(Math.round(a))] }], why: t('floor arrondit vers le bas, ceil vers le haut.') }; }),
  ],
  3: [
    H((r) => { const a = r.int(3, 6); const b = a + r.int(1, 4); return { goal: t('Le programme calcule l\'hypoténuse d\'un triangle rectangle de côtés {a} et {b}.', { a, b }), source: `???\nc = math.sqrt(${a} ** 2 + ${b} ** 2)\nprint(round(c, 2))`, answer: 'import math', options: [{ text: 'import sqrt', rule: 'py_no_prefix' }, 'math = 0', 'use math'], why: t('Avant d\'utiliser un module, on l\'importe, en haut du programme.') }; }),
    H(() => ({ goal: t('Le programme affiche l\'aire d\'un disque de rayon 5, arrondie.'), source: 'import math\nr = 5\nprint(round(??? * r ** 2))', answer: 'math.pi', options: [{ text: 'pi', rule: 'py_no_prefix' }, 'math.pi()', '3'], why: t('math.pi est une valeur rangée dans le module (pas une fonction : pas de parenthèses).') })),
  ],
  4: [
    B(() => ({ goal: t('Ce programme devrait afficher la racine carrée de 144.'), src: 'x = 144\nracine = math.sqrt(x)\nprint(racine)', line: 1, fix: 'import math   # à ajouter tout en haut, avant x = 144', rule: 'py_no_import', why: t('L\'erreur apparaît à la ligne 2, mais ce qui manque est tout en haut : « import math ».') })),
    B(() => ({ goal: t('Ce programme devrait arrondir 7.8 vers le bas.'), src: 'import math\nx = 7.8\nprint(floor(x))', line: 3, fix: 'print(math.floor(x))', rule: 'py_no_prefix', why: t('floor vit dans le module math : math.floor.') })),
    T(() => ({ src: 'from math import sqrt, pi\nprint(sqrt(81))\nprint(round(pi, 2))', hint: t('« from math import sqrt » apporte le nom sqrt directement : pas besoin de « math. » devant.') })),
  ],
  5: [
    W(() => ({ task: t('Écris un programme qui demande les deux côtés de l\'angle droit d\'un triangle rectangle, et affiche l\'hypoténuse (avec math.sqrt).'), solution: 'import math\na = float(input("a ? "))\nb = float(input("b ? "))\nprint(math.sqrt(a ** 2 + b ** 2))', tests: [{ stdin: ['3', '4'], has: ['5.0'] }, { stdin: ['6', '8'], has: ['10.0'] }], hint: t('import math en haut ; c = math.sqrt(a ** 2 + b ** 2).') })),
  ],
};

// ---------- what is in a module: dir, help, random, time ----------
POOLS['py-modules'] = {
  1: [
    A(() => [t('Comment obtenir la liste de tout ce que contient le module math ?'), code('dir(math)'), [code('list(math)'), code('print(math)'), code('math.all()')], t('dir(module) renvoie la liste de tous ses noms. help(math.sqrt) explique une fonction en particulier.')]),
    A(() => [t('Que fait {c} ?', { c: code('random.randint(1, 6)') }), t('Il renvoie un entier au hasard entre 1 et 6, les deux compris.'), [t('Il renvoie toujours 1 puis 6.'), t('Il renvoie un entier au hasard entre 1 et 5.'), t('Il affiche six nombres.')], t('Comme un dé. Chaque appel donne un nouveau tirage.')]),
  ],
  2: [
    P(() => ({ src: 'import math\nnoms = dir(math)\nprint("sqrt" in noms)\nprint("racine" in noms)', wrong: [{ lines: ['True', 'True'] }, { lines: ['False', 'False'] }], why: t('dir(math) est une liste de textes : les noms de tout ce que le module contient. sqrt y est ; « racine » n\'existe pas.') })),
    P(() => ({ src: 'import time\ndebut = time.time()\ntime.sleep(2)\nfin = time.time()\nprint(round(fin - debut))', wrong: [{ lines: ['0'] }, { lines: ['2000'] }], why: t('time.time() donne l\'heure en secondes. La différence de deux lectures est une durée.') })),
    A(() => [t('Un programme commence par {c}. Comment tirer un dé ?', { c: code('from random import randint') }), code('randint(1, 6)'), [[code('random.randint(1, 6)'), 'py_no_prefix'], code('from randint(1, 6)'), code('random(1, 6)')], t('« from random import randint » apporte seulement le nom randint. Le nom random, lui, n\'existe pas dans le programme.')]),
  ],
  3: [
    H(() => ({ goal: t('Le programme tire un dé et dit si c\'est un six. (Ici le hasard est fixé pour le test.)'), source: 'import random\nde = ???\nif de == 6:\n    print("Six !")\nelse:\n    print("Raté")', answer: 'random.randint(1, 6)', options: [{ text: 'randint(1, 6)', rule: 'py_no_prefix' }, 'random(1, 6)', 'random.dice()'], why: t('Le module, un point, la fonction.') })),
    H(() => ({ goal: t('Le programme affiche l\'aide de la fonction randint.'), source: 'import random\n???', answer: 'help(random.randint)', options: ['dir(random.randint)', 'random.help()', 'print(randint)'], why: t('help(…) affiche le mode d\'emploi ; dir(…) la liste des noms.') })),
  ],
  4: [
    B(() => ({ goal: t('Ce programme devrait choisir un prénom au hasard dans la liste.'), src: 'import random\nprenoms = ["Léa", "Tom", "Mia"]\nelu = random.choose(prenoms)\nprint(elu)', line: 3, fix: 'elu = random.choice(prenoms)', why: t('AttributeError : le module random n\'a pas de fonction choose. dir(random) donne les vrais noms : c\'est choice.') })),
    B(() => ({ goal: t('Ce programme devrait mesurer le temps de réponse.'), src: 'import time\ndebut = time.time()\nreponse = input("7 x 8 ? ")\nduree = time() - debut\nprint(round(duree))', stdin: ['56'], line: 4, fix: 'duree = time.time() - debut', why: t('time est le module ; la fonction s\'appelle time.time(). Un module ne s\'appelle pas avec des parenthèses.') })),
  ],
  5: [
    W(() => ({ task: t('Écris un programme qui lance deux dés (random.randint) et affiche leur somme. Le test vérifie que la somme est entre 2 et 12, sur plusieurs lancers.'), solution: 'import random\na = random.randint(1, 6)\nb = random.randint(1, 6)\nprint(a + b)', tests: [{ expr: '2 <= a + b <= 12', expect: 'True' }, { expr: '1 <= a <= 6 and 1 <= b <= 6', expect: 'True' }], starter: 'import random\na = \nb = \nprint(a + b)\n', hint: t('Range chaque dé dans une variable : a et b.') })),
    W(() => ({ task: t('Chronomètre de calcul mental : le programme pose « 7 x 8 ? », lit la réponse, puis affiche « juste » ou « faux ». Il affiche aussi le nombre de secondes écoulées (arrondi avec round).'), solution: 'import time\ndebut = time.time()\nrep = int(input("7 x 8 ? "))\nduree = round(time.time() - debut)\nif rep == 56:\n    print("juste")\nelse:\n    print("faux")\nprint(duree)', tests: [{ stdin: ['56'], has: ['juste'] }, { stdin: ['54'], has: ['faux'] }], hint: t('time.time() avant la question, time.time() après : la différence est la durée.') })),
  ],
};

// ---------- texts ----------
POOLS['py-str'] = {
  1: [
    P((r) => { const w = pick(r, ['Python', 'Bonjour', 'clavier', 'souris']); return { src: `mot = "${w}"\nprint(len(mot))\nprint(mot[0])`, wrong: [{ lines: [String(w.length), w[1]], rule: 'py_index_zero' }, { lines: [String(w.length - 1), w[0]] }], why: t('len compte les caractères. Le premier a l\'indice 0.') }; }),
    P((r) => { const a = pick(r, ['Bon', 'Sa', 'Ca']); const b = pick(r, ['jour', 'lut', 'rte']); return { src: `a = "${a}"\nb = "${b}"\nprint(a + b)\nprint(a * 2)`, wrong: [{ lines: [`${a} ${b}`, `${a} ${a}`] }, { lines: [`${a}${b}`], error: 'TypeError' }], why: t('« + » colle deux textes, sans espace. « * 2 » répète le texte.') }; }),
  ],
  2: [
    P((r) => { const w = pick(r, ['Python', 'Bonjour', 'clavier']); const i = r.int(1, 3); return { src: `mot = "${w}"\nprint(mot[${i}])\nprint(mot[-1])`, wrong: [{ lines: [w[i - 1], w[w.length - 1]], rule: 'py_index_zero' }, { lines: [w[i], w[0]] }], why: t('Les indices commencent à 0. L\'indice −1 désigne le dernier caractère.') }; }),
    P((r) => { const w = pick(r, ['Python', 'Bonjour', 'clavier']); return { src: `mot = "${w}"\nprint(mot[0:3])\nprint(mot[3:])`, wrong: [{ lines: [w.slice(0, 4), w.slice(4)], rule: 'py_slice_end' }, { lines: [w.slice(1, 4), w.slice(3)], rule: 'py_index_zero' }], why: t('mot[0:3] : les indices 0, 1 et 2 (3 caractères). mot[3:] : de l\'indice 3 jusqu\'au bout.') }; }),
    P((r) => { const w = pick(r, ['Python', 'Bonjour']); return { src: `mot = "${w}"\nprint(mot[${w.length}])`, wrong: [{ lines: [w[w.length - 1]], rule: 'py_index_zero' }, { lines: [''] }], why: t('Le dernier indice est len(mot) − 1. Au-delà : IndexError.') }; }),
  ],
  3: [
    H((r) => { const w = pick(r, NAMES); return { goal: t('Le programme affiche la première lettre du prénom tapé.'), source: 'prenom = input("Prénom ? ")\nprint(???)', answer: 'prenom[0]', stdin: [w], options: [{ text: 'prenom[1]', rule: 'py_index_zero' }, 'prenom(0)', 'prenom.0'], why: t('Des crochets, et l\'indice 0 pour le premier.') }; }),
    H(() => ({ goal: t('Le programme affiche les trois premières lettres du mot tapé.'), source: 'mot = input("Mot ? ")\nprint(???)', answer: 'mot[0:3]', stdin: ['ordinateur'], options: [{ text: 'mot[0:2]', rule: 'py_slice_end' }, { text: 'mot[1:3]', rule: 'py_index_zero' }, 'mot[3]'], why: t('De l\'indice 0 à l\'indice 3 non compris : 3 caractères.') })),
  ],
  4: [
    T((r) => { const w = pick(r, ['ordinateur', 'programme']); return { src: `mot = "${w}"\nprint(len(mot))\nprint(mot[0] + mot[-1])\nprint(mot[2:5])\nprint(mot[::-1])`, hint: t('mot[::-1] lit le texte à l\'envers.') }; }),
    B(() => ({ goal: t('Ce programme devrait afficher la dernière lettre du mot.'), src: 'mot = input("Mot ? ")\nn = len(mot)\nprint(mot[n])', stdin: ['chat'], line: 3, fix: 'print(mot[n - 1])', rule: 'py_index_zero', why: t('Avec 4 lettres, les indices vont de 0 à 3.') })),
  ],
  5: [
    W(() => ({ task: t('Écris un programme qui demande un prénom et affiche ses initiales façon « L. » : la première lettre suivie d\'un point. Puis, sur une deuxième ligne, le nombre de lettres du prénom.'), solution: 'p = input("Prénom ? ")\nprint(p[0] + ".")\nprint(len(p))', tests: [{ stdin: ['Léa'], stdout: 'L.\n3' }, { stdin: ['Yanis'], stdout: 'Y.\n5' }] })),
    W(() => ({ task: t('Un palindrome se lit pareil dans les deux sens (« radar », « kayak »). Écris un programme qui demande un mot et affiche « oui » si c\'est un palindrome, sinon « non ».'), solution: 'mot = input("Mot ? ")\nif mot == mot[::-1]:\n    print("oui")\nelse:\n    print("non")', tests: [{ stdin: ['radar'], stdout: 'oui' }, { stdin: ['python'], stdout: 'non' }, { stdin: ['kayak'], stdout: 'oui' }], hint: t('mot[::-1] donne le mot à l\'envers.') })),
  ],
};

// ---------- texts in loops, methods ----------
POOLS['py-strloop'] = {
  1: [
    P((r) => { const w = pick(r, ['oui', 'bal', 'sac']); return { src: `for lettre in "${w}":\n    print(lettre)`, wrong: [{ lines: [w] }, { lines: ['0', '1', '2'] }], why: t('for parcourt un texte caractère par caractère.') }; }),
    P((r) => { const w = pick(r, ['Bonjour', 'Salut']); return { src: `mot = "${w}"\nprint(mot.upper())\nprint(mot)`, wrong: [{ lines: [w.toUpperCase(), w.toUpperCase()] }, { lines: [w, w] }], why: t('mot.upper() fabrique un nouveau texte en majuscules ; mot lui-même ne change pas.') }; }),
  ],
  2: [
    P((r) => { const w = pick(r, ['banane', 'ananas', 'cascade']); return { src: `mot = "${w}"\ncompte = 0\nfor lettre in mot:\n    if lettre == "a":\n        compte = compte + 1\nprint(compte)`, wrong: [{ lines: [String(w.length)] }, { lines: seq(1, w.split('a').length), rule: 'py_loop_body' }], why: t('Un compteur, qui n\'augmente que quand la lettre est un « a ».') }; }),
    P((r) => { const w = pick(r, ['banane', 'ananas']); return { src: `mot = "${w}"\nprint(mot.count("a"))\nprint(mot.replace("a", "o"))\nprint("n" in mot)`, wrong: [{ lines: [String(w.split('a').length - 1), w, 'True'] }, { lines: [String(w.length), w.replace(/a/g, 'o'), 'True'] }], why: t('Les textes ont leurs propres fonctions (des « méthodes »), appelées avec un point : mot.count(…), mot.replace(…).') }; }),
  ],
  3: [
    H(() => ({ goal: t('Le programme compte les voyelles du mot tapé.'), source: 'mot = input("Mot ? ")\nn = 0\nfor c in mot:\n    if ???:\n        n = n + 1\nprint(n)', answer: 'c in "aeiouy"', cases: [['ordinateur'], ['python'], ['zzz']], options: ['c == "aeiouy"', '"aeiouy" in c', 'c in mot'], why: t('« c in "aeiouy" » : est-ce que le caractère c fait partie de ces lettres ?') })),
    H(() => ({ goal: t('Le programme affiche le mot tapé en majuscules.'), source: 'mot = input("Mot ? ")\nprint(???)', answer: 'mot.upper()', stdin: ['salut'], options: ['upper(mot)', 'mot.upper', 'MOT'], why: t('Une méthode s\'appelle avec un point après la valeur, et des parenthèses.') })),
  ],
  4: [
    T(() => ({ src: 'resultat = ""\nfor c in "abc":\n    resultat = c + resultat\nprint(resultat)', hint: t('À chaque tour, la nouvelle lettre est collée devant.') })),
    B(() => ({ goal: t('Ce programme devrait compter les « e » du mot.'), src: 'mot = input("Mot ? ")\nfor c in mot:\n    n = 0\n    if c == "e":\n        n = n + 1\nprint(n)', stdin: ['etre'], line: 3, fix: 'n = 0   # avant la boucle, pas dedans', rule: 'py_loop_body', why: t('Dans la boucle, n est remis à 0 à chaque lettre. Un compteur se prépare avant la boucle.') })),
  ],
  5: [
    W(() => ({ task: t('Machine à code secret (chiffre de César) : demande un mot en minuscules, sans accents, et affiche le mot où chaque lettre est remplacée par la suivante dans l\'alphabet (a → b, …, z → a).'), solution: 'alphabet = "abcdefghijklmnopqrstuvwxyz"\nmot = input("Mot ? ")\ncode = ""\nfor c in mot:\n    i = alphabet.find(c)\n    code = code + alphabet[(i + 1) % 26]\nprint(code)', tests: [{ stdin: ['abc'], stdout: 'bcd' }, { stdin: ['zoo'], stdout: 'app' }, { stdin: ['python'], stdout: 'qzuipo' }], starter: 'alphabet = "abcdefghijklmnopqrstuvwxyz"\nmot = input("Mot ? ")\n', hint: t('alphabet.find(c) donne la position de la lettre ; la suivante est à la position (i + 1) % 26.') })),
    W(() => ({ task: t('Écris un programme qui demande une phrase et affiche le nombre de voyelles (a, e, i, o, u, y) qu\'elle contient.'), solution: 'p = input("Phrase ? ")\nn = 0\nfor c in p:\n    if c in "aeiouy":\n        n = n + 1\nprint(n)', tests: [{ stdin: ['bonjour le monde'], stdout: '6' }, { stdin: ['python'], stdout: '2' }, { stdin: ['zzz'], stdout: '0' }] })),
  ],
};

// ---------- lists ----------
POOLS['py-list'] = {
  1: [
    P((r) => { const L = [r.int(2, 6), r.int(3, 6), r.int(4, 6)]; return { src: `notes = [${L.join(', ')}]\nprint(notes[0])\nprint(len(notes))`, wrong: [{ lines: [String(L[1]), '3'], rule: 'py_index_zero' }, { lines: [String(L[0]), '2'] }], why: t('Une liste range plusieurs valeurs dans l\'ordre. Comme pour les textes, on compte à partir de 0.') }; }),
    P(() => ({ src: 'fruits = ["pomme", "poire"]\nfruits.append("kiwi")\nprint(fruits)\nprint(len(fruits))', wrong: [{ lines: ["['pomme', 'poire']", '2'] }, { lines: ["['kiwi', 'pomme', 'poire']", '3'] }], why: t('append ajoute un élément à la fin de la liste.') })),
  ],
  2: [
    P((r) => { const L = [r.int(2, 9), r.int(10, 19), r.int(2, 9), r.int(1, 9)]; return { src: `nombres = [${L.join(', ')}]\nprint(sum(nombres))\nprint(max(nombres))\nprint(nombres[-1])`, wrong: [{ lines: [String(L.length), String(Math.max(...L)), String(L[3])] }, { lines: [String(L.reduce((a, b) => a + b)), String(Math.max(...L)), String(L[0])] }], why: t('sum additionne, max donne le plus grand, [-1] le dernier.') }; }),
    P((r) => { const L = [r.int(2, 5), r.int(6, 9), r.int(1, 4)]; const v = r.int(10, 20); return { src: `L = [${L.join(', ')}]\nL[1] = ${v}\nprint(L)\nprint(${L[1]} in L)`, wrong: [{ lines: [`[${v}, ${L[1]}, ${L[2]}]`, 'True'], rule: 'py_index_zero' }, { lines: [`[${L.join(', ')}]`, 'True'] }], why: t('L[1] = … remplace le deuxième élément. « in » dit si une valeur est dans la liste.') }; }),
  ],
  3: [
    H(() => ({ goal: t('Le programme lit trois prénoms et les range dans une liste, puis l\'affiche.'), source: 'liste = []\nfor i in range(3):\n    p = input("Prénom ? ")\n    ???\nprint(liste)', answer: 'liste.append(p)', stdin: ['Léa', 'Tom', 'Mia'], options: ['liste = p', 'liste + p', 'append(liste, p)'], why: t('On part d\'une liste vide et on ajoute à la fin, à chaque tour.') })),
    H((r) => { const L = [r.int(3, 6), r.int(3, 6), r.int(3, 6), r.int(3, 6)]; return { goal: t('Le programme affiche la moyenne des notes.'), source: `notes = [${L.join(', ')}]\nprint(???)`, answer: 'sum(notes) / len(notes)', options: ['sum(notes) / 2', 'len(notes) / sum(notes)', 'notes / 4'], why: t('La somme divisée par le nombre de notes ; len s\'adapte si la liste change.') }; }),
  ],
  4: [
    T(() => ({ src: 'L = [5, 3, 8]\nL.append(1)\nL[0] = L[0] + L[1]\nprint(L)\nprint(len(L), sum(L))' })),
    B(() => ({ goal: t('Ce programme devrait afficher le dernier élément de la liste.'), src: 'jours = ["lundi", "mardi", "mercredi"]\nn = len(jours)\nprint(jours[n])', line: 3, fix: 'print(jours[n - 1])', rule: 'py_index_zero', why: t('3 éléments : indices 0, 1, 2. jours[3] n\'existe pas (IndexError).') })),
  ],
  5: [
    W(() => ({ task: t('Écris un programme qui demande 4 notes (nombres à virgule possibles), les range dans une liste, puis affiche la meilleure note et la moyenne (deux lignes).'), solution: 'notes = []\nfor i in range(4):\n    notes.append(float(input("Note ? ")))\nprint(max(notes))\nprint(sum(notes) / len(notes))', tests: [{ stdin: ['4', '5', '6', '5'], stdout: '6.0\n5.0' }, { stdin: ['3.5', '4.5', '4', '4'], stdout: '4.5\n4.0' }], hint: t('Une liste vide, une boucle de 4 tours avec append, puis max et sum / len.') })),
  ],
};

// ---------- loops over lists ----------
POOLS['py-listloop'] = {
  1: [
    P(() => ({ src: 'for fruit in ["pomme", "kiwi"]:\n    print("J\'aime la", fruit)', wrong: [{ lines: ['J\'aime la fruit', 'J\'aime la fruit'], rule: 'py_quotes' }, { lines: ['J\'aime la pomme kiwi'] }], why: t('À chaque tour, la variable prend l\'élément suivant de la liste.') })),
  ],
  2: [
    P((r) => { const L = [r.int(3, 6), r.int(1, 3), r.int(4, 6), r.int(2, 4)]; return { src: `notes = [${L.join(', ')}]\nreussies = 0\nfor n in notes:\n    if n >= 4:\n        reussies = reussies + 1\nprint(reussies)`, wrong: [{ lines: [String(L.length)] }, { lines: [String(L.filter((x) => x > 4).length)] }], why: t('Un compteur avec une condition : on ne compte que les notes d\'au moins 4.') }; }),
    P((r) => { const L = [r.int(2, 9), r.int(2, 9), r.int(2, 9)]; return { src: `L = [${L.join(', ')}]\ngrand = L[0]\nfor x in L:\n    if x > grand:\n        grand = x\nprint(grand)`, wrong: [{ lines: [String(L[0])] }, { lines: [String(L[2])] }, { lines: [String(Math.min(...L))] }], why: t('On garde en mémoire le plus grand vu jusqu\'ici, et on le remplace dès qu\'on trouve mieux. C\'est ce que fait max.') }; }),
  ],
  3: [
    H(() => ({ goal: t('Le programme affiche chaque prénom de la liste précédé de « Salut ».'), source: 'prenoms = ["Léa", "Tom", "Mia"]\nfor ???:\n    print("Salut", p)', answer: 'p in prenoms', options: ['prenoms in p', 'p = prenoms', 'i in range(p)'], why: t('for variable in liste : la variable prend chaque élément, l\'un après l\'autre.') })),
    H(() => ({ goal: t('Le programme affiche le double de chaque nombre de la liste.'), source: 'nombres = [3, 7, 10]\nfor n in nombres:\n    ???', answer: 'print(n * 2)', options: ['print(nombres * 2)', 'print(n) * 2', 'n * 2'], why: t('Dans la boucle, n est un seul nombre de la liste.') })),
  ],
  4: [
    T(() => ({ src: 'mots = ["un", "deux", "trois"]\nfor i in range(len(mots)):\n    print(i, mots[i])\nprint(len(mots[2]))' })),
    B(() => ({ goal: t('Ce programme devrait afficher la somme des prix.'), src: 'prix = [3, 5, 2]\ntotal = 0\nfor p in prix:\n    total = p\nprint(total)', line: 4, fix: '    total = total + p', why: t('« total = p » remplace le total à chaque tour : il ne reste que le dernier prix.') })),
  ],
  5: [
    W(() => ({ task: t('Écris un programme qui demande des prénoms jusqu\'à ce qu\'on tape « fin », puis affiche le nombre de prénoms et le plus long (deux lignes).'), solution: 'liste = []\np = input("Prénom ? ")\nwhile p != "fin":\n    liste.append(p)\n    p = input("Prénom ? ")\nprint(len(liste))\nlong = ""\nfor x in liste:\n    if len(x) > len(long):\n        long = x\nprint(long)', tests: [{ stdin: ['Léa', 'Yanis', 'Tom', 'fin'], stdout: '3\nYanis' }, { stdin: ['Mia', 'fin'], stdout: '1\nMia' }], hint: t('Une boucle while qui remplit la liste, puis une boucle for qui cherche le plus long.') })),
  ],
};

// ---------- functions ----------
POOLS['py-def'] = {
  1: [
    P((r) => { const a = r.int(2, 9); return { src: `def double(x):\n    return x * 2\n\nprint(double(${a}))`, wrong: [{ lines: ['x * 2'] }, { lines: [String(a)] }, { lines: [], rule: 'py_def_not_called' }], why: t('double({a}) appelle la fonction : x vaut {a} dans la fonction, qui renvoie {v}.', { a, v: 2 * a }) }; }),
    P(() => ({ src: 'def bonjour():\n    print("Salut !")\n\nprint("Début")', wrong: [{ lines: ['Salut !', 'Début'], rule: 'py_def_not_called' }, { lines: ['Début', 'Salut !'], rule: 'py_def_not_called' }], why: t('def fabrique la fonction, sans l\'exécuter. Personne ne l\'appelle : « Salut ! » ne s\'affiche jamais.') })),
  ],
  2: [
    P((r) => { const a = r.int(2, 5); const b = r.int(2, 5); return { src: `def aire(longueur, largeur):\n    return longueur * largeur\n\na = aire(${a}, ${b})\nprint(a + 1)`, wrong: [{ lines: [String(a * b)] }, { lines: [String(a + b + 1)] }], why: t('La valeur renvoyée par return revient à l\'endroit de l\'appel : on peut la ranger et calculer avec.') }; }),
    P((r) => { const a = r.int(2, 9); return { src: `def double(x):\n    print(x * 2)\n\nresultat = double(${a})\nprint(resultat)`, wrong: [{ lines: [String(2 * a), String(2 * a)], rule: 'py_print_return' }, { lines: [String(2 * a)], rule: 'py_print_return' }], why: t('La fonction affiche {v}, mais ne renvoie rien : resultat vaut None. Pour récupérer une valeur, il faut return.', { v: 2 * a }) }; }),
    P(() => ({ src: 'def salue(prenom):\n    print("Salut", prenom)\n\nsalue("Léa")\nsalue("Tom")', wrong: [{ lines: ['Salut prenom', 'Salut prenom'], rule: 'py_quotes' }, { lines: ['Salut Léa'] }], why: t('Une fonction s\'écrit une fois et s\'appelle autant de fois qu\'on veut, avec des valeurs différentes.') })),
  ],
  3: [
    H(() => ({ goal: t('La fonction renvoie le prix avec une réduction de 10 francs.'), source: 'def reduit(prix):\n    ???\n\nprint(reduit(50))\nprint(reduit(30) + 1)', answer: 'return prix - 10', options: [{ text: 'print(prix - 10)', rule: 'py_print_return' }, 'prix - 10', 'return'], why: t('Le deuxième print fait un calcul avec le résultat : il faut un return.') })),
    H(() => ({ goal: t('Le programme affiche le carré de 7 en appelant la fonction.'), source: 'def carre(n):\n    return n * n\n\nprint(???)', answer: 'carre(7)', options: [{ text: 'carre', rule: 'py_def_not_called' }, 'def carre(7)', 'n * n'], why: t('Appeler : le nom, puis la valeur entre parenthèses.') })),
  ],
  4: [
    B(() => ({ goal: t('Ce programme devrait afficher 12 (le triple de 4).'), src: 'def triple(n):\n    resultat = n * 3\n\nprint(triple(4))', line: 2, fix: '    return n * 3', rule: 'py_print_return', why: t('La fonction calcule, mais ne renvoie rien : elle rend None. Il manque return.') })),
    B(() => ({ goal: t('Ce programme devrait afficher l\'aire d\'un rectangle de 3 sur 5.'), src: 'def aire(a, b):\n    return a * b\n\nprint(aire(3))', line: 4, fix: 'print(aire(3, 5))', why: t('La fonction attend deux valeurs ; l\'appel n\'en donne qu\'une (TypeError).') })),
    T(() => ({ src: 'def plus_grand(a, b):\n    if a > b:\n        return a\n    return b\n\nprint(plus_grand(3, 8))\nprint(plus_grand(9, 2) + 1)' })),
  ],
  5: [
    W(() => ({ task: t('Écris une fonction prix_billet(age) qui renvoie 0 avant 6 ans, 8 de 6 à 15 ans, 12 dès 16 ans. (Le test appelle ta fonction.)'), starter: 'def prix_billet(age):\n    ', solution: 'def prix_billet(age):\n    if age < 6:\n        return 0\n    elif age < 16:\n        return 8\n    else:\n        return 12', tests: [{ expr: 'prix_billet(4)', expect: '0' }, { expr: 'prix_billet(6)', expect: '8' }, { expr: 'prix_billet(15)', expect: '8' }, { expr: 'prix_billet(16)', expect: '12' }], hint: t('Comme le programme du billet, mais avec return à la place de print.') })),
    W(() => ({ task: t('Écris une fonction est_pair(n) qui renvoie True si n est pair, False sinon.'), starter: 'def est_pair(n):\n    ', solution: 'def est_pair(n):\n    return n % 2 == 0', tests: [{ expr: 'est_pair(4)', expect: 'True' }, { expr: 'est_pair(7)', expect: 'False' }, { expr: 'est_pair(0)', expect: 'True' }], hint: t('Une comparaison donne déjà True ou False : return n % 2 == 0.') })),
  ],
};

// ---------- one's own module ----------
const OUTILS = 'def double(x):\n    return x * 2\n\ndef salue(prenom):\n    print("Salut", prenom)\n';
POOLS['py-mymodule'] = {
  1: [
    P(() => ({ files: { 'outils.py': OUTILS }, src: 'import outils\nprint(outils.double(21))', ask: t('Deux fichiers dans le même dossier. On lance programme.py : qu\'affiche-t-il ?'), wrong: [{ lines: ['21'] }, { lines: [], error: 'NameError', rule: 'py_no_import' }], why: t('« import outils » va chercher le fichier outils.py à côté du programme. C\'est exactement ce que fait « import math », avec un fichier livré avec Python.') })),
    A(() => [t('Tu as écrit des fonctions dans le fichier {f}. Comment les utiliser dans un autre programme du même dossier ?', { f: code('outils.py') }), code('import outils'), [code('import outils.py'), code('open outils'), t('Il faut recopier les fonctions.')], t('Le nom du module est le nom du fichier, sans « .py ».')]),
  ],
  2: [
    P(() => ({ files: { 'outils.py': OUTILS }, src: 'import outils\noutils.salue("Mia")\nprint(double(4))', ask: t('On lance programme.py : qu\'affiche-t-il ?'), wrong: [{ lines: ['Salut Mia', '8'], rule: 'py_no_prefix' }, { lines: [], error: 'NameError' }], why: t('La première ligne marche. Puis « double » tout seul n\'existe pas : il faut écrire outils.double.') })),
    P(() => ({ files: { 'outils.py': OUTILS }, src: 'from outils import double\nprint(double(4))\nprint("double" in dir())', ask: t('On lance programme.py : qu\'affiche-t-il ?'), wrong: [{ lines: ['8', 'False'] }, { lines: [], error: 'NameError', rule: 'py_no_prefix' }], why: t('« from outils import double » apporte le nom double directement dans le programme.') })),
  ],
  3: [
    H(() => ({ files: { 'outils.py': OUTILS }, goal: t('programme.py utilise la fonction double du fichier outils.py.'), source: 'import outils\nprint(???)', answer: 'outils.double(8)', options: [{ text: 'double(8)', rule: 'py_no_prefix' }, 'outils.py.double(8)', 'outils(double(8))'], why: t('Le module, un point, la fonction.') })),
    H(() => ({ files: { 'geometrie.py': 'def aire_carre(c):\n    return c * c\n' }, goal: t('programme.py affiche l\'aire d\'un carré de côté 6, avec la fonction du fichier geometrie.py.'), source: '???\nprint(geometrie.aire_carre(6))', answer: 'import geometrie', options: ['import geometrie.py', 'import aire_carre', 'from geometrie'], why: t('Le nom du fichier sans .py.') })),
  ],
  4: [
    B(() => ({ files: { 'outils.py': OUTILS }, goal: t('programme.py devrait afficher 10.'), src: 'import outil\nprint(outil.double(5))', line: 1, fix: 'import outils', why: t('ModuleNotFoundError : aucun fichier outil.py dans le dossier. Le fichier s\'appelle outils.py.') })),
    A(() => [t('Ton fichier s\'appelle {f} et contient {c}. Que se passe-t-il ?', { f: code('random.py'), c: code('import random') }), t('Python importe ton propre fichier au lieu du vrai module random : rien ne marche.'), [t('Python choisit toujours le vrai module.'), t('Les deux sont fusionnés.'), t('Le fichier est effacé.')], t('Python cherche d\'abord dans le dossier du programme. Ne donne jamais à un fichier le nom d\'un module : pas de math.py, random.py, time.py.')]),
  ],
  5: [
    W(() => ({ task: t('Le fichier geometrie.py existe déjà (ci-dessus). Écris programme.py : il demande le côté d\'un carré et affiche son aire et son périmètre, en utilisant les fonctions du module.'), files: { 'geometrie.py': 'def aire_carre(c):\n    return c * c\n\ndef perimetre_carre(c):\n    return 4 * c\n' }, solution: 'import geometrie\nc = int(input("Côté ? "))\nprint(geometrie.aire_carre(c))\nprint(geometrie.perimetre_carre(c))', tests: [{ stdin: ['5'], stdout: '25\n20' }, { stdin: ['3'], stdout: '9\n12' }], hint: t('import geometrie, puis geometrie.aire_carre(c).') })),
  ],
};

// ---------- projects ----------
POOLS['py-projects'] = {
  1: [
    P(() => ({ src: 'secret = 7\nessai = int(input("Devine ? "))\nif essai == secret:\n    print("Gagné")\nelif essai < secret:\n    print("Plus grand")\nelse:\n    print("Plus petit")', stdin: ['5'], wrong: [{ lines: ['Devine ? 5', 'Plus petit'] }, { lines: ['Devine ? 5', 'Gagné'] }], why: t('5 est plus petit que 7 : le programme répond « Plus grand ».') })),
  ],
  2: [
    P(() => ({ src: 'secret = 7\nessai = 0\ncoups = 0\nwhile essai != secret:\n    essai = int(input("? "))\n    coups = coups + 1\nprint("Trouvé en", coups, "coups")', stdin: ['3', '9', '7'], wrong: [{ lines: ['? 3', '? 9', '? 7', 'Trouvé en 2 coups'] }, { lines: ['? 3', 'Trouvé en 1 coups'] }], why: t('La boucle tourne tant que l\'essai est faux, et compte chaque essai.') })),
  ],
  3: [
    H(() => ({ goal: t('Jeu du nombre secret : le programme doit donner un indice après chaque essai raté.'), source: 'secret = 42\nessai = int(input("? "))\nwhile essai != secret:\n    if ???:\n        print("plus grand")\n    else:\n        print("plus petit")\n    essai = int(input("? "))\nprint("gagné")', answer: 'essai < secret', cases: [['10', '50', '42'], ['42']], options: ['essai > secret', 'essai == secret'], why: t('Si l\'essai est trop petit, le secret est plus grand.') })),
  ],
  4: [
    B(() => ({ goal: t('Ce quiz devrait compter les bonnes réponses.'), src: 'score = 0\nrep = int(input("3 x 4 ? "))\nif rep == 12:\n    score + 1\nrep = int(input("5 x 5 ? "))\nif rep == 25:\n    score = score + 1\nprint("Score :", score)', stdin: ['12', '25'], line: 4, fix: '    score = score + 1', why: t('« score + 1 » calcule puis oublie. Pour changer score, il faut le =.') })),
  ],
  5: [
    W(() => ({ task: t('Jeu du nombre secret. Le secret est déjà choisi (variable secret). Ton programme demande un nombre ; tant que ce n\'est pas le secret, il affiche « plus grand » ou « plus petit » et redemande. À la fin, il affiche « gagné » puis le nombre d\'essais.'), starter: 'import random\nsecret = random.randint(1, 100)\n', solution: 'import random\nsecret = random.randint(1, 100)\nessais = 1\nn = int(input("? "))\nwhile n != secret:\n    if n < secret:\n        print("plus grand")\n    else:\n        print("plus petit")\n    n = int(input("? "))\n    essais = essais + 1\nprint("gagné")\nprint(essais)', tests: guessTests(), hint: t('Une boucle while n != secret ; dedans, un if pour l\'indice, puis un nouvel input.') })),
    W(() => ({ task: t('Quiz des tables : le programme pose 3 questions, « 6 x 7 ? », « 8 x 9 ? », « 7 x 7 ? », lit chaque réponse, et affiche à la fin le nombre de bonnes réponses.'), solution: 'score = 0\nif int(input("6 x 7 ? ")) == 42:\n    score = score + 1\nif int(input("8 x 9 ? ")) == 72:\n    score = score + 1\nif int(input("7 x 7 ? ")) == 49:\n    score = score + 1\nprint(score)', tests: [{ stdin: ['42', '72', '49'], stdout: '3' }, { stdin: ['42', '70', '49'], stdout: '2' }, { stdin: ['1', '2', '3'], stdout: '0' }] })),
    W(() => ({ task: t('Convertisseur binaire : demande un nombre entier positif et affiche son écriture en binaire, en divisant par 2 et en gardant les restes (sans utiliser bin). Exemple : 5 donne 101.'), solution: 'n = int(input("Nombre ? "))\nb = ""\nwhile n > 0:\n    b = str(n % 2) + b\n    n = n // 2\nprint(b)', tests: [{ stdin: ['5'], stdout: '101' }, { stdin: ['8'], stdout: '1000' }, { stdin: ['255'], stdout: '11111111' }, { stdin: ['1'], stdout: '1' }], hint: t('Le reste n % 2 est le dernier chiffre ; on le colle devant, puis on continue avec n // 2.') })),
  ],
};
