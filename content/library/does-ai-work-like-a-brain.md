---
title: Planes don’t flap their wings: does AI work like a brain?
slug: does-ai-work-like-a-brain
category: Science
summary: In 1739 Paris fell for a mechanical duck that seemed to digest its dinner. It was a trick. Is artificial intelligence doing any better at copying the real thing?
body_format: html
source: Aeon
source_url: https://aeon.co/
original_url: https://aeon.co/ideas/planes-dont-flap-their-wings-does-ai-work-like-a-brain
original_date: 2018-02-07
author: Grace Lindsay
byline_html: <a href="https://aeon.co/users/grace-lindsay" rel="noopener">Grace Lindsay</a>
attribution_html: This article was originally published at <a href="https://aeon.co?utm_campaign=republished-article" target="_blank" rel="noopener">Aeon</a> on 7 February 2018 and has been republished under Creative Commons (<a href="https://creativecommons.org/licenses/by-nd/4.0/" rel="noopener license">CC BY-ND 4.0</a>). Read the <a href="https://aeon.co/ideas/planes-dont-flap-their-wings-does-ai-work-like-a-brain" rel="noopener">original article</a>.
---

<p>In 1739, Parisians flocked to see an exhibition of automata by the French inventor Jacques de Vaucanson performing feats assumed impossible by machines. In addition to human-like flute and drum players, the collection contained a golden duck, standing on a pedestal, quacking and defecating. It was, in fact, a <em>digesting</em> duck. When offered pellets by the exhibitor, it would pick them out of his hand and consume them with a gulp. Later, it would excrete a gritty green waste from its back end, to the amazement of audience members.</p>

<p>Vaucanson died in 1782 with his reputation as a trailblazer in artificial digestion intact. Sixty years later, the French magician Jean-Eugène Robert-Houdin gained possession of the famous duck and set about repairing it. Taking it apart, however, he realised that the duck had no digestive tract. Rather than breaking down the food, the pellets the duck was fed went into one container, and pre-loaded green-dyed breadcrumbs came out of another.</p>

<p>The field of artificial intelligence (AI) is currently exploding, with computers able to perform at near- or above-human level on tasks as diverse as video games, language translation, trivia and facial identification. Like the French exhibit-goers, any observer would be correctly impressed by these results. What might be less clear, however, is <em>how</em> these results are being achieved. Does modern AI reach these feats by functioning the way that biological brains do, and how can we know?</p>

<p>In the realm of replication, definitions are important. An intuitive response to hearing about Vaucanson’s cheat is not to say that the duck is doing digestion differently but rather that it’s not doing digestion at all. But a similar trend appears in AI. Checkers? Chess? Go? All were considered formidable tests of intelligence until they were solved by increasingly more complex algorithms. Learning how a magic trick works makes it no longer magic, and discovering how a test of intelligence can be solved makes it no longer a test of intelligence.</p>

<p>So let’s look to a well-defined task: identifying objects in an image. Our ability to recognise, for example, a school bus, feels simple and immediate. But given the infinite combinations of individual school buses, lighting conditions and angles from which they can be viewed, turning the information that enters our retina into an object label is an incredibly complex task – one out of reach for computers for decades. In recent years, however, computers have come to identify certain objects with up to 95 per cent <a href="http://ieeexplore.ieee.org/document/7410480/" target="_blank" rel="noreferrer noopener">accuracy</a>, higher than the average individual human.</p>

<p>Like many areas of modern AI, the success of computer vision can be attributed to artificial neural networks. As their name suggests, these algorithms are inspired by how the brain works. They use as their base unit a simple formula meant to replicate what a neuron does. This formula takes in a set of numbers as inputs, multiplies them by another set of numbers (the ‘weights’, which determine how much influence a given input has) and sums them all up. That sum determines how active the artificial neuron is, in the same way that a real neuron’s activity is determined by the activity of other neurons that connect to it. Modern artificial neural networks gain abilities by connecting such units together and learning the right weight for each.</p>

