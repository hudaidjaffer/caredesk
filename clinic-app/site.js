// Public website (SEO): plain, fast HTML pages that search engines can read, plus robots.txt, sitemap.xml and a
// real 404 page. The clinic app itself lives at /app. Product name and support contact come from the owner's
// settings, so renaming the product updates every page. Content describes only features that really exist.
const { getSettings, DEFAULT_SETTINGS, state } = require('./db');
const legal = require('./legal');
const { getSession } = require('./core');

const UPDATED = '2026-12-10';                     // "last changed" date in sitemap.xml; bump when page text changes
const TRIAL = () => require('./core').TRIAL_DAYS;

// Website settings (product name, contact): cached for a minute; defaults while the database is not connected,
// so the public pages never wait for, or fail because of, the database.
let cached = null;
let cachedAt = 0;
async function siteSettings() {
  if (!state.ready) return cached || DEFAULT_SETTINGS;
  if (cached && Date.now() - cachedAt < 60000) return cached;
  try { cached = await getSettings(); cachedAt = Date.now(); } catch { /* keep the last good copy */ }
  return cached || DEFAULT_SETTINGS;
}

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// The site's own address: PUBLIC_URL (set on Render; change it when a custom domain is added), else the request host.
function baseUrl(req) {
  const env = String(process.env.PUBLIC_URL || '').replace(/\/+$/, '');
  if (env) return env;
  const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
  return `${proto}://${req.headers.host || 'localhost'}`;
}

// ---------------------------------------------------------------- content
// Two languages: English (en) and Canadian French (fr). Every English page has a French twin (PAGES[path].alt),
// linked with hreflang and the language switch in the header. The clinic app itself is in English for now.

const FEATURES = {
  en: [
    ['calendar', 'Appointment calendar', 'Day, week and list views for your whole team, colour-coded by practitioner. Click a free slot to book; mark visits confirmed, completed, cancelled or no-show.'],
    ['user', 'Patient records', 'Medical history, medications and allergy alerts that stand out on every screen. Visits, notes, invoices and documents in one profile.'],
    ['notes', 'Clinical notes (SOAP)', 'Structured Subjective, Objective, Assessment and Plan notes, with a field for the tooth or body area treated.'],
    ['scan', 'Photos & document reading', 'Upload or photograph lab reports, prescriptions, X-rays and forms. The text is read automatically (English, French, Punjabi, Chinese, Arabic and more) and becomes searchable.'],
    ['receipt', 'Invoices & payments', 'Numbered invoices with discounts and tax, part payments, balances due and print-ready invoices. Track expenses next to income.'],
    ['chart', 'Reports & Excel', 'Profit, revenue by service, no-show rate and unpaid balances, with charts. Export any list to Excel, or import your existing patient list.'],
    ['shield', 'Private & secure', 'Medical details, notes and uploaded files are encrypted. Optional two-step sign-in and a full activity log of who viewed or changed what.'],
    ['phone', 'Works on any device', 'Runs in the browser on phones, tablets and computers. Nothing to install and no server to look after.'],
  ],
  fr: [
    ['calendar', 'Calendrier des rendez-vous', 'Vues jour, semaine et liste pour toute l\'équipe, avec une couleur par praticien. Cliquez sur une plage libre pour réserver; marquez les visites comme confirmées, terminées, annulées ou absences.'],
    ['user', 'Dossiers patients', 'Antécédents médicaux, médicaments et alertes d\'allergie bien visibles sur chaque écran. Visites, notes, factures et documents réunis dans un seul profil.'],
    ['notes', 'Notes cliniques (SOAP)', 'Notes structurées Subjectif, Objectif, Analyse et Plan, avec un champ pour la dent ou la région du corps traitée.'],
    ['scan', 'Photos et lecture de documents', 'Téléversez ou photographiez rapports de laboratoire, ordonnances, radiographies et formulaires. Le texte est lu automatiquement (français, anglais, pendjabi, chinois, arabe et plus) et devient consultable.'],
    ['receipt', 'Factures et paiements', 'Factures numérotées avec rabais et taxes, paiements partiels, soldes dus et factures prêtes à imprimer. Suivez vos dépenses à côté de vos revenus.'],
    ['chart', 'Rapports et Excel', 'Bénéfices, revenus par service, taux d\'absence et soldes impayés, avec graphiques. Exportez n\'importe quelle liste vers Excel ou importez votre liste de patients actuelle.'],
    ['shield', 'Confidentiel et sécurisé', 'Les renseignements médicaux, les notes et les fichiers téléversés sont chiffrés. Connexion en deux étapes en option et journal complet de qui a consulté ou modifié quoi.'],
    ['phone', 'Sur tous les appareils', 'S\'utilise dans le navigateur sur téléphone, tablette et ordinateur. Rien à installer, aucun serveur à entretenir.'],
  ],
};

