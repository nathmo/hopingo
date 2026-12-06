// The Python chapter: one unit on the map, from 9H. Problem first: each
// step brings the least syntax needed for a small program that does
// something. The terminal (where programs are run) is a side branch, and
// « import » has its own two steps: what a module is, and how to find out
// what it contains.
//
// These skills are `elective`: on the automatic path like the others, but
// a placement never counts them as known (an older student has not met
// Python because of his age). Texts are French, translated by localize()
// (js/i18n/en/python.js).

export const PY_UNIT = { id: 'python', title: 'Python : programmer', color: '#1971c2', ready: true };

export const c = (s) => `<code>${s}</code>`;
export const pre = (s) => `<pre class="code-block py">${s.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`;
const film = (src, stdin = []) => ({ id: 'py-trace', src, stdin });

const S = (id, prereqs, icon, title, desc, rule, anim) => ({
  id, unit: 'python', year: 9, elective: true, prereqs, icon, title, desc, intro: { rule, ...(anim ? { anim } : {}) },
});

// The Windows card: the same gestures in PowerShell.
const WINDOWS = `<details class="win-card"><summary>Et sous Windows ?</summary>
<p>Ouvre <b>PowerShell</b> (menu Démarrer, tape « powershell »). Presque tout est pareil :</p>
<table class="win-table"><tr><th>Linux</th><th>Windows (PowerShell)</th></tr>
<tr><td>${c('pwd')}, ${c('ls')}, ${c('cd')}, ${c('mkdir')}</td><td>les mêmes</td></tr>
<tr><td>${c('cat fichier.py')}</td><td>${c('cat fichier.py')} ou ${c('type fichier.py')}</td></tr>
<tr><td>${c('python3 jeu.py')}</td><td>${c('python jeu.py')} ou ${c('py jeu.py')}</td></tr>
<tr><td>${c('/home/eleve/projets')}</td><td>${c('C:\\Users\\eleve\\projets')} (des \\ au lieu des /)</td></tr>
<tr><td>↑, Tab, Ctrl+C</td><td>les mêmes</td></tr></table>
<p>Python est-il installé ? Tape ${c('python --version')}. Si Windows ouvre le Microsoft Store ou répond « introuvable », installe Python depuis python.org en cochant « Add Python to PATH ».</p></details>`;

