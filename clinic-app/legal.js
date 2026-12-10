// Terms of Service, Privacy Policy and Security page (English + Canadian French).
// Clinics must accept the current TERMS_VERSION at sign-up; clinics that accepted an older version (or none) are asked
// again on their next sign-in and can't use the app until they do. Bump TERMS_VERSION whenever the terms or privacy
// policy change in a way clinics should agree to again.
//
// Facts used here must stay true. Hosting location comes from HOSTED_IN (below) unless the owner typed a "Data location"; if a new outside
// service starts receiving data, add it to SUBPROCESSORS. This text was written as a starting point: the owner was told to
// have it reviewed by a Canadian lawyer.

// HOSTED_IN=canada (set in fly.toml): the app runs on Fly.io in Toronto and Supabase is in Canada (Central).
// HOSTED_IN=virginia (set in render.yaml): Supabase is in Canada (Central) but the app runs on Render in Virginia, USA,
// so data is stored in Canada and processed in the United States.
// Otherwise the old setup is described (Render + Supabase in Singapore). The version differs so that clinics
// accept the policy again once their data has moved.
const HOSTED = String(process.env.HOSTED_IN || '').toLowerCase();
const CANADA = HOSTED === 'canada';
const VIRGINIA = HOSTED === 'virginia';
const TERMS_VERSION = CANADA ? '2026-12-10-ca' : VIRGINIA ? '2026-12-10-us' : '2026-12-10';
const UPDATED = { en: 'December 10, 2026', fr: '10 décembre 2026' };

// Who the agreement is with, from owner panel -> Settings (empty values fall back to these).
function legalInfo(s) {
  const name = s.product_name || 'CareDesk';
  return {
    name,
    legal: (s.legal_name || '').trim() || (s.support_name || '').trim() || name,
    province: (s.legal_province || '').trim() || 'Ontario',
    location: (s.data_location || '').trim(),          // owner override; empty = where it really runs (below)
    dbLocation: (s.data_location || '').trim() || (CANADA || VIRGINIA ? 'Canada (Montreal)' : 'Singapore'),
    appLocation: (s.data_location || '').trim() || (CANADA ? 'Canada (Toronto)' : VIRGINIA ? 'United States (Virginia)' : 'Singapore'),
    host: CANADA ? 'Fly.io' : 'Render',
    canada: CANADA,
    virginia: VIRGINIA,
    email: (s.support_email || '').trim(),
  };
}

// Lines starting with "- " become bullet points; everything else is a paragraph.
// ---------------------------------------------------------------- Terms of Service

