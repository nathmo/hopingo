// The terminal: where am I, moving, files, and running a Python program
// (python3 fichier.py) with what it prints and what it asks. Questions on
// a phone are choices; the others are goals to reach in the simulated
// terminal (js/shell/sim.js). A command « python3 x.py <<< a|b » in a
// solution means: run it, then type a, then b.

import { shell, ask, predict, pick, NAMES, code, t, screenHtml } from './kit.js';

const S = (f) => (s, l, r) => shell(s, l, r, f(r));
const A = (f) => (s, l, r) => { const [q, right, wrongs, why] = f(r); return ask(s, l, r, q, right, wrongs, why); };
const P = (f) => (s, l, r) => predict(s, l, r, f(r));
const tree = (lines) => screenHtml(lines);

const FS = { 'Documents/': null, 'Documents/notes.txt': 'Acheter du pain\n', 'projets/': null, 'projets/jeu.py': 'print("Bienvenue dans le jeu")\n', 'projets/quiz.py': 'rep = input("Capitale de la Suisse ? ")\nif rep == "Berne":\n    print("Juste")\nelse:\n    print("Faux")\n', 'photos/': null };
const TREE = ['/home/eleve', '├── Documents', '│   └── notes.txt', '├── photos', '└── projets', '    ├── jeu.py', '    └── quiz.py'];

export const POOLS = {};

POOLS['sh-nav'] = {
  1: [
    A(() => [t('Dans un terminal, que fait la commande {c} ?', { c: code('pwd') }), t('Elle affiche le dossier où le terminal se trouve.'), [t('Elle demande le mot de passe.'), t('Elle liste les fichiers.'), t('Elle éteint l\'ordinateur.')], t('pwd : « print working directory ». Le terminal est toujours « dans » un dossier ; les commandes agissent là.')]),
    A(() => [t('Que fait la commande {c} ?', { c: code('ls') }), t('Elle liste les fichiers et dossiers du dossier où l\'on est.'), [t('Elle change de dossier.'), t('Elle efface l\'écran.'), t('Elle lance Python.')], t('ls : « list ». Les dossiers sont affichés avec un / à la fin dans ce terminal.')]),
    S(() => ({ task: t('Tape la commande qui affiche le dossier où tu te trouves, puis celle qui liste son contenu.'), fs: FS, goal: { used: ['pwd', 'ls'] }, commands: ['pwd', 'ls'], hint: t('Deux commandes de deux et trois lettres : pwd, puis ls.') })),
  ],
  2: [
    A(() => [`${t('Voici des dossiers. Le terminal est dans /home/eleve. Quelle commande l\'amène dans projets ?')}${tree(TREE)}`, code('cd projets'), [code('ls projets'), code('go projets'), code('cd /projets')], t('cd : « change directory ». « cd projets » entre dans le dossier projets qui est ici. « /projets » chercherait tout en haut de l\'ordinateur.')]),
    S(() => ({ task: t('Va dans le dossier projets.'), fs: FS, goal: { cwd: '~/projets' }, commands: ['cd projets'], hint: t('cd, un espace, le nom du dossier. La touche Tab complète le nom.') })),
    A(() => [t('Le terminal est dans /home/eleve/projets. Que fait {c} ?', { c: code('cd ..') }), t('Il remonte d\'un dossier : on arrive dans /home/eleve.'), [t('Il reste dans projets.'), t('Il va dans un dossier nommé « .. ».'), t('Il revient tout en haut : /.')], t('« .. » veut dire « le dossier parent », celui qui contient le dossier actuel.')]),
  ],
  3: [
    S(() => ({ task: t('Va dans projets, regarde ce qu\'il contient, puis reviens dans ton dossier de départ (/home/eleve).'), fs: FS, goal: { cwd: '~', used: ['cd', 'ls'] }, commands: ['cd projets', 'ls', 'cd ..'], hint: t('cd projets, ls, puis cd .. pour remonter.') })),
    S(() => ({ task: t('Tu es dans photos. Va dans le dossier Documents (il est à côté de photos, dans /home/eleve).'), fs: FS, cwd: 'photos', goal: { cwd: '~/Documents' }, commands: ['cd ../Documents'], hint: t('Remonte d\'abord (cd ..), puis entre dans Documents. Ou d\'un coup : cd ../Documents.') })),
    A(() => [t('Que désigne le chemin {c} ?', { c: code('/home/eleve/projets/jeu.py') }), t('Le fichier jeu.py, dans le dossier projets, dans le dossier eleve, dans le dossier home.'), [t('Quatre fichiers différents.'), t('Un site Internet.'), t('Le dossier jeu.py qui contient projets.')], t('Un chemin se lit de gauche à droite, de dossier en dossier ; les / séparent les étages.')]),
  ],
  4: [
    S(() => ({ task: t('Sans changer de dossier, affiche ce que contient le dossier projets.'), fs: FS, goal: { cwd: '~', used: ['ls'] }, commands: ['ls projets'], hint: t('ls accepte un nom de dossier : ls projets.') })),
    A(() => [t('Le terminal affiche {p}. Que veut dire le signe {c} ?', { p: code('eleve@ecole:~/projets$'), c: code('~') }), t('C\'est un raccourci pour ton dossier personnel, /home/eleve.'), [t('Le terminal est en panne.'), t('Le dossier est vide.'), t('C\'est le nom du disque dur.')], t('« ~ » se lit « tilde » : ton dossier personnel. « cd » tout seul (ou « cd ~ ») y ramène.')]),
  ],
  5: [
    S(() => ({ task: t('Tu es perdu quelque part. Retrouve le dossier projets (dans /home/eleve) et vas-y.'), fs: { ...FS, 'Documents/ecole/': null, 'Documents/ecole/maths/': null }, cwd: 'Documents/ecole/maths', goal: { cwd: '~/projets', used: ['pwd'] }, commands: ['pwd', 'cd ~/projets'], hint: t('pwd pour savoir où tu es. Puis cd ~/projets, ou plusieurs cd .. suivis de cd projets.') })),
  ],
};

