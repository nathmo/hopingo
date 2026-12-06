// English texts: the catalogue of the Python chapter (titles, intro cards).
// Built next to the French ones (js/content/python/skills.js), skill by
// skill, so the code samples are the same. See js/i18n.js.
import { PY_UNIT, PY_SKILLS, c, pre } from '../../content/python/skills.js';

const WINDOWS = `<details class="win-card"><summary>What about Windows?</summary>
<p>Open <b>PowerShell</b> (Start menu, type “powershell”). Almost everything is the same:</p>
<table class="win-table"><tr><th>Linux</th><th>Windows (PowerShell)</th></tr>
<tr><td>${c('pwd')}, ${c('ls')}, ${c('cd')}, ${c('mkdir')}</td><td>the same</td></tr>
<tr><td>${c('cat fichier.py')}</td><td>${c('cat fichier.py')} or ${c('type fichier.py')}</td></tr>
<tr><td>${c('python3 jeu.py')}</td><td>${c('python jeu.py')} or ${c('py jeu.py')}</td></tr>
<tr><td>${c('/home/eleve/projets')}</td><td>${c('C:\\Users\\eleve\\projets')} (\\ instead of /)</td></tr>
<tr><td>↑, Tab, Ctrl+C</td><td>the same</td></tr></table>
<p>Is Python installed? Type ${c('python --version')}. If Windows opens the Microsoft Store or answers “not found”, install Python from python.org and tick “Add Python to PATH”.</p></details>`;

