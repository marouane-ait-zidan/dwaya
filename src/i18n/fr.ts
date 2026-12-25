import type { ContactKind, Food, MedColor, MedForm } from '../core/types';

const units: Record<MedForm, [string, string]> = {
  tablet: ['comprimé', 'comprimés'], oval: ['comprimé', 'comprimés'], capsule: ['gélule', 'gélules'],
  syrup: ['cuillère', 'cuillères'], drops: ['goutte', 'gouttes'], injection: ['injection', 'injections'],
  inhaler: ['bouffée', 'bouffées'], cream: ['application', 'applications'], sachet: ['sachet', 'sachets'],
};

/** French is the reference: the other languages must have exactly the same entries. */
export const fr = {
  appName: 'Dwaya',
  langName: 'Français',
  chooseLang: 'Choisissez votre langue',
  days: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  daysShort: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
  months: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  today: "Aujourd'hui",
  tomorrow: 'Demain',
  yesterday: 'Hier',

  // Buttons
  yes: 'Oui', no: 'Non', ok: "D'accord", cancel: 'Annuler', back: 'Retour', next: 'Suivant', save: 'Enregistrer',
  edit: 'Modifier', delete: 'Supprimer', close: 'Fermer', add: 'Ajouter', start: 'Commencer', skipStep: 'Plus tard',

  pair: (a: string, b: string) => `${a} : ${b}`,

  // Tabs
  tabToday: "Aujourd'hui", tabHistory: 'Historique', tabHelp: 'Aide',

  // Home
  hello: { morning: 'Bonjour', noon: 'Bon après-midi', evening: 'Bonsoir', night: 'Bonsoir' },
  dueNow: "C'est l'heure de votre médicament",
  dueNowMany: (n: number) => `Vous avez ${n} médicaments à prendre`,
  lateQuestion: 'Avez-vous pris ce médicament ?',
  lateHint: (t: string) => `Il était prévu à ${t}. Pas encore confirmé.`,
  snoozedTitle: 'Ce médicament vous attend encore',
  snoozedUntil: (t: string) => `Nous vous rappellerons à ${t}`,
  nextTitle: 'Prochain médicament',
  notYet: "Ce n'est pas encore l'heure. Le téléphone sonnera.",
  allDone: "Bravo, c'est fini pour aujourd'hui",
  allDoneHint: 'Vous avez tout confirmé.',
  noneToday: "Pas de médicament aujourd'hui",
  thenNext: 'Ensuite',
  took: "J'ai pris mon médicament",
  yesTook: "Oui, je l'ai pris",
  noTook: "Non, je ne l'ai pas pris",
  later: 'Plus tard',
  progress: (n: number, total: number) => `${n} sur ${total} pris`,
  myDay: 'Ma journée',
  emptyTitle: 'Aucun médicament pour le moment',
  emptyHint: 'Ajoutez le premier. Un proche peut vous aider.',
  addFirst: 'Ajouter un médicament',

  // After an action
  savedTitle: "C'est noté",
  savedAt: (t: string) => `Pris à ${t}`,
  confirmedLate: (t: string) => `Confirmé à ${t}`,
  stillWaiting: (n: number) => (n === 1 ? 'Il reste 1 médicament à prendre' : `Il reste ${n} médicaments à prendre`),
  seeNext: 'Voir le suivant',
  mistake: "Je me suis trompé",
  laterTitle: "D'accord, plus tard",
  laterBody: (t: string) => `Le téléphone sonnera à ${t}. Le médicament n'est pas encore pris.`,
  alreadyTitle: 'Déjà confirmé',
  alreadyBody: (t: string) => `Vous avez confirmé ce médicament à ${t}.`,
  skippedTitle: "C'est noté : pas pris",
  skippedBody: 'Pour savoir quoi faire, appelez votre médecin ou votre pharmacien.',

  // States
  state: {
    taken: 'Pris', skipped: 'Pas pris', upcoming: 'À venir', due: 'Maintenant', snoozed: 'Reporté', unconfirmed: 'Pas confirmé',
  },
  unsure: "Vous ne savez plus si vous l'avez pris ? Avant d'en reprendre, demandez à votre médecin ou votre pharmacien.",

  // Dose
  qty: (form: MedForm, q: number) => {
    const [one, many] = units[form];
    if (q === 0.5) return `½ ${one}`;
    const whole = Math.floor(q);
    const text = q % 1 ? `${whole} ½` : String(whole);
    return `${text} ${q >= 2 ? many : one}`;
  },
  food: { any: '', before: 'Avant le repas', with: 'Pendant le repas', after: 'Après le repas' } as Record<Food, string>,
  foodAny: 'Peu importe',
  forms: {
    tablet: 'Comprimé', oval: 'Comprimé long', capsule: 'Gélule', syrup: 'Sirop', drops: 'Gouttes',
    injection: 'Injection', inhaler: 'Inhalateur', cream: 'Crème', sachet: 'Sachet',
  } as Record<MedForm, string>,
  colors: {
    white: 'Blanc', yellow: 'Jaune', orange: 'Orange', pink: 'Rose', red: 'Rouge', blue: 'Bleu', green: 'Vert', brown: 'Marron',
  } as Record<MedColor, string>,

  // Dose details
  detailsTitle: 'Le médicament',
  plannedAt: 'Heure prévue', howMuch: 'Dose', when: 'Quand', notes: 'À savoir',
  tookEarly: "Je l'ai déjà pris",
  tookEarlyAsk: (t: string) => `Ce médicament est prévu à ${t}. L'avez-vous vraiment déjà pris ?`,
  fix: 'Corriger',
  undoAsk: 'Remettre ce médicament « à confirmer » ?',
  undoYes: 'Oui, corriger',

  // History
  historyTitle: 'Mes médicaments pris',
  weekOf: (a: string, b: string) => `Du ${a} au ${b}`,
  weekSummary: (n: number, total: number) => `${n} prises confirmées sur ${total}`,
  prevWeek: 'Semaine avant', nextWeek: 'Semaine après',
  noneThatDay: 'Rien ce jour-là',
  notConfirmedMeaning: '« Pas confirmé » veut dire que personne n’a répondu. Le médicament a peut-être été pris.',
  exportReport: 'Rapport pour le médecin',
  exportHint: 'Un PDF en français, à montrer ou à envoyer.',
  exportDays: (n: number) => `${n} derniers jours`,
  exportFailed: "Le rapport n'a pas pu être créé. Réessayez.",

  // Help
  helpTitle: 'Besoin d’aide ?',
  call: 'Appeler', message: 'Message',
  emergency: 'Urgence', samu: 'SAMU', civil: 'Pompiers et ambulance',
  emergencyHint: 'Numéros du Maroc',
  kinds: { family: 'Famille', doctor: 'Médecin', pharmacy: 'Pharmacie' } as Record<ContactKind, string>,
  noContacts: 'Aucun numéro enregistré',
  addContact: 'Ajouter un numéro',
  healthNote: 'Informations importantes',
  medical: "Dwaya rappelle les médicaments. Elle ne remplace pas votre médecin. Ne changez jamais une dose et n'arrêtez jamais un traitement sans son avis.",
  familySpace: 'Espace famille',
  familySpaceHint: 'Ajouter des médicaments, changer les heures',
  language: 'Langue',
  callFailed: "Ce téléphone ne peut pas ouvrir l'appel.",

  // Onboarding
  welcomeTitle: 'Vos médicaments, à l’heure',
  welcomeBody: 'Le téléphone sonne. Vous prenez le médicament. Vous appuyez sur un seul bouton.',
  privacyTitle: 'Tout reste dans ce téléphone',
  privacyBody: 'Pas de compte, pas d’internet. Personne d’autre ne voit vos informations.',
  understood: "J'ai compris",
  notifTitle: 'Autorisez les rappels',
  notifBody: "Sans cette autorisation, le téléphone ne pourra pas sonner à l'heure du médicament.",
  notifAllow: 'Autoriser les rappels',
  notifDenied: 'Les rappels sont bloqués. Vous pourrez les activer dans les réglages du téléphone.',
  nameTitle: 'Comment vous appelez-vous ?',
  nameHint: 'Votre prénom (facultatif)',
  readyTitle: 'Ajoutons le premier médicament',
  readyBody: 'Prenez la boîte avec vous. Un proche peut le faire à votre place.',
  tryDemo: 'Essayer avec des exemples',

  // Demo
  demo: 'EXEMPLE',
  demoBanner: 'Ce sont des exemples, pas vos vrais médicaments.',
  demoClear: 'Effacer les exemples',
  demoNames: {
    pressure: 'Médicament de la tension', sugar: 'Médicament du diabète', heart: 'Médicament du cœur',
    fat: 'Médicament du cholestérol', stomach: "Médicament de l'estomac",
  },

  // Family
  familyTitle: 'Espace famille',
  todayStatus: "Aujourd'hui",
  confirmedOf: (n: number, total: number) => `${n} confirmés sur ${total}`,
  needsCheck: 'À vérifier',
  needsCheckHint: "Ces prises ne sont pas confirmées. Cela ne veut pas dire qu'elles sont oubliées.",
  medicines: 'Les médicaments',
  schedule: 'Le programme de la semaine',
  contactsTitle: 'Numéros utiles',
  settingsTitle: 'Rappels et réglages',
  historyLink: 'Historique et rapport',
  smsText: (name: string, list: string) => `Bonjour, ces médicaments${name ? ` de ${name}` : ''} ne sont pas encore confirmés : ${list}. Pouvez-vous vérifier ?`,
  tellFamily: 'Prévenir la famille',

  // Medicine page
  stopMed: 'Ne plus rappeler ce médicament',
  stopAsk: (n: string) => `Ne plus rappeler ${n} ?`,
  stopWarn: "Cela arrête seulement les rappels. N'arrêtez jamais un médicament sans l'avis du médecin.",
  stopYes: 'Arrêter les rappels',
  stopped: 'Rappels arrêtés',
  everyDay: 'Tous les jours',
  until: (d: string) => `jusqu'au ${d}`,
  from: (d: string) => `à partir du ${d}`,

  // Add / edit
  addTitle: 'Nouveau médicament', editTitle: 'Modifier',
  stepName: 'Quel est le nom du médicament ?', namePh: 'Nom écrit sur la boîte', strengthPh: 'Dosage, par ex. 500 mg (facultatif)',
  photoAdd: 'Prendre une photo de la boîte', photoPick: 'Choisir une photo', photoRemove: 'Enlever la photo',
  photoFailed: "La photo n'a pas pu être ajoutée.",
  stepLook: 'À quoi ressemble-t-il ?', stepColor: 'Sa couleur',
  stepDose: 'Combien à chaque fois ?', stepFood: 'Et le repas ?',
  notePh: 'Remarque importante (facultatif)',
  stepTimes: 'À quelle heure ?', addTime: 'Ajouter une heure', removeTime: 'Enlever', hour: 'Heure', minute: 'Minutes',
  stepDays: 'Quels jours ?', someDays: 'Certains jours',
  startsOn: 'Commence le', endsOn: 'Se termine', noEnd: 'Pas de fin', forDays: (n: number) => `Après ${n} jours`,
  stepReview: 'Tout est correct ?', reviewHint: "Vérifiez avec l'ordonnance.",
  saveMed: 'Enregistrer le médicament',
  startsTomorrow: "La nouvelle heure commence demain, car la prise d'aujourd'hui est déjà confirmée.",
  less: 'Moins', more: 'Plus',

  // Settings
  alertMode: 'Le téléphone doit', both: 'Sonner et vibrer', soundOnly: 'Sonner', vibrateOnly: 'Vibrer',
  snoozeLen: '« Plus tard » veut dire', minutes: (n: number) => `${n} minutes`,
  alertDelay: 'Signaler une prise non confirmée après',
  familyAlerts: 'Alerte si une prise n’est pas confirmée',
  familyAlertsHint: 'Ce téléphone sonne une dernière fois et propose de prévenir la famille.',
  hideNames: 'Cacher le nom du médicament dans les notifications',
  testAlert: 'Tester la sonnerie', testAlertHint: 'Le téléphone sonnera dans 10 secondes. Vous pouvez fermer l’application.',
  testSent: 'Attendez 10 secondes',
  health: 'État des rappels',
  healthOk: 'Les rappels fonctionnent',
  healthBlocked: 'Les rappels sont bloqués : le téléphone ne sonnera pas.',
  healthExact: "Autorisez les alarmes exactes pour que le téléphone sonne à l'heure.",
  healthBattery: "Sur certains téléphones (HONOR, Huawei, Xiaomi, Samsung…), l'économie d'énergie peut bloquer les rappels. Autorisez Dwaya à fonctionner en arrière-plan.",
  healthWeb: 'Aperçu dans le navigateur : les rappels fonctionnent seulement dans l’application du téléphone.',
  fixIt: 'Régler', openSettings: 'Ouvrir les réglages', batterySettings: "Réglages d'énergie",
  patientName: 'Prénom', patientNote: 'Allergies, maladies, groupe sanguin…',
  pin: 'Code de la famille', pinOn: 'Mettre un code', pinOff: 'Enlever le code',
  pinHint: 'Pour éviter les changements par erreur.',
  pinNew: 'Choisissez 4 chiffres', pinAgain: 'Encore une fois', pinEnter: 'Entrez le code de la famille',
  pinWrong: 'Ce code n’est pas le bon', pinDifferent: 'Les deux codes sont différents. Recommencez.',
  pinWait: 'Trop d’essais. Attendez 30 secondes.', pinForgot: 'Code oublié ?',
  pinForgotAsk: 'Déverrouillez le téléphone pour enlever le code.',
  erase: 'Effacer toutes les données', eraseAsk: 'Effacer tous les médicaments et tout l’historique ? On ne pourra pas revenir en arrière.',

  // Contacts
  contactName: 'Nom', contactPhone: 'Numéro de téléphone', contactKind: 'Qui est-ce ?', contactDelete: 'Supprimer ce numéro ?',

  // Notifications
  nDoseOne: (t: string) => `Il est ${t}, l'heure du médicament`,
  nDoseMany: (t: string, n: number) => `Il est ${t} : ${n} médicaments`,
  nAgain: (t: string) => `Rappel : médicament de ${t}`,
  nUnconfirmed: (t: string) => `Pas confirmé : médicament de ${t}`,
  nUnconfirmedBody: (list: string) => `${list}. A-t-il été pris ? Ouvrez pour répondre ou prévenir la famille.`,
  nHidden: 'Ouvrez Dwaya pour voir le médicament',
  nKeepTitle: 'Ouvrez Dwaya', nKeepBody: 'Ouvrez l’application pour que les rappels continuent.',
  nChannel: 'Rappels de médicaments', nTestTitle: 'La sonnerie fonctionne', nTestBody: 'Voici comment Dwaya vous préviendra.',

  // Errors
  errorTitle: 'Un problème est survenu', errorBody: 'Vos données sont toujours dans le téléphone. Réessayez.', retry: 'Réessayer',
};

export type Dict = typeof fr;