POOLS['sh-files'] = {
  1: [
    A(() => [t('Quelle commande crée un nouveau dossier nommé {c} ?', { c: code('python') }), code('mkdir python'), [code('cd python'), code('touch python'), code('new python')], t('mkdir : « make directory ». touch, lui, crée un fichier vide.')]),
    A(() => [t('Que fait {c} ?', { c: code('cat notes.txt') }), t('Il affiche le contenu du fichier notes.txt dans le terminal.'), [t('Il efface notes.txt.'), t('Il crée un chat.'), t('Il ouvre notes.txt dans un éditeur.')], t('cat affiche un fichier texte, sans le modifier.')]),
  ],
  2: [
    S(() => ({ task: t('Crée un dossier nommé python, puis entre dedans.'), fs: FS, goal: { dirs: ['~/python'], cwd: '~/python' }, commands: ['mkdir python', 'cd python'], hint: t('mkdir python, puis cd python.') })),
    S(() => ({ task: t('Affiche le contenu du fichier notes.txt (il est dans Documents).'), fs: FS, goal: { used: ['cat'] }, commands: ['cat Documents/notes.txt'], hint: t('cat Documents/notes.txt, ou cd Documents puis cat notes.txt.') })),
  ],
  3: [
    S(() => ({ task: t('Dans le dossier projets, crée un fichier vide nommé essai.py.'), fs: FS, goal: { exists: ['~/projets/essai.py'] }, commands: ['cd projets', 'touch essai.py'], hint: t('cd projets, puis touch essai.py.') })),
    S(() => ({ task: t('Fais une copie de jeu.py (dans projets) sous le nom jeu2.py, dans le même dossier.'), fs: FS, goal: { exists: ['~/projets/jeu.py', '~/projets/jeu2.py'] }, commands: ['cd projets', 'cp jeu.py jeu2.py'], hint: t('cp source destination : cp jeu.py jeu2.py, depuis le dossier projets.') })),
    A(() => [t('Quelle est la différence entre {a} et {b} ?', { a: code('cp'), b: code('mv') }), t('cp copie (l\'original reste) ; mv déplace ou renomme (l\'original disparaît).'), [t('Aucune.'), t('cp efface, mv copie.'), t('mv ne marche que pour les dossiers.')], t('cp : copy. mv : move. « mv ancien.py nouveau.py » renomme un fichier.')]),
  ],
  4: [
    S(() => ({ task: t('Renomme le fichier quiz.py (dans projets) en capitales.py.'), fs: FS, goal: { exists: ['~/projets/capitales.py'], missing: ['~/projets/quiz.py'] }, commands: ['cd projets', 'mv quiz.py capitales.py'], hint: t('mv ancien_nom nouveau_nom.') })),
    S(() => ({ task: t('Supprime le fichier notes.txt du dossier Documents. Attention : dans un terminal, il n\'y a pas de corbeille.'), fs: FS, goal: { missing: ['~/Documents/notes.txt'], dirs: ['~/Documents'] }, commands: ['rm Documents/notes.txt'], hint: t('rm suivi du chemin du fichier.') })),
    A(() => [t('Pourquoi faut-il faire attention avec {c} ?', { c: code('rm') }), t('Le fichier est supprimé pour de bon : pas de corbeille, pas de retour en arrière.'), [t('La commande est très lente.'), t('Elle éteint l\'ordinateur.'), t('Elle ne marche que la nuit.')], t('Relis toujours la ligne avant d\'appuyer sur Entrée, surtout avec rm.')]),
  ],
  5: [
    S(() => ({ task: t('Range ton travail : crée un dossier archives dans /home/eleve, et déplaces-y le fichier jeu.py qui est dans projets.'), fs: FS, goal: { dirs: ['~/archives'], exists: ['~/archives/jeu.py'], missing: ['~/projets/jeu.py'] }, commands: ['mkdir archives', 'mv projets/jeu.py archives/'], hint: t('mkdir archives, puis mv projets/jeu.py archives/') })),
  ],
};

