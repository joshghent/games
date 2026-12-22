export type Kind = "noun" | "verb" | "adjective";

export interface Word {
  word: string;
  kind: Kind;
  tier: number;
  meaning: string;
  example: string;
}

// Easier words first. Each line is word | kind | meaning | example.
const TIERS = [
  `
abundant|a|more than enough|Blackberries are abundant in September.
adamant|a|refusing to change your mind|She was adamant that she had locked the door.
aloof|a|distant and unfriendly|He seemed aloof, but he was only shy.
ambiguous|a|having more than one possible meaning|His ambiguous reply left us guessing.
amiable|a|friendly and easy to like|Our amiable neighbour waves every morning.
apprehensive|a|worried about what may happen|I felt apprehensive before the interview.
arduous|a|very hard and tiring|It was an arduous climb to the summit.
astute|a|quick to judge people or situations well|An astute buyer spotted the mistake.
candid|a|honest and direct|Thank you for your candid opinion.
coherent|a|clear and making sense as a whole|He was too tired to give a coherent answer.
concise|a|saying a lot in few words|Keep your letter concise.
cynical|a|believing people act only for themselves|Years in politics had made her cynical.
diligent|a|careful and hard-working|The diligent student checked every page.
elusive|a|hard to find or catch|The elusive otter finally appeared.
frugal|a|careful not to waste money|Frugal cooks make soup from leftovers.
futile|a|having no chance of success|It was futile to argue with the referee.
gullible|a|easily tricked|He is so gullible that he believed the joke.
impartial|a|not favouring either side|A judge must be impartial.
inevitable|a|certain to happen|With those clouds, rain was inevitable.
lucid|a|clear and easy to understand|She gave a lucid account of the accident.
meticulous|a|extremely careful about details|He keeps meticulous records of every bird.
nonchalant|a|calm, as if nothing matters|She gave a nonchalant shrug.
obsolete|a|out of date and no longer used|The fax machine is nearly obsolete.
plausible|a|seeming likely to be true|It was a plausible excuse.
prudent|a|sensible and careful about the future|It is prudent to save a little each month.
reluctant|a|not keen to do something|The cat was reluctant to go out in the snow.
resilient|a|able to recover quickly from trouble|Children can be remarkably resilient.
sceptical|a|doubting that something is true|I was sceptical about the miracle cure.
tedious|a|long, slow and dull|Filling in the form was tedious.
versatile|a|able to do many different things|Eggs are a versatile ingredient.
anecdote|n|a short, amusing true story|He told an anecdote about his first car.
candour|n|honesty in what you say|I admired her candour about the mistake.
catalyst|n|something that causes a change|The speech was a catalyst for reform.
consensus|n|general agreement in a group|The committee reached a consensus.
dilemma|n|a hard choice between two options|She faced the dilemma of staying or going.
empathy|n|the ability to share another's feelings|A good nurse needs empathy.
euphemism|n|a mild phrase used for something unpleasant|"Passed away" is a euphemism for "died".
facade|n|a front that hides the truth|His cheerful facade fooled everyone.
nostalgia|n|a fond longing for the past|The old song filled him with nostalgia.
novice|n|a person new to an activity|This slope is ideal for a novice.
paradox|n|a statement that seems to contradict itself|"Less is more" is a paradox.
tenacity|n|the will to keep going and not give up|Her tenacity won the match.
condone|v|to accept behaviour that is wrong|I cannot condone cheating.
deter|v|to put someone off doing something|The alarm should deter burglars.
exacerbate|v|to make a bad thing worse|Scratching will exacerbate the itch.
feign|v|to pretend to feel something|He tried to feign surprise at the party.
hinder|v|to make progress difficult|Fog may hinder the search.
mitigate|v|to make something less severe|Trees help mitigate flooding.
procrastinate|v|to keep putting something off|I procrastinate when I have ironing to do.
scrutinise|v|to look at something very closely|She stopped to scrutinise the small print.
`,
  `
acrimonious|a|full of anger and bitterness|It was an acrimonious divorce.
austere|a|plain, strict and without comfort|The monks lived in austere rooms.
banal|a|dull and unoriginal|The film was let down by banal dialogue.
belligerent|a|eager to fight or argue|A belligerent customer began to shout.
benevolent|a|kind and wanting to help|A benevolent stranger paid the bill.
capricious|a|changing suddenly for no reason|April weather is capricious.
clandestine|a|done in secret|They held clandestine meetings at night.
copious|a|large in amount|She took copious notes.
derelict|a|empty and falling into ruin|The derelict mill is now a museum.
docile|a|quiet and easy to control|The pony was docile with children.
dubious|a|doubtful or not to be trusted|The meat had a dubious smell.
eclectic|a|drawn from many different sources|Her eclectic taste runs from punk to opera.
ephemeral|a|lasting a very short time|Cherry blossom is beautiful but ephemeral.
erratic|a|not regular or predictable|The bus service has been erratic.
exuberant|a|full of energy and joy|Exuberant fans danced in the street.
fastidious|a|very fussy about details or cleanliness|He is fastidious about his shoes.
fervent|a|showing strong, sincere feeling|She is a fervent supporter of the club.
flippant|a|not serious when you should be|His flippant remark upset the family.
gregarious|a|fond of company|Our gregarious host knew everybody.
haughty|a|proud and looking down on others|The butler gave us a haughty look.
imminent|a|about to happen|The sirens warned of imminent danger.
impeccable|a|perfect, without any fault|Her manners were impeccable.
indifferent|a|not caring either way|He was indifferent to the result.
innocuous|a|harmless|The spider was innocuous, but it made me jump.
jovial|a|cheerful and good-humoured|Grandad was in a jovial mood.
lethargic|a|having no energy|The heat made everyone lethargic.
loquacious|a|very talkative|My loquacious barber never pauses.
mundane|a|ordinary and unexciting|Even mundane jobs can be satisfying.
obstinate|a|stubbornly refusing to change|The obstinate donkey would not move.
ominous|a|suggesting something bad is coming|There was an ominous rumble of thunder.
opulent|a|rich and luxurious|They dined in an opulent hotel.
pragmatic|a|dealing with things in a practical way|We need a pragmatic answer, not a perfect one.
pristine|a|perfectly clean, as if new|The car was in pristine condition.
prolific|a|producing a great deal|Agatha Christie was a prolific writer.
reticent|a|not willing to say much|He was reticent about his time in the war.
stoic|a|bearing pain without complaint|She was stoic about her broken wrist.
succinct|a|short and clearly expressed|He gave a succinct summary.
tenuous|a|very weak or slight|The link between the two crimes was tenuous.
ubiquitous|a|seeming to be everywhere|Mobile phones are now ubiquitous.
wistful|a|sadly longing for something|She gave the old house a wistful glance.
zealous|a|extremely keen and committed|A zealous warden ticketed every car.
acumen|n|the skill of making good judgements|Her business acumen saved the shop.
adversary|n|an opponent or enemy|He shook hands with his old adversary.
altruism|n|unselfish care for others|Giving blood is an act of altruism.
apathy|n|a lack of interest or concern|Voter apathy led to a low turnout.
brevity|n|shortness of speech or time|The speech was praised for its brevity.
conundrum|n|a confusing problem or puzzle|How the cat got in is a conundrum.
decorum|n|polite and proper behaviour|Please show some decorum in church.
enigma|n|a person or thing that is a mystery|The smiling stranger remained an enigma.
epitome|n|a perfect example of something|She is the epitome of good taste.
epiphany|n|a sudden moment of understanding|In the bath he had an epiphany.
hubris|n|too much pride that leads to a fall|Hubris made the general ignore the warning.
impasse|n|a point where no progress is possible|The talks reached an impasse.
malaise|n|a vague feeling of being unwell or uneasy|A general malaise settled on the office.
nuance|n|a very small difference in meaning|The translation missed a nuance.
panacea|n|a cure for every problem|Money is not a panacea.
precedent|n|an earlier case used as a guide|The ruling set a precedent.
serendipity|n|finding good things by happy chance|We met by pure serendipity.
solace|n|comfort in a time of sadness|He found solace in his garden.
zenith|n|the highest or most successful point|At its zenith, the empire was vast.
alleviate|v|to make pain or trouble easier to bear|The cream should alleviate the itching.
ameliorate|v|to make something better|New laws helped ameliorate working conditions.
appease|v|to calm someone by giving what they want|She gave him a biscuit to appease him.
corroborate|v|to support a claim with evidence|Two witnesses can corroborate her story.
debunk|v|to show that an idea is false|Scientists soon debunk such myths.
disparage|v|to speak of as if of little worth|Do not disparage his early efforts.
embellish|v|to decorate, or add made-up details|He tends to embellish his fishing stories.
emulate|v|to copy someone you admire|She hoped to emulate her sister's success.
extol|v|to praise very highly|Gardeners extol the virtues of compost.
galvanise|v|to shock people into action|The news helped galvanise the village.
instigate|v|to make something start|Who will instigate the inquiry?
languish|v|to stay stuck in a bad situation|The team continues to languish at the bottom.
placate|v|to make someone less angry|Flowers did little to placate her.
relinquish|v|to give something up|He was sad to relinquish his licence.
renege|v|to go back on a promise|They would never renege on a deal.
rescind|v|to officially cancel a rule or decision|The council voted to rescind the ban.
squander|v|to waste foolishly|Do not squander your winnings.
supplant|v|to take the place of something|Will tablets ever supplant books?
vindicate|v|to prove someone was right all along|The new evidence will vindicate her.
wane|v|to become gradually weaker or smaller|His interest in chess began to wane.
`,
  `
abstruse|a|very hard to understand|The lecture was too abstruse for beginners.
anachronistic|a|belonging to the wrong time in history|A wristwatch looks anachronistic in a Roman film.
bucolic|a|to do with pleasant country life|They retired to a bucolic village.
cantankerous|a|bad-tempered and argumentative|The cantankerous goose guards the gate.
convivial|a|friendly, lively and fun|We spent a convivial evening at the pub.
diaphanous|a|so light and fine you can see through it|Diaphanous curtains stirred in the breeze.
didactic|a|meant to teach, often in a preachy way|The story is charming, never didactic.
effusive|a|gushing with thanks or praise|She was effusive in her thanks.
esoteric|a|understood by only a few people|He collects esoteric books on beekeeping.
fatuous|a|silly and pointless|It was a fatuous question.
garrulous|a|talking too much about small things|A garrulous passenger told me his life story.
hapless|a|unlucky|The hapless waiter dropped a second tray.
iconoclastic|a|attacking widely held beliefs|His iconoclastic essay shocked the academy.
indefatigable|a|never getting tired|Our indefatigable guide walked on.
ineffable|a|too great to be put into words|The view filled her with ineffable joy.
inscrutable|a|impossible to read or understand|The cat gave me an inscrutable stare.
insipid|a|lacking flavour or interest|The soup was thin and insipid.
intransigent|a|refusing to compromise|Both sides remained intransigent.
laconic|a|using very few words|His laconic reply was simply "No".
lugubrious|a|looking or sounding very gloomy|The bloodhound had a lugubrious face.
mellifluous|a|sweet and smooth to hear|The actor has a mellifluous voice.
mercurial|a|quick to change mood|The mercurial star stormed off stage.
munificent|a|extremely generous|A munificent gift paid for the new roof.
nebulous|a|vague and not clearly formed|Her plans were still nebulous.
obsequious|a|too eager to please or obey|The obsequious salesman bowed again.
parsimonious|a|very mean with money|The parsimonious landlord fixed nothing.
perfunctory|a|done quickly and without real care|He gave the room a perfunctory wipe.
pernicious|a|harmful in a gradual, hidden way|Gossip can have a pernicious effect.
perspicacious|a|having sharp insight|A perspicacious reader will guess the ending.
phlegmatic|a|calm and not easily excited|He was phlegmatic about missing the train.
propitious|a|favourable, giving a good chance|It was a propitious day for a launch.
puerile|a|childish and silly|Nobody laughed at his puerile joke.
pusillanimous|a|timid and lacking courage|A pusillanimous leader avoids hard choices.
quixotic|a|full of noble but impractical ideas|It was a quixotic plan to sail home by raft.
recalcitrant|a|stubbornly disobedient|He tugged at the recalcitrant mule.
sanguine|a|cheerfully hopeful|She was sanguine about the team's chances.
soporific|a|making you sleepy|The warm room had a soporific effect.
spurious|a|false, though seeming real|The letter made a spurious claim.
taciturn|a|saying very little by nature|The taciturn farmer just nodded.
truculent|a|quick to argue or defy|A truculent teenager slammed the door.
unctuous|a|flattering in an oily, insincere way|I distrusted his unctuous smile.
vociferous|a|loud and forceful in giving opinions|There were vociferous protests.
alacrity|n|cheerful eagerness|She accepted the offer with alacrity.
approbation|n|approval or praise|He looked round for approbation.
cacophony|n|a harsh mixture of loud sounds|A cacophony of horns filled the street.
charlatan|n|a person who falsely claims special skill|The doctor turned out to be a charlatan.
chicanery|n|clever trickery used to deceive|He won the election by chicanery.
equanimity|n|calmness, even under pressure|She took the bad news with equanimity.
harbinger|n|a sign of what is to come|The cuckoo is a harbinger of spring.
largesse|n|generous giving|The museum depends on private largesse.
penchant|n|a strong liking|He has a penchant for loud ties.
penury|n|extreme poverty|The inventor died in penury.
perfidy|n|betrayal of trust|The king never forgave his perfidy.
pittance|n|a very small amount of money|They worked long hours for a pittance.
quagmire|n|boggy ground, or a hard mess to escape|The field became a quagmire.
sycophant|n|a person who flatters to gain favour|The boss was surrounded by sycophants.
verisimilitude|n|the appearance of being real|Real mud added verisimilitude to the play.
vicissitudes|n|the ups and downs of life|Their marriage survived many vicissitudes.
abrogate|v|to end a law or agreement formally|Parliament may abrogate the treaty.
assuage|v|to ease an unpleasant feeling|Nothing could assuage his guilt.
castigate|v|to criticise very harshly|The report will castigate the managers.
denigrate|v|to unfairly attack someone's good name|It is easy to denigrate your rivals.
equivocate|v|to avoid giving a clear answer|Do not equivocate: did you take it?
eschew|v|to avoid on purpose|Many vegans also eschew honey.
expunge|v|to wipe out or remove completely|He asked them to expunge his record.
inveigle|v|to persuade by charm or trickery|She managed to inveigle him into helping.
obfuscate|v|to make something harder to understand|Jargon can obfuscate a simple point.
prevaricate|v|to dodge the truth|Ministers prevaricate when pressed.
proselytise|v|to try to convert others to your beliefs|He loves cycling but does not proselytise.
vacillate|v|to keep changing your mind|I vacillate between tea and coffee.
`,
];

const KINDS: Record<string, Kind> = { a: "adjective", n: "noun", v: "verb" };

export const WORDS: Word[] = TIERS.map((lines, tier) =>
  lines
    .trim()
    .split("\n")
    .map((line) => {
      const [word, kind, meaning, example] = line.split("|");
      return { word, kind: KINDS[kind], tier, meaning, example };
    }),
).reduce((all, words) => all.concat(words), []);
