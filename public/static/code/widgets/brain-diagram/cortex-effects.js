// Cortex-specific teaching notes. A named circuit can respond differently by dose,
// receptor, task, and person; imaging changes alone do not prove a behavior.
export const cortexEffectSources = {
  ach: ['Cholinergic modulation of sensory perception and plasticity', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10424559/'],
  achHuman: ['Human cholinergic imaging review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3382716/'],
  achMotor: ['Acetylcholine and human motor-cortex plasticity', 'https://www.jneurosci.org/content/27/52/14442'],
  dopamine: ['Dopamine modulation of motor and sensory cortex', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8600016/'],
  dopamineSensory: ['Monoaminergic modulation of sensory processing', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6048220/'],
  dopaminePrefrontal: ['Prefrontal neuromodulation review', 'https://www.nature.com/articles/s41386-021-01100-8'],
  serotonin: ['Serotonergic modulation across sensory modalities', 'https://journals.physiology.org/doi/10.1152/jn.00034.2020'],
  serotoninMotor: ['Serotonin and human motor-cortex excitability', 'https://www.sciencedirect.com/science/article/pii/S0028390823003519'],
  serotoninControl: ['Serotonin and impulse control review', 'https://www.frontiersin.org/journals/behavioral-neuroscience/articles/10.3389/fnbeh.2022.791749/full'],
  oxytocin: ['Oxytocin imaging meta-analysis', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4275335/'],
  oxytocinNetwork: ['Oxytocin and human cortical networks', 'https://www.nature.com/articles/s42003-020-01610-z'],
  oxytocinSensory: ['Oxytocin and sensory systems review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9643707/'],
  oxytocinTouch: ['Oxytocin and gentle social touch', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10229136/'],
  oxytocinSomato: ['Oxytocin and somatosensory responses', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8011787/'],
  alcohol: ['NIAAA: Alcohol and the brain', 'https://www.niaaa.nih.gov/alcohols-effects-health/alcohol-topics/health-topics-alcohol-and-brain'],
  alcoholCortex: ['NIAAA: Alcohol-related cortical damage', 'https://www.niaaa.nih.gov/health-professionals-communities/core-resource-on-alcohol/medical-complications-common-alcohol-related-concerns'],
  alcoholTests: ['Review of acute alcohol effects on performance', 'https://bpspubs.onlinelibrary.wiley.com/doi/10.1111/j.1365-2125.2010.03846.x'],
  cocaine: ['SAMHSA: How stimulants affect the brain', 'https://www.ncbi.nlm.nih.gov/books/NBK576548/'],
  cocaineAttention: ['Thalamocortical attention in cocaine users', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2265105/'],
  cocaineCraving: ['Review of cocaine craving circuits', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11048489/'],
  cocaineSomato: ['Cocaine and somatosensory cortical activity', 'https://academic.oup.com/cercor/article/29/4/1594/4975481'],
  opioids: ['Human neuroimaging of opioid effects', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11168870/'],
  opioidPain: ['Opioid analgesia and cortical pain pathways', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9042228/'],
  nicotine: ['Human nicotine imaging review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3710300/'],
  nicotineAttention: ['Nicotine and visual or auditory alertness', 'https://pubmed.ncbi.nlm.nih.gov/17287445/'],
  nicotineAuditory: ['Nicotine and auditory cortical processing', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6379024/'],
  nicotineSensory: ['Nicotinic receptors in sensory cortex', 'https://learnmem.cshlp.org/content/11/1/50.full.pdf']
};

const note = (text, ...sourceKeys) => ({ text, sourceKeys });

export const cortexEffects = {
  acetylcholine: {
    'cerebral-cortex': note('Acetylcholine helps cortical circuits focus on relevant input and encode new information. During a lesson, it can help a new instruction stand out; its effect varies by task and receptor.', 'ach', 'achHuman'),
    'frontal-lobes': note('In frontal attention circuits, acetylcholine helps keep a goal active and filter distractions. It may help you follow a multi-step instruction while ignoring nearby chatter.', 'achHuman'),
    'parietal-lobes': note('Acetylcholine changes parietal attention signals. It can help you orient to an important sight or touch, though overstimulation can disrupt selective attention.', 'achHuman'),
    'occipital-lobes': note('Acetylcholine adjusts visual-cortex responses and plasticity. When you focus on a small object, relevant visual details may be processed more strongly.', 'ach'),
    'temporal-lobes': note('Acetylcholine can sharpen auditory-cortex responses. It helps a relevant voice or tone stand out from background sounds, especially during learning.', 'ach'),
    'motor-cortex': note('Acetylcholine changes how motor-cortex connections adapt with practice. In human stimulation experiments, boosting cholinergic signaling altered motor plasticity; it does not automatically make movements stronger.', 'achMotor'),
    'somatosensory-cortex': note('Acetylcholine can sharpen touch-related cortical responses. In laboratory work, it helps the sensory system emphasize a relevant touch signal over background input.', 'ach')
  },
  dopamine: {
    'cerebral-cortex': note('Dopamine helps cortical networks use goals and outcomes to guide behavior. Its effects vary by region and amount; more is not always better for attention or learning.', 'dopamine', 'dopaminePrefrontal'),
    'frontal-lobes': note('Dopamine in prefrontal circuits helps hold a rule in mind and choose an action. Too little or too much can make a task harder to stay with.', 'dopaminePrefrontal'),
    'parietal-lobes': note('Dopamine can change parietal attention and sensorimotor processing. It may help a salient target guide a reach, but a consistent benefit from simply raising dopamine is not established.', 'dopamine'),
    'occipital-lobes': note('Dopamine can modulate visual-cortex responses and learning. Most direct evidence comes from laboratory and animal work; it does not show that extra dopamine improves human eyesight.', 'dopamineSensory'),
    'temporal-lobes': note('Dopamine can alter auditory and other temporal-cortex processing. It may help the brain learn that a sound predicts an important outcome, but effects depend on the circuit.', 'dopamineSensory'),
    'motor-cortex': note('Dopamine helps movement-related cortical circuits adapt with practice. A well-timed dopamine signal can support learning a new movement; too much is not a general movement boost.', 'dopamine'),
    'somatosensory-cortex': note('Dopamine can change how touch-related cortical circuits adapt to experience. Evidence is strongest in animals; a simple human touch benefit has not been established.', 'dopamine')
  },
  serotonin: {
    'cerebral-cortex': note('Serotonin tunes cortical responses involved in mood, flexible behavior, and sensation. Different receptors can push activity in opposite directions, so more serotonin does not make every area calmer.', 'serotonin', 'serotoninControl'),
    'frontal-lobes': note('Serotonin helps frontal control circuits regulate responses. It can affect whether you pause before acting on an impulse, but the direction depends on receptor and context.', 'serotoninControl'),
    'parietal-lobes': note('Serotonin can alter how parietal circuits handle touch and attention. Research supports modulation of sensory processing, not a predictable improvement in body awareness.', 'serotonin'),
    'occipital-lobes': note('Serotonin changes visual-system sensitivity and how visual signals are selected. This does not mean that raising serotonin makes ordinary vision sharper.', 'serotonin'),
    'temporal-lobes': note('Serotonin can tune auditory-cortex responses to sounds. A sound may be represented differently depending on brain state and receptor activity; it is not a hearing enhancer.', 'serotonin'),
    'motor-cortex': note('Serotonin changes motor-cortex excitability. In human drug studies, increasing serotonin often reduced measured excitability, but this does not directly predict everyday movement speed.', 'serotoninMotor'),
    'somatosensory-cortex': note('Serotonin influences touch-related cortical responses. Experimental findings vary by receptor and stimulus, so a specific effect on how a person feels a tap cannot be promised.', 'serotonin')
  },
  oxytocin: {
    'cerebral-cortex': note('Oxytocin can change activity across social, visual, and attention networks. For example, a face or voice may become more socially salient; the effect depends on the person and situation.', 'oxytocin', 'oxytocinNetwork'),
    'frontal-lobes': note('Oxytocin can change frontal processing of social cues and decisions. In some settings, this may shift attention toward another person’s expression; it does not reliably increase confidence or trust.', 'oxytocin', 'oxytocinNetwork'),
    'parietal-lobes': note('Oxytocin can alter parietal network activity during social and sensory processing. A social touch may be evaluated differently, but a direct improvement in spatial skills is not established.', 'oxytocinNetwork', 'oxytocinTouch'),
    'occipital-lobes': note('Oxytocin can change visual-network responses to social images such as faces. It has not been shown to sharpen basic eyesight or improve all visual tasks.', 'oxytocinNetwork', 'oxytocinSensory'),
    'temporal-lobes': note('Oxytocin can affect temporal circuits that process voices and faces. In animal work it improves responses to socially important calls; human effects vary by task.', 'oxytocinSensory', 'oxytocin'),
    'motor-cortex': note('Oxytocin may change activity in networks used to observe and plan social actions. A direct, reliable increase in primary motor-cortex output or movement strength has not been established.', 'oxytocinNetwork', 'oxytocinSomato'),
    'somatosensory-cortex': note('Oxytocin can change responses during observed touch and the pleasantness of gentle social touch. This does not mean it makes all touches feel stronger.', 'oxytocinSomato', 'oxytocinTouch')
  },
  alcohol: {
    'cerebral-cortex': note('Alcohol disrupts communication across cortical networks. With intoxication, judgment, speech, attention, and movement control can worsen; repeated heavy use can damage cortical tissue.', 'alcohol', 'alcoholCortex'),
    'frontal-lobes': note('Alcohol weakens frontal judgment and impulse control. You may say something risky or misjudge whether it is safe to drive; heavy long-term use is linked to frontal tissue loss.', 'alcohol', 'alcoholCortex'),
    'parietal-lobes': note('Alcohol can impair spatial attention and the use of body-position information. A person may have more trouble coordinating a reach or dividing attention between tasks.', 'alcoholTests'),
    'occipital-lobes': note('Alcohol can disrupt visual processing and eye-hand coordination. A moving object may be harder to track accurately, though that problem also involves attention and motor circuits.', 'alcoholTests'),
    'temporal-lobes': note('Alcohol can make speech harder to follow and interfere with forming memories of a conversation. These effects involve temporal networks plus other connected areas.', 'alcohol', 'alcoholTests'),
    'motor-cortex': note('Alcohol can slow and weaken the control of voluntary movements. A person may miss a target or react late; cerebellar disruption also contributes to clumsiness.', 'alcohol', 'alcoholTests'),
    'somatosensory-cortex': note('Alcohol can disrupt sensorimotor processing, making it harder to use touch and body-position feedback to guide a movement. The exact share due to primary somatosensory cortex is uncertain.', 'alcoholTests')
  },
  cocaine: {
    'cerebral-cortex': note('Cocaine raises monoamine signaling and alters cortical attention and control. A drug cue may become unusually hard to ignore; repeated use is associated with changes in decision-making networks.', 'cocaine', 'cocaineCraving'),
    'frontal-lobes': note('Cocaine can disrupt frontal control and make drug-related cues hard to resist. During craving, a person may focus on obtaining cocaine instead of a planned task.', 'cocaineCraving'),
    'parietal-lobes': note('Cocaine use is linked to altered parietal attention activity. In one human task, users showed unusual frontoparietal responses while trying to sustain attention; this was not an acute-dose test.', 'cocaineAttention'),
    'occipital-lobes': note('In an attention study, people with cocaine use disorder showed higher visual-cortex activity alongside inefficient thalamic signaling. That does not mean cocaine improves vision.', 'cocaineAttention'),
    'temporal-lobes': note('Cocaine-related sights and sounds can become powerful learned cues. Temporal recognition networks help identify those cues, which may then trigger craving through wider circuits.', 'cocaineCraving'),
    'motor-cortex': note('Cocaine can increase agitation and change movement-related cortical activity, but its motor effects also involve dopamine circuits below the cortex. It is not a reliable way to improve movement.', 'cocaine'),
    'somatosensory-cortex': note('Animal experiments show cocaine changes spontaneous activity in primary somatosensory cortex. Whether this produces a specific everyday touch change in humans is unclear.', 'cocaineSomato')
  },
  opioids: {
    'cerebral-cortex': note('Opioids change cortical pain processing and can reduce alertness. Pain may feel less urgent while attention slows; breathing suppression comes mainly from brainstem circuits.', 'opioids', 'opioidPain'),
    'frontal-lobes': note('Opioids can alter frontal pain-control signals and slow attention or planning. For example, pain may feel less distressing while following a complex conversation becomes harder.', 'opioids', 'opioidPain'),
    'parietal-lobes': note('Opioids can change parietal and somatosensory responses to pain. A painful stimulus may feel less intense, although pain relief involves spinal and other brain circuits too.', 'opioidPain'),
    'occipital-lobes': note('Opioids can change visual-network activity, especially as sedation increases. A direct, dependable improvement or impairment of primary visual cortex is not established.', 'opioids'),
    'temporal-lobes': note('Opioids can slow attention to speech and alter pain-related activity in temporal networks. Their direct effect on ordinary hearing or memory is less clear than their effect on pain and alertness.', 'opioids'),
    'motor-cortex': note('Opioid sedation can slow responses and make movements less steady. Pain-relief circuits interact with motor areas, but a specific primary motor-cortex effect cannot explain all movement changes.', 'opioids', 'opioidPain'),
    'somatosensory-cortex': note('Opioids change cortical responses to painful touch. In human imaging, opioid pain relief altered somatosensory activity, though the spinal cord and other brain regions also contributed.', 'opioidPain')
  },
  nicotine: {
    'cerebral-cortex': note('Nicotine activates cortical acetylcholine receptors and can briefly change attention. In regular users, an apparent focus boost may partly reflect relief of withdrawal; repeated use supports dependence.', 'nicotine'),
    'frontal-lobes': note('Nicotine can briefly alter frontal attention and working-memory circuits. Someone may feel more focused on a task, particularly when withdrawal is relieved, but the effect varies.', 'nicotine'),
    'parietal-lobes': note('Nicotine changes parietal attention activity. In some tasks it helps a visual or auditory target stand out; the effect depends on task demands and smoking history.', 'nicotine', 'nicotineAttention'),
    'occipital-lobes': note('Nicotine can modulate visual-cortex responses during attention tasks. It may help detect a relevant target, but does not reliably improve basic eyesight.', 'nicotineAttention', 'nicotineSensory'),
    'temporal-lobes': note('Nicotine can sharpen auditory-cortex responses to selected sounds. In experiments, this may help a voice or tone stand out against noise; effects vary with task and dose.', 'nicotineAuditory'),
    'motor-cortex': note('Nicotine can change motor-cortex excitability and movement-related networks during some tasks. A consistent improvement in strength or coordination has not been established.', 'nicotine'),
    'somatosensory-cortex': note('Nicotine activates receptors in touch-processing cortex and can change sensory responses. Most direct evidence is experimental; it does not show a reliable improvement in human touch.', 'nicotineSensory')
  }
};