const COMMON_FAQ = {
  en: (name, trial) => [
    [`How much does ${name} cost?`, `Every clinic starts with a ${trial}-day free trial. After the trial, contact us to activate your account.`],
    ['What happens to my data when the trial ends?', 'Your records stay safe and nothing is deleted. Email us to activate your account and you carry on exactly where you left off.'],
    ['Do I need to install anything?', 'No. It works in any modern browser on a phone, tablet or computer.'],
    ['Is patient information kept private?', 'Medical details, clinical notes and uploaded documents are encrypted, every sign-in and record view is logged, and you can turn on two-step sign-in for your clinic account.'],
    ['Can I bring my existing patient list?', 'Yes. Upload an Excel or CSV file; columns such as name, phone and date of birth are matched automatically and duplicates are skipped.'],
    ['Is it available in French?', 'This website is in English and French, and documents can be read in French, Punjabi, Chinese, Tagalog, Inuktitut and several other languages. The app itself is in English for now.'],
  ],
  fr: (name, trial) => [
    [`Combien coûte ${name} ?`, `Chaque clinique commence par un essai gratuit de ${trial} jours. Après l'essai, écrivez-nous pour activer votre compte.`],
    ['Qu\'arrive-t-il à mes données à la fin de l\'essai ?', 'Vos dossiers restent en sécurité et rien n\'est supprimé. Écrivez-nous pour activer votre compte et vous reprenez exactement où vous en étiez.'],
    ['Dois-je installer quelque chose ?', 'Non. Tout fonctionne dans un navigateur récent, sur téléphone, tablette ou ordinateur.'],
    ['Les renseignements des patients restent-ils confidentiels ?', 'Les renseignements médicaux, les notes cliniques et les documents téléversés sont chiffrés, chaque connexion et chaque consultation de dossier est enregistrée, et vous pouvez activer la connexion en deux étapes pour le compte de votre clinique.'],
    ['Puis-je importer ma liste de patients actuelle ?', 'Oui. Téléversez un fichier Excel ou CSV; les colonnes comme le nom, le téléphone et la date de naissance (en français ou en anglais) sont reconnues automatiquement et les doublons sont ignorés.'],
    ['Le logiciel est-il offert en français ?', 'Ce site est en français et en anglais, et les documents peuvent être lus en français, en pendjabi, en chinois, en tagalog, en inuktitut et dans plusieurs autres langues. L\'application elle-même est en anglais pour le moment.'],
  ],
};

