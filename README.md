# Emberdeck Descent

![competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/alovin/makefun-roguelike-emberdeck/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/alovin/makefun-roguelike-emberdeck/reward.svg)

An original roguelike deckbuilder for the make.fun bounty
[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

You are the last ember-keeper descending a drowned furnace-city. Every room is a
choice on a branching map — fights, elites, rests, a peddler's stall, strange
events — and every fight is a hand of cards against enemies whose intentions you
can read before they strike. Stack **Burn** until foes melt, turn your **Block**
into a weapon, exhaust your best tricks for one huge turn, and build a deck of
28 cards plus passive relics on the way down to the Hollow Furnace.

## How to play

- **Map:** click a glowing room to travel. The road ends at the boss.
- **Combat:** you have 3 Energy a turn. Click a card to play it; cards that need
  a target then ask you to click an enemy. Keys `1`–`9` select cards, `E` ends
  the turn, `Esc` cancels, `M` mutes.
- **Statuses:** Burn ticks at the end of your turn, Vulnerable takes +50% attack
  damage, Weak deals −25%, Block absorbs hits and fades each turn.
- **Rewards:** after a fight, draft 1 of 3 cards (or skip), spend gold at the
  shop, rest to heal or upgrade a card, and take relics from elites.
- Runs are seeded: add `?seed=1234` to the URL to replay the same descent.

Static files only — open `game/index.html` through any static server. No network,
no assets, sound is synthesized with WebAudio.