const TERMS = {
  en: (c) => [
    ['', [
      `These Terms of Service ("Terms") are a legal agreement between you and ${c.legal} ("we", "us"), the provider of ${c.name} (the "Service"). "You" means the clinic, practice or business that creates an account, and the person who accepts these Terms on its behalf. That person confirms they are at least 18 years old and have authority to bind the clinic.`,
      `By ticking the box to agree, creating an account or using the Service, you accept these Terms and our Privacy Policy. If you do not agree, do not use the Service.`,
    ]],
    ['1. The Service', [
      `${c.name} is online software for managing a clinic: appointments, patient records, clinical notes, documents, invoices, payments, expenses, reports and related tools, including optional features that read text from photos and optional AI writing and bookkeeping assistants.`,
      `We may change, add or remove features at any time. We will try to tell you in advance about changes that remove something important you rely on.`,
    ]],
    ['2. Your account', [
      '- You must give accurate information when you sign up and keep it up to date.',
      '- You are responsible for keeping your password and any two-step sign-in codes secret, and for everything done with your account, whoever does it. Each clinic has one login: if you share it with staff, you are responsible for their use of it.',
      '- Tell us immediately if you believe someone else has accessed your account.',
      '- We may refuse a sign-up or close accounts that are fake, duplicated or used in breach of these Terms.',
    ]],
    ['3. Free trial, fees and activation', [
      `New clinics receive a free trial (currently ${c.trial} days). When the trial ends, access is restricted until the account is activated by us. Activation is at the prices and for the period we agree with you; we may change prices for future periods with notice.`,
      'Fees are due in advance, are not refundable except where the law requires otherwise, and do not include taxes, which you must pay. We may suspend accounts with unpaid fees.',
    ]],
    ['4. Your data and your responsibilities', [
      `"Your Data" means everything you or your staff put into the Service, including information about your patients or clients. You own Your Data. You give us permission to store, process, copy, back up and display it only as needed to provide, secure and support the Service and as described in the Privacy Policy.`,
      'For personal health information about your patients, you are the custodian (or organisation in control) under applicable privacy law, and we act only as your service provider, following your instructions. You are responsible for:',
      '- having a lawful basis and any consent needed to collect, use, upload and disclose patient information, including when you use optional AI features or upload documents;',
      '- telling your patients how their information is handled, answering their requests to see or correct their records, and meeting your own legal, professional and regulatory duties (for example record-keeping and retention rules set by your regulatory college);',
      '- the accuracy, quality and legality of Your Data;',
      '- deciding who in your clinic may use the account, and keeping your own devices, browsers and networks secure;',
      '- keeping your own copies of Your Data. You can export it to Excel at any time from Settings, and you should do so regularly.',
    ]],
    ['5. Not medical advice', [
      `${c.name} is an administrative tool. It is not a medical device and does not give medical, clinical, legal, tax or accounting advice. Text read from photos, AI-generated summaries, notes, figures and suggestions can be wrong or incomplete. You must check them before relying on them. All clinical decisions, diagnoses, treatments, records and financial filings remain entirely your responsibility and the responsibility of your licensed professionals.`,
    ]],
    ['6. Acceptable use', [
      'You must not:',
      '- use the Service for anything unlawful, or to store information you have no right to hold;',
      '- upload malware, or try to break, probe, overload or get around the security of the Service, or access another clinic\'s data;',
      '- copy, resell, reverse engineer or build a competing product from the Service, except where the law expressly allows it;',
      '- use automated tools to scrape or bulk-download the Service other than through its export features;',
      '- use the Service to send spam or to harass, defame or discriminate against anyone.',
      'We may limit how much a clinic can do in a period of time (for example record views, exports or AI use) to protect the Service and patient data.',
    ]],
    ['7. Third-party services', [
      'The Service depends on third-party providers for hosting, database, file storage and, if used, AI processing. They are listed in our Privacy Policy. We choose them carefully, but we are not responsible for their acts, failures or outages, and their own terms may also apply.',
    ]],
    ['8. Availability, support and changes', [
      'We aim to keep the Service available and working, but we do not promise that it will be uninterrupted, error-free, always available or that data will never be lost. It may be unavailable during maintenance, updates, outages of our providers or events beyond our control. Support is provided by email on a reasonable-efforts basis.',
    ]],
    ['9. Suspension and termination', [
      'You may stop using the Service at any time and ask us to close your account and delete Your Data.',
      'We may suspend or end your access, with or without notice, if you breach these Terms, do not pay, create a security risk, or if we are required to by law. We may also stop offering the Service with at least 30 days\' notice.',
      'After an account ends, you can ask us for an export of Your Data within 30 days. We keep Your Data while the account exists, including when access is restricted after a trial, so that it can be reactivated. When you ask us to delete it, we delete it from the live system within 30 days; copies in encrypted backups are overwritten within a further 30 days. Activity logs are kept for up to 2 years for security.',
    ]],
    ['10. Disclaimer of warranties', [
      'TO THE FULLEST EXTENT PERMITTED BY LAW, THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE", WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, WHETHER EXPRESS, IMPLIED OR STATUTORY, INCLUDING ANY WARRANTY OR CONDITION OF MERCHANTABILITY, MERCHANTABLE QUALITY, FITNESS FOR A PARTICULAR PURPOSE, ACCURACY, NON-INFRINGEMENT OR UNINTERRUPTED OPERATION.',
    ]],
    ['11. Limitation of liability', [
      `TO THE FULLEST EXTENT PERMITTED BY LAW, ${c.legal.toUpperCase()} AND ITS OWNERS, DIRECTORS, EMPLOYEES, CONTRACTORS AND SUPPLIERS WILL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, EXEMPLARY OR PUNITIVE DAMAGES, OR FOR ANY LOSS OF PROFITS, REVENUE, BUSINESS, GOODWILL OR DATA, OR COSTS OF REPLACEMENT SERVICES, ARISING OUT OF OR RELATED TO THE SERVICE OR THESE TERMS, HOWEVER CAUSED AND EVEN IF WE WERE TOLD THEY WERE POSSIBLE.`,
      'TO THE FULLEST EXTENT PERMITTED BY LAW, OUR TOTAL LIABILITY FOR ALL CLAIMS RELATED TO THE SERVICE OR THESE TERMS IS LIMITED TO THE GREATER OF (A) THE FEES YOU PAID US FOR THE SERVICE IN THE 12 MONTHS BEFORE THE EVENT GIVING RISE TO THE CLAIM AND (B) ONE HUNDRED CANADIAN DOLLARS (CA$100).',
      'Nothing in these Terms excludes or limits any liability that cannot be excluded or limited under applicable law, including liability for intentional or gross fault where the law does not allow it to be limited.',
    ]],
    ['12. Indemnity', [
      `You will defend, indemnify and hold harmless ${c.legal} and its owners, directors, employees and contractors from any claims, losses, damages, fines, penalties and costs (including reasonable legal fees) brought by a third party, including patients and regulators, arising from Your Data, your use of the Service, your clinical or business activities, or your breach of these Terms or of the law.`,
    ]],
    ['13. Confidentiality and security', [
      'We will keep Your Data confidential and use it only to provide the Service, as set out in the Privacy Policy. Our security measures are described on our Security page. If we become aware of unauthorised access to Your Data, we will notify you without undue delay and give you the information we reasonably can, so that you can meet any duty you have to notify patients or regulators.',
    ]],
    ['14. Changes to these Terms', [
      'We may update these Terms or the Privacy Policy. If a change is significant, we will ask you to accept the new version the next time you sign in, and you will not be able to continue using the Service until you accept it. If you do not agree, you may stop using the Service and ask for an export of Your Data.',
    ]],
    ['15. General', [
      `These Terms are governed by the laws of the Province of ${c.province} and the federal laws of Canada that apply there. The courts of that province have exclusive jurisdiction, except where the law gives you the right to go to another court.`,
      'These Terms and the Privacy Policy are the whole agreement between us about the Service. If any part is found unenforceable, the rest stays in effect. If we do not enforce a right, we have not given it up. You may not transfer this agreement without our written consent; we may transfer it as part of a sale or reorganisation of our business. Neither of us is responsible for delays caused by events beyond reasonable control. We may send notices to the email address on your account.',
      'The parties have required that this agreement and all related documents be drawn up in English, after a French version was made available. Les parties ont exigé que la présente convention et tous les documents qui s\'y rattachent soient rédigés en anglais, une version française ayant été mise à leur disposition.',
    ]],
    ['16. Contact', [
      c.email ? `Questions about these Terms: ${c.email}.` : 'Questions about these Terms: contact us using the details on our website.',
    ]],
  ],
  fr: (c) => [
    ['', [
      `Les présentes conditions d'utilisation (les « Conditions ») constituent une entente juridique entre vous et ${c.legal} (« nous »), fournisseur de ${c.name} (le « Service »). « Vous » désigne la clinique, le cabinet ou l'entreprise qui crée un compte, ainsi que la personne qui accepte les Conditions en son nom. Cette personne confirme avoir au moins 18 ans et être autorisée à engager la clinique.`,
      `En cochant la case d'acceptation, en créant un compte ou en utilisant le Service, vous acceptez les présentes Conditions et notre Politique de confidentialité. Si vous ne les acceptez pas, n'utilisez pas le Service.`,
    ]],
    ['1. Le Service', [
      `${c.name} est un logiciel en ligne de gestion de clinique : rendez-vous, dossiers patients, notes cliniques, documents, factures, paiements, dépenses, rapports et outils connexes, y compris des fonctions facultatives de lecture du texte de photos et des assistants facultatifs de rédaction et de tenue de livres par IA.`,
      'Nous pouvons modifier, ajouter ou retirer des fonctions en tout temps. Nous tenterons de vous prévenir à l\'avance si nous retirons une fonction importante sur laquelle vous comptez.',
    ]],
    ['2. Votre compte', [
      '- Vous devez fournir des renseignements exacts lors de l\'inscription et les tenir à jour.',
      '- Vous êtes responsable de garder secrets votre mot de passe et vos codes de connexion en deux étapes, et de tout ce qui est fait avec votre compte, peu importe qui le fait. Chaque clinique a un seul identifiant : si vous le partagez avec votre personnel, vous êtes responsable de son utilisation.',
      '- Avisez-nous immédiatement si vous croyez qu\'une autre personne a accédé à votre compte.',
      '- Nous pouvons refuser une inscription ou fermer un compte faux, en double ou utilisé en violation des présentes Conditions.',
    ]],
    ['3. Essai gratuit, frais et activation', [
      `Les nouvelles cliniques bénéficient d'un essai gratuit (actuellement ${c.trial} jours). À la fin de l'essai, l'accès est restreint jusqu'à ce que nous activions le compte. L'activation se fait aux prix et pour la durée convenus avec vous; nous pouvons modifier les prix des périodes futures moyennant un préavis.`,
      'Les frais sont payables d\'avance, ne sont pas remboursables sauf si la loi l\'exige, et n\'incluent pas les taxes, que vous devez payer. Nous pouvons suspendre un compte dont les frais sont impayés.',
    ]],
    ['4. Vos données et vos responsabilités', [
      `« Vos Données » désigne tout ce que vous ou votre personnel saisissez dans le Service, y compris les renseignements sur vos patients ou clients. Vos Données vous appartiennent. Vous nous permettez de les stocker, traiter, copier, sauvegarder et afficher uniquement dans la mesure nécessaire pour fournir, sécuriser et soutenir le Service, et comme le décrit la Politique de confidentialité.`,
      'Pour les renseignements personnels sur la santé de vos patients, vous êtes le dépositaire (ou l\'organisation responsable) au sens des lois applicables sur la protection des renseignements personnels, et nous agissons uniquement comme votre fournisseur de services, selon vos instructions. Vous êtes responsable :',
      '- d\'avoir un fondement légal et tout consentement nécessaire pour recueillir, utiliser, téléverser et communiquer les renseignements des patients, y compris lorsque vous utilisez les fonctions d\'IA facultatives ou téléversez des documents;',
      '- d\'informer vos patients de la façon dont leurs renseignements sont traités, de répondre à leurs demandes d\'accès ou de rectification, et de respecter vos propres obligations légales, professionnelles et réglementaires (par exemple les règles de tenue et de conservation des dossiers de votre ordre professionnel);',
      '- de l\'exactitude, de la qualité et de la légalité de Vos Données;',
      '- de décider qui dans votre clinique peut utiliser le compte, et de sécuriser vos propres appareils, navigateurs et réseaux;',
      '- de conserver vos propres copies de Vos Données. Vous pouvez les exporter vers Excel en tout temps depuis les paramètres, et vous devriez le faire régulièrement.',
    ]],
    ['5. Aucun avis médical', [
      `${c.name} est un outil administratif. Ce n'est pas un instrument médical et il ne donne aucun avis médical, clinique, juridique, fiscal ou comptable. Le texte lu à partir de photos et les résumés, notes, chiffres et suggestions produits par l'IA peuvent être erronés ou incomplets. Vous devez les vérifier avant de vous y fier. Toutes les décisions cliniques, diagnostics, traitements, dossiers et déclarations financières demeurent entièrement votre responsabilité et celle de vos professionnels autorisés.`,
    ]],
    ['6. Utilisation acceptable', [
      'Vous ne devez pas :',
      '- utiliser le Service à des fins illégales, ou pour conserver des renseignements que vous n\'avez pas le droit de détenir;',
      '- téléverser des logiciels malveillants, ou tenter de briser, sonder, surcharger ou contourner la sécurité du Service, ou d\'accéder aux données d\'une autre clinique;',
      '- copier, revendre ou désosser le Service, ou s\'en servir pour créer un produit concurrent, sauf si la loi le permet expressément;',
      '- utiliser des outils automatisés pour extraire ou télécharger en masse le contenu du Service autrement que par ses fonctions d\'exportation;',
      '- utiliser le Service pour envoyer des pourriels, ou pour harceler, diffamer ou discriminer qui que ce soit.',
      'Nous pouvons limiter ce qu\'une clinique peut faire pendant une période donnée (par exemple consultations de dossiers, exportations ou utilisation de l\'IA) pour protéger le Service et les données des patients.',
    ]],
    ['7. Services de tiers', [
      'Le Service dépend de fournisseurs tiers pour l\'hébergement, la base de données, le stockage de fichiers et, s\'il y a lieu, le traitement par IA. Ils sont énumérés dans notre Politique de confidentialité. Nous les choisissons avec soin, mais nous ne sommes pas responsables de leurs actes, défaillances ou pannes, et leurs propres conditions peuvent aussi s\'appliquer.',
    ]],
    ['8. Disponibilité, soutien et changements', [
      'Nous visons à garder le Service disponible et fonctionnel, mais nous ne promettons pas qu\'il sera ininterrompu, exempt d\'erreurs ou toujours disponible, ni que des données ne seront jamais perdues. Il peut être indisponible pendant l\'entretien, les mises à jour, les pannes de nos fournisseurs ou des événements hors de notre contrôle. Le soutien est offert par courriel, dans la mesure de nos efforts raisonnables.',
    ]],
    ['9. Suspension et résiliation', [
      'Vous pouvez cesser d\'utiliser le Service en tout temps et nous demander de fermer votre compte et de supprimer Vos Données.',
      'Nous pouvons suspendre ou mettre fin à votre accès, avec ou sans préavis, si vous enfreignez les présentes Conditions, ne payez pas, créez un risque pour la sécurité, ou si la loi l\'exige. Nous pouvons aussi cesser d\'offrir le Service moyennant un préavis d\'au moins 30 jours.',
      'Après la fin d\'un compte, vous pouvez nous demander une exportation de Vos Données dans les 30 jours. Nous conservons Vos Données tant que le compte existe, y compris lorsque l\'accès est restreint après un essai, afin qu\'il puisse être réactivé. Lorsque vous nous demandez de les supprimer, nous les supprimons du système actif dans les 30 jours; les copies dans les sauvegardes chiffrées sont écrasées dans un délai supplémentaire de 30 jours. Les journaux d\'activité sont conservés jusqu\'à 2 ans pour des raisons de sécurité.',
    ]],
    ['10. Exclusion de garanties', [
      'DANS TOUTE LA MESURE PERMISE PAR LA LOI, LE SERVICE EST FOURNI « TEL QUEL » ET « SELON SA DISPONIBILITÉ », SANS GARANTIE NI CONDITION D\'AUCUNE SORTE, EXPRESSE, IMPLICITE OU LÉGALE, Y COMPRIS TOUTE GARANTIE OU CONDITION DE QUALITÉ MARCHANDE, D\'ADAPTATION À UN USAGE PARTICULIER, D\'EXACTITUDE, D\'ABSENCE DE CONTREFAÇON OU DE FONCTIONNEMENT ININTERROMPU.',
    ]],
    ['11. Limitation de responsabilité', [
      `DANS TOUTE LA MESURE PERMISE PAR LA LOI, ${c.legal.toUpperCase()} ET SES PROPRIÉTAIRES, ADMINISTRATEURS, EMPLOYÉS, ENTREPRENEURS ET FOURNISSEURS NE SERONT PAS RESPONSABLES DES DOMMAGES INDIRECTS, ACCESSOIRES, SPÉCIAUX, CONSÉCUTIFS, EXEMPLAIRES OU PUNITIFS, NI DE TOUTE PERTE DE PROFITS, DE REVENUS, D'AFFAIRES, D'ACHALANDAGE OU DE DONNÉES, NI DES COÛTS DE SERVICES DE REMPLACEMENT, DÉCOULANT DU SERVICE OU DES PRÉSENTES CONDITIONS OU S'Y RAPPORTANT, QUELLE QU'EN SOIT LA CAUSE, MÊME SI NOUS AVONS ÉTÉ AVISÉS DE LEUR POSSIBILITÉ.`,
      'DANS TOUTE LA MESURE PERMISE PAR LA LOI, NOTRE RESPONSABILITÉ TOTALE POUR L\'ENSEMBLE DES RÉCLAMATIONS LIÉES AU SERVICE OU AUX PRÉSENTES CONDITIONS EST LIMITÉE AU PLUS ÉLEVÉ DES MONTANTS SUIVANTS : (A) LES FRAIS QUE VOUS NOUS AVEZ PAYÉS POUR LE SERVICE AU COURS DES 12 MOIS PRÉCÉDANT L\'ÉVÉNEMENT À L\'ORIGINE DE LA RÉCLAMATION ET (B) CENT DOLLARS CANADIENS (100 $ CA).',
      'Rien dans les présentes Conditions n\'exclut ni ne limite une responsabilité qui ne peut être exclue ou limitée en vertu de la loi applicable, y compris la responsabilité pour faute intentionnelle ou lourde lorsque la loi ne permet pas de la limiter.',
    ]],
    ['12. Indemnisation', [
      `Vous vous engagez à défendre, indemniser et tenir à couvert ${c.legal} et ses propriétaires, administrateurs, employés et entrepreneurs à l'égard de toute réclamation, perte, dommage, amende, pénalité et frais (y compris des honoraires juridiques raisonnables) présentés par un tiers, y compris des patients et des organismes de réglementation, découlant de Vos Données, de votre utilisation du Service, de vos activités cliniques ou commerciales, ou de votre violation des présentes Conditions ou de la loi.`,
    ]],
    ['13. Confidentialité et sécurité', [
      'Nous garderons Vos Données confidentielles et ne les utiliserons que pour fournir le Service, comme le prévoit la Politique de confidentialité. Nos mesures de sécurité sont décrites sur notre page Sécurité. Si nous apprenons qu\'il y a eu un accès non autorisé à Vos Données, nous vous en aviserons sans délai indu et vous fournirons les renseignements que nous pouvons raisonnablement fournir, afin que vous puissiez remplir toute obligation d\'aviser les patients ou les autorités.',
    ]],
    ['14. Modifications des présentes Conditions', [
      'Nous pouvons mettre à jour les présentes Conditions ou la Politique de confidentialité. Si un changement est important, nous vous demanderons d\'accepter la nouvelle version lors de votre prochaine connexion, et vous ne pourrez pas continuer à utiliser le Service avant de l\'avoir acceptée. Si vous n\'êtes pas d\'accord, vous pouvez cesser d\'utiliser le Service et demander une exportation de Vos Données.',
    ]],
    ['15. Dispositions générales', [
      `Les présentes Conditions sont régies par les lois de la province de ${c.province} et les lois fédérales du Canada qui s'y appliquent. Les tribunaux de cette province ont compétence exclusive, sauf lorsque la loi vous donne le droit de vous adresser à un autre tribunal.`,
      'Les présentes Conditions et la Politique de confidentialité constituent l\'entente complète entre nous au sujet du Service. Si une disposition est jugée inapplicable, les autres demeurent en vigueur. Le fait de ne pas exercer un droit ne constitue pas une renonciation. Vous ne pouvez pas céder la présente entente sans notre consentement écrit; nous pouvons la céder dans le cadre d\'une vente ou d\'une réorganisation de notre entreprise. Aucune des parties n\'est responsable des retards causés par des événements hors de son contrôle raisonnable. Nous pouvons vous transmettre des avis à l\'adresse courriel de votre compte.',
      'La présente version française vous est remise avant toute autre version. Une version anglaise est également offerte; après avoir pris connaissance de la version française, les parties peuvent convenir d\'être liées par la version anglaise.',
    ]],
    ['16. Nous joindre', [
      c.email ? `Questions sur les présentes Conditions : ${c.email}.` : 'Questions sur les présentes Conditions : communiquez avec nous à l\'aide des coordonnées sur notre site.',
    ]],
  ],
};

