// Knowledge base for "Dekrozo Chat" (Albanian + English). Keywords are lowercase, without diacritics.
export const SUPPORT_EMAIL = 'support@dekrozo.com';

export const CHIPS = {
  sq: ['Si regjistrohem?', 'Nuk më erdhi kodi', 'A është falas?', 'Çfarë vegla keni?', 'Dua të flas me njeri'],
  en: ['How do I sign up?', 'I did not get the code', 'Is it free?', 'What tools do you have?', 'I want to talk to a person'],
};

export const GREETING = {
  sq: name => `Përshëndetje ${name}! Jam asistenti i Dekrozo. Mund të të ndihmoj me regjistrimin, hyrjen, veglat, privatësinë dhe çdo pyetje tjetër. Zgjidh një pyetje më poshtë ose shkruaj të tuajën. Mund të më dërgosh edhe një PDF ose një sticker.`,
  en: name => `Hello ${name}! I am the Dekrozo assistant. I can help with signing up, signing in, the tools, privacy and any other question. Pick a question below or type your own. You can also send me a PDF or a sticker.`,
};

// k: keywords (any language). a: answer per language. Longer matching keywords score higher.
export const KB = [
  { id: 'sports', k: ['rezultat', 'ndeshj', 'lajme', 'sport', 'live score', 'scores', 'results', 'fixtures', 'match', 'news', 'tabela', 'standings', 'premier league', 'champions'],
    a: { sq: 'Pasi hyn, hap "Rezultate & Lajme" nga faqja kryesore ose nga menyja: ndeshje të drejtpërdrejta, ndeshjet e ditës (mund të zgjedhësh datën), tabela dhe lajme për Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Champions League, Kategoria Superiore, NBA dhe të tjera. Të dhënat vijnë nga ESPN dhe mund të vonojnë pak.', en: 'After signing in, open "Scores & News" from the home page or the menu: live matches, matches of the day (you can pick the date), tables and news for the Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Champions League, the Albanian Superliga, NBA and more. Data comes from ESPN and may be slightly delayed.' } },
  { id: 'journal', k: ['ditar', 'journal', 'roi', 'yield', 'arbitraz', 'arbitrage', 'value bet', 'bankroll', 'kapital'],
    a: { sq: 'Në "Qendra e basteve & financës" gjen: Ditar basteve dhe tradeve (fitimi, ROI, grafik), Vlerë basti, Arbitrazh, Kelly, Menaxher kapitali dhe Madhësia e pozicionit. Ditari ruhet në llogarinë tënde dhe e sheh në çdo pajisje. Janë llogaritëse, jo këshillë financiare.', en: 'In the "Betting & finance hub" you will find: Bet & trade journal (profit, ROI, chart), Value bet, Arbitrage, Kelly, Bankroll manager and Position size. Your journal is saved in your account and available on every device. They are calculators, not financial advice.' } },
  { id: 'signup', k: ['regjistr', 'krijoj llogari', 'krijo llogari', 'hap llogari', 'sign up', 'signup', 'register', 'create account', 'create an account', 'new account'],
    a: { sq: 'Për të regjistruar llogari: hap dekrozo.com, shtyp "Regjistrohu", shkruaj emrin, mbiemrin dhe email-in, pastaj fut kodin 6-shifror që të dërgojmë në email. Nuk ke nevojë për fjalëkalim.', en: 'To create an account: open dekrozo.com, press "Sign up", enter your first name, last name and email, then enter the 6-digit code we email you. No password is needed.' } },
  { id: 'nocode', k: ['nuk me erdhi', 'nuk mberriti', 'kodi nuk', 'nuk marr kod', 'nuk po vjen', 'kod nuk', 'po me vjen', 'nuk vjen', 'vjen kodi', 'kodi ne email', 'spam', 'did not get', 'didn t get', 'not receive', 'no code', 'code not', 'never arrived', 'code did'],
    a: { sq: 'Nëse kodi nuk të vjen: 1) kontrollo dosjen Spam/Junk dhe Promotions; 2) sigurohu që email-i është shkruar saktë; 3) prit një minutë dhe kërko kod të ri (ka pauzë 60 sekondash); 4) provo një email tjetër. Kodi vlen 10 minuta. Nëse vazhdon, shkruaj email-in tënd këtu dhe e kalojmë te mbështetja.', en: 'If the code does not arrive: 1) check your Spam/Junk and Promotions folders; 2) make sure the email is typed correctly; 3) wait a minute and request a new code (there is a 60-second pause); 4) try another email. The code is valid for 10 minutes. If it still fails, tell us your email here and we will pass it to support.' } },
  { id: 'login', k: ['hyr ', 'hyrje', 'kyc', 'log in', 'login', 'sign in', 'signin', 'cannot enter', 'nuk hyj', 'nuk mund te hyj'],
    a: { sq: 'Për të hyrë: shtyp "Hyr", shkruaj email-in me të cilin u regjistrove dhe fut kodin 6-shifror që të vjen në email. Sesioni të mbahet i hapur 14 ditë.', en: 'To sign in: press "Sign in", enter the email you signed up with and the 6-digit code that arrives by email. Your session stays open for 14 days.' } },
  { id: 'password', k: ['fjalekalim', 'password', 'harrova', 'forgot', 'reset'],
    a: { sq: 'Dekrozo nuk përdor fjalëkalim. Hyrja bëhet me një kod 6-shifror në email, prandaj nuk ke çfarë të harrosh ose rivendosësh.', en: 'Dekrozo does not use passwords. You sign in with a 6-digit code by email, so there is nothing to forget or reset.' } },
  { id: 'free', k: ['falas', 'cmim', 'kushton', 'pages', 'abonim', 'free', 'price', 'pricing', 'cost', 'subscription', 'how much', 'paid', 'premium', 'refund', 'rimbursim'],
    a: { sq: 'Po, Dekrozo është falas. Regjistrohesh një herë dhe i përdor të gjitha veglat pa kufi, pa abonim dhe pa pagesa.', en: 'Yes, Dekrozo is free. Sign up once and use all the tools with no limits, no subscription and no payments.' } },
  { id: 'tools', k: ['cfare vegla', 'vegla keni', 'lista e vegl', 'veglat', 'what tools', 'which tools', 'list of tools', 'tools do you', 'features'],
    a: { sq: 'Kemi dhjetëra vegla: JSON, Base64, hash, JWT, UUID, regex, cron, QR, ngjyra, rrjet/IP, datë/kohë, tekst, matematikë. Të reja: odds, Kelly, risk/reward, interes i përbërë, gradiente CSS, paleta ngjyrash, hije, kompresor imazhesh, rrota e emrave dhe Pomodoro. Pas hyrjes i gjen të gjitha te faqja kryesore.', en: 'We have dozens of tools: JSON, Base64, hashing, JWT, UUID, regex, cron, QR, colors, network/IP, date/time, text, math. New ones: odds, Kelly, risk/reward, compound interest, CSS gradients, color palettes, shadows, image compressor, wheel of names and Pomodoro. After signing in you will find them all on the home page.' } },
  { id: 'privacy', k: ['privat', 'te dhena', 'siguri e te dh', 'ruani', 'ruan', 'data', 'privacy', 'gdpr', 'cookie', 'store my', 'tracking', 'upload'],
    a: { sq: 'Shumica e veglave punojnë vetëm në shfletuesin tënd dhe nuk dërgojnë asgjë në server. Ruajmë vetëm emrin, mbiemrin dhe email-in e regjistrimit; kodet ruhen të koduara dhe skadojnë pas 10 minutash. Sesioni mbahet në një cookie 14 ditore.', en: 'Most tools run only in your browser and send nothing to the server. We only store the first name, last name and email from sign-up; codes are stored hashed and expire after 10 minutes. Your session is kept in a 14-day cookie.' } },
  { id: 'delete', k: ['fshi llogari', 'fshij llogari', 'fshirje', 'delete account', 'delete my', 'remove my account', 'close account', 'unsubscribe'],
    a: { sq: `Për të fshirë llogarinë ose të dhënat, na shkruaj te ${SUPPORT_EMAIL} nga email-i i regjistrimit dhe e bëjmë.`, en: `To delete your account or data, write to ${SUPPORT_EMAIL} from the email you signed up with and we will do it.` } },
  { id: 'contact', k: ['kontakt', 'email i mbeshtetjes', 'si ju kontaktoj', 'telefon', 'numer', 'contact', 'phone', 'reach you', 'support email', 'address', 'adrese'],
    a: { sq: `Mund të na shkruash te ${SUPPORT_EMAIL} ose të vazhdosh këtu në chat. Nuk kemi linjë telefonike.`, en: `You can write to us at ${SUPPORT_EMAIL} or continue here in the chat. We do not have a phone line.` } },
  { id: 'language', k: ['gjuh', 'shqip', 'anglisht', 'language', 'english', 'albanian', 'translate'],
    a: { sq: 'Dekrozo është në shqip dhe anglisht. Ndërro gjuhën me butonin SQ | EN në krye të faqes. Email-et vijnë në gjuhën që ke zgjedhur.', en: 'Dekrozo is available in Albanian and English. Switch language with the SQ | EN button at the top of the page. Emails arrive in the language you chose.' } },
  { id: 'scroll', k: ['scroll', 'ngec', 'ngjit', 'nuk lviz', 'nuk lëviz', 'stuck', 'freez', 'laggy', 'slow', 'ngadal', 'nuk punon', 'not working', 'broken', 'nuk hapet', 'does not open', 'error', 'gabim', 'bug'],
    a: { sq: 'Më vjen keq për problemin. Provo: 1) rifresko faqen; 2) hape në dritare private; 3) përditëso shfletuesin. Nëse vazhdon, na trego cila vegël është, çfarë shkrove dhe në çfarë pajisjeje, dhe e dërgojmë te mbështetja.', en: 'Sorry about the trouble. Try: 1) refresh the page; 2) open it in a private window; 3) update your browser. If it continues, tell us which tool it is, what you entered and on what device, and we will send it to support.' } },
  { id: 'coffee', k: ['kafe', 'dhurat', 'mbeshtet projektin', 'donate', 'coffee', 'support the project', 'crypto', 'wallet', 'portofol'],
    a: { sq: 'Faleminderit që do të mbështesësh Dekrozo! Shtyp butonin "Më blej një kafe" në krye të aplikacionit dhe dërgo crypto në adresën që shfaqet. Është plotësisht opsionale.', en: 'Thank you for wanting to support Dekrozo! Press the "Buy me a coffee" button at the top of the app and send crypto to the address shown. It is entirely optional.' } },
  { id: 'request', k: ['sugjeri', 'vegel te re', 'shto vegel', 'dua nje vegel', 'request a tool', 'new tool', 'suggest', 'feature request', 'add a tool', 'missing tool'],
    a: { sq: 'Na pëlqen të marrim ide! Përshkruaj veglën që të duhet (çfarë merr, çfarë duhet të japë) dhe e kalojmë te ekipi.', en: 'We love ideas! Describe the tool you need (what goes in, what should come out) and we will pass it to the team.' } },
  { id: 'opensource', k: ['open source', 'open-source', 'licenc', 'license', 'gpl', 'github', 'kodi burimor', 'source code', 'it-tools'],
    a: { sq: 'Dekrozo bazohet në projektin open-source IT-Tools (licenca GPL-3.0). Versioni ynë i ristilizuar dhe i zgjeruar është në GitHub: github.com/loshiballa-ux/it-tools.', en: 'Dekrozo is based on the open-source IT-Tools project (GPL-3.0 license). Our restyled and extended version is on GitHub: github.com/loshiballa-ux/it-tools.' } },
  { id: 'session', k: ['dil nga llogaria', 'logout', 'log out', 'sign out', 'sesion', 'session', 'dil '],
    a: { sq: 'Për të dalë shtyp "Dil" në krye të kryefaqes. Sesioni zgjat 14 ditë nëse nuk del.', en: 'To sign out press "Sign out" at the top of the home page. Your session lasts 14 days if you do not sign out.' } },
  { id: 'changeemail', k: ['ndrysho email', 'ndryshoj email', 'email tjeter', 'change email', 'change my email', 'different email', 'wrong email', 'email i gabuar'],
    a: { sq: `Për të ndryshuar email-in, na shkruaj te ${SUPPORT_EMAIL} nga email-i i vjetër dhe tregoji të resë. Mund edhe të regjistrohesh me email të ri.`, en: `To change your email, write to ${SUPPORT_EMAIL} from the old email and tell us the new one. You can also simply sign up with the new email.` } },
  { id: 'finance', k: ['kshill financiar', 'keshill', 'financial advice', 'invest', 'trading', 'bet ', 'betting', 'kelly', 'odds', 'risk', 'kuota', 'interes'],
    a: { sq: 'Veglat e financës (odds, Kelly, risk/reward, interes i përbërë) janë llogaritëse dhe jo këshillë financiare. Nuk përfshijnë komisione, rrëshqitje çmimi apo kosto të tjera. Vendimet e merr ti.', en: 'The finance tools (odds, Kelly, risk/reward, compound interest) are calculators, not financial advice. They do not include fees, slippage or other costs. The decisions are yours.' } },
  { id: 'json', k: ['json'],
    a: { sq: 'Për JSON: te vegla "Formatues JSON" ngjit tekstin dhe merr versionin e formatuar. Gabimet zakonisht vijnë nga thonjëza të vetme ose presje e tepërt në fund. Ka edhe Minifikues, Krahasues dhe konvertues JSON në YAML/CSV/TypeScript.', en: 'For JSON: in the "JSON prettify" tool paste your text to get the formatted version. Errors usually come from single quotes or a trailing comma. There are also a minifier, a diff tool and converters from JSON to YAML/CSV/TypeScript.' } },
  { id: 'token', k: ['token', 'gjenerues', 'uuid', 'generate password', 'gjenero fjalekalim', 'strong password'],
    a: { sq: 'Për tokenë ose fjalëkalime të rastësishme përdor "Gjenerues tokenësh"; për ID unike përdor "UUID" ose "ULID". Gjenerohen në shfletuesin tënd dhe nuk ruhen askund.', en: 'For random tokens or passwords use "Token generator"; for unique IDs use "UUID" or "ULID". They are generated in your browser and never stored.' } },
  { id: 'base64hash', k: ['base64', 'hash', 'md5', 'sha', 'hmac', 'bcrypt', 'encrypt', 'enkript'],
    a: { sq: 'Base64 është vetëm kodim (jo enkriptim). Hash-i është njëkahësh: nga teksti nxjerr një shenjë, por nuk kthehet prapa. Për siguri përdor SHA-256 ose më të fortë; për fjalëkalime përdor bcrypt. Të gjitha këto janë te kategoria Crypto.', en: 'Base64 is only an encoding (not encryption). A hash is one-way: it produces a fingerprint from text but cannot be reversed. For safety use SHA-256 or stronger; for passwords use bcrypt. All of these are in the Crypto category.' } },
  { id: 'jwt', k: ['jwt', 'bearer'],
    a: { sq: 'Te "Analizues JWT" ngjit tokenin dhe shikon header-in, payload-in dhe datat e skadimit. Vegla nuk verifikon nënshkrimin; ai verifikohet në serverin tënd.', en: 'In "JWT parser" paste the token to see its header, payload and expiry dates. The tool does not verify the signature; that must be done on your server.' } },
  { id: 'qr', k: ['qr', 'barcode'],
    a: { sq: 'Te "Gjenerues kodesh QR" shkruaj lidhjen ose tekstin, zgjidh ngjyrat dhe shkarko imazhin. Ka edhe QR për WiFi. Mbaj kontrast të lartë që të skanohet lehtë.', en: 'In "QR code generator" enter the link or text, pick the colors and download the image. There is also a WiFi QR generator. Keep the contrast high so it scans easily.' } },
  { id: 'image', k: ['imazh', 'foto', 'image', 'photo', 'compress', 'ngjesh', 'resize', 'webp', 'jpeg', 'png'],
    a: { sq: 'Te "Kompresor imazhesh" zgjidh foton, rregullo cilësinë, gjerësinë dhe formatin (WebP jep skedarin më të vogël), pastaj shkarko. Fotoja përpunohet vetëm në pajisjen tënde dhe nuk ngarkohet askund.', en: 'In "Image compressor" pick the photo, adjust quality, width and format (WebP gives the smallest file), then download. The photo is processed only on your device and never uploaded.' } },
  { id: 'design', k: ['gradient', 'palet', 'ngjyr', 'color', 'shadow', 'hije', 'css'],
    a: { sq: 'Për dizajn kemi Gjenerues Gradient CSS, Gjenerues Paletash, Gjenerues Hijesh dhe Konvertues ngjyrash. Lëviz rrëshqitësit, shiko pamjen dhe kopjo kodin CSS.', en: 'For design we have a CSS gradient generator, a color palette generator, a box shadow generator and a color converter. Move the sliders, see the preview and copy the CSS code.' } },
  { id: 'business', k: ['reklam', 'bashkepun', 'partner', 'biznes', 'sponsor', 'advertis', 'business', 'collaborat', 'cooperat', 'invoice', 'faktur'],
    a: { sq: `Për bashkëpunime, reklama ose biznes na shkruaj te ${SUPPORT_EMAIL} me një përshkrim të shkurtër dhe do të të përgjigjemi.`, en: `For collaborations, advertising or business, write to ${SUPPORT_EMAIL} with a short description and we will reply.` } },
  { id: 'browser', k: ['shfletues', 'browser', 'safari', 'chrome', 'firefox', 'brave', 'iphone', 'android', 'telefon', 'mobile', 'phone', 'app', 'instalo', 'install', 'offline'],
    a: { sq: 'Dekrozo punon në shfletuesit modernë (Chrome, Safari, Firefox, Brave, Edge) në telefon dhe kompjuter. Nuk ka nevojë për instalim. Nevojitet internet për të hyrë.', en: 'Dekrozo works in modern browsers (Chrome, Safari, Firefox, Brave, Edge) on phone and computer. No installation is needed. You need an internet connection to sign in.' } },
  { id: 'api', k: ['api', 'integr', 'automat', 'webhook', 'script'],
    a: { sq: 'Aktualisht Dekrozo ofron veglat vetëm përmes faqes, pa API publike. Nëse ke nevojë për integrim, na shkruaj çfarë kërkon.', en: 'Currently Dekrozo offers the tools through the website only, without a public API. If you need an integration, tell us what you are looking for.' } },
  { id: 'who', k: ['kush jeni', 'kush e krijoi', 'kush ka krijuar', 'ka krijuar', 'e krijoi', 'pronar', 'owner', 'who are you', 'who made', 'who created', 'about you', 'rreth jush', 'about dekrozo'],
    a: { sq: 'Dekrozo është një koleksion falas me vegla online për zhvillues dhe për këdo që punon në IT. Bazohet në IT-Tools dhe është ristilizuar, përkthyer dhe zgjeruar me vegla të reja.', en: 'Dekrozo is a free collection of online tools for developers and anyone working in IT. It is based on IT-Tools and has been restyled, translated and extended with new tools.' } },
  { id: 'security', k: ['hack', 'komprom', 'sulm', 'dikush tjeter hyri', 'someone else', 'stolen', 'vjedh', 'suspicious', 'dyshim', 'phishing', 'mashtr', 'scam', 'fake email'],
    a: { sq: `Dekrozo nuk të kërkon kurrë kodin ose fjalëkalimin me telefon, email apo mesazh. Nëse dyshon se dikush po përdor llogarinë tënde ose ke marrë një email të dyshimtar, mos e jep kodin askujt, dil nga llogaria dhe na shkruaj menjëherë te ${SUPPORT_EMAIL}.`, en: `Dekrozo never asks for your code or password by phone, email or message. If you suspect someone is using your account or you received a suspicious email, do not share any code, sign out and write to ${SUPPORT_EMAIL} right away.` } },
  { id: 'pdf', k: ['pdf', 'skedar', 'file', 'attach', 'dokument', 'document'],
    a: { sq: 'Mund të më dërgosh një PDF me butonin e kapëses (📎). E kalojmë te mbështetja së bashku me email-in tënd dhe të përgjigjemi atje. Maksimumi është 3 MB.', en: 'You can send me a PDF with the paperclip button (📎). We forward it to support together with your email and reply there. The maximum is 3 MB.' } },
  { id: 'hours', k: ['orar', 'sa shpejt', 'pergjigj', 'when will', 'how long', 'response time', 'hours', 'open now'],
    a: { sq: 'Asistenti përgjigjet menjëherë. Kur një pyetje kalon te ekipi, përgjigjemi me email sa më shpejt që të jetë e mundur.', en: 'The assistant replies instantly. When a question goes to the team, we reply by email as soon as possible.' } },
];

