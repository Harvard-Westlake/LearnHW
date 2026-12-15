import { verse as v, type Exercise } from './model'

const cat = 'https://github.com/PerseusDL/canonical-latinLit/blob/master/data/phi0472/phi001/phi0472.phi001.perseus-lat2.xml'
const hor = 'https://la.wikisource.org/wiki/Carmina_(Horatius)'
const ep = 'https://tile.loc.gov/storage-services/public/gdcmassbookdig/poemataworksofho00hora/poemataworksofho00hora.pdf'
const vir = 'https://github.com/PerseusDL/canonical-latinLit/tree/master/data/phi0690/phi001'
const sapphic = 'LS|LL|LSS|LS|LX'
const adonic = 'LSS|LX'
const lesser = 'LL|LSSL|LSSL|SX'
const greater = 'LL|LSSL|LSSL|LSSL|SX'
const phal = 'LL|LSS|LS|LS|LX'
const alcaic = ['XLSLL|LSSLSX', 'XLSLL|LSSLSX', 'XLSL|LLSLX', 'LSS|LSS|LS|LX']
const S = (a: string[]) => a.map((text, i) => v(text, i === 3 ? adonic : sapphic))
const A = (a: string[]) => a.map((text, i) => v(text, alcaic[i]))
function C(id: number, meter: string, lines: Exercise['lines'], explanation: string, reference = '1–2'): Exercise {
  return { id: `catullus-${id}`, meter, author: 'Catullus', title: `Poem ${id}`, reference: `lines ${reference}`, source: cat, edition: 'E. T. Merrill, 1893; Perseus Latin transcription', lines, explanation }
}
function H(book: number, poem: number, meter: string, lines: Exercise['lines'], explanation: string): Exercise {
  return { id: `horace-${book}-${poem}`, meter, author: 'Horace', title: `Odes ${book}.${poem}`, reference: `lines 1–${lines.length}`, source: hor, edition: 'Shorey and Laing, 1919; Latin Wikisource transcription', lines, explanation }
}
export const exercises: Exercise[] = [
  { id: 'virgil-eclogue-1', meter: 'hexameter', author: 'Virgil', title: 'Eclogue 1', reference: 'lines 1–2', source: vir, edition: 'J. B. Greenough, 1895; Perseus Latin transcription', lines: [
    v('Ti-ty-re, tu pa-tu-lae re-cu-bans sub teg-mi-ne fa-gi,', 'LSS|LSS|LSS|LL|LSS|LX'),
    v('sil-ves-trem te-nu-i Mu-sam me-di-ta-ris a-ve-na.', 'LL|LSS|LL|LSS|LSS|LX', 'The ending of tenui is long. A foot can cross a word boundary.')
  ], explanation: 'Each line has six feet. Dactyls and spondees alternate freely in the first four positions; the fifth is a dactyl here, followed by the final long–anceps foot.' },
  { id: 'virgil-eclogue-4', meter: 'hexameter', author: 'Virgil', title: 'Eclogue 4', reference: 'lines 1–2', source: vir, edition: 'J. B. Greenough, 1895; Perseus Latin transcription', lines: [
    v('Si-ce-li-des Mu-sae, pau-lo ma-io-ra ca-na-mus!', 'LSS|LL|LL|LL|LSS|LX'),
    v('non om-nis ar-bus-ta iu-vant hu-mi-les-que my-ri-cae;', 'LL|LL|LSS|LSS|LSS|LX', 'Omnis is an accusative plural in -is here, with a long final vowel.')
  ], explanation: 'These are six-foot dactylic lines, with several spondees. The accusative plural omnis preserves the older long -is ending.' },
  C(70, 'elegiac', [
    v('Nul-li se di-cit mu-li-er me-a nu-be-re mal-le', 'LL|LL|LSS|LSS|LSS|LX'),
    v('quam mi-hi, non si se Iup-pi-ter ip-se pe-tat.', 'LSS|LL|L|LSS|LSS|X', 'The pentameter has two halves: a central division follows se. The second half has two dactyls and a final syllable.')
  ], 'The hexameter is followed by a pentameter. In the pentameter, mark the central division after the isolated long syllable; the two halves are not five interchangeable ordinary feet.'),
  C(85, 'elegiac', [
    v('O-[di] et a-mo. qua-[re] id fa-ci-am, for-tas-se re-qui-ris?', 'LSS|LL|LSS|LL|LSS|LX', 'Elide the final syllables of odi and quare before the following vowels.'),
    v('nes-ci-o, sed fi-e-ri sen-ti-[o] et ex-cru-ci-or.', 'LSS|LSS|L|LSS|LSS|X', 'Elide the final vowel of sentio before et. The central division follows fieri.')
  ], 'One hexameter followed by one pentameter makes an elegiac couplet. Elided syllables do not occupy metrical positions.'),
  C(101, 'elegiac', [
    v('Mul-tas per gen-tes et mul-ta per ae-quo-ra vec-tus,', 'LL|LL|LL|LSS|LSS|LX'),
    v('ad-ve-ni-[o] has mi-se-ras, fra-ter, ad in-fe-ri-as,', 'LSS|LSS|L|LSS|LSS|X', 'Advenio elides before has: h does not prevent elision.')
  ], 'The second line divides into two half-lines around the central division after miseras. Together with the hexameter, it identifies elegiac couplets.'),
  C(4, 'iambic', [
    v('Pha-se-lus il-le, quem vi-de-tis, hos-pi-tes,', 'SL|SL|SL|SL|SL|SX'),
    v('a-it fu-is-se na-vi-um ce-ler-ri-mus', 'SL|SL|SL|SL|SL|SX')
  ], 'Six iambic feet make three metra. These opening lines demonstrate the regular short–long movement particularly clearly.'),
  C(52, 'iambic', [
    v('Quid est, Ca-tul-le? quid mo-ra-ris e-mo-ri?', 'SL|SL|SL|SL|SL|SX'),
    v('sel-[la] in cu-ru-li stru-ma No-ni-us se-det.', 'LL|SL|LL|SL|SL|SX', 'Sella elides before in. Spondaic substitutions occur in the first and third feet.')
  ], 'The six-foot framework is iambic trimeter, even when long syllables replace short ones in permitted positions.'),
  { id: 'horace-epode-17', meter: 'iambic', author: 'Horace', title: 'Epode 17', reference: 'lines 1–2', source: ep, edition: 'Horace, collected works; Library of Congress digitized edition', lines: [
    v('Iam [iam] ef-fi-ca-ci do ma-nus sci-en-ti-ae,', 'LL|SL|LL|SL|SL|SX', 'The second iam elides before efficaci. The first and third feet are spondees.'),
    v('sup-plex et o-ro reg-na per Pro-ser-pi-nae,', 'LL|SL|SL|SL|SL|SX')
  ], explanation: 'This Epode uses iambic trimeter throughout, unlike the trimeter–dimeter couplets in many other Epodes.' },
  C(8, 'choliambic', [
    v('Mi-ser Ca-tul-le, de-si-nas i-nep-ti-re,', 'SL|SL|SL|SL|SL|LX'),
    v('et quod vi-des pe-ris-se per-di-tum du-cas.', 'LL|SL|SL|SL|SL|LX')
  ], 'The iambic movement ends with a long penultimate syllable: the characteristic “limping” close of choliambic verse.'),
  C(22, 'choliambic', [
    v('Suf-fe-nus is-te, Va-re, quem pro-be nos-ti,', 'LL|SL|SL|SL|SL|LX'),
    v('ho-[mo] est ve-nus-tus et di-cax et ur-ba-nus,', 'SL|SL|SL|SL|SL|LX', 'The final syllable of homo elides before est; this key uses ordinary elision rather than prodelision.')
  ], 'Listen for the long penultimate syllable, which interrupts the expected iambic close. The adverb probe has a long final vowel.'),
  C(31, 'choliambic', [
    v('Pae-[ne] in-su-la-rum, Sir-mi-[o] in-su-la-rum-que', 'LL|SL|LL|SL|SL|LX', 'Paene and Sirmio both elide before a following vowel.'),
    v('o-cel-le, quas-cum-[que] in li-quen-ti-bus stag-nis,', 'SL|SL|LL|SL|SL|LX')
  ], 'Spondees can appear in the earlier feet, but the long penultimate syllable supplies the distinctive choliambic ending.'),
  H(1, 1, 'asclepiad-lesser', [
    v('Mae-ce-nas a-ta-vis e-di-te re-gi-bus,', lesser),
    v('o et prae-si-di-[um] et dul-ce de-cus me-um,', lesser, 'Praesidium elides before et; o et is an expressive hiatus.')
  ], 'Repeated lesser Asclepiads: a two-long base, two choriambic units, and a short–anceps ending. The central division falls after the first choriamb.'),
  H(3, 30, 'asclepiad-lesser', [
    v('Ex-e-gi mo-nu-men-[tum] ae-re pe-ren-ni-us', lesser),
    v('re-ga-li-que si-tu py-ra-mi-[dum] al-ti-us,', lesser)
  ], 'The same twelve-position lesser Asclepiad repeats in each line. Elision removes the final syllables of monumentum and pyramidum.'),
  H(4, 8, 'asclepiad-lesser', [
    v('Do-na-rem pa-te-ras gra-ta-que com-mo-dus,', lesser),
    v('Cen-so-ri-ne, me-is ae-ra so-da-li-bus,', lesser)
  ], 'A repeated lesser Asclepiad has twelve metrical positions, including two choriambs. This is not a mixed-line Asclepiadean stanza.'),
  H(1, 11, 'asclepiad-greater', [
    v('Tu ne quae-si-e-ris, sci-re ne-fas, quem mi-hi, quem ti-bi', greater),
    v('fi-nem di de-de-rint, Leu-co-no-e, nec Ba-by-lo-ni-os', greater)
  ], 'The greater Asclepiad expands the lesser form by one choriamb. Three choriambs lie between the two-long base and the short–anceps ending.'),
  H(1, 18, 'asclepiad-greater', [
    v('Nul-lam, Va-re, sa-cra vi-te pri-us se-ve-ris ar-bo-rem', greater),
    v('cir-ca mi-te so-lum Ti-bu-ris et moe-ni-a Ca-ti-li;', greater)
  ], 'These sixteen-position lines contain three choriambic units. Both lines use the same greater Asclepiad pattern.'),
  H(4, 10, 'asclepiad-greater', [
    v('O cru-de-lis ad-huc et Ve-ne-ris mu-ne-ri-bus po-tens,', greater),
    v('in-spe-ra-ta tu-ae cum ve-ni-et plu-ma su-per-bi-ae,', greater)
  ], 'The greater Asclepiad has an additional choriamb compared with the lesser form. Mark the teaching units shown in the meter guide.'),
  H(1, 2, 'sapphic', S([
    'Iam sa-tis ter-ris ni-vis at-que di-rae',
    'gran-di-nis mi-sit pa-ter et ru-ben-te',
    'dex-te-ra sa-cras ia-cu-la-tus ar-ces',
    'ter-ru-it ur-bem.'
  ]), 'Three Sapphic hendecasyllables are followed by the five-position Adonic line. Identify the complete stanza, not just its last line.'),
  H(1, 22, 'sapphic', S([
    'In-te-ger vi-tae sce-le-ris-que pu-rus',
    'non e-get Mau-ris ia-cu-lis ne-[que] ar-cu',
    'nec ve-ne-na-tis gra-vi-da sa-git-tis,',
    'Fus-ce, pha-re-tra,'
  ]), 'The stanza closes with an Adonic after three longer Sapphic lines. Neque elides before arcu.'),
  C(51, 'sapphic', S([
    'Il-le mi par es-se de-o vi-de-tur,',
    'il-le, si fas est, su-pe-ra-re di-vos,',
    'qui se-dens ad-ver-sus i-den-ti-dem te',
    'spec-tat et au-dit'
  ]), 'This complete first stanza has three Sapphic lines and an Adonic. The damaged second stanza is not used.', '1–4'),
  C(1, 'hendecasyllabic', [
    v('Cui do-no le-pi-dum no-vum li-bel-lum', phal),
    v('a-ri-da mo-do pu-mi-[ce] ex-po-li-tum?', 'LS|LSS|LS|LS|LX', 'The opening base is long–short here. Pumice elides before expolitum.')
  ], 'Eleven metrical positions: a variable two-position base, a dactyl, then the closing trochaic movement. The base need not always be two longs.'),
  C(5, 'hendecasyllabic', [
    v('Vi-va-mus, me-a Les-bi-[a], at-[que] a-me-mus,', phal, 'Lesbia elides before atque, and atque before amemus.'),
    v('ru-mo-res-que se-num se-ve-ri-o-rum', phal)
  ], 'Despite the elided syllables in the first line, each line has eleven metrical positions. The dactyl after the base is distinctive.'),
  C(13, 'hendecasyllabic', [
    v('Ce-na-bis be-ne, mi Fa-bul-[le], a-pud me', phal),
    v('pau-cis, si ti-bi di fa-vent, di-e-bus,', phal)
  ], 'Both lines are Phalaecean hendecasyllables. The eleven-position pattern includes the dactyl followed by three two-position units.'),
  H(1, 9, 'alcaic', A([
    'Vi-des ut al-ta stet ni-ve can-di-dum',
    'So-rac-te nec iam sus-ti-ne-ant o-nus',
    'sil-vae la-bo-ran-tes ge-lu-que',
    'flu-mi-na con-sti-te-rint a-cu-to.'
  ]), 'The complete Alcaic stanza has two eleven-position lines, a nine-position third line, and a ten-position fourth line.'),
  H(1, 37, 'alcaic', A([
    'Nunc est bi-ben-dum, nunc pe-de li-be-ro',
    'pul-san-da tel-lus, nunc Sa-li-a-ri-bus',
    'or-na-re pul-vi-nar de-o-rum',
    'tem-pus e-rat da-pi-bus, so-da-les.'
  ]), 'The unequal line lengths, in the sequence 11, 11, 9, 10, identify an Alcaic stanza. Initial anceps positions allow either quantity.'),
  H(2, 14, 'alcaic', A([
    'E-heu fu-ga-ces, Pos-tu-me, Pos-tu-me,',
    'la-bun-tur an-ni nec pi-e-tas mo-ram',
    'ru-gis et in-stan-ti se-nec-tae',
    'ad-fe-ret in-do-mi-tae-que mor-ti,'
  ]), 'The first two lines share a pattern; the shorter last two complete the Alcaic stanza.'),
  { id: 'pervigilium', meter: 'trochaic', author: 'Anonymous', title: 'Pervigilium Veneris', reference: 'lines 1–2', source: 'https://la.wikisource.org/wiki/Pervigilium_Veneris', edition: 'Latin Wikisource, 1848 edition transcript', advanced: true, lines: [
    v('Cras a-met qui num-[quam] a-ma-vit qui-[que] a-ma-vit cras a-met.', 'LS|LL|LS|LL|LS|LL|LS|X'),
    v('Ver no-vum, ver iam ca-no-rum, ve-re na-tus or-bis est,', 'LS|LL|LS|LL|LS|LS|LS|X')
  ], explanation: 'Trochaic tetrameter catalectic has four metra: seven complete feet and a shortened final foot. Some short positions can be replaced by longs.' },
  { id: 'tiberianus-1', meter: 'trochaic', author: 'Tiberianus', title: 'Amnis ibat', reference: 'poem 1, lines 1–2', source: 'https://central.bac-lac.canada.ca/.item?app=Library&id=MR81407&is_thesis=1&oclc_number=884615405&op=pdf#page=122', edition: 'Duff and Duff, Minor Latin Poets, 1935; reproduced Latin text in thesis appendix', advanced: true, lines: [
    v('Am-nis i-bat in-ter ar-va val-le fu-sus fri-gi-da,', 'LS|LS|LS|LS|LS|LL|LS|X'),
    v('lu-ce ri-dens cal-cu-lo-rum flo-re pic-tus her-bi-do.', 'LS|LL|LS|LL|LS|LS|LS|X')
  ], explanation: 'The falling long–short movement continues for seven feet, with a final single position. This is also called trochaic septenarius.' },
  { ...H(1, 7, 'alcmanian', [
    v('Lau-da-bunt a-li-i cla-ram Rho-don aut My-ti-le-nen', 'LL|LSS|LL|LSS|LSS|LX'),
    v('aut E-phe-son bi-ma-ris-ve Co-rin-thi', 'LSS|LSS|LSS|LX')
  ], 'A dactylic hexameter alternates with a dactylic tetrameter. The shorter line distinguishes this couplet from elegiac verse.'), advanced: true },
  { ...H(1, 28, 'alcmanian', [
    v('Te ma-ris et ter-rae nu-me-ro-que ca-ren-tis ha-re-nae', 'LSS|LL|LSS|LSS|LSS|LX'),
    v('men-so-rem co-hi-bent, Ar-chy-ta,', 'LL|LSS|LL|LX')
  ], 'The second line has four dactylic feet, including spondaic substitutions. It is not an elegiac pentameter.'), advanced: true },
  { id: 'horace-epode-12', meter: 'alcmanian', author: 'Horace', title: 'Epode 12', reference: 'lines 1–2', source: ep, edition: 'Horace, collected works; Library of Congress digitized edition', advanced: true, lines: [
    v('Quid ti-bi vis, mu-li-er ni-gris dig-nis-si-ma bar-ris?', 'LSS|LSS|LL|LL|LSS|LX'),
    v('mu-ne-ra quid mi-hi quid-ve ta-bel-las', 'LSS|LSS|LSS|LX')
  ], explanation: 'The six-foot line alternates with a four-foot dactylic line: an Alcmanian couplet.' },
  { ...H(1, 2, 'adonic', [v('ter-ru-it ur-bem.', adonic)], 'A dactyl followed by a long–anceps close. This is the last line of a Sapphic stanza.'), id: 'adonic-horace', reference: 'line 4', lineForm: true },
  { ...C(51, 'adonic', [v('spec-tat et au-dit', adonic)], 'Five metrical positions: long, short, short, long, anceps. The parent poem is Sapphic.', '4'), id: 'adonic-catullus-51', lineForm: true },
  { ...C(11, 'adonic', [v('tun-di-tur un-da.', adonic)], 'This Adonic closes the first Sapphic stanza of Catullus 11.', '4'), id: 'adonic-catullus-11', lineForm: true },
]

// Prodelision is a valid alternative to ordinary elision in homo est (Catullus 22.2).
const homo = exercises.find(e => e.id === 'catullus-22')!.lines[1]
const prodelision = { quantities: [...homo.solutions[0].quantities], breaks: [...homo.solutions[0].breaks] }
prodelision.quantities[1] = 'L'
prodelision.quantities[2] = 'E'
prodelision.breaks = prodelision.breaks.map(i => i === 2 ? 1 : i)
homo.solutions.push(prodelision)

export const referenceOnly = [
  { name: 'Iambic tetrameter catalectic', poems: 'Catullus 25', note: 'Also called iambic septenarius. Reference only until more drama passages have reviewed keys.', source: cat },
  { name: 'Archilochian schemes', poems: 'Horace, Odes 1.4 and 4.7; Epodes 11 and 13', note: 'A family of mixed-line schemes, not one interchangeable pattern. Numbering varies; each exact scheme needs its own exercise set.', source: hor },
  { name: 'Further Catullan verse', poems: 'Catullus 11 (complete Sapphic stanzas)', note: 'Available online; these complete passages are not yet in the graded library.', source: cat },
]