export const PY_SKILLS = [
  S('py-print', [], '🖨️', 'Premier programme : print',
    'Faire écrire l\'ordinateur : du texte et des calculs.',
    `Un programme est une liste d'ordres, exécutés <b>dans l'ordre, de haut en bas</b>.<br>${c('print("Bonjour")')} écrit le texte entre guillemets, tel quel.<br>${c('print(3 + 4)')} sans guillemets : Python <b>calcule</b>, puis écrit 7.${pre('print("3 + 4")\nprint(3 + 4)')}La première ligne écrit <b>3 + 4</b>, la deuxième écrit <b>7</b>.`,
    film('print("Bonjour")\nprint("3 + 4")\nprint(3 + 4)')),
  S('py-calc', ['py-print'], '🧮', 'Python calculatrice',
    'Les opérations : + − * /, la division entière // et le reste %.',
    `${c('*')} multiplie, ${c('**')} est la puissance, ${c('/')} divise et donne toujours un nombre à virgule (${c('8 / 2')} → 4.0).<br>${c('//')} est la division entière et ${c('%')} son reste : ${c('17 // 5')} → 3 et ${c('17 % 5')} → 2 (17 = 3 · 5 + 2).<br>Les priorités sont celles des maths ; les parenthèses aussi.`),
  S('py-vars', ['py-calc'], '📦', 'Variables : des boîtes avec un nom',
    'Ranger une valeur, la relire, la changer.',
    `${c('age = 12')} range 12 dans une boîte nommée <b>age</b>. Le ${c('=')} n'est pas le « égal » des maths : il veut dire <b>« reçoit »</b>. Python calcule d'abord la droite, puis range.${pre('prix = 5\nprix = prix + 2\nprint(prix)')}La ligne 2 lit l'ancienne valeur (5), ajoute 2 et range 7 dans la même boîte.`,
    film('prix = 5\nquantite = 3\ntotal = prix * quantite\nprix = prix + 2\nprint(total)\nprint(prix)')),
  S('sh-nav', [], '📁', 'Le terminal : se déplacer',
    'pwd, ls, cd : savoir où l\'on est et aller ailleurs.',
    `Le terminal est une fenêtre où l'on tape des ordres. Il est toujours <b>dans un dossier</b>.<br>${c('pwd')} : où suis-je ? · ${c('ls')} : qu'y a-t-il ici ? · ${c('cd projets')} : entrer dans le dossier projets · ${c('cd ..')} : remonter d'un étage.<br>La touche <b>Tab</b> complète les noms ; la flèche <b>↑</b> rappelle la commande précédente.${WINDOWS}`,
    { id: 'sh-tree' }),
  S('sh-files', ['sh-nav'], '🗂️', 'Le terminal : fichiers et dossiers',
    'mkdir, touch, cat, cp, mv, rm.',
    `${c('mkdir python')} crée un dossier · ${c('touch essai.py')} crée un fichier vide · ${c('cat essai.py')} affiche son contenu.<br>${c('cp a.py b.py')} copie · ${c('mv a.py b.py')} déplace ou renomme · ${c('rm a.py')} supprime, <b>sans corbeille</b>.<br>Un chemin décrit la route : ${c('projets/jeu.py')} est le fichier jeu.py dans le dossier projets.${WINDOWS}`),
  S('sh-run', ['sh-nav', 'py-print'], '▶️', 'Lancer un programme',
    'python3 fichier.py : ce qu\'il affiche, ce qu\'il demande.',
    `Un programme Python est un fichier texte dont le nom finit par <b>.py</b>. Pour le lancer : aller dans son dossier, puis${pre('cd projets\npython3 jeu.py')}Ce que le programme écrit avec print apparaît dans le terminal ; quand il attend une réponse (input), on la tape puis Entrée.<br><b>Ctrl+C</b> arrête un programme qui ne s'arrête pas. « No such file or directory » : le fichier n'est pas dans ce dossier (${c('pwd')}, ${c('ls')}).${WINDOWS}`),
  S('py-input', ['py-vars'], '⌨️', 'Poser une question : input',
    'Un programme qui écoute : il lit ce qu\'on tape.',
    `${c('prenom = input("Ton prénom ? ")')} affiche la question, <b>attend</b> qu'on tape une réponse puis Entrée, et range cette réponse dans la variable.${pre('prenom = input("Ton prénom ? ")\nprint("Salut", prenom)')}Avec une virgule, print écrit plusieurs choses à la suite, séparées par une espace.`,
    film('prenom = input("Ton prénom ? ")\nville = input("Ta ville ? ")\nprint("Salut", prenom, "de", ville)', ['Léa', 'Sion'])),
  S('py-convert', ['py-input'], '🔢', 'Texte ou nombre ? int et float',
    'input donne toujours du texte : le convertir pour calculer.',
    `Ce que input renvoie est toujours un <b>texte</b>, même si on tape 12. Et "12" + "12" colle : "1212".<br>${c('int(...)')} transforme en nombre entier, ${c('float(...)')} en nombre à virgule, ${c('str(...)')} en texte.${pre('age = int(input("Ton âge ? "))\nprint("Dans 10 ans :", age + 10)')}Une f-string glisse des valeurs dans un texte : ${c('print(f"Tu as {age} ans")')}.`,
    film('age = int(input("Ton âge ? "))\nfutur = age + 10\nprint(f"Dans 10 ans : {futur} ans")', ['13'])),
  S('py-errors', ['py-convert'], '🐞', 'Lire un message d\'erreur',
    'La dernière ligne dit quoi, le numéro de ligne dit où.',
    `Quand Python ne comprend pas, il s'arrête et l'explique. On lit le message <b>par la fin</b> :<br>la dernière ligne donne le <b>type</b> d'erreur et la raison ; au-dessus, « line 3 » dit <b>où</b>.<br><b>NameError</b> : un nom inconnu (faute de frappe, guillemets oubliés) · <b>SyntaxError</b> : une ligne mal écrite (parenthèse, deux-points) · <b>TypeError</b> : un mélange impossible (texte + nombre) · <b>ValueError</b> : une valeur impossible (int("abc")).<br>Une erreur n'est pas une catastrophe : c'est Python qui t'aide.`),
  S('py-if', ['py-convert'], '🔀', 'Décider : if et else',
    'Faire une chose ou une autre, selon une condition.',
    `Une condition est une question dont la réponse est vrai ou faux : ${c('age >= 16')}, ${c('mot == "oui"')} (deux signes = pour comparer), ${c('n != 0')}.${pre('if age >= 16:\n    print("Scooter autorisé")\nelse:\n    print("Encore un peu de patience")')}Les <b>deux-points</b> ouvrent un bloc ; les lignes <b>décalées de 4 espaces</b> sont dans le bloc. Le décalage fait partie du langage.`,
    film('age = int(input("Ton âge ? "))\nif age >= 16:\n    print("Scooter autorisé")\nelse:\n    print("Patience")\nprint("Fin")', ['13'])),
  S('py-elif', ['py-if'], '🪜', 'Plusieurs cas : elif',
    'Trois cas ou plus, testés dans l\'ordre.',
    `${c('elif')} veut dire « sinon, si… ». Python teste les conditions <b>de haut en bas</b> et exécute <b>le premier</b> bloc dont la condition est vraie, puis saute tous les autres.${pre('if age < 6:\n    prix = 0\nelif age < 16:\n    prix = 8\nelse:\n    prix = 12')}L'ordre compte : un cas trop large placé en premier attrape tout.`,
    film('age = 10\nif age < 6:\n    prix = 0\nelif age < 16:\n    prix = 8\nelse:\n    prix = 12\nprint(prix)')),
  S('py-bool', ['py-if'], '🔣', 'Logique : and, or, not',
    'Combiner des conditions ; tables de vérité.',
    `${c('a and b')} est vrai seulement si <b>les deux</b> sont vrais. ${c('a or b')} est vrai dès que <b>l'un des deux</b> l'est. ${c('not a')} inverse.<br><table class="win-table"><tr><th>a</th><th>b</th><th>a and b</th><th>a or b</th></tr><tr><td>True</td><td>True</td><td>True</td><td>True</td></tr><tr><td>True</td><td>False</td><td>False</td><td>True</td></tr><tr><td>False</td><td>True</td><td>False</td><td>True</td></tr><tr><td>False</td><td>False</td><td>False</td><td>False</td></tr></table>Une condition vaut ${c('True')} ou ${c('False')} : on peut l'afficher avec print et la ranger dans une variable.`),
  S('py-for', ['py-if'], '🔁', 'Répéter : for et range',
    'Faire la même chose 10 fois sans l\'écrire 10 fois.',
    `${c('for i in range(5):')} répète le bloc décalé 5 fois ; i vaut 0, 1, 2, 3, 4 (range <b>commence à 0</b> et <b>s'arrête juste avant</b>).<br>${c('range(1, 11)')} : de 1 à 10.${pre('total = 0\nfor i in range(1, 5):\n    total = total + i\nprint(total)')}Ce qui n'est plus décalé n'est plus dans la boucle : le print s'exécute une seule fois, à la fin.`,
    film('total = 0\nfor i in range(1, 5):\n    total = total + i\nprint(total)')),
  S('py-while', ['py-for'], '⏳', 'Répéter tant que : while',
    'Quand on ne sait pas d\'avance combien de tours.',
    `${c('while condition:')} répète le bloc <b>tant que</b> la condition est vraie. Elle est testée avant chaque tour.${pre('mot = input("Mot de passe ? ")\nwhile mot != "sesame":\n    mot = input("Faux. Encore ? ")\nprint("Ouvert")')}Quelque chose dans le bloc doit finir par rendre la condition fausse, sinon la boucle ne s'arrête jamais (Ctrl+C dans le terminal).`,
    film('n = 3\nwhile n > 0:\n    print(n)\n    n = n - 1\nprint("Décollage")')),
  S('py-import', ['py-convert'], '🧰', 'import : du code déjà écrit',
    'Ce qu\'est un module, et pourquoi il faut écrire math.sqrt.',
    `Pas de magie : un <b>module</b> est un <b>fichier de code Python écrit par quelqu'un d'autre</b>, plein de fonctions prêtes à l'emploi. Python en livre des centaines.<br>${c('import math')} va chercher le fichier et le rend disponible sous le nom <b>math</b>. Ensuite, le point veut dire « dans » : ${c('math.sqrt(16)')} = « dans math, la fonction sqrt ».${pre('import math\nprint(math.sqrt(16))\nprint(math.pi)')}Sans la ligne import : NameError (math est inconnu). Sans « math. » devant : NameError (sqrt est inconnu).<br>Variante : ${c('from math import sqrt')} apporte seulement le nom sqrt, qu'on appelle alors sans préfixe.`,
    { id: 'py-import' }),
  S('py-modules', ['py-import', 'py-if'], '🎲', 'Explorer un module : dir, help, random, time',
    'Trouver ce qu\'un module contient, et s\'amuser avec le hasard et le temps.',
    `Deux outils pour ne rien apprendre par cœur :<br>${c('dir(math)')} donne la <b>liste de tous les noms</b> du module · ${c('help(math.sqrt)')} affiche le <b>mode d'emploi</b> d'une fonction.<br><b>random</b> (le hasard) : ${c('random.randint(1, 6)')} lance un dé, ${c('random.choice(liste)')} tire un élément.<br><b>time</b> (le temps) : ${c('time.time()')} lit l'heure en secondes, ${c('time.sleep(2)')} attend 2 secondes.<br>AttributeError ? Le module existe, mais pas ce nom-là : vérifie avec dir.`,
    { id: 'py-import', module: 'random', call: 'random.randint(1, 6)', result: '4', names: ['randint', 'choice', 'random', 'shuffle', 'uniform', 'seed', '…'], pick: 'randint' }),
  S('py-str', ['py-if'], '🔤', 'Les textes : longueur, indices, tranches',
    'len, mot[0], mot[1:4] et le collage.',
    `Un texte est une suite de caractères numérotés <b>à partir de 0</b>.<br>${c('len(mot)')} : sa longueur · ${c('mot[0]')} : le premier caractère · ${c('mot[-1]')} : le dernier · ${c('mot[0:3]')} : les indices 0, 1, 2 (la fin n'est pas comprise).<br>${c('"Bon" + "jour"')} colle ; ${c('"ha" * 3')} répète ; ${c('mot[::-1]')} retourne.`,
    film('mot = "Python"\nn = len(mot)\npremiere = mot[0]\nderniere = mot[n - 1]\nprint(premiere + derniere)')),
  S('py-strloop', ['py-str', 'py-for'], '🔡', 'Parcourir un texte',
    'Une boucle sur les lettres ; les méthodes des textes.',
    `${c('for lettre in mot:')} donne les caractères un par un.${pre('n = 0\nfor c in "banane":\n    if c == "a":\n        n = n + 1\nprint(n)')}Les textes ont leurs fonctions à eux, appelées avec un point : ${c('mot.upper()')}, ${c('mot.count("a")')}, ${c('mot.replace("a", "o")')}. La liste complète : ${c('dir(mot)')} — comme pour un module.`,
    film('n = 0\nfor c in "banane":\n    if c == "a":\n        n = n + 1\nprint(n)')),
  S('py-list', ['py-for'], '📋', 'Les listes',
    'Plusieurs valeurs dans une seule variable.',
    `${c('notes = [4, 5.5, 6]')} range plusieurs valeurs, dans l'ordre. Comme pour les textes : ${c('notes[0]')}, ${c('len(notes)')}, ${c('5 in notes')}.<br>${c('notes.append(5)')} ajoute à la fin · ${c('notes[1] = 6')} remplace · ${c('sum(notes)')}, ${c('max(notes)')}, ${c('min(notes)')} calculent.`,
    film('notes = [4, 5]\nnotes.append(6)\nnotes[0] = 3\nprint(sum(notes) / len(notes))')),
  S('py-listloop', ['py-list', 'py-while'], '🧾', 'Parcourir une liste',
    'Compter, additionner, chercher le plus grand.',
    `${c('for note in notes:')} donne les éléments un par un. Trois gestes reviennent sans cesse :<br><b>compter</b> (un compteur qui part de 0), <b>accumuler</b> (un total qui part de 0), <b>garder le meilleur</b> (une variable qu'on remplace quand on trouve mieux).${pre('grand = notes[0]\nfor x in notes:\n    if x > grand:\n        grand = x')}`,
    film('notes = [4, 6, 3]\ngrand = notes[0]\nfor x in notes:\n    if x > grand:\n        grand = x\nprint(grand)')),
  S('py-def', ['py-elif'], '🧩', 'Ses propres fonctions : def et return',
    'Donner un nom à un morceau de programme.',
    `${c('def')} fabrique une fonction ; elle ne s'exécute que quand on l'<b>appelle</b>.${pre('def double(x):\n    return x * 2\n\nprint(double(21))')}${c('return')} <b>renvoie</b> une valeur à l'endroit de l'appel : on peut la ranger, la réutiliser. ${c('print')} ne fait qu'<b>afficher</b>. Une fonction sans return renvoie None.<br>C'est exactement ainsi que sont écrites les fonctions de math ou de random.`,
    film('def double(x):\n    return x * 2\n\na = double(4)\nprint(a + 1)')),
  S('py-mymodule', ['py-def', 'py-import'], '📎', 'Ton propre module',
    'Un deuxième fichier .py, importé comme math.',
    `Écris des fonctions dans un fichier ${c('outils.py')}. Dans un autre fichier <b>du même dossier</b>, ${c('import outils')} les rend disponibles : ${c('outils.double(4)')}.<br>Voilà tout le secret de import : Python cherche un fichier qui porte ce nom, d'abord dans le dossier du programme, puis parmi ses modules livrés.<br>Piège classique : ne nomme jamais ton fichier ${c('random.py')} ou ${c('math.py')} — Python importerait le tien à la place du vrai.`,
    { id: 'py-import', module: 'outils', call: 'outils.double(4)', result: '8', names: ['double', 'salue'], pick: 'double', own: true }),
  S('py-projects', ['py-while', 'py-modules'], '🎮', 'Projets : jeux et outils',
    'Le nombre secret, un quiz avec score, un convertisseur binaire.',
    'Tout assembler : des variables, des conditions, une boucle, un module. Un bon réflexe : écrire d\'abord en français ce que le programme doit faire, étape par étape, puis traduire chaque étape en Python. Et lancer souvent : un programme se construit par petits morceaux qui marchent.'),
];