export const SMALL = {
  hello: { k: ['pershendetje', 'tungjatjeta', 'tung', 'mireserdhe', 'miredita', 'mirembrema', 'hello', 'hi', 'hey', 'good morning', 'good evening', 'hola'], a: { sq: 'Përshëndetje! Si mund të të ndihmoj sot?', en: 'Hello! How can I help you today?' } },
  thanks: { k: ['faleminderit', 'rrofsh', 'thanks', 'thank you', 'thx', 'cheers', 'ty'], a: { sq: 'S\'ke pse! Nëse ke ndonjë pyetje tjetër, jam këtu. 😊', en: 'You are welcome! If you have another question, I am here. 😊' } },
  bye: { k: ['mirupafshim', 'natën e mire', 'bye', 'goodbye', 'see you'], a: { sq: 'Mirupafshim! Kalofsh mirë me Dekrozo.', en: 'Goodbye! Enjoy Dekrozo.' } },
  human: { k: ['njeri', 'person', 'agjent', 'operator', 'mbeshtetje njerezore', 'human', 'agent', 'real person', 'talk to someone', 'speak to', 'support team', 'ekipi'], a: { sq: 'Sigurisht. E kalova bisedën te ekipi i mbështetjes; do të të përgjigjen në email-in tënd sa më shpejt.', en: 'Of course. I passed this conversation to the support team; they will reply to your email as soon as possible.' } },
};

export const STICKER_REPLY = {
  sq: ['Faleminderit për stickerin! 😊 Si mund të të ndihmoj?', 'Të pëlqeu? 😄 Më trego çfarë të duhet.'],
  en: ['Thanks for the sticker! 😊 How can I help?', 'Nice one! 😄 Tell me what you need.'],
};

export const NO_MATCH = {
  sq: email => `Nuk jam i sigurt për këtë pyetje, prandaj e kalova te ekipi i mbështetjes. Do të të përgjigjen në ${email} sa më shpejt. Ndërkohë mund të provosh një nga pyetjet e shpejta.`,
  en: email => `I am not sure about this one, so I passed it to the support team. They will reply to ${email} as soon as possible. Meanwhile you can try one of the quick questions.`,
};