const PAGES = {
  // ---------------- English
  '/': {
    lang: 'en', alt: '/fr',
    title: (n) => `${n}: Clinic Software for Dental, Physio & Therapy Clinics`,
    description: (n, t) => `${n} is simple online clinic management software: appointments, patient records, SOAP notes, invoices and reports. Free ${t}-day trial.`,
    h1: 'Clinic management software that keeps your practice calm and organised',
    lead: 'Appointments, patient records, clinical notes, billing and reports in one secure place, built for dental clinics, physiotherapists, therapists and small medical practices.',
  },
  '/dental-clinic-software': {
    lang: 'en', alt: '/fr/logiciel-clinique-dentaire', crumb: 'Dental clinic software',
    title: (n) => `Dental Clinic Software: Appointments, Charts & Billing | ${n}`,
    description: (n, t) => `Online dental practice software: appointment calendar, patient records with allergy alerts, tooth-level notes, X-ray uploads and billing. Free ${t}-day trial.`,
    h1: 'Dental clinic software for busy practices',
    lead: 'Run your dental practice from one screen: book patients into each dentist\'s calendar, record treatment by tooth, keep X-rays and lab reports with the patient, and bill in seconds.',
    points: [
      ['Treatment notes by tooth', 'Every SOAP note has a tooth / area field (for example "16, upper right molar"), so the full treatment history of each tooth is easy to follow.'],
      ['Ready-made dental services', 'New dental clinics start with common services such as check-ups, scaling & polishing, fillings, extractions and root canal treatment, with durations and prices you can change.'],
      ['X-rays and documents', 'Photograph or upload X-rays, lab reports and consent forms straight into the patient\'s file from a phone or computer.'],
      ['Allergy alerts', 'Allergies such as penicillin or latex are flagged in red wherever the patient appears, before you treat.'],
      ['Billing that adds up', 'Invoice treatments with discounts and tax, record part payments and see who still owes what.'],
      ['Every dentist\'s diary', 'Colour-coded calendars per dentist or hygienist, with day view on a phone and week view on a computer.'],
    ],
  },
  '/physiotherapy-clinic-software': {
    lang: 'en', alt: '/fr/logiciel-physiotherapie', crumb: 'Physiotherapy clinic software',
    title: (n) => `Physiotherapy Clinic Software: Scheduling, Notes & Billing | ${n}`,
    description: (n, t) => `Physiotherapy clinic software for appointments, SOAP notes by body area, scans and referral letters, invoices and reports. Free ${t}-day trial.`,
    h1: 'Physiotherapy clinic software that keeps every session on track',
    lead: 'Schedule repeat sessions, record assessments and progress by body area, keep scans and referral letters with the patient, and invoice each course of treatment.',
    points: [
      ['Notes by body area', 'Write SOAP notes for each session with the body area treated (for example "left knee" or "lumbar spine"), so progress is easy to compare over time.'],
      ['Repeat sessions made easy', 'Book follow-ups in seconds and see each therapist\'s day at a glance; mark no-shows to keep your attendance figures honest.'],
      ['Scans and referral letters', 'Upload MRI reports, referral letters and photos to the patient\'s file; the text is read automatically and becomes searchable.'],
      ['Physio services ready to go', 'New physiotherapy clinics start with typical services such as assessments, follow-up sessions and sports massage, all editable.'],
      ['Know your numbers', 'Revenue by service, no-show rate and outstanding balances in clear reports, exportable to Excel.'],
      ['Use it anywhere', 'Works on a tablet in the treatment room or a phone on a home visit.'],
    ],
  },
  '/therapy-practice-software': {
    lang: 'en', alt: '/fr/logiciel-therapeutes', crumb: 'Therapy practice software',
    title: (n) => `Therapy & Counselling Practice Software | ${n}`,
    description: (n, t) => `Private, encrypted software for therapists and counsellors: session scheduling, confidential notes, client records and invoices. Free ${t}-day trial.`,
    h1: 'Practice software for therapists and counsellors',
    lead: 'Keep confidential session notes encrypted, manage your appointment diary, invoice clients and see your practice\'s numbers, without paperwork.',
    points: [
      ['Confidential by design', 'Session notes, medical history and uploaded documents are encrypted, and an activity log records every time a client record is opened.'],
      ['Structured session notes', 'SOAP notes keep each session consistent: what the client shared, what you observed, your assessment and the plan.'],
      ['Your diary, your way', 'Weekly sessions, cancellations and no-shows tracked in one calendar, on your phone or computer.'],
      ['Simple invoicing', 'Invoice sessions, record payments and see unpaid balances; print or save invoices as PDF.'],
      ['Two-step sign-in', 'Protect your account with a code from an authenticator app on your phone.'],
      ['Your data, exportable', 'Export clients, sessions and invoices to Excel whenever you need them.'],
    ],
  },
  '/clinic-management-software-canada': {
    lang: 'en', alt: '/fr/logiciel-gestion-clinique-canada', crumb: 'Clinics in Canada',
    title: (n) => `Clinic Management Software in Canada | ${n}`,
    description: (n, t) => `Clinic software for Canada: invoices with GST/HST, English and French document reading, appointments and patient records. Free ${t}-day trial.`,
    h1: 'Clinic management software for clinics in Canada',
    lead: 'Made for how Canadian clinics work: billing in dollars with your provincial tax, patient documents in English or French, and a system that runs on the phone you already have.',
    points: [
      ['Billing in dollars', 'Set your currency to $ and your tax rate once (GST, HST, PST, or zero for tax-exempt health services); every invoice, payment and report uses it.'],
      ['Reads English and French', 'Photograph a referral letter, lab report or intake form and the text is read automatically, in English, French, Punjabi, Chinese, Tagalog and several other languages.'],
      ['Scan to fill', 'Photograph a patient intake form, in English or French, and the new-patient form fills itself in; photograph a receipt to add an expense.'],
      ['Works anywhere', 'Runs in the browser on any phone, tablet or computer, with no installation or local server needed.'],
      ['For every kind of clinic', 'Dental clinics, physiotherapy clinics, therapists, family practices and small medical clinics, from Vancouver and Calgary to Toronto, Ottawa, Montreal and Halifax.'],
      ['Your records stay safe', 'Encrypted medical records, daily encrypted backups and a full activity log.'],
    ],
  },
  // ---------------- Français (Canada)
  '/fr': {
    lang: 'fr', alt: '/',
    title: (n) => `${n} : logiciel pour cliniques dentaires, physio et thérapie`,
    description: (n, t) => `${n}, logiciel de gestion de clinique en ligne : rendez-vous, dossiers patients, notes SOAP, factures et rapports. Essai gratuit de ${t} jours.`,
    h1: 'Un logiciel de gestion de clinique qui garde votre pratique calme et organisée',
    lead: 'Rendez-vous, dossiers patients, notes cliniques, facturation et rapports au même endroit, en toute sécurité. Conçu pour les cliniques dentaires, les physiothérapeutes, les thérapeutes et les petites cliniques médicales.',
  },
  '/fr/logiciel-clinique-dentaire': {
    lang: 'fr', alt: '/dental-clinic-software', crumb: 'Clinique dentaire',
    title: (n) => `Logiciel de clinique dentaire : rendez-vous et facturation | ${n}`,
    description: (n, t) => `Logiciel pour cliniques dentaires : calendrier, dossiers avec alertes d'allergie, notes par dent, radiographies et facturation. Essai gratuit de ${t} jours.`,
    h1: 'Logiciel de clinique dentaire pour les cabinets occupés',
    lead: 'Gérez votre cabinet dentaire depuis un seul écran : inscrivez les patients à l\'horaire de chaque dentiste, notez les traitements par dent, gardez radiographies et rapports de laboratoire avec le patient, et facturez en quelques secondes.',
    points: [
      ['Notes de traitement par dent', 'Chaque note SOAP a un champ dent / région (par exemple « 16, molaire supérieure droite »), pour suivre facilement l\'historique de chaque dent.'],
      ['Services dentaires prêts à l\'emploi', 'Les nouvelles cliniques dentaires commencent avec des services courants comme l\'examen, le détartrage et polissage, les obturations, les extractions et les traitements de canal, avec des durées et des prix modifiables.'],
      ['Radiographies et documents', 'Photographiez ou téléversez radiographies, rapports de laboratoire et formulaires de consentement directement dans le dossier du patient, depuis un téléphone ou un ordinateur.'],
      ['Alertes d\'allergie', 'Les allergies comme la pénicilline ou le latex sont signalées en rouge partout où le patient apparaît, avant le traitement.'],
      ['Une facturation qui balance', 'Facturez les traitements avec rabais et taxes, enregistrez les paiements partiels et voyez qui doit encore quoi.'],
      ['L\'horaire de chaque dentiste', 'Un calendrier en couleur par dentiste ou hygiéniste, en vue jour sur téléphone et en vue semaine sur ordinateur.'],
    ],
  },
  '/fr/logiciel-physiotherapie': {
    lang: 'fr', alt: '/physiotherapy-clinic-software', crumb: 'Physiothérapie',
    title: (n) => `Logiciel de physiothérapie : horaire, notes et facturation | ${n}`,
    description: (n, t) => `Logiciel de physiothérapie : rendez-vous, notes SOAP par région du corps, imagerie, lettres de référence, factures et rapports. Essai gratuit de ${t} jours.`,
    h1: 'Un logiciel de physiothérapie qui garde chaque séance sur la bonne voie',
    lead: 'Planifiez les séances de suivi, consignez les évaluations et les progrès par région du corps, gardez l\'imagerie et les lettres de référence avec le patient, et facturez chaque plan de traitement.',
    points: [
      ['Notes par région du corps', 'Rédigez une note SOAP pour chaque séance avec la région traitée (par exemple « genou gauche » ou « colonne lombaire »), pour comparer facilement les progrès.'],
      ['Séances de suivi simplifiées', 'Réservez un suivi en quelques secondes et voyez la journée de chaque thérapeute d\'un coup d\'œil; marquez les absences pour des statistiques de présence fiables.'],
      ['Imagerie et lettres de référence', 'Téléversez rapports d\'IRM, lettres de référence et photos dans le dossier du patient; le texte est lu automatiquement et devient consultable.'],
      ['Services de physio prêts à l\'emploi', 'Les nouvelles cliniques de physiothérapie commencent avec des services typiques comme l\'évaluation, les séances de suivi et le massage sportif, tous modifiables.'],
      ['Connaissez vos chiffres', 'Revenus par service, taux d\'absence et soldes impayés dans des rapports clairs, exportables vers Excel.'],
      ['Utilisez-le partout', 'Fonctionne sur une tablette en salle de traitement ou sur un téléphone lors d\'une visite à domicile.'],
    ],
  },
  '/fr/logiciel-therapeutes': {
    lang: 'fr', alt: '/therapy-practice-software', crumb: 'Thérapeutes et conseillers',
    title: (n) => `Logiciel pour thérapeutes et conseillers | ${n}`,
    description: (n, t) => `Logiciel privé et chiffré pour thérapeutes et conseillers : horaire des séances, notes confidentielles, dossiers clients et factures. Essai de ${t} jours.`,
    h1: 'Logiciel de pratique pour thérapeutes et conseillers',
    lead: 'Gardez vos notes de séance chiffrées, gérez votre agenda, facturez vos clients et suivez les chiffres de votre pratique, sans paperasse.',
    points: [
      ['Confidentiel dès le départ', 'Les notes de séance, les antécédents médicaux et les documents téléversés sont chiffrés, et un journal enregistre chaque ouverture d\'un dossier client.'],
      ['Notes de séance structurées', 'Les notes SOAP gardent chaque séance cohérente : ce que le client a partagé, ce que vous avez observé, votre analyse et le plan.'],
      ['Votre agenda, à votre façon', 'Séances hebdomadaires, annulations et absences suivies dans un seul calendrier, sur téléphone ou ordinateur.'],
      ['Facturation simple', 'Facturez les séances, enregistrez les paiements et voyez les soldes impayés; imprimez ou enregistrez les factures en PDF.'],
      ['Connexion en deux étapes', 'Protégez votre compte avec un code d\'une application d\'authentification sur votre téléphone.'],
      ['Vos données, exportables', 'Exportez clients, séances et factures vers Excel quand vous en avez besoin.'],
    ],
  },
  '/fr/logiciel-gestion-clinique-canada': {
    lang: 'fr', alt: '/clinic-management-software-canada', crumb: 'Cliniques au Canada',
    title: (n) => `Logiciel de gestion de clinique au Canada | ${n}`,
    description: (n, t) => `Logiciel de clinique au Canada : factures avec TPS/TVH, lecture de documents en français et en anglais, rendez-vous et dossiers. Essai de ${t} jours.`,
    h1: 'Logiciel de gestion pour les cliniques au Canada',
    lead: 'Pensé pour les cliniques canadiennes : facturation en dollars avec la taxe de votre province, documents des patients en français ou en anglais, et un système qui fonctionne sur le téléphone que vous avez déjà.',
    points: [
      ['Facturation en dollars', 'Choisissez le symbole $ et votre taux de taxe une seule fois (TPS, TVH, TVQ, ou zéro pour les services de santé exonérés); chaque facture, paiement et rapport l\'utilise.'],
      ['Lit le français et l\'anglais', 'Photographiez une lettre de référence, un rapport de laboratoire ou un formulaire d\'accueil et le texte est lu automatiquement, en français, en anglais, en pendjabi, en chinois, en tagalog et dans plusieurs autres langues.'],
      ['Numériser pour remplir', 'Photographiez un formulaire d\'accueil, en français ou en anglais, et la fiche du nouveau patient se remplit toute seule; photographiez un reçu pour ajouter une dépense.'],
      ['Fonctionne partout', 'S\'utilise dans le navigateur sur n\'importe quel téléphone, tablette ou ordinateur, sans installation ni serveur local.'],
      ['Pour tous les types de cliniques', 'Cliniques dentaires, cliniques de physiothérapie, thérapeutes, médecine familiale et petites cliniques médicales, de Vancouver et Calgary à Toronto, Ottawa, Montréal et Halifax.'],
      ['Vos dossiers restent en sécurité', 'Dossiers médicaux chiffrés, sauvegardes chiffrées quotidiennes et journal d\'activité complet.'],
    ],
  },
};