POOLS['sh-run'] = {
  1: [
    A(() => [t('Le fichier {f} contient un programme Python. Quelle commande le lance, depuis son dossier ?', { f: code('jeu.py') }), code('python3 jeu.py'), [code('jeu.py'), code('run jeu.py'), code('cat jeu.py')], t('python3 est le programme qui lit et exécute le fichier. cat ne ferait qu\'afficher le texte du programme.')]),
    S(() => ({ task: t('Lance le programme jeu.py, qui est dans le dossier projets.'), fs: FS, goal: { ran: '~/projets/jeu.py' }, commands: ['cd projets', 'python3 jeu.py'], hint: t('Va d\'abord dans le dossier (cd projets), puis python3 jeu.py.') })),
  ],
  2: [
    A(() => [`${t('Le terminal est dans /home/eleve. On tape {c} et on obtient cette réponse. Pourquoi ?', { c: code('python3 jeu.py') })}${tree(["python3: can't open file '/home/eleve/jeu.py': [Errno 2] No such file or directory"])}`, t('Le fichier n\'est pas dans ce dossier : il est dans projets. Il faut y aller (cd projets) ou écrire python3 projets/jeu.py.'), [[t('Python n\'est pas installé.'), 'sh_where'], t('Le programme contient une erreur.'), t('Il faut redémarrer l\'ordinateur.')], t('« No such file or directory » : aucun fichier de ce nom ici. Le message montre où Python a cherché.')]),
    S((r) => { const n = pick(r, ['Berne']); return { task: t('Lance quiz.py (dans projets) et réponds juste à sa question : la capitale de la Suisse.'), fs: FS, goal: { ran: '~/projets/quiz.py', output: 'Juste' }, commands: ['cd projets', `python3 quiz.py <<< ${n}`], hint: t('Quand le programme pose sa question, tape la réponse puis Entrée : c\'est input() qui attend.') }; }),
    A(() => [t('Dans un terminal, à quoi sert la flèche du haut ↑ ?'), t('À retrouver la commande précédente, pour la relancer ou la corriger.'), [t('À monter d\'un dossier.'), t('À faire défiler l\'écran.'), t('À arrêter le programme.')], t('↑ remonte dans l\'historique des commandes. Très utile pour relancer « python3 jeu.py » après une correction.')]),
  ],
  3: [
    S((r) => { const n = pick(r, NAMES); return { task: t('Le fichier salut.py est dans le dossier python. Lance-le et réponds à sa question avec ton prénom.'), fs: { 'python/': null, 'python/salut.py': 'nom = input("Ton prénom ? ")\nprint("Enchanté,", nom)\n' }, goal: { ran: '~/python/salut.py', output: 'Enchanté' }, commands: ['cd python', `python3 salut.py <<< ${n}`], hint: t('cd python, puis python3 salut.py.') }; }),
    A(() => [t('Un programme tourne sans fin dans le terminal (une boucle infinie). Comment l\'arrêter ?'), t('Ctrl+C'), [t('Ctrl+V'), t('Fermer les yeux et attendre.'), t('Taper stop puis Entrée.')], t('Ctrl+C interrompt le programme en cours. Python affiche alors KeyboardInterrupt.')]),
    A(() => [t('À quoi sert la touche Tab dans un terminal ?'), t('À compléter automatiquement un nom de fichier ou de commande.'), [t('À lancer la commande.'), t('À effacer la ligne.'), t('À changer de fenêtre.')], t('Tape le début du nom, puis Tab : moins de fautes de frappe.')]),
  ],
  4: [
    S(() => ({ task: t('Lance moyenne.py, qui est dans projets/maths. Il plante : lis le message, puis affiche le contenu du fichier avec cat pour voir la ligne fautive.'), fs: { 'projets/': null, 'projets/maths/': null, 'projets/maths/moyenne.py': 'a = 12\nb = 15\nprint("Moyenne :", (a + c) / 2)\n' }, goal: { used: ['python3', 'cat'] }, commands: ['cd projets/maths', 'python3 moyenne.py', 'cat moyenne.py'], hint: t('cd projets/maths, python3 moyenne.py, puis cat moyenne.py.') })),
    P(() => ({ ask: t('On lance ce programme avec {c}. Qu\'affiche le terminal ?', { c: code('python3 age.py') }), src: 'age = int(input("Ton âge ? "))\nprint("Dans 10 ans :", age + 10)', stdin: ['13'], wrong: [{ lines: ['Ton âge ? 13', 'Dans 10 ans : 1310'], rule: 'py_input_text' }, { lines: ['Dans 10 ans : 23'] }], why: t('Le terminal montre tout : la question de input, ce qu\'on tape, puis ce que print écrit.') })),
  ],
  5: [
    S(() => ({ task: t('Crée un dossier python, et dedans un fichier bonjour.py qui contient print("Bonjour") (avec echo … > fichier). Puis lance-le.'), fs: {}, goal: { exists: ['~/python/bonjour.py'], ran: '~/python/bonjour.py', output: 'Bonjour' }, commands: ['mkdir python', 'cd python', 'echo print("Bonjour") > bonjour.py', 'python3 bonjour.py'], hint: t('mkdir python ; cd python ; echo print("Bonjour") > bonjour.py ; python3 bonjour.py. Sur ton ordinateur, tu écriras le fichier avec un éditeur de texte.') })),
  ],
};