const EN = {
  'py-print': ['First program: print', 'Making the computer write: text and calculations.',
    `A program is a list of orders, run <b>in order, from top to bottom</b>.<br>${c('print("Bonjour")')} writes the text between the quotes, as it is.<br>${c('print(3 + 4)')} without quotes: Python <b>calculates</b>, then writes 7.${pre('print("3 + 4")\nprint(3 + 4)')}The first line writes <b>3 + 4</b>, the second writes <b>7</b>.`],
  'py-calc': ['Python as a calculator', 'The operations: + − * /, whole division // and remainder %.',
    `${c('*')} multiplies, ${c('**')} is the power, ${c('/')} divides and always gives a decimal number (${c('8 / 2')} → 4.0).<br>${c('//')} is whole division and ${c('%')} its remainder: ${c('17 // 5')} → 3 and ${c('17 % 5')} → 2 (17 = 3 · 5 + 2).<br>The priorities are those of maths; so are the parentheses.`],
  'py-vars': ['Variables: boxes with a name', 'Storing a value, reading it again, changing it.',
    `${c('age = 12')} stores 12 in a box named <b>age</b>. The ${c('=')} is not the “equals” of maths: it means <b>“receives”</b>. Python first computes the right side, then stores.${pre('prix = 5\nprix = prix + 2\nprint(prix)')}Line 2 reads the old value (5), adds 2 and stores 7 in the same box.`],
  'sh-nav': ['The terminal: moving around', 'pwd, ls, cd: knowing where you are and going elsewhere.',
    `The terminal is a window where you type orders. It is always <b>in a folder</b>.<br>${c('pwd')}: where am I? · ${c('ls')}: what is here? · ${c('cd projets')}: enter the folder projets · ${c('cd ..')}: go up one level.<br>The <b>Tab</b> key completes names; the <b>↑</b> arrow brings back the previous command.${WINDOWS}`],
  'sh-files': ['The terminal: files and folders', 'mkdir, touch, cat, cp, mv, rm.',
    `${c('mkdir python')} creates a folder · ${c('touch essai.py')} creates an empty file · ${c('cat essai.py')} shows its contents.<br>${c('cp a.py b.py')} copies · ${c('mv a.py b.py')} moves or renames · ${c('rm a.py')} deletes, <b>with no recycle bin</b>.<br>A path describes the route: ${c('projets/jeu.py')} is the file jeu.py in the folder projets.${WINDOWS}`],
  'sh-run': ['Running a program', 'python3 file.py: what it prints, what it asks.',
    `A Python program is a text file whose name ends with <b>.py</b>. To run it: go to its folder, then${pre('cd projets\npython3 jeu.py')}What the program writes with print appears in the terminal; when it waits for an answer (input), type it then Enter.<br><b>Ctrl+C</b> stops a program that does not stop. “No such file or directory”: the file is not in this folder (${c('pwd')}, ${c('ls')}).${WINDOWS}`],
  'py-input': ['Asking a question: input', 'A program that listens: it reads what is typed.',
    `${c('prenom = input("Ton prénom ? ")')} prints the question, <b>waits</b> for an answer to be typed then Enter, and stores that answer in the variable.${pre('prenom = input("Ton prénom ? ")\nprint("Salut", prenom)')}With a comma, print writes several things in a row, separated by a space.`],
  'py-convert': ['Text or number? int and float', 'input always gives text: convert it to calculate.',
    `What input returns is always a <b>text</b>, even if 12 is typed. And "12" + "12" glues: "1212".<br>${c('int(...)')} turns it into a whole number, ${c('float(...)')} into a decimal number, ${c('str(...)')} into a text.${pre('age = int(input("Ton âge ? "))\nprint("Dans 10 ans :", age + 10)')}An f-string slips values into a text: ${c('print(f"Tu as {age} ans")')}.`],
  'py-errors': ['Reading an error message', 'The last line says what, the line number says where.',
    `When Python does not understand, it stops and explains. Read the message <b>from the end</b>:<br>the last line gives the <b>type</b> of error and the reason; above it, “line 3” says <b>where</b>.<br><b>NameError</b>: an unknown name (typo, forgotten quotes) · <b>SyntaxError</b>: a badly written line (parenthesis, colon) · <b>TypeError</b>: an impossible mix (text + number) · <b>ValueError</b>: an impossible value (int("abc")).<br>An error is not a disaster: it is Python helping you.`],
  'py-if': ['Deciding: if and else', 'Doing one thing or another, depending on a condition.',
    `A condition is a question whose answer is true or false: ${c('age >= 16')}, ${c('mot == "oui"')} (two = signs to compare), ${c('n != 0')}.${pre('if age >= 16:\n    print("Scooter autorisé")\nelse:\n    print("Encore un peu de patience")')}The <b>colon</b> opens a block; the lines <b>indented by 4 spaces</b> are in the block. Indentation is part of the language.`],
  'py-elif': ['Several cases: elif', 'Three cases or more, tested in order.',
    `${c('elif')} means “otherwise, if…”. Python tests the conditions <b>from top to bottom</b> and runs <b>the first</b> block whose condition is true, then skips all the others.${pre('if age < 6:\n    prix = 0\nelif age < 16:\n    prix = 8\nelse:\n    prix = 12')}Order matters: a case that is too wide, placed first, catches everything.`],
  'py-bool': ['Logic: and, or, not', 'Combining conditions; truth tables.',
    `${c('a and b')} is true only if <b>both</b> are true. ${c('a or b')} is true as soon as <b>one of the two</b> is. ${c('not a')} flips.<br><table class="win-table"><tr><th>a</th><th>b</th><th>a and b</th><th>a or b</th></tr><tr><td>True</td><td>True</td><td>True</td><td>True</td></tr><tr><td>True</td><td>False</td><td>False</td><td>True</td></tr><tr><td>False</td><td>True</td><td>False</td><td>True</td></tr><tr><td>False</td><td>False</td><td>False</td><td>False</td></tr></table>A condition is worth ${c('True')} or ${c('False')}: it can be shown with print and stored in a variable.`],
  'py-for': ['Repeating: for and range', 'Doing the same thing 10 times without writing it 10 times.',
    `${c('for i in range(5):')} repeats the indented block 5 times; i is 0, 1, 2, 3, 4 (range <b>starts at 0</b> and <b>stops just before</b>).<br>${c('range(1, 11)')}: from 1 to 10.${pre('total = 0\nfor i in range(1, 5):\n    total = total + i\nprint(total)')}What is no longer indented is no longer in the loop: the print runs only once, at the end.`],
  'py-while': ['Repeating as long as: while', 'When you do not know in advance how many turns.',
    `${c('while condition:')} repeats the block <b>as long as</b> the condition is true. It is tested before each turn.${pre('mot = input("Mot de passe ? ")\nwhile mot != "sesame":\n    mot = input("Faux. Encore ? ")\nprint("Ouvert")')}Something in the block must end up making the condition false, otherwise the loop never stops (Ctrl+C in the terminal).`],
  'py-import': ['import: code already written', 'What a module is, and why you must write math.sqrt.',
    `No magic: a <b>module</b> is a <b>file of Python code written by someone else</b>, full of ready-to-use functions. Python ships hundreds of them.<br>${c('import math')} fetches the file and makes it available under the name <b>math</b>. Then the dot means “in”: ${c('math.sqrt(16)')} = “in math, the function sqrt”.${pre('import math\nprint(math.sqrt(16))\nprint(math.pi)')}Without the import line: NameError (math is unknown). Without “math.” in front: NameError (sqrt is unknown).<br>Variant: ${c('from math import sqrt')} brings only the name sqrt, which is then called without a prefix.`],
  'py-modules': ['Exploring a module: dir, help, random, time', 'Finding out what a module contains, and having fun with chance and time.',
    `Two tools so that nothing has to be learnt by heart:<br>${c('dir(math)')} gives the <b>list of all the names</b> of the module · ${c('help(math.sqrt)')} shows the <b>instructions</b> of a function.<br><b>random</b> (chance): ${c('random.randint(1, 6)')} rolls a die, ${c('random.choice(liste)')} draws an element.<br><b>time</b>: ${c('time.time()')} reads the time in seconds, ${c('time.sleep(2)')} waits 2 seconds.<br>AttributeError? The module exists, but not that name: check with dir.`],
  'py-str': ['Texts: length, indices, slices', 'len, mot[0], mot[1:4] and gluing.',
    `A text is a sequence of characters numbered <b>from 0</b>.<br>${c('len(mot)')}: its length · ${c('mot[0]')}: the first character · ${c('mot[-1]')}: the last · ${c('mot[0:3]')}: indices 0, 1, 2 (the end is not included).<br>${c('"Bon" + "jour"')} glues; ${c('"ha" * 3')} repeats; ${c('mot[::-1]')} reverses.`],
  'py-strloop': ['Going through a text', 'A loop over the letters; the methods of texts.',
    `${c('for lettre in mot:')} gives the characters one by one.${pre('n = 0\nfor c in "banane":\n    if c == "a":\n        n = n + 1\nprint(n)')}Texts have functions of their own, called with a dot: ${c('mot.upper()')}, ${c('mot.count("a")')}, ${c('mot.replace("a", "o")')}. The full list: ${c('dir(mot)')} — as for a module.`],
  'py-list': ['Lists', 'Several values in a single variable.',
    `${c('notes = [4, 5.5, 6]')} stores several values, in order. As with texts: ${c('notes[0]')}, ${c('len(notes)')}, ${c('5 in notes')}.<br>${c('notes.append(5)')} adds at the end · ${c('notes[1] = 6')} replaces · ${c('sum(notes)')}, ${c('max(notes)')}, ${c('min(notes)')} calculate.`],
  'py-listloop': ['Going through a list', 'Counting, adding up, finding the largest.',
    `${c('for note in notes:')} gives the elements one by one. Three moves keep coming back:<br><b>counting</b> (a counter that starts at 0), <b>accumulating</b> (a total that starts at 0), <b>keeping the best</b> (a variable replaced when something better is found).${pre('grand = notes[0]\nfor x in notes:\n    if x > grand:\n        grand = x')}`],
  'py-def': ['Your own functions: def and return', 'Giving a name to a piece of program.',
    `${c('def')} builds a function; it only runs when it is <b>called</b>.${pre('def double(x):\n    return x * 2\n\nprint(double(21))')}${c('return')} <b>gives back</b> a value to the place of the call: it can be stored, reused. ${c('print')} only <b>shows</b>. A function without return returns None.<br>This is exactly how the functions of math or random are written.`],
  'py-mymodule': ['Your own module', 'A second .py file, imported like math.',
    `Write functions in a file ${c('outils.py')}. In another file <b>of the same folder</b>, ${c('import outils')} makes them available: ${c('outils.double(4)')}.<br>That is the whole secret of import: Python looks for a file with that name, first in the program's folder, then among the modules it ships.<br>Classic trap: never name your file ${c('random.py')} or ${c('math.py')} — Python would import yours instead of the real one.`],
  'py-projects': ['Projects: games and tools', 'The secret number, a quiz with a score, a binary converter.',
    'Putting it all together: variables, conditions, a loop, a module. A good habit: first write in plain words what the program must do, step by step, then translate each step into Python. And run it often: a program is built from small pieces that work.'],
};

const out = { [PY_UNIT.title]: 'Python: programming' };
for (const s of PY_SKILLS) {
  const [title, desc, rule] = EN[s.id];
  out[s.title] = title;
  out[s.desc] = desc;
  out[s.intro.rule] = rule;
}
export default out;
