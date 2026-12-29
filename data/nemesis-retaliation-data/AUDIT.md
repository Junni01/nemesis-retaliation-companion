# Component effects audit

Card text: [Nemesis Retaliation Data](https://github.com/metapone/Nemesis-Retaliation-Data), README blob `c7600e0026175343d513c140389839ad2cb7ab9f`, retrieved 2026-10-29. Community transcription selected by the user; this is a pinned snapshot, not a claim of publisher verification. Source license: GPL-3.0, included alongside this file. Game names and underlying game content belong to their respective rights holders.

## Imported decks

All 20 Events, 20 Intruder Attacks, 12 Exploration cards and 12 Queen Health cards use this snapshot. Original saved-game card IDs and variant identities remain stable. All exploration corridor/marker diagrams match the supplied scans. Key rule changes from the previous transcription:

- Damage: corridor movement only.
- Rise of the Machine: Malfunction on the Robot and its room, not Fire.
- Deadly Claws, Drone (three variants): Heavily Injured dies; Injured gains one Serious Wound; otherwise gains two.
- Fury, Drone/Queen: affects Characters in the attacked Character's room.
- Queen Health, discard three/Malfunction: place Malfunction in the Queen's room; no corridor unreinforcement instruction.
- Event and Attack reshuffles still include the revealed card. Queen additional discards stay hidden. Exploration permanent removals still apply when entrance effects are skipped.

## Base component interactions

| Component | App handling |
|---|---|
| Noise Scanner | Dedicated corridor-value check. Draw corridor token on a matching numeric result only. Hazard is not a normal room Hazard in this check. Player discards the chosen physical Noise marker. |
| Perimeter Security Device | Text reminder to ignore Hazard results from all sources during room discovery. Players decide whether to resolve Hazard; no item toggle is shown. |
| Exploring Drone / Exploration Robot | Text reminder to skip the entrance effect and choose Done. Room/corridor/marker setup still applies; permanent removal is retained. Exploring Drone does not move the Character. |
| Technical Corridor Entrance | Adult Attack draw without placing a model; no Secure prevention; applicable other prevention remains physical. Done opens a normal noise roll. Prevented attack can go directly to noise without drawing. |
| Assault Shotgun / Bayonet / Stay Calm | Prevention reminder before attack draw; cancel avoids consuming a card. Costs and hits are physical. |
| Duck And Cover | Choose redirected target before drawing; movement prevention applies only during that effect. |
| Flashbang / Tactical Retreat / Breakthrough | Movement prevention reminder. No automatic inventory or movement tracking. |
| Shoot First | Optional shooting/burst before an attack is resolved physically before drawing. |
| Tactical Armor / Biohazard Armor | Result-screen reminders for HP/Contamination changes; no Character health tracking. |
| Alarm Room | Existing Resolve noise token action resolves the chosen physical marker. |
| Move Quietly / Let's Go! / Tactical Retreat | Do not roll for a Character exempted by the component. No automatic mandatory roll based on movement. |
| Landing Zone / Hibernatorium / Escape Shuttle / Nest | Existing noise dialog; players judge success, destination and physical conditions. |
| Body Serious Wound | Cleanup reminder: that Character refills to four Action cards, not five. |
| Surgery / Decontamination / Experimental Military Lab / other items and actions | Affect physical Action, Contamination, Item or Support Equipment decks, not the four virtual decks. Those decks stay physical. |

The base items/actions/rooms inspected do not require peeking, reordering or removing cards from these four virtual decks beyond their own built-in effects. No item in the inspected base data directly alters the virtual Intruder bag; Noise Scanner can cause a bag draw. Bag controls remain available for explicit instructions.

## Inventory and expansion boundary

Drone backs match the source: 2/4/2 for 1+1, 2+1, 3+1, respectively. The user's earlier 1/4/3 count was corrected at their request. There are eight Drones and 40 tokens overall. All other token counts, Intruder Help Sheet procedures and the noise d10 agree with the configured data.

Expansion.md blob `b91765fd4e1c0a379f3615b4e25fac63b34c3222` was also checked. Insider stories can suppress exploration setup/entrance steps, require noise rolls, and story 45 reacts to a Blank draw. Expansion/story tracking and other Intruder species are not enabled or mixed into the base Primeblood decks. Apply any active story physically, using the app's existing noise/attack/token actions as instructed. Story-specific partial exploration setup remains player-managed; skip entrance does not imply ignoring corridor/marker setup unless the story explicitly says so.

## Token randomization

The bag is an unordered pool. Every draw uniformly selects one of the tokens currently in the bag. No full bag shuffle is necessary. Setup and every addition from a reserve also select randomly from all tokens currently in that reserve, without replacement. This reserve behavior follows the user's explicit preference for random selection on each addition, rather than taking the next token from a pile shuffled at setup. Returned tokens rejoin their matching reserve and are eligible for a future random selection. Queen tokens removed from the game stay out of all pools. Card decks retain their distinct draw/discard/shuffle procedures.
