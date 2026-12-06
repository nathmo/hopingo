// The traps of a first Python course (same shape as the other rules;
// js/math/malrules.js adds them to RULES).

import { t } from '../../i18n.js';

export const PY_FAMILIES = {
  py: { name: t('Python'), hint: t('Exécute le programme dans ta tête, une ligne à la fois, en notant la valeur de chaque variable.') },
};

const R = (id, skill, repair, name, example, explain) => ({ id, family: 'py', tag: 'E', skill, repair, name, example, explain });

export const PY_RULES = [
  R('py_quotes', 'py-print', 'py-print', t('Texte ou nom de variable ?'), [t('print("x") affiche la valeur de x'), t('print("x") affiche la lettre x')],
    () => t('Entre guillemets, c\'est un texte, affiché tel quel. Sans guillemets, c\'est un nom : Python va chercher la valeur rangée sous ce nom.')),
  R('py_int_division', 'py-calc', 'py-calc', t('/ donne toujours un nombre à virgule'), [t('6 / 2 vaut 3'), t('6 / 2 vaut 3.0 ; 7 // 2 vaut 3')],
    () => t('« / » donne toujours un nombre à virgule (6 / 2 vaut 3.0). Pour le quotient entier, c\'est « // » ; pour le reste, « % ».')),
  R('py_assign_order', 'py-vars', 'py-vars', t('Une variable garde sa dernière valeur'), [t('a = 2, b = a, a = 5 : b vaut 5'), t('b vaut 2 : b a reçu la valeur de a à ce moment-là')],
    () => t('« b = a » copie la valeur de a à cet instant. Changer a ensuite ne change pas b. Et « x = x + 1 » calcule d\'abord à droite, puis range le résultat dans x.')),
  R('py_input_text', 'py-convert', 'py-input', t('input() donne toujours un texte'), [t('input() + 1 avec « 12 » donne 13'), t('"12" + 1 est une erreur ; int("12") + 1 donne 13')],
    () => t('input() renvoie toujours un texte, même si on tape des chiffres. Pour calculer, convertis : int(input(…)). Et « "12" + "1" » colle les textes : "121".')),
  R('py_eq_assign', 'py-if', 'py-if', t('= range, == compare'), [t('if x = 3:'), t('if x == 3:')],
    () => t('Un seul « = » range une valeur dans une variable. Pour comparer, il en faut deux : « == ».')),
  R('py_indent', 'py-if', 'py-if', t('L\'indentation fait le bloc'), [t('une ligne non décalée « dans » le if'), t('seules les lignes décalées dépendent du if')],
    () => t('Ce sont les quatre espaces au début de la ligne qui disent : « cette ligne fait partie du if (ou de la boucle) ». Une ligne non décalée s\'exécute toujours, après.')),
  R('py_elif_first', 'py-elif', 'py-if', t('Seule la première condition vraie compte'), [t('if/elif : deux branches s\'exécutent'), t('dès qu\'une condition est vraie, les suivantes sont sautées')],
    () => t('Dans une chaîne if / elif / else, Python teste dans l\'ordre et n\'exécute que le premier bloc dont la condition est vraie.')),
  R('py_and_or', 'py-bool', 'py-bool', t('and : les deux ; or : au moins un'), [t('True and False vaut True'), t('and est vrai seulement si les deux le sont')],
    () => t('« a and b » est vrai si les deux sont vrais. « a or b » est vrai dès qu\'un des deux l\'est. « not » inverse.')),
  R('py_range_end', 'py-for', 'py-for', t('range s\'arrête juste avant'), [t('range(5) va de 1 à 5'), t('range(5) : 0, 1, 2, 3, 4')],
    () => t('range(n) commence à 0 et s\'arrête à n − 1 : cela fait bien n tours. range(a, b) va de a à b − 1.')),
  R('py_loop_body', 'py-for', 'py-for', t('Dans la boucle ou après ?'), [t('un print non décalé affiché à chaque tour'), t('non décalé : une seule fois, après la boucle')],
    () => t('Ce qui est décalé sous le for se répète à chaque tour. Ce qui n\'est plus décalé s\'exécute une seule fois, quand la boucle est finie.')),
  R('py_while_forever', 'py-while', 'py-while', t('La condition doit finir par devenir fausse'), [t('while n > 0: sans changer n'), t('n = n - 1 dans la boucle')],
    () => t('Un while se répète tant que sa condition est vraie. Si rien dans la boucle ne la change, le programme ne s\'arrête jamais (Ctrl+C dans le terminal).')),
  R('py_no_import', 'py-import', 'py-import', t('Sans import, le module n\'existe pas'), [t('math.sqrt(9) sans import math'), t('import math, puis math.sqrt(9)')],
    () => t('Un module est un fichier de code déjà écrit. Tant qu\'on n\'a pas écrit « import math », le nom math n\'existe pas dans le programme.')),
  R('py_no_prefix', 'py-import', 'py-import', t('Le nom du module, un point, la fonction'), [t('import math, puis sqrt(9)'), t('math.sqrt(9)')],
    () => t('Après « import math », les fonctions s\'appellent avec le nom du module devant : math.sqrt(9). Seul « from math import sqrt » permet d\'écrire sqrt(9).')),
  R('py_index_zero', 'py-str', 'py-str', t('On compte à partir de 0'), [t('"Python"[1] vaut "P"'), t('"Python"[0] vaut "P", [1] vaut "y"')],
    () => t('Le premier caractère (ou le premier élément d\'une liste) a l\'indice 0. Le dernier a l\'indice len(…) − 1, ou −1.')),
  R('py_slice_end', 'py-str', 'py-str', t('Une tranche s\'arrête juste avant'), [t('"Python"[0:2] vaut "Pyt"'), t('"Python"[0:2] vaut "Py"')],
    () => t('texte[a:b] prend les caractères de l\'indice a à l\'indice b − 1 : b − a caractères.')),
  R('py_print_return', 'py-def', 'py-def', t('print affiche, return renvoie'), [t('x = f(3) avec un print dans f'), t('return dans f : la valeur revient dans x')],
    () => t('print montre une valeur à l\'écran, mais elle est perdue pour le programme. return la renvoie à celui qui a appelé la fonction, qui peut la ranger ou la calculer. Sans return, une fonction renvoie None.')),
  R('py_def_not_called', 'py-def', 'py-def', t('Définir n\'est pas appeler'), [t('def bonjour(): … affiche quelque chose'), t('il faut écrire bonjour() pour l\'exécuter')],
    () => t('« def » fabrique la fonction et lui donne un nom, sans l\'exécuter. Le code à l\'intérieur ne tourne que quand on l\'appelle : nom(…).')),
  R('sh_where', 'sh-nav', 'sh-nav', t('Le terminal est toujours dans un dossier'), [t('python3 jeu.py depuis le mauvais dossier'), t('cd projets, puis python3 jeu.py')],
    () => t('Une commande agit dans le dossier où se trouve le terminal (pwd le dit). Pour lancer un fichier, il faut être dans son dossier (cd), ou donner son chemin.')),
];
