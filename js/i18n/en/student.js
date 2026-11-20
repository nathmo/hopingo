// English texts of the changes asked after a student used the app (part
// student): warm-up of the placement test, module entry test, full test
// again, trained enough today, success after correction, steps and hints
// on fast facts. See js/i18n.js: keys are the exact French texts passed to t().

export default {
  // Placement test (js/ui/screens/skim.js)
  'Question d\'échauffement : prends ton temps.': 'Warm-up question: take your time.',
  'On réessaie, sans stress !': 'Let\'s try again, no stress!',
  'Pas grave : c\'était pour s\'échauffer. Encore une !': 'No problem: that was the warm-up. One more!',
  '▶ Commencer : {skill}': '▶ Start: {skill}',
  // Map (js/ui/screens/home.js)
  '🧪 Test d\'entrée du module': '🧪 Module entry test',
  'Tu connais déjà tout ça ? Fais le test d\'entrée :': 'Already know all this? Take the entry test:',
  '🧪 Test d\'entrée : {unit}': '🧪 Entry test: {unit}',
  '🌙 Assez pour aujourd\'hui sur cette étape : ta mémoire travaille aussi pendant la nuit. Change de sujet, ou continue si tu veux.': '🌙 Enough of this step for today: your memory keeps working overnight. Switch to another topic, or keep going if you like.',
  // Settings (js/ui/screens/settings.js)
  'Test de placement': 'Placement test',
  'Tu as progressé en dehors de l\'appli ? Refais le test complet : ce que tu sais déjà sera mis de côté. Ta progression actuelle est gardée.': 'Made progress outside the app? Take the full test again: what you already know will be set aside. Your current progress is kept.',
  '🧪 Refaire le test complet': '🧪 Take the full test again',
  // Lesson (js/ui/screens/lesson.js)
  'Réussi, après correction': 'Solved, after a correction',
  'Tu as trouvé ton erreur et tu l\'as corrigée : bravo ! Voici la règle, pour la prochaine fois.': 'You found your mistake and fixed it: well done! Here is the rule, for next time.',
  // Fast facts (js/ui/exercises.js, js/content/calcul.js)
  '✏️ Écrire les étapes': '✏️ Write the steps',
  'Identité remarquable :': 'Special product:',
  'ou bien :': 'or:',
  'Passe par la dizaine : {a} + {b} = {a} + {up} + {rest}': 'Go through the ten: {a} + {b} = {a} + {up} + {rest}',
  'Ajoute aux unités : {a} + {b} = {t} + {u} + {b}': 'Add to the ones: {a} + {b} = {t} + {u} + {b}',
  'Passe par la dizaine : {a} − {b} = {a} − {down} − {rest}': 'Go through the ten: {a} − {b} = {a} − {down} − {rest}',
  'Retire aux unités : {a} − {b} = {t} + ({u} − {b})': 'Take away from the ones: {a} − {b} = {t} + ({u} − {b})',
  'Arrondis puis corrige : {a} + {b} = {a} + {B} − {d}': 'Round, then correct: {a} + {b} = {a} + {B} − {d}',
  'Arrondis puis corrige : {a} − {b} = {a} − {B} + {d}': 'Round, then correct: {a} − {b} = {a} − {B} + {d}',
  'Les dizaines, puis les unités : {a} + {b} = {a} + {tens} + {u}': 'Tens first, then ones: {a} + {b} = {a} + {tens} + {u}',
  'Les dizaines, puis les unités : {a} − {b} = {a} − {tens} − {u}': 'Tens first, then ones: {a} − {b} = {a} − {tens} − {u}',
};