// Legal pages (text in legal.js).
const LEGAL_PAGES = [
  ['/terms', '/fr/conditions', 'terms', 'Terms of Service', "Conditions d'utilisation"],
  ['/privacy', '/fr/confidentialite', 'privacy', 'Privacy Policy', 'Politique de confidentialité'],
  ['/security', '/fr/securite', 'security', 'Security', 'Sécurité'],
];
for (const [en, fr, doc, enTitle, frTitle] of LEGAL_PAGES) {
  PAGES[en] = { lang: 'en', alt: fr, legal: doc, h1: enTitle, crumb: enTitle, title: (n) => `${enTitle} | ${n}`,
    description: (n) => `${enTitle} for ${n}, online clinic management software.` };
  PAGES[fr] = { lang: 'fr', alt: en, legal: doc, h1: frTitle, crumb: frTitle, title: (n) => `${frTitle} | ${n}`,
    description: (n) => `${frTitle} de ${n}, logiciel de gestion de clinique en ligne.` };
}
const legalLinks = (lang) => LEGAL_PAGES.map(([en, fr, , enT, frT]) => [lang === 'en' ? en : fr, lang === 'en' ? enT : frT]);

// Old addresses that moved (permanent redirects keep search rankings).
const MOVED = { '/clinic-management-software-pakistan': '/clinic-management-software-canada' };