// ---------------------------------------------------------------- Privacy Policy

const SUBPROCESSORS = {
  en: (c) => [
    `- Supabase: database, file storage and encrypted backups. Data centre: ${c.dbLocation}.`,
    `- ${c.host}: runs the application (web hosting). Data centre: ${c.appLocation}.`,
    '- OpenRouter and the AI model provider it routes a request to: only when a clinic uses an optional AI feature and the AI features are switched on. Requests are sent with data collection refused, patient contact details are never included, and patient names can be replaced by codes.',
    '- Google Fonts: the website and app download fonts from Google, which receives your device\'s IP address and browser details, as with any website you visit.',
    '- jsDelivr: delivers the text-reading program and language files to your browser. Your photos are read on your own device and are not sent to jsDelivr.',
    '- Email provider: only if we send you email (for example, sign-up confirmation codes, when switched on).',
  ],
  fr: (c) => [
    `- Supabase : base de données, stockage de fichiers et sauvegardes chiffrées. Centre de données : ${c.dbLocation}.`,
    `- ${c.host} : exécution de l'application (hébergement Web). Centre de données : ${c.appLocation}.`,
    '- OpenRouter et le fournisseur de modèle d\'IA vers lequel il dirige une requête : seulement lorsqu\'une clinique utilise une fonction d\'IA facultative et que ces fonctions sont activées. Les requêtes sont envoyées en refusant la collecte de données, les coordonnées des patients ne sont jamais incluses et les noms des patients peuvent être remplacés par des codes.',
    '- Google Fonts : le site et l\'application téléchargent des polices de Google, qui reçoit l\'adresse IP et les détails du navigateur de votre appareil, comme pour tout site que vous visitez.',
    '- jsDelivr : fournit à votre navigateur le programme de lecture de texte et les fichiers de langue. Vos photos sont lues sur votre propre appareil et ne sont pas envoyées à jsDelivr.',
    '- Fournisseur de courriel : seulement si nous vous envoyons des courriels (par exemple des codes de confirmation d\'inscription, lorsque cette fonction est activée).',
  ],
};

