import { useEffect, useRef, useState } from 'react'
import { meters } from './meters'
import { referenceOnly } from './corpus'

export default function Guide({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [section, setSection] = useState<'rules' | 'meters'>('rules')
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    const element = dialog.current!
    element.showModal()
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { element.close(); document.body.style.overflow = before; previouslyFocused?.focus() }
  }, [])
  return <dialog ref={dialog} className="latin-guide" aria-labelledby="guide-title" onCancel={close} onClick={e => { if (e.target === e.currentTarget) close() }}>
    <header className="guide-header"><div><span className="latin-kicker">THE FIELD GUIDE</span><h2 id="guide-title">How to scan Latin</h2></div><button autoFocus className="latin-button" onClick={close} aria-label="Close How-To guide">Close <span aria-hidden="true">×</span></button></header>
    <div className="guide-switch"><button aria-pressed={section === 'rules'} onClick={() => setSection('rules')}>01 / Scansion rules</button><button aria-pressed={section === 'meters'} onClick={() => setSection('meters')}>02 / The meters</button></div>
    <div className="guide-content">
      {section === 'rules' ? <>
        <p className="guide-lead">Read the syllables. Find their quantities. Listen for the pattern.</p>
        <p>Latin meter measures syllable quantity, not English-style stress. A long syllable occupies roughly the time of two short syllables. Word accent and metrical rhythm can fall in different places.</p>
        <div className="guide-legend"><span><b>–</b> long</span><span><b>⏑</b> short</span><span><b>x</b> either (anceps)</span><span><b>⌁</b> elided</span><span><b>|</b> division</span><span><b>‖</b> central division</span></div>
        <h3>The building blocks</h3>
        <table><caption>Common metrical units</caption><thead><tr><th scope="col">Unit</th><th scope="col">Pattern</th><th scope="col">Meaning</th></tr></thead><tbody>
          {[['Iamb', '⏑ –', 'Short, then long.'], ['Dactyl', '– ⏑ ⏑', 'Long, then two shorts.'], ['Spondee', '– –', 'Two longs; substitutes only where the meter permits.'], ['Trochee', '– ⏑', 'Long, then short.'], ['Anapaest', '⏑ ⏑ –', 'Two shorts, then long.'], ['Tribrach', '⏑ ⏑ ⏑', 'Three shorts; occurs with some resolutions.'], ['Choriamb', '– ⏑ ⏑ –', 'A useful lyric unit: long, two shorts, long.']].map(row => <tr key={row[0]}>{row.map((cell, i) => i === 0 ? <th scope="row" key={i}>{cell}</th> : <td key={i}>{cell}</td>)}</tr>)}
        </tbody></table>
        <h3>1. Divide into syllables</h3>
        <p>Each syllable has a vowel or diphthong as its nucleus. Common diphthongs include ae, au, and oe; eu, ei, and ui occur in particular words. Two adjacent vowels need not form a diphthong. A diaeresis can indicate separate pronunciation.</p>
        <p>Consonantal i (sometimes written j) and consonantal u (often written v) do not create a syllable. The u in qu is normally consonantal; gu and su require attention to the word. A single consonant between vowels normally joins the following syllable; groups can divide. Greek names and edition spellings need special care.</p>
        <h3>2. Establish quantity</h3>
        <p><strong>Long by nature:</strong> a syllable containing a long vowel or diphthong is long. Dictionaries, morphological endings, and the word's history help determine vowel length; bare spelling cannot tell you everything.</p>
        <p><strong>Long by position:</strong> a vowel followed by two consonants normally makes a heavy syllable, even when those consonants cross a word boundary. This does not change the vowel itself into a long vowel. X and usually z count as two consonants; h does not count, and aspirates such as ph, th, and ch count as single consonants.</p>
        <p>A stop followed by l or r (a “mute and liquid”) can allow a preceding short vowel to remain in a light syllable, especially inside a word. Treatment varies; follow the actual passage, not a universal shortcut. An open syllable with a short vowel is short.</p>
        <h3>3. Account for elision</h3>
        <p>A final vowel, diphthong, or vowel plus m normally elides before the next word's vowel or h. The elided syllable occupies no metrical position. For example, <i lang="la">multum ille</i> can be marked <i lang="la">mul(tum) ille</i>.</p>
        <p>With <i lang="la">es</i> and <i lang="la">est</i>, the initial e may instead disappear (prodelision). In <i lang="la">homo est</i>, this can give <i lang="la">homost</i>. Catullus 22 accepts either encoded treatment. Hiatus keeps vowels separate where elision might be expected; it is exceptional, not a default. Synizesis or synaeresis can combine vowel sounds within a word; diaeresis can separate them.</p>
        <h3>4. Group the pattern</h3>
        <p>A foot is a rhythmic unit. A metron may contain two feet: iambic trimeter has three metra but six feet. A colon is a larger section of a line. Lyric meters often make better sense in cola or choriambic units than as a chain of ordinary feet.</p>
        <p>A caesura is a word break within a foot; a diaeresis is a word break at a metrical division. Neither means every word ending is a foot boundary. A boundary can occur inside a word.</p>
        <p>Substitution replaces one permitted pattern with another, such as a spondee for a dactyl in hexameter. Resolution replaces a long position with two shorts where allowed. Catalexis shortens the final unit. Each meter has its own limits; the meter section describes the teaching divisions used here.</p>
        <h3>5. Check the ending and the whole passage</h3>
        <p>A final syllable can fill a long position even if naturally short (brevis in longo); our keys mark line-final indifference with x. Select either long or short for x. Stanza forms need the whole stanza: an Adonic closing line alone cannot establish a Sapphic stanza.</p>
        <h3>A worked example</h3>
        <div className="worked-example" lang="la">ter-ru-it | ur-bem<br/><strong>– ⏑ ⏑ | – x</strong></div>
        <p><i lang="la">Terruit urbem</i> (Horace, Odes 1.2.4): ter- is long by position (rr), -ru- and -it are short here, ur- is long by position (rb), and -bem is line-final anceps. One dactyl plus a long–anceps close gives an Adonic line. In its parent poem, it completes a Sapphic stanza.</p>
        <h3>Using the workbench</h3>
        <p>Turn on <strong>Scan it myself</strong>. Choose Long, Short, or Elided and select a syllable; Erase clears it. You can also focus a syllable and press L, S, E, or Backspace. Select the small division controls between syllables to add or remove a boundary. A division immediately before or after an elided syllable is equivalent; place only one. Undo restores your previous edit.</p>
        <p>Check scansion marks missing quantities with “?” and wrong quantities or divisions with “!”. It checks every displayed line against a compatible complete answer. The guide uses explicit teaching units for lyric forms; consult The meters before placing divisions. Hints reveal quantities, then divisions, then the name. An answer revealed by name earns no point.</p>
        <p className="source-note">References: Allen and Greenough on <a href="https://dcc.dickinson.edu/grammar/latin/syllables" target="_blank" rel="noreferrer">syllables</a>, <a href="https://dcc.dickinson.edu/grammar/latin/quantity-syllables" target="_blank" rel="noreferrer">syllable quantity</a>, and <a href="https://dcc.dickinson.edu/grammar/latin/general-rules-quantity" target="_blank" rel="noreferrer">vowel quantity</a>. Exceptional readings require checking the edition and word, rather than guessing from spelling.</p>
      </> : <>
        <p>The game asks for exact forms, so “Lesser Asclepiad” and “Greater Asclepiad” are separate answers. The schematic patterns describe the framework; an individual line's quantities still depend on its words.</p>
        {meters.map(m => <section className="meter-entry" key={m.id}><h3>{m.name}</h3><pre aria-label={`Pattern for ${m.name}`}>{m.pattern}</pre><p>{m.description}</p><p><strong>Divisions in this game:</strong> {m.divisions}</p></section>)}
        <h3>Reference forms</h3>{referenceOnly.slice(0, 2).map(m => <section key={m.name}><h4>{m.name}</h4><p>{m.note} Examples: {m.poems}. <a href={m.source} target="_blank" rel="noreferrer">Read source</a>.</p></section>)}
        <p>Archilochian examples differ: Odes 4.7 alternates hexameter and a hemiepes; Odes 1.4 alternates a greater Archilochian line and catalectic iambic trimeter. Epodes 11 and 13 combine still other line forms. Do not give this entire family a single answer key.</p>
        <p className="source-note">Meter references: <a href="https://www.hhhh.org/perseant/libellus/aides/allgre/allgre.625.html" target="_blank" rel="noreferrer">Allen and Greenough: lyric forms</a>, <a href="https://www.hhhh.org/perseant/libellus/aides/allgre/allgre.626.html" target="_blank" rel="noreferrer">Horatian forms</a>, and <a href="https://www.lavenderink.org/catullus/merrill.pdf" target="_blank" rel="noreferrer">Merrill's Catullus</a>. Consult the library for playable examples and source downloads.</p>
      </>}
    </div>
  </dialog>
}
