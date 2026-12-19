export const SUPPORT_EMAIL = 'support@dekrozo.com';

export type SectionId = 'who' | 'what' | 'tools' | 'contact' | 'privacy';
export interface Section { id: SectionId; title: [string, string]; paras: Array<[string, string]>; bullets?: Array<[string, string]> }

export const SECTIONS: Section[] = [
  {
    id: 'who',
    title: ['Kush jemi', 'Who we are'],
    paras: [
      ['Dekrozo është një koleksion falas me vegla online për zhvillues dhe për këdo që punon në IT.', 'Dekrozo is a free collection of online tools for developers and anyone working in IT.'],
      ['Bazohet në projektin open-source IT-Tools (licenca GPL-3.0), të cilin e kemi ristilizuar, përkthyer në shqip dhe e kemi zgjeruar me vegla të reja.', 'It is based on the open-source IT-Tools project (GPL-3.0 license), which we restyled, translated into Albanian and extended with new tools.'],
    ],
  },
  {
    id: 'what',
    title: ['Çfarë bëjmë', 'What we do'],
    paras: [['Mbledhim në një vend vegla të shpejta që të kursejnë kohë çdo ditë, pa instalim dhe pa komplikime.', 'We gather fast tools in one place that save you time every day, with no installation and no hassle.']],
    bullets: [
      ['Dhjetëra vegla për zhvillim, rrjet, tekst, kriptim dhe konvertime.', 'Dozens of tools for development, networking, text, encryption and conversions.'],
      ['Vegla të reja: financë dhe trading, dizajn, imazhe dhe produktivitet.', 'New tools: finance and trading, design, images and productivity.'],
      ['Shqip dhe anglisht, në çdo pajisje.', 'Albanian and English, on any device.'],
      ['Hyrje pa fjalëkalim: një kod 6-shifror në email.', 'Passwordless sign-in: a 6-digit code by email.'],
    ],
  },
  {
    id: 'tools',
    title: ['Veglat tona', 'Our tools'],
    paras: [['Veglat ndahen në kategori. Të gjitha janë të hapura për klientët e regjistruar, pa kufi.', 'Tools are grouped into categories. All of them are open to registered clients, with no limits.']],
    bullets: [
      ['Financë: odds, Kelly, risk/reward, interes i përbërë.', 'Finance: odds, Kelly, risk/reward, compound interest.'],
      ['Dizajn: gradiente, paleta ngjyrash, hije, kompresor imazhesh.', 'Design: gradients, color palettes, shadows, image compressor.'],
      ['Produktivitet: rrota e emrave, Pomodoro.', 'Productivity: wheel of names, Pomodoro.'],
      ['Development, Crypto, Rrjet, Tekst, Konvertues, Matematikë dhe më shumë.', 'Development, Crypto, Network, Text, Converters, Math and more.'],
    ],
  },
  {
    id: 'contact',
    title: ['Kontakti', 'Contact'],
    paras: [
      ['Ke pyetje, sugjerim ose problem me një vegël? Na shkruaj dhe të përgjigjemi sa më shpejt.', 'Have a question, a suggestion or a problem with a tool? Write to us and we will reply as soon as we can.'],
      ['Kur raporton një problem, na trego emrin e veglës dhe çfarë shkrove.', 'When reporting a problem, tell us the tool name and what you entered.'],
    ],
  },
  {
    id: 'privacy',
    title: ['Privatësia', 'Privacy'],
    paras: [['Përmbledhje e shkurtër e asaj që ruajmë dhe pse.', 'A short summary of what we store and why.']],
    bullets: [
      ['Ruajmë emrin, mbiemrin dhe email-in që jep gjatë regjistrimit, vetëm për të të identifikuar dhe për të të dërguar kodin e hyrjes dhe mesazhin e mirëseardhjes.', 'We store the first name, last name and email you provide when signing up, only to identify you and to send you the sign-in code and the welcome message.'],
      ['Kodet e hyrjes ruhen të koduara (hash) dhe skadojnë pas 10 minutash.', 'Sign-in codes are stored hashed and expire after 10 minutes.'],
      ['Sesioni ruhet në një cookie për 14 ditë; mund të dalësh kur të duash.', 'Your session is kept in a cookie for 14 days; you can sign out at any time.'],
      ['Shumica e veglave punojnë vetëm në shfletuesin tënd dhe nuk dërgojnë asgjë në server.', 'Most tools run only in your browser and send nothing to the server.'],
      [`Për të fshirë llogarinë ose të dhënat, na shkruaj te ${SUPPORT_EMAIL}.`, `To delete your account or data, write to us at ${SUPPORT_EMAIL}.`],
    ],
  },
];