const PRIVACY = {
  en: (c) => [
    ['', [
      `This Privacy Policy explains how ${c.legal} ("we", "us") collects, uses, discloses and protects personal information in connection with ${c.name} (the "Service") and this website. We follow Canada's Personal Information Protection and Electronic Documents Act (PIPEDA) and, where they apply, provincial privacy and health-information laws.`,
    ]],
    ['1. Two kinds of information', [
      '- Account information: information about clinics and the people who use the Service on their behalf. We are responsible for this information.',
      '- Patient information: information that clinics put into the Service about their patients or clients, such as names, contact details, dates of birth, medical history, allergies, medications, clinical notes, appointments, invoices and uploaded documents. The clinic is responsible for this information (it is the custodian or organisation in control). We handle it only as the clinic\'s service provider, to run the Service for that clinic and on its instructions.',
      'If you are a patient and want to see, correct or ask about your information, please contact your clinic. If you contact us, we will pass your request to the clinic.',
    ]],
    ['2. What we collect', [
      '- Account details: clinic name, type of practice, contact person\'s name, email address, phone number, address and settings. Passwords are stored only as a one-way scrambled value (hash) that cannot be turned back into the password.',
      '- Security and usage records: sign-in times, IP addresses, browser and device type, and an activity log of actions taken in the account (for example who viewed or changed a record, exports and downloads). For AI features we record the amount of use and cost, never the question asked.',
      '- Patient information entered by clinics, as described above.',
      '- Messages you send us, for example support emails.',
      'Our public website does not use advertising or analytics cookies or tracking. The app uses one essential cookie to keep you signed in, and stores small preferences (such as the document-reading language) in your browser.',
    ]],
    ['3. How we use it', [
      '- to provide, maintain and secure the Service, including backups;',
      '- to manage accounts, trials, activation and billing;',
      '- to give support and send service messages (we do not send marketing email without your consent);',
      '- to detect, prevent and investigate fraud, abuse and security incidents, and to enforce our Terms;',
      '- to meet legal obligations.',
      'We do not sell personal information. We do not use patient information for advertising, for profiling, or to train AI models, and we do not look at it except when needed to provide support you ask for, to keep the Service secure, or when required by law.',
    ]],
    ['4. Service providers and where data is stored', [
      'We use these service providers, who process information on our behalf under their own security and privacy commitments:',
      ...SUBPROCESSORS.en(c),
      c.virginia && !c.location
        ? 'Your information is stored in Canada (Supabase, Montreal), but the application server that processes it runs in the United States (Render, Virginia), so information passes through and is processed in the United States. Supabase and Render are companies based in the United States, so information kept with or processed by them may be accessible to courts, law enforcement and national security authorities under United States law. Clinics that are subject to rules about storing or processing health information outside Canada or their province (for example Quebec, or public bodies in British Columbia and Nova Scotia) must check that this is acceptable for them before using the Service.'
        : c.canada && !c.location
        ? 'Your information is stored and processed in Canada. Supabase and Fly.io are companies based in the United States, so information kept with them could still be subject to lawful access requests under United States law. Some clinics are subject to rules about where health information may be stored or processed (for example in Quebec, or public bodies in British Columbia and Nova Scotia); they should check that this setup meets those rules before using the Service.'
        : `Your information is stored and processed outside Canada, currently in ${c.dbLocation}, and may be accessible to courts, law enforcement and national security authorities there under local law. Clinics that are subject to rules about storing health information outside Canada or their province (for example Quebec, or public bodies in British Columbia and Nova Scotia) must check that this is acceptable for them before using the Service.`,
    ]],
    ['5. When we disclose information', [
      '- to the service providers listed above, only as needed to run the Service;',
      '- when required by law, court order or a lawful request from authorities, in which case we will tell the clinic concerned if the law allows;',
      '- to protect the rights, safety or property of patients, clinics, us or others, in an emergency;',
      '- to a buyer or successor if our business is sold or reorganised, under the same protections.',
    ]],
    ['6. Security', [
      'We protect information with administrative, technical and physical safeguards appropriate to its sensitivity, described on our Security page. These include encryption of medical details, notes and files, encrypted connections, optional two-step sign-in, account lockouts and a full activity log. No method of storage or transmission is completely secure, so we cannot guarantee absolute security.',
      'If a breach of security safeguards involves personal information, we will notify the affected clinic without undue delay and work with it. As the organisation in control of patient information, the clinic decides whether to notify patients and regulators; we will notify individuals and the Privacy Commissioner ourselves where the law requires us to.',
    ]],
    ['7. How long we keep information', [
      '- Account and patient information: for as long as the clinic\'s account exists, including after a trial ends, so it can be reactivated. When a clinic asks us to delete its account, we delete its data from the live system within 30 days, and copies in encrypted backups are overwritten within a further 30 days.',
      '- Activity and security logs: up to 2 years.',
      '- Sign-in sessions: deleted when they expire or when you sign out.',
      'Clinics are responsible for keeping patient records for as long as their own laws and regulatory college require, for example by exporting them before closing an account.',
    ]],
    ['8. Your rights', [
      'You can ask to access or correct the account information we hold about you, withdraw consent (which may mean we can no longer provide the Service), or ask us to close your account and delete your data, by emailing us. We will reply within 30 days. Patients should send requests about their records to their clinic.',
      'If you are not satisfied with our answer, you can complain to the Office of the Privacy Commissioner of Canada (priv.gc.ca) or to your provincial privacy commissioner.',
    ]],
    ['9. Children', [
      'The Service is for clinics and their staff, not for children. Clinics may store information about patients who are minors, under the clinic\'s responsibility.',
    ]],
    ['10. Changes', [
      'We may update this policy. If a change is significant, we will ask clinics to accept it the next time they sign in. The date at the top shows when it last changed.',
    ]],
    ['11. Contact and person responsible', [
      c.email ? `The person responsible for the protection of personal information at ${c.legal} can be reached at ${c.email}.`
        : `The person responsible for the protection of personal information at ${c.legal} can be reached using the contact details on our website.`,
    ]],
  ],
  fr: (c) => [
    ['', [
      `La présente Politique de confidentialité explique comment ${c.legal} (« nous ») recueille, utilise, communique et protège les renseignements personnels dans le cadre de ${c.name} (le « Service ») et de ce site. Nous respectons la Loi sur la protection des renseignements personnels et les documents électroniques (LPRPDE) du Canada et, lorsqu'elles s'appliquent, les lois provinciales sur la protection des renseignements personnels et des renseignements sur la santé.`,
    ]],
    ['1. Deux types de renseignements', [
      '- Renseignements de compte : renseignements sur les cliniques et les personnes qui utilisent le Service en leur nom. Nous sommes responsables de ces renseignements.',
      '- Renseignements sur les patients : renseignements que les cliniques saisissent dans le Service au sujet de leurs patients ou clients, comme les noms, coordonnées, dates de naissance, antécédents médicaux, allergies, médicaments, notes cliniques, rendez-vous, factures et documents téléversés. La clinique est responsable de ces renseignements (elle en est le dépositaire ou l\'organisation responsable). Nous les traitons uniquement à titre de fournisseur de services de la clinique, pour faire fonctionner le Service pour elle et selon ses instructions.',
      'Si vous êtes un patient et souhaitez consulter, corriger ou poser une question sur vos renseignements, communiquez avec votre clinique. Si vous communiquez avec nous, nous transmettrons votre demande à la clinique.',
    ]],
    ['2. Ce que nous recueillons', [
      '- Renseignements de compte : nom de la clinique, type de pratique, nom de la personne-ressource, adresse courriel, numéro de téléphone, adresse et paramètres. Les mots de passe sont conservés uniquement sous forme de valeur brouillée à sens unique (hachage) qui ne peut pas être reconvertie en mot de passe.',
      '- Registres de sécurité et d\'utilisation : heures de connexion, adresses IP, type de navigateur et d\'appareil, et journal des actions effectuées dans le compte (par exemple qui a consulté ou modifié un dossier, les exportations et les téléchargements). Pour les fonctions d\'IA, nous enregistrons la quantité d\'utilisation et le coût, jamais la question posée.',
      '- Les renseignements sur les patients saisis par les cliniques, comme décrit ci-dessus.',
      '- Les messages que vous nous envoyez, par exemple les courriels de soutien.',
      'Notre site public n\'utilise aucun témoin (cookie) publicitaire ou analytique ni aucun suivi. L\'application utilise un seul témoin essentiel pour garder votre session ouverte, et conserve de petites préférences (comme la langue de lecture des documents) dans votre navigateur.',
    ]],
    ['3. Comment nous les utilisons', [
      '- pour fournir, maintenir et sécuriser le Service, y compris les sauvegardes;',
      '- pour gérer les comptes, les essais, l\'activation et la facturation;',
      '- pour offrir du soutien et envoyer des messages liés au Service (nous n\'envoyons pas de courriels de marketing sans votre consentement);',
      '- pour détecter, prévenir et enquêter sur la fraude, les abus et les incidents de sécurité, et faire respecter nos Conditions;',
      '- pour respecter nos obligations légales.',
      'Nous ne vendons pas de renseignements personnels. Nous n\'utilisons pas les renseignements sur les patients à des fins publicitaires, de profilage ou d\'entraînement de modèles d\'IA, et nous ne les consultons pas, sauf si cela est nécessaire pour fournir le soutien que vous demandez, pour assurer la sécurité du Service ou lorsque la loi l\'exige.',
    ]],
    ['4. Fournisseurs de services et lieu de stockage', [
      'Nous faisons appel aux fournisseurs de services suivants, qui traitent des renseignements pour notre compte selon leurs propres engagements de sécurité et de confidentialité :',
      ...SUBPROCESSORS.fr(c),
      c.virginia && !c.location
        ? "Vos renseignements sont stockés au Canada (Supabase, Montréal), mais le serveur d'application qui les traite est situé aux États-Unis (Render, Virginie); les renseignements transitent donc par les États-Unis et y sont traités. Supabase et Render sont des entreprises établies aux États-Unis; les renseignements qu'elles conservent ou traitent peuvent donc être accessibles aux tribunaux, aux forces de l'ordre et aux autorités de sécurité nationale en vertu des lois américaines. Les cliniques assujetties à des règles sur le stockage ou le traitement des renseignements de santé à l'extérieur du Canada ou de leur province (par exemple au Québec, ou les organismes publics de la Colombie-Britannique et de la Nouvelle-Écosse) doivent vérifier que cela est acceptable pour elles avant d'utiliser le Service."
        : c.canada && !c.location
        ? "Vos renseignements sont stockés et traités au Canada. Supabase et Fly.io sont des entreprises établies aux États-Unis; les renseignements qu'elles conservent pourraient donc faire l'objet de demandes d'accès légitimes en vertu des lois américaines. Certaines cliniques sont assujetties à des règles sur le lieu de stockage ou de traitement des renseignements de santé (par exemple au Québec, ou les organismes publics de la Colombie-Britannique et de la Nouvelle-Écosse); elles doivent vérifier que cette configuration respecte ces règles avant d'utiliser le Service."
        : `Vos renseignements sont stockés et traités à l'extérieur du Canada, actuellement à ${c.dbLocation}, et peuvent être accessibles aux tribunaux, aux forces de l'ordre et aux autorités de sécurité nationale de cet endroit en vertu des lois locales. Les cliniques assujetties à des règles sur le stockage des renseignements de santé à l'extérieur du Canada ou de leur province (par exemple au Québec, ou les organismes publics de la Colombie-Britannique et de la Nouvelle-Écosse) doivent vérifier que cela est acceptable pour elles avant d'utiliser le Service.`,
    ]],
    ['5. Quand nous communiquons des renseignements', [
      '- aux fournisseurs de services énumérés ci-dessus, uniquement dans la mesure nécessaire pour faire fonctionner le Service;',
      '- lorsque la loi, une ordonnance judiciaire ou une demande légitime des autorités l\'exige; nous en informerons alors la clinique concernée si la loi le permet;',
      '- pour protéger les droits, la sécurité ou les biens des patients, des cliniques, de nous-mêmes ou d\'autres personnes, en cas d\'urgence;',
      '- à un acheteur ou successeur si notre entreprise est vendue ou réorganisée, avec les mêmes protections.',
    ]],
    ['6. Sécurité', [
      'Nous protégeons les renseignements par des mesures administratives, techniques et physiques adaptées à leur sensibilité, décrites sur notre page Sécurité. Elles comprennent le chiffrement des renseignements médicaux, des notes et des fichiers, des connexions chiffrées, la connexion en deux étapes facultative, le verrouillage des comptes et un journal d\'activité complet. Aucune méthode de stockage ou de transmission n\'est parfaitement sûre; nous ne pouvons donc pas garantir une sécurité absolue.',
      'Si une atteinte aux mesures de sécurité touche des renseignements personnels, nous aviserons la clinique concernée sans délai indu et collaborerons avec elle. En tant qu\'organisation responsable des renseignements sur les patients, la clinique décide s\'il faut aviser les patients et les autorités; nous aviserons nous-mêmes les personnes concernées et le commissaire à la protection de la vie privée lorsque la loi nous y oblige.',
    ]],
    ['7. Durée de conservation', [
      '- Renseignements de compte et sur les patients : tant que le compte de la clinique existe, y compris après la fin d\'un essai, afin qu\'il puisse être réactivé. Lorsqu\'une clinique nous demande de supprimer son compte, nous supprimons ses données du système actif dans les 30 jours, et les copies dans les sauvegardes chiffrées sont écrasées dans un délai supplémentaire de 30 jours.',
      '- Journaux d\'activité et de sécurité : jusqu\'à 2 ans.',
      '- Sessions de connexion : supprimées à leur expiration ou à la déconnexion.',
      'Les cliniques sont responsables de conserver les dossiers des patients aussi longtemps que leurs lois et leur ordre professionnel l\'exigent, par exemple en les exportant avant de fermer un compte.',
    ]],
    ['8. Vos droits', [
      'Vous pouvez demander à consulter ou à corriger les renseignements de compte que nous détenons à votre sujet, retirer votre consentement (ce qui peut nous empêcher de continuer à fournir le Service) ou nous demander de fermer votre compte et de supprimer vos données, en nous écrivant par courriel. Nous répondrons dans les 30 jours. Les patients doivent adresser leurs demandes concernant leurs dossiers à leur clinique.',
      'Si notre réponse ne vous satisfait pas, vous pouvez porter plainte auprès du Commissariat à la protection de la vie privée du Canada (priv.gc.ca) ou de la commission de protection de la vie privée de votre province (au Québec, la Commission d\'accès à l\'information).',
    ]],
    ['9. Enfants', [
      'Le Service s\'adresse aux cliniques et à leur personnel, pas aux enfants. Les cliniques peuvent conserver des renseignements sur des patients mineurs, sous leur responsabilité.',
    ]],
    ['10. Modifications', [
      'Nous pouvons mettre à jour la présente politique. Si un changement est important, nous demanderons aux cliniques de l\'accepter lors de leur prochaine connexion. La date en haut de la page indique la dernière modification.',
    ]],
    ['11. Nous joindre et personne responsable', [
      c.email ? `La personne responsable de la protection des renseignements personnels chez ${c.legal} peut être jointe à ${c.email}.`
        : `La personne responsable de la protection des renseignements personnels chez ${c.legal} peut être jointe à l'aide des coordonnées sur notre site.`,
    ]],
  ],
};