<p>The networks used for visual object recognition were inspired by the mammalian visual system, a structure whose basic components were discovered in cats nearly 60 years ago. The first important component of the brain’s visual system is its spatial map: neurons are active only when something is in their preferred spatial location, and different neurons have different preferred locations. Different neurons also tend to respond to different types of objects. In brain areas closer to the retina, neurons respond to simple dots and lines. As the signal gets processed through more and more brain areas, neurons start to prefer more complex objects such as clocks, houses and faces.</p>

<p>The first of these properties – the spatial map – is replicated in artificial networks by constraining the inputs that an artificial neuron can get. For example, a neuron in the first layer of a network might receive input only from the top left corner of an image. A neuron in the second layer gets input only from those top-left-corner neurons in the first layer, and so on.</p>

<p>The second property – representing increasingly complex objects – comes from stacking layers in a ‘deep’ network. Neurons in the first layer respond to simple patterns, while those in the second layer – getting input from those in the first – respond to more complex patterns, and so on.</p>

<p>These networks clearly aren’t cheating in the way that the digesting duck was. But does all this biological inspiration mean that they <em>work like the brain</em>? One way to approach this question is to look more closely at their performance. To this end, scientists are studying ‘adversarial examples’ – real images that programmers alter so that the machine makes a mistake. Very small tweaks to images can be catastrophic: changing a few pixels on an image of a teapot, for example, can make the network label it an ostrich. It’s a mistake a human would never make, and suggests that something about these networks is functioning differently from the human brain.</p>

<p>Studying networks this way, however, is akin to the early days of psychology. Measuring only environment and behaviour – in other words, input and output – is limited without direct measurements of the brain connecting them. But neural-network algorithms are frequently <a href="https://www.technologyreview.com/s/604087/the-dark-secret-at-the-heart-of-ai/" target="_blank" rel="noreferrer noopener">criticised</a> (especially among watchdog groups concerned about their widespread use in the real world) for being impenetrable black boxes. To overcome the limitations of this techno-behaviourism, we need a way to understand these networks and compare them with the brain.</p>

<p>An ever-growing population of scientists is tackling this problem. In one <a href="https://www.nature.com/articles/nn.4244" target="_blank" rel="noreferrer noopener">approach</a>, researchers presented the same images to a monkey and to an artificial network. They found that the activity of the real neurons could be predicted by the activity of the artificial ones, with deeper layers in the network more similar to later areas of the visual system. But, while these predictions are better than those made by other models, they are still not 100 per cent accurate. This is leading researchers to explore what other biological details can be added to the models to make them more similar to the brain.</p>

<p>There are limits to this approach. At a recent conference for neuroscientists and AI researchers, Yann LeCun – director of AI research at Facebook, and professor of computer science at the New York University – warned the audience not to become ‘hypnotised by the details of the brain’, implying that not all of what the brain does necessarily needs to be replicated for intelligent behaviour to be achieved.</p>

<p>But the question of what counts as a mere detail, like the question of what is needed for true digestion, is an open one. For example, by training artificial networks to be more ‘biological’, researchers have <a href="https://elifesciences.org/articles/22901" target="_blank" rel="noreferrer noopener">found</a> computational purpose in, for example, the physical anatomy of neurons. Some correspondence between AI and the brain is necessary for these biological insights to be of value. Otherwise, the study of neurons would be only as useful for AI as wing-flapping is for modern airplanes.</p>

<p>In 2000, the Belgian conceptual artist Wim Delvoye unveiled <em>Cloaca</em> at a museum in Belgium. Over eight years of research on human digestion, he created the device – consisting of a blender, tubes, pumps and various jars of acids and enzymes – that successfully turns food into faeces. The machine is a true feat of engineering, a testament to our powers of replicating the natural world. Its purpose might be more questionable. One art critic was left with the thought: ‘There is enough dung as it is. Why make more?’ Intelligence doesn’t face this problem.</p>



## Recall questions

**1. What was the secret of Vaucanson's duck?**

- A real duck was hidden in the pedestal
- A boy worked it from beneath the stage
- Its droppings were loaded in beforehand ✅
- It dissolved its food with a strong acid

**2. In which animal were the basic parts of the visual system discovered?**

- Cats ✅
- Mice
- Frogs
- Ducks

**3. What do "adversarial examples" show about image-recognition networks?**

- They learn faster than people do
- They cannot recognise any animals
- They copy the brain in every detail
- They make mistakes no human would ✅