// [path, label, short text, short nav label]
const WHO = {
  en: [
    ['/dental-clinic-software', 'Dental clinics', 'Tooth-level notes, X-rays and chair-side calendars.', 'Dental clinics'],
    ['/physiotherapy-clinic-software', 'Physiotherapy', 'Repeat sessions and progress notes by body area.', 'Physiotherapy'],
    ['/therapy-practice-software', 'Therapists & counsellors', 'Confidential, encrypted session notes.', 'Therapists'],
    ['/clinic-management-software-canada', 'Clinics in Canada', 'GST/HST billing and English or French document reading.', 'Canada'],
  ],
  fr: [
    ['/fr/logiciel-clinique-dentaire', 'Cliniques dentaires', 'Notes par dent, radiographies et horaire de chaque fauteuil.', 'Dentaire'],
    ['/fr/logiciel-physiotherapie', 'Physiothérapie', 'Séances de suivi et notes de progrès par région du corps.', 'Physiothérapie'],
    ['/fr/logiciel-therapeutes', 'Thérapeutes et conseillers', 'Notes de séance confidentielles et chiffrées.', 'Thérapeutes'],
    ['/fr/logiciel-gestion-clinique-canada', 'Cliniques au Canada', 'Facturation avec TPS/TVH et lecture de documents en français ou en anglais.', 'Canada'],
  ],
};

// Words used by the page layout.
const UI = {
  en: {
    htmlLang: 'en-CA', hreflang: 'en', code: 'EN', haveAccount: 'Already have an account?', ogLocale: 'en_CA', home: 'Home', signIn: 'Sign in', start: 'Start free trial',
    switchLabel: 'Français', switchTitle: 'Voir cette page en français', clinicTypes: 'Clinic types', pagesLabel: 'Pages',
    pill: (t) => `${t}-day free trial`,
    seeFeatures: 'See features', builtFor: 'Built for the way you work', builtForSub: (n) => `The parts of ${n} that matter most here.`,
    everything: 'Your whole clinic in one place', everythingElse: 'Also included',
    oneSystem: 'One simple system instead of paper files, diaries and spreadsheets.',
    madeFor: 'Made for your kind of clinic', alsoUsed: 'Also used by', starter: 'Starter services are set up for your specialty when you sign up.',
    faq: 'Frequently asked questions', faqSub: 'Short answers to what clinics ask us most.',
    finalH: (t) => `Try it free for ${t} days`, finalP: 'Sign up in under a minute.', finalBtn: 'Start your free trial',
    notFound: 'Page not found', notFoundLead: 'This page doesn\'t exist. Try one of these instead:', signInTo: (n) => `Sign in to ${n}`,
  },
  fr: {
    htmlLang: 'fr-CA', hreflang: 'fr-CA', code: 'FR', haveAccount: 'Vous avez déjà un compte ?', ogLocale: 'fr_CA', home: 'Accueil', signIn: 'Se connecter', start: 'Essai gratuit',
    switchLabel: 'English', switchTitle: 'View this page in English', clinicTypes: 'Types de cliniques', pagesLabel: 'Pages',
    pill: (t) => `Essai gratuit de ${t} jours`,
    seeFeatures: 'Voir les fonctions', builtFor: 'Conçu pour votre façon de travailler', builtForSub: (n) => `Les fonctions de ${n} les plus utiles pour vous.`,
    everything: 'Toute votre clinique au même endroit', everythingElse: 'Aussi inclus',
    oneSystem: 'Un seul système simple au lieu des dossiers papier, des agendas et des feuilles de calcul.',
    madeFor: 'Conçu pour votre type de clinique', alsoUsed: 'Aussi utilisé par', starter: 'Des services de départ adaptés à votre spécialité sont créés à l\'inscription.',
    faq: 'Questions fréquentes', faqSub: 'Des réponses courtes aux questions que les cliniques nous posent le plus.',
    finalH: (t) => `Essayez-le gratuitement pendant ${t} jours`, finalP: 'Inscription en moins d\'une minute.', finalBtn: 'Commencer l\'essai gratuit',
    notFound: 'Page introuvable', notFoundLead: 'Cette page n\'existe pas. Essayez plutôt l\'une de celles-ci :', signInTo: (n) => `Se connecter à ${n}`,
  },
};
const HOME = { en: '/', fr: '/fr' };

// ---------------------------------------------------------------- rendering