// ---------------------------------------------------------------- Security

const SECURITY = {
  en: (c) => [
    ['', [`This page describes how ${c.name} protects clinic and patient information. It forms part of our Privacy Policy.`]],
    ['Encryption', [
      '- Medical details (address, emergency contact, insurance, allergies, medical history, medications, notes), clinical notes, appointment notes, text read from documents and every uploaded file are encrypted with AES-256-GCM before they are stored. The encryption key is kept separately from the database.',
      '- All connections to the Service use HTTPS (TLS), with HTTP Strict Transport Security. The connection between the application and the database is encrypted and the database\'s certificate is verified.',
      '- Backups are made daily, encrypted and compressed, and kept for a limited time.',
    ]],
    ['Signing in', [
      '- Passwords are stored only as salted scrypt hashes. Very common passwords, and passwords that match the clinic\'s email or name, are refused.',
      '- Optional two-step sign-in with an authenticator app, with one-time recovery codes.',
      '- Accounts lock for 15 minutes after 5 wrong passwords, and repeated failed sign-ins from one address are slowed down.',
      '- Sessions use a secure, HttpOnly cookie that cannot be read by scripts, and only a scrambled copy of the session code is stored. Clinic sessions end after 2 hours without activity and after 14 days at most. You can see your signed-in devices and sign them out from Settings.',
    ]],
    ['Separation and monitoring', [
      '- Every request is checked so that a clinic can only reach its own records.',
      '- An activity log records sign-ins, failed sign-ins, every time a patient record is opened, every change, exports, downloads and use of AI features. Clinics can see their own log.',
      '- Hourly limits on record views, exports and file downloads reduce the damage if an account is misused.',
      '- The online administration panel requires two-step sign-in, and the encryption key cannot be viewed online.',
    ]],
    ['In the browser', [
      '- A strict Content Security Policy, protection against clickjacking and cross-site request forgery, and uploaded files are checked by their content and served in a sandbox.',
      '- Text in photos is read on your own device; the photo is only uploaded if you choose to save it to the patient\'s file.',
    ]],
    ['AI features (optional)', [
      '- Only switched on by the owner, and can be turned off per clinic.',
      '- Requests are sent with data collection by the AI provider refused. Phone numbers, email addresses, addresses, insurance and emergency contacts are never sent; dates of birth are turned into ages; patient names can be replaced by codes. The AI bookkeeper sees only financial records, never clinical notes or medical details.',
    ]],
    ['What clinics should do', [
      '- Use a strong, unique password and turn on two-step sign-in.',
      '- Keep your devices up to date and locked, and sign out on shared computers.',
      '- Export your data regularly and keep the copy somewhere safe.',
      c.email ? `- Tell us straight away at ${c.email} if you suspect a problem.` : '- Tell us straight away if you suspect a problem.',
    ]],
    ['Reporting a security issue', [
      c.email ? `If you believe you have found a security weakness, please email ${c.email}. Please do not access other people's data or disrupt the Service while testing.`
        : 'If you believe you have found a security weakness, please contact us. Please do not access other people\'s data or disrupt the Service while testing.',
    ]],
  ],
  fr: (c) => [
    ['', [`Cette page décrit comment ${c.name} protège les renseignements des cliniques et des patients. Elle fait partie de notre Politique de confidentialité.`]],
    ['Chiffrement', [
      '- Les renseignements médicaux (adresse, contact d\'urgence, assurance, allergies, antécédents, médicaments, notes), les notes cliniques, les notes de rendez-vous, le texte lu dans les documents et tous les fichiers téléversés sont chiffrés avec AES-256-GCM avant d\'être stockés. La clé de chiffrement est conservée séparément de la base de données.',
      '- Toutes les connexions au Service utilisent HTTPS (TLS), avec HTTP Strict Transport Security. La connexion entre l\'application et la base de données est chiffrée et le certificat de la base de données est vérifié.',
      '- Des sauvegardes quotidiennes sont faites, chiffrées et compressées, et conservées pendant une durée limitée.',
    ]],
    ['Connexion', [
      '- Les mots de passe sont conservés uniquement sous forme de hachages scrypt salés. Les mots de passe très courants et ceux qui correspondent au courriel ou au nom de la clinique sont refusés.',
      '- Connexion en deux étapes facultative avec une application d\'authentification, et codes de récupération à usage unique.',
      '- Les comptes sont verrouillés 15 minutes après 5 mots de passe erronés, et les tentatives répétées à partir d\'une même adresse sont ralenties.',
      '- Les sessions utilisent un témoin sécurisé HttpOnly que les scripts ne peuvent pas lire, et seule une copie brouillée du code de session est conservée. Les sessions des cliniques se terminent après 2 heures d\'inactivité et après 14 jours au maximum. Vous pouvez voir vos appareils connectés et les déconnecter depuis les paramètres.',
    ]],
    ['Séparation et surveillance', [
      '- Chaque requête est vérifiée afin qu\'une clinique ne puisse accéder qu\'à ses propres dossiers.',
      '- Un journal d\'activité enregistre les connexions, les échecs de connexion, chaque ouverture d\'un dossier patient, chaque modification, les exportations, les téléchargements et l\'utilisation des fonctions d\'IA. Les cliniques peuvent consulter leur propre journal.',
      '- Des limites horaires sur les consultations de dossiers, les exportations et les téléchargements de fichiers réduisent les dégâts en cas d\'utilisation abusive d\'un compte.',
      '- Le panneau d\'administration en ligne exige la connexion en deux étapes, et la clé de chiffrement ne peut pas être consultée en ligne.',
    ]],
    ['Dans le navigateur', [
      '- Une politique de sécurité du contenu (CSP) stricte, une protection contre le détournement de clic et la falsification de requêtes intersites, et les fichiers téléversés sont vérifiés selon leur contenu et servis dans un bac à sable.',
      '- Le texte des photos est lu sur votre propre appareil; la photo n\'est téléversée que si vous choisissez de l\'enregistrer dans le dossier du patient.',
    ]],
    ['Fonctions d\'IA (facultatives)', [
      '- Activées seulement par le propriétaire, et désactivables pour chaque clinique.',
      '- Les requêtes sont envoyées en refusant la collecte de données par le fournisseur d\'IA. Les numéros de téléphone, adresses courriel, adresses, assurances et contacts d\'urgence ne sont jamais envoyés; les dates de naissance sont converties en âges; les noms des patients peuvent être remplacés par des codes. L\'assistant de tenue de livres ne voit que les données financières, jamais les notes cliniques ni les renseignements médicaux.',
    ]],
    ['Ce que les cliniques doivent faire', [
      '- Utiliser un mot de passe fort et unique et activer la connexion en deux étapes.',
      '- Garder leurs appareils à jour et verrouillés, et se déconnecter sur les ordinateurs partagés.',
      '- Exporter leurs données régulièrement et conserver la copie en lieu sûr.',
      c.email ? `- Nous aviser immédiatement à ${c.email} en cas de doute.` : '- Nous aviser immédiatement en cas de doute.',
    ]],
    ['Signaler un problème de sécurité', [
      c.email ? `Si vous croyez avoir trouvé une faiblesse de sécurité, écrivez-nous à ${c.email}. N'accédez pas aux données d'autres personnes et ne perturbez pas le Service pendant vos vérifications.`
        : 'Si vous croyez avoir trouvé une faiblesse de sécurité, communiquez avec nous. N\'accédez pas aux données d\'autres personnes et ne perturbez pas le Service pendant vos vérifications.',
    ]],
  ],
};

const DOCS = { terms: TERMS, privacy: PRIVACY, security: SECURITY };

// Returns [[heading, [lines]]] for one document in one language.
function legalSections(doc, lang, settings, trialDays) {
  const c = { ...legalInfo(settings), trial: trialDays };
  return DOCS[doc][lang](c);
}

module.exports = { TERMS_VERSION, UPDATED, legalInfo, legalSections };
