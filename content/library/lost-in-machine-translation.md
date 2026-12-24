---
title: Shitloads and zingers: on the perils of machine translation
slug: lost-in-machine-translation
category: Culture
summary: A cheerful Dutchman says the wrong word to two nuns on a plane. A translator explains why computers make the same sort of mistake.
body_format: html
source: Aeon
source_url: https://aeon.co/
original_url: https://aeon.co/ideas/shitloads-and-zingers-on-the-perils-of-machine-translation
original_date: 2016-11-21
author: Arthur Goldhammer
byline_html: <a href="https://aeon.co/users/arthur-goldhammer" rel="noopener">Arthur Goldhammer</a>
attribution_html: This article was originally published at <a href="https://aeon.co?utm_campaign=republished-article" target="_blank" rel="noopener">Aeon</a> on 21 November 2016 and has been republished under Creative Commons (<a href="https://creativecommons.org/licenses/by-nd/4.0/" rel="noopener license">CC BY-ND 4.0</a>). Read the <a href="https://aeon.co/ideas/shitloads-and-zingers-on-the-perils-of-machine-translation" rel="noopener">original article</a>.
---

<p>Years ago, on a flight from Amsterdam to Boston, two American nuns seated to my right listened to a voluble young Dutchman who was out to discover the United States. He asked the nuns where they were from. Alas, Framingham, Massachusetts was not on his itinerary, but, he noted, he had ‘shitloads of time and would be visiting shitloads of other places’.</p>

<p>The jovial young Dutchman had apparently gathered that ‘shitloads’ was a colourful synonym for the bland ‘lots’. He had mastered the syntax of English and a rather extensive vocabulary but lacked experience of the appropriateness of words to social contexts.</p>

<p>This memory sprang to mind with the recent <a href="https://research.googleblog.com/2016/09/a-neural-network-for-machine.html" target="_blank" rel="noreferrer noopener">news</a> that the Google Translate engine would move from a phrase-based system to a neural network. (The technical differences are described <a href="http://arxiv.org/abs/1609.08144" target="_blank" rel="noreferrer noopener">here</a>.) Both methods rely on training the machine with a ‘corpus’ consisting of sentence pairs: an original and a translation. The computer then generates rules for inferring, based on the sequence of words in the original text, the most likely sequence of words from the target language.</p>

<p>The procedure is an exercise in pattern matching. Similar pattern-matching algorithms are used to interpret the syllables you utter when you ask your smartphone to ‘navigate to Brookline’ or when a photo app tags your friend’s face. The machine doesn’t ‘understand’ faces or destinations; it reduces them to vectors of numbers, and processes them.</p>

<p>I am a professional translator, having translated some 125 books from the French. One might therefore expect me to bristle at Google’s claim that its new translation engine is almost as good as a human translator, scoring 5.0 on a scale of 0 to 6, whereas humans average 5.1. But I’m also a PhD in mathematics who has developed software that ‘reads’ European newspapers in four languages and categorises the results by topic. So, rather than be defensive about the possibility of being replaced by a machine translator, I am aware of the remarkable feats of which machines are capable, and full of admiration for the technical complexity and virtuosity of Google’s work.</p>

<p>My admiration does not blind me to the shortcomings of machine translation, however. Think of the young Dutch traveller who knew ‘shitloads’ of English. The young man’s fluency demonstrated that his ‘wetware’ – a living neural network, if you will – had been trained well enough to intuit the subtle rules (and exceptions) that make language natural. Computer languages, on the other hand, have context-free grammars. The young Dutchman, however, lacked the social experience with English to grasp the subtler rules that shape the native speaker’s diction, tone and structure. The native speaker might also choose to break those rules to achieve certain effects. If I were to say ‘shitloads of places’ rather than ‘lots of places’ to a pair of nuns, I would mean something by it. The Dutchman blundered into inadvertent comedy.</p>

<p>Google’s translation engine is ‘trained’ on corpora ranging from news sources to Wikipedia. The bare description of each corpus is the only indication of the context from which it arises. From such scanty information it would be difficult to infer the appropriateness or inappropriateness of a word such as ‘shitloads’. If translating into French, the machine might predict a good match to <em>beaucoup </em>or <em>plusieurs</em>. This would render the <em>meaning </em>of the utterance but not the <em>comedy, </em>which depends on the <em>socially</em> <em>marked </em>‘shitloads’ in contrast to the neutral <em>plusieurs</em>. No matter how sophisticated the algorithm, it must rely on the information provided, and clues as to context, in particular social context, are devilishly hard to convey in code.</p>

<p>Take the French <em>petite phrase</em>. <em>Phrase </em>can mean ‘sentence’ or ‘phrase’ in English. When Marcel Proust uses it in a musical context in his novel <em>À la recherche du temps perdu </em>(1913-27), in the line ‘<em>la petite phrase de Vinteuil</em>’, it has to be ‘phrase’, because ‘sentence’ makes no sense. Google Translate (the old phrase-based system; the new neutral network is as yet available only for Mandarin Chinese) does remarkably well with this. If you put in <em>petite phrase </em>alone, it gives ‘short sentence’. If you put in <em>la petite phrase de Vinteuil </em>(Vinteuil being the name of a character who happens to be a composer), it gives ‘Vinteuil’s little phrase’, echoing published Proust translations. The rarity of the name ‘Vinteuil’ provides the necessary context, which the statistical algorithm picks up. But if you put in <em>la petite phrase de Sarkozy</em>, it spits out ‘little phrase Sarkozy’ instead of the correct ‘Sarkozy’s zinger’ – because in the <em>political </em>context indicated by the name of the former president, <em>une petite phrase </em>is a barbed remark aimed at a political rival – a zinger rather than a musical phrase. But the name Sarkozy appears in such a variety of sentences that the statistical engine fails to register it properly – and then compounds the error with an unfortunate solecism.</p>

<p>The problem, as with all previous attempts to create artificial intelligence (AI) going back to my student days at MIT, is that intelligence is incredibly complex. To be intelligent is not merely to be capable of inferring logically from rules or statistically from regularities. Before that, one has to know which rules are applicable, an art requiring awareness of sensitivity to situation. Programmers are very clever, but they are not yet clever enough to anticipate the vast variety of contexts from which meaning emerges. Hence even the best algorithms will miss things – and as Henry James put it, the ideal translator must be a person ‘on whom nothing is lost’.</p>

<p>This is not to say that mechanical translation is not useful. Much translation work is routine. At times, machines can do an adequate job. Don’t expect miracles, however, or felicitous literary translations, or aptly rendered political zingers. Overconfident claims have dogged AI research from its earliest days. I don’t say this out of fear for my job: I’ve retired from translating and am devoting part of my time nowadays to… writing code.</p>



## Recall questions

**1. What had the young Dutchman failed to learn?**

- How to put English words in the right order
- How to pronounce the names of American towns
- Which words suit which kind of company ✅
- Which words mean the same in both languages

**2. Why did the machine translate Proust's "petite phrase" correctly?**

- The rare name beside it gave the context away ✅
- The whole novel had been typed in beforehand
- The French words look just like the English ones
- The author had checked the translation himself

**3. What does the author think machines find hardest?**

- Grammar
- Spelling
- Vocabulary
- Context ✅