const ICONS = {
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  notes: '<path d="M9 3h6l4 4v14H5V3h4z"/><path d="M9 12h6M9 16h6"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10"/>',
  receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k] || ICONS.check}</svg>`;

const CSS = `
:root{--p:#0e7c86;--p7:#08545b;--p5:#e8f6f6;--t:#11263c;--m:#5d6f82;--b:#e2e9ef;--bg:#f3f7fa}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;color:var(--t);line-height:1.6;background:#fff;font-size:16px}
a{color:var(--p)}img,svg{max-width:100%}
.wrap{max-width:1120px;margin:0 auto;padding:0 20px}
header.top{position:sticky;top:0;z-index:5;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);border-bottom:1px solid var(--b)}
header.top .wrap{display:flex;align-items:center;gap:18px;min-height:64px}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:19px;color:var(--t);text-decoration:none}
.mark{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:linear-gradient(135deg,#12a3a3,#0b6a73);color:#fff}
.mark svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:2.2}
nav.links{display:flex;gap:18px;margin-left:auto;font-weight:600;font-size:14.5px}nav.links a{color:var(--m);text-decoration:none}nav.links a:hover{color:var(--t)}
.btn{display:inline-flex;align-items:center;justify-content:center;height:44px;padding:0 20px;border-radius:10px;font-weight:700;text-decoration:none;border:1px solid var(--b);color:var(--t);background:#fff;white-space:nowrap}
.btn.pri{background:var(--p);border-color:var(--p);color:#fff}.btn.pri:hover{background:var(--p7)}
.btn.sm{height:38px;padding:0 14px;font-size:14.5px}
.hero{background:radial-gradient(900px 400px at 85% -10%,#d9f2f2,transparent 60%),linear-gradient(180deg,#f3fafa,#fff);padding:64px 0 48px}
.hero h1{font-size:clamp(30px,5vw,48px);line-height:1.12;letter-spacing:-.02em;margin:0 0 18px;max-width:820px}
.hero p.lead{font-size:clamp(17px,2vw,19px);color:var(--m);max-width:700px;margin:0 0 28px}
.pill{display:inline-block;background:#e5f6ee;color:#15935a;font-weight:700;font-size:13.5px;padding:5px 12px;border-radius:99px;margin-bottom:18px}
.cta{display:flex;gap:12px;flex-wrap:wrap;align-items:center}.cta small{color:var(--m)}
section{padding:56px 0}section.alt{background:var(--bg)}
h2{font-size:clamp(24px,3.4vw,32px);letter-spacing:-.01em;margin:0 0 10px;line-height:1.2}
.sub{color:var(--m);margin:0 0 30px;max-width:720px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:18px}
.card{background:#fff;border:1px solid var(--b);border-radius:14px;padding:22px}
.card h3{margin:12px 0 6px;font-size:17px}.card p{margin:0;color:var(--m);font-size:15px}
.ico{width:42px;height:42px;border-radius:12px;background:var(--p5);color:var(--p);display:grid;place-items:center}
.ico svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.who a.card{text-decoration:none;color:inherit;display:block}.who a.card:hover{border-color:var(--p)}
.who b{display:block;font-size:17px;color:var(--t)}.who span{color:var(--m);font-size:15px}
.ticks{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:18px 28px}
.ticks li{display:flex;gap:12px}.ticks li .ico{flex:none;width:34px;height:34px;border-radius:10px}
.ticks h3{margin:2px 0 4px;font-size:17px}.ticks p{margin:0;color:var(--m);font-size:15px}
details{border:1px solid var(--b);border-radius:12px;padding:14px 18px;background:#fff;margin-bottom:10px}
summary{cursor:pointer;font-weight:700}details p{margin:10px 0 0;color:var(--m)}
.final{background:linear-gradient(150deg,#0b6a73,#0e7c86 45%,#1690a0);color:#fff;border-radius:20px;padding:44px 32px;text-align:center}
.final h2{color:#fff}.final p{opacity:.9;margin:0 0 24px}.final .btn{background:#fff;color:var(--p7);border-color:#fff}
footer{border-top:1px solid var(--b);padding:32px 0;color:var(--m);font-size:14.5px}
footer .wrap{display:flex;flex-wrap:wrap;gap:12px 28px;justify-content:space-between}footer nav{display:flex;flex-wrap:wrap;gap:8px 18px}
.lang{font-weight:700;font-size:14px;color:var(--m);text-decoration:none;padding:6px 8px;border-radius:8px}.lang:hover{color:var(--t);background:var(--bg)}
.legal-doc{max-width:780px}.legal-doc h2{font-size:21px;margin:34px 0 10px}.legal-doc p,.legal-doc li{color:#33475b;font-size:15.5px}.legal-doc ul{padding-left:22px;margin:0 0 12px}.legal-doc li{margin:4px 0}.updated{color:var(--m);font-size:14.5px;margin:0}
.crumbs{font-size:14px;color:var(--m);margin-bottom:12px}.crumbs a{color:var(--m)}
@media (max-width:820px){nav.links{display:none}header.top .wrap{gap:10px}.brand{margin-right:auto}.hero{padding:40px 0 32px}section{padding:40px 0}.final{padding:32px 20px}}
.m-only{display:none}.lang .s{display:none}
@media (max-width:520px){.top .btn.ghost{display:none}.m-only{display:block}p.m-only{margin:16px 0 0;color:var(--m);font-size:15px}}
@media (max-width:400px){.lang .f{display:none}.lang .s{display:inline}}
@media (max-width:420px){.top .btn.sm{height:36px;padding:0 10px;font-size:13.5px}.brand{font-size:17px}.mark{width:30px;height:30px}}
`;

function layout({ req, s, path, lang, alt, title, description, body, jsonld }) {
  const base = baseUrl(req);
  const name = s.product_name || 'CareDesk';
  const u = UI[lang];
  const verify = process.env.GOOGLE_SITE_VERIFICATION;
  const nav = WHO[lang].map(([href, , , short]) => `<a href="${href}">${esc(short)}</a>`).join('');
  // hreflang pairs: this page, its twin in the other language, and x-default (English)
  const enPath = lang === 'en' ? path : alt;
  const frPath = lang === 'fr' ? path : alt;
  const hreflang = alt ? `<link rel="alternate" hreflang="en" href="${esc(base + enPath)}">
<link rel="alternate" hreflang="fr-CA" href="${esc(base + frPath)}">
<link rel="alternate" hreflang="x-default" href="${esc(base + enPath)}">
` : '';
  const other = lang === 'en' ? 'fr' : 'en';
  return `<!doctype html>
<html lang="${u.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(base + path)}">
${hreflang}<meta name="robots" content="index, follow, max-image-preview:large">
${verify ? `<meta name="google-site-verification" content="${esc(verify)}">\n` : ''}<meta name="theme-color" content="#0e7c86">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(name)}">
<meta property="og:locale" content="${u.ogLocale}">
${alt ? `<meta property="og:locale:alternate" content="${UI[other].ogLocale}">\n` : ''}<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(base + path)}">
<meta name="twitter:card" content="summary">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>${CSS}</style>
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
<script src="/site.js" defer></script>
</head>
<body>
<header class="top"><div class="wrap">
  <a class="brand" href="${HOME[lang]}"><span class="mark">${'<svg viewBox="0 0 24 24"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>'}</span>${esc(name)}</a>
  <nav class="links" aria-label="${esc(u.clinicTypes)}">${nav}</nav>
  <a class="lang" href="${alt || HOME[other]}" hreflang="${UI[other].hreflang}" lang="${UI[other].htmlLang}" title="${esc(u.switchTitle)}"><span class="f">${u.switchLabel}</span><span class="s">${UI[other].code}</span></a>
  <a class="btn sm ghost" href="/app#signin">${esc(u.signIn)}</a>
  <a class="btn sm pri" href="/app">${esc(u.start)}</a>
</div></header>
<main>${body}</main>
<footer><div class="wrap">
  <div>&copy; ${new Date().getFullYear()} ${esc(name)}${s.support_email ? ` · <a href="mailto:${esc(s.support_email)}">${esc(s.support_email)}</a>` : ''}${s.support_phone ? ` · ${esc(s.support_phone)}` : ''}</div>
  <nav aria-label="${esc(u.pagesLabel)}"><a href="${HOME[lang]}">${esc(u.home)}</a>${WHO[lang].map(([href, label]) => `<a href="${href}">${esc(label)}</a>`).join('')}<a href="${alt || HOME[other]}" lang="${UI[other].htmlLang}">${UI[lang].switchLabel}</a>${legalLinks(lang).map(([href, t]) => `<a href="${href}">${esc(t)}</a>`).join('')}<a href="/app">${esc(u.signIn)}</a></nav>
</div></footer>
</body>
</html>`;
}

function faqHtml(u, list) {
  return `<section><div class="wrap"><h2>${esc(u.faq)}</h2><p class="sub">${esc(u.faqSub)}</p>
${list.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}</div></section>`;
}

function finalCta(u, trial) {
  return `<section><div class="wrap"><div class="final"><h2>${esc(u.finalH(trial))}</h2>
<p>${esc(u.finalP)}</p>
<a class="btn" href="/app">${esc(u.finalBtn)}</a></div></div></section>`;
}

// Terms / Privacy / Security: a plain article.
function renderLegal(req, s, path) {
  const p = PAGES[path];
  const lang = p.lang;
  const u = UI[lang];
  const name = s.product_name || 'CareDesk';
  const base = baseUrl(req);
  const title = p.title(name);
  const description = p.description(name);
  const sections = legal.legalSections(p.legal, lang, s, TRIAL());
  const block = (lines) => {
    let html = '';
    let list = [];
    const flush = () => { if (list.length) html += `<ul>${list.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`; list = []; };
    for (const l of lines) { if (l.startsWith('- ')) list.push(l.slice(2)); else { flush(); html += `<p>${esc(l)}</p>`; } }
    flush();
    return html;
  };
  const body = `<section class="hero" style="padding-bottom:28px"><div class="wrap"><div class="crumbs"><a href="${HOME[lang]}">${esc(u.home)}</a> › ${esc(p.crumb)}</div>
<h1>${esc(p.h1)}</h1><p class="updated">${lang === 'fr' ? 'Dernière mise à jour : ' : 'Last updated: '}${esc(legal.UPDATED[lang])}</p></div></section>
<section style="padding-top:8px"><div class="wrap legal-doc">${sections.map(([h, lines]) => (h ? `<h2>${esc(h)}</h2>` : '') + block(lines)).join('\n')}
<p style="margin-top:34px">${legalLinks(lang).filter(([href]) => href !== path).map(([href, t]) => `<a href="${href}">${esc(t)}</a>`).join(' · ')}</p></div></section>`;
  const jsonld = [{ '@context': 'https://schema.org', '@type': 'WebPage', url: `${base}${path}`, name: title, description, inLanguage: u.htmlLang, dateModified: legal.TERMS_VERSION }];
  return layout({ req, s, path, lang, alt: p.alt, title, description, body, jsonld });
}

function renderPage(req, s, path) {
  const p = PAGES[path];
  if (p.legal) return renderLegal(req, s, path);
  const lang = p.lang;
  const u = UI[lang];
  const name = s.product_name || 'CareDesk';
  const trial = TRIAL();
  const base = baseUrl(req);
  const title = p.title(name);
  const description = p.description(name, trial);
  const faq = COMMON_FAQ[lang](name, trial);
  const features = FEATURES[lang];
  const isHome = path === HOME[lang];
  const crumbs = isHome ? '' : `<div class="crumbs"><a href="${HOME[lang]}">${esc(u.home)}</a> › ${esc(p.crumb)}</div>`;
  let body = `<section class="hero"><div class="wrap">${crumbs}
<span class="pill">${esc(u.pill(trial))}</span>
<h1>${esc(p.h1)}</h1><p class="lead">${esc(p.lead)}</p>
<div class="cta"><a class="btn pri" href="/app">${esc(u.start)}</a><a class="btn" href="#features">${esc(u.seeFeatures)}</a></div>
<p class="m-only">${esc(u.haveAccount)} <a href="/app#signin">${esc(u.signIn)}</a></p>
</div></section>`;
  if (p.points) {
    body += `<section><div class="wrap"><h2>${esc(u.builtFor)}</h2><p class="sub">${esc(u.builtForSub(name))}</p>
<ul class="ticks">${p.points.map(([h, t]) => `<li><span class="ico">${icon('check')}</span><div><h3>${esc(h)}</h3><p>${esc(t)}</p></div></li>`).join('')}</ul></div></section>`;
  }
  body += `<section class="alt" id="features"><div class="wrap"><h2>${esc(p.points ? u.everythingElse : u.everything)}</h2>
<p class="sub">${esc(u.oneSystem)}</p>
<div class="grid">${features.map(([k, h, t]) => `<div class="card"><span class="ico">${icon(k)}</span><h3>${esc(h)}</h3><p>${esc(t)}</p></div>`).join('')}</div></div></section>`;
  body += `<section class="who"><div class="wrap"><h2>${esc(isHome ? u.madeFor : u.alsoUsed)}</h2><p class="sub">${esc(u.starter)}</p>
<div class="grid">${WHO[lang].filter(([href]) => href !== path).map(([href, label, t]) => `<a class="card" href="${href}"><b>${esc(label)}</b><span>${esc(t)}</span></a>`).join('')}</div></div></section>`;
  body += faqHtml(u, faq) + finalCta(u, trial);

  const home = `${base}${HOME[lang] === '/' ? '/' : HOME[lang]}`;
  const org = { '@type': 'Organization', '@id': `${base}/#org`, name, url: `${base}/`, ...(s.support_email ? { email: s.support_email } : {}) };
  const jsonld = [
    { '@context': 'https://schema.org', '@graph': [
      org,
      { '@type': 'WebSite', '@id': `${base}/#website`, url: `${base}/`, name, inLanguage: ['en-CA', 'fr-CA'], publisher: { '@id': `${base}/#org` } },
      { '@type': 'SoftwareApplication', name, url: `${base}/`, applicationCategory: 'BusinessApplication', applicationSubCategory: lang === 'fr' ? 'Logiciel de gestion de clinique' : 'Clinic management software',
        operatingSystem: 'Web browser (Windows, macOS, Android, iOS)', description, inLanguage: u.htmlLang, publisher: { '@id': `${base}/#org` },
        featureList: features.map(([, h]) => h).join(', ') },
      { '@type': 'WebPage', '@id': `${base}${path}`, url: `${base}${path}`, name: title, description, inLanguage: u.htmlLang, isPartOf: { '@id': `${base}/#website` } },
      ...(isHome ? [] : [{ '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: u.home, item: home },
        { '@type': 'ListItem', position: 2, name: p.h1, item: `${base}${path}` }] }]),
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ] },
  ];
  return layout({ req, s, path, lang, alt: p.alt, title, description, body, jsonld });
}

function notFoundPage(req, s, lang) {
  const name = s.product_name || 'CareDesk';
  const u = UI[lang];
  const body = `<section class="hero"><div class="wrap"><h1>${esc(u.notFound)}</h1>
<p class="lead">${esc(u.notFoundLead)}</p>
<div class="cta"><a class="btn pri" href="${HOME[lang]}">${esc(u.home)}</a><a class="btn" href="/app">${esc(u.signInTo(name))}</a></div></div></section>`;
  return layout({ req, s, path: '/404', lang, alt: null, title: `${u.notFound} | ${name}`, description: `${u.notFound}: ${name}.`, body, jsonld: [] })
    .replace('<meta name="robots" content="index, follow, max-image-preview:large">', '<meta name="robots" content="noindex">');
}

// Tiny external script (the CSP allows only same-origin scripts): old app links such as /#/patients open the app.
const SITE_JS = "if(/^#\\/./.test(location.hash))location.replace('/app'+location.hash);";

// Returns true when it answered the request.
async function handleSite(req, res, url) {
  const p = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
  const headers = (type, cache = 'public, max-age=600') => ({ 'Content-Type': type, 'Cache-Control': cache });
  const out = (status, body, h) => { res.writeHead(status, h); res.end(req.method === 'HEAD' ? undefined : body); return true; };

  if (p === '/robots.txt') {
    return out(200, `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /app\n\nSitemap: ${baseUrl(req)}/sitemap.xml\n`, headers('text/plain; charset=utf-8'));
  }
  if (p === '/sitemap.xml') {
    const base = baseUrl(req);
    const urls = Object.entries(PAGES).map(([path, pg]) => {
      const en = pg.lang === 'en' ? path : pg.alt;
      const fr = pg.lang === 'fr' ? path : pg.alt;
      return `  <url><loc>${esc(base + path)}</loc><lastmod>${UPDATED}</lastmod><priority>${path === HOME[pg.lang] ? '1.0' : pg.legal ? '0.3' : '0.8'}</priority>`
        + `<xhtml:link rel="alternate" hreflang="en" href="${esc(base + en)}"/><xhtml:link rel="alternate" hreflang="fr-CA" href="${esc(base + fr)}"/></url>`;
    }).join('\n');
    return out(200, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`, headers('application/xml; charset=utf-8'));
  }
  if (p === '/site.js') return out(200, SITE_JS, headers('text/javascript; charset=utf-8', 'public, max-age=86400'));
  if (MOVED[p]) return out(301, '', { Location: MOVED[p] + url.search });
  if (!PAGES[p]) return false;
  if (url.pathname !== p) return out(301, '', { Location: p + url.search });          // one address per page (no trailing slash)
  // a signed-in clinic going to the home page goes straight to its app
  if ((p === '/' || p === '/fr') && state.ready && /cd_session=/.test(req.headers.cookie || '') && await getSession(req, 'clinic').catch(() => null)) {
    return out(302, '', { Location: '/app', 'Cache-Control': 'no-store' });
  }
  const s = await siteSettings();
  return out(200, renderPage(req, s, p), headers('text/html; charset=utf-8', 'public, max-age=300'));
}

async function notFound(req, res) {
  const s = await siteSettings();
  const lang = /^\/fr(\/|$)/.test(req.url || '') ? 'fr' : 'en';
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(req.method === 'HEAD' ? undefined : notFoundPage(req, s, lang));
}

module.exports = { handleSite, notFound, PAGES, baseUrl };
