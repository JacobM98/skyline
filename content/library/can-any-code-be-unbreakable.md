---
title: Quantum cryptography is unbreakable. So is human ingenuity
slug: can-any-code-be-unbreakable
category: Science
summary: Alice wants to tell Bob a secret, and Eve is listening. The contest between them is thousands of years old and still isn't over.
body_format: html
source: Aeon
source_url: https://aeon.co/
original_url: https://aeon.co/ideas/quantum-cryptography-is-unbreakable-so-is-human-ingenuity
original_date: 2017-04-19
author: Joshua Holden
byline_html: <a href="https://aeon.co/users/joshua-holden" rel="noopener">Joshua Holden</a>
attribution_html: This article was originally published at <a href="https://aeon.co?utm_campaign=republished-article" target="_blank" rel="noopener">Aeon</a> on 19 April 2017 and has been republished under Creative Commons (<a href="https://creativecommons.org/licenses/by-nd/4.0/" rel="noopener license">CC BY-ND 4.0</a>). Read the <a href="https://aeon.co/ideas/quantum-cryptography-is-unbreakable-so-is-human-ingenuity" rel="noopener">original article</a>.
---

<p>Two basic types of encryption schemes are used on the internet today. One, known as symmetric-key cryptography, follows the same pattern that people have been using to send secret messages for thousands of years. If Alice wants to send Bob a secret message, they start by getting together somewhere they can’t be overheard and agree on a secret key; later, when they are separated, they can use this key to send messages that Eve the eavesdropper can’t understand even if she overhears them. This is the sort of encryption used when you set up an online account with your neighbourhood bank; you and your bank already know private information about each other, and use that information to set up a secret password to protect your messages.</p>

<p>The second scheme is called public-key cryptography, and it was invented only in the 1970s. As the name suggests, these are systems where Alice and Bob agree on their key, or part of it, by exchanging only public information. This is incredibly useful in modern electronic commerce: if you want to send your credit card number safely over the internet to Amazon, for instance, you don’t want to have to drive to their headquarters to have a secret meeting first. Public-key systems rely on the fact that some mathematical processes seem to be easy to do, but difficult to undo. For example, for Alice to take two large whole numbers and multiply them is relatively easy; for Eve to take the result and recover the original numbers seems much harder.</p>

<p>Public-key cryptography was invented by researchers at the Government Communications Headquarters (GCHQ) – the British equivalent (more or less) of the US National Security Agency (NSA) – who wanted to protect communications between a large number of people in a security organisation. Their work was classified, and the British government neither used it nor allowed it to be released to the public. The idea of electronic commerce apparently never occurred to them. A few years later, academic researchers at Stanford and MIT rediscovered public-key systems. This time they were thinking about the benefits that widespread cryptography could bring to everyday people, not least the ability to do business over computers.</p>

<p>Now cryptographers think that a new kind of computer based on quantum physics could make public-key cryptography insecure. Bits in a normal computer are either 0 or 1. Quantum physics allows bits to be in a superposition of 0 and 1, in the same way that Schrödinger’s cat can be in a superposition of alive and dead states. This sometimes lets quantum computers explore possibilities more quickly than normal computers. While no one has yet built a quantum computer capable of solving problems of nontrivial size (unless they kept it secret), over the past 20 years, researchers have started figuring out how to write programs for such computers and predict that, once built, quantum computers will quickly solve ‘hidden subgroup problems’. Since all public-key systems currently rely on variations of these problems, they could, in theory, be broken by a quantum computer.</p>

<p>Cryptographers aren’t just giving up, however. They’re exploring replacements for the current systems, in two principal ways. One deploys quantum-resistant ciphers, which are ways to encrypt messages using current computers but without involving hidden subgroup problems. Thus they seem to be safe against code-breakers using quantum computers. The other idea is to make truly quantum ciphers. These would ‘fight quantum with quantum’, using the same quantum physics that could allow us to build quantum computers to protect against quantum-computational attacks. Progress is being made in both areas, but both require more research, which is currently being done at universities and other institutions around the world.</p>

<p>Yet some government agencies still want to restrict or control research into cryptographic security. They argue that if everyone in the world has strong cryptography, then terrorists, kidnappers and child pornographers will be able to make plans that law enforcement and national security personnel can’t penetrate.</p>

<p>But that’s not really true. What is true is that pretty much anyone can get hold of software that, when used properly, is secure against any publicly known attacks. The key here is ‘when used properly’. In reality, hardly any system is always used properly. And when terrorists or criminals use a system incorrectly even once, that can allow an experienced codebreaker working for the government to read all the messages sent with that system. Law enforcement and national security personnel can put those messages together with information gathered in other ways – surveillance, confidential informants, analysis of metadata and transmission characteristics, etc – and still have a potent tool against wrongdoers.</p>

<p>In his essay ‘A Few Words on Secret Writing’ (1841), Edgar Allan Poe wrote: ‘[I]t may be roundly asserted that human ingenuity cannot concoct a cipher which human ingenuity cannot resolve.’ In theory, he has been proven wrong: when executed properly under the proper conditions, techniques such as quantum cryptography are secure against any possible attack by Eve. In real-life situations, however, Poe was undoubtedly right. Every time an ‘unbreakable’ system has been put into actual use, some sort of unexpected mischance eventually has given Eve an opportunity to break it. Conversely, whenever it has seemed that Eve has irretrievably gained the upper hand, Alice and Bob have found a clever way to get back in the game. I am convinced of one thing: if society does not give ‘human ingenuity’ as much room to flourish as we can manage, we will all be poorer for it.</p>

<p><a href="http://press.princeton.edu/titles/10826.html" target="_blank" rel="noreferrer noopener"><em>The Mathematics of Secrets: Cryptography from Caesar Ciphers to Digital Encryption</em></a><em> by Joshua Holden is out now through Princeton University Press.</em></p>



## Recall questions

**1. What is special about public-key cryptography?**

- It needs no secret meeting first ✅
- It can only be used by governments
- It works without any mathematics
- It has been used since ancient times

**2. Who first invented public-key cryptography?**

- Academics at Stanford and MIT
- Edgar Allan Poe, in an essay
- Researchers at Britain's GCHQ ✅
- Engineers working for Amazon

**3. Why do secure systems still get broken, according to the author?**

- Codebreakers can guess any password
- The mathematics is usually mistaken
- Quantum computers are already common
- People rarely use them quite properly ✅
