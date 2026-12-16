---
name: idea-to-build
description: Use when someone gives a short idea or wish for something to be made without a full brief, such as an explainer video or film about a project or process, a party or event game played from phones, or a small tool or page, including when they say "just make it" or "don't ask much". Also use when someone asks to continue, change or run the film One Day of MH in Wafer Sort or the game Firecracker Yield from the idea-to-build kit.
---

# From a thrown idea to a built thing

## Overview
The person throws one sentence. You find out what is missing, say back what you understood, build from a worked example that is already proven, show the result, and fix what they point at.

**Core principle:** a question you did not ask becomes a guess the person finds after the work is done. A thing you built from an empty folder is slower and less proven than the worked example sitting in this kit.

Paths below are inside the kit folder (normally `~/idea-to-build-kit`). For the story of why this way of working was chosen, in Thai: `docs/HOW-WE-THINK-TH.md`.

## 1. Which door

| The person wants | Go to |
|---|---|
| To run, re-theme or change **Firecracker Yield** (event day, QR, lobby, teams, mystery boxes, lag) | `docs/RUNBOOK-GAME-EVENT-TH.md`, then the `party-game` skill |
| To change, shorten, re-voice or continue the **MH Wafer Sort film** | `docs/RUNBOOK-MH-FILM-TH.md`, then the `deck-film` skill |
| A **new video** about a project, a process or an improvement | steps 2 to 6 with the video questions, then `deck-film` → "A new film" |
| A **new game** for a group of people | steps 2 to 6 with the game questions, then `party-game` → "A new game" |
| Something else (a small tool, a page, a report) | steps 2 to 6 with the general questions |

For the first two doors the "brief" of step 4 is the list of changes. Nothing is changed, rendered or deployed before the person has seen that list and said yes.

## 2. The first reply
The first reply always has these four parts, in this order, in the person's language:

1. **What you understood**: one or two sentences.
2. **What already exists**: the worked example in this kit that covers part of it, in one sentence.
3. **Your defaults**: the choices you will make unless told otherwise, as a short list.
4. **One question**: the first must-ask below that their message does not answer, with the answer you would pick.

The first turn reads files and asks. It does not create the film, the game or the tool.

## 3. Questions

**Must-ask** questions cannot be guessed, and a wrong guess means doing the work again. Ask each one that the person's message, their files and this kit do not answer. **Defaults** are stated in the first reply and changed only when the person says so.

| Kind | Must-ask | Defaults to state |
|---|---|---|
| **Video** | Who watches it, and what should they do or decide afterwards? · Where are the facts: which slide deck, report or data file? · Which language for the voice and the text on screen? · What must not be shown (names, screens, products, customers), and will the video leave the company? · When is it needed, and how long may it be? | 1920×1080, 2D graphics in the look of their own deck, 3D only for a real place, offline voice with subtitles in the picture, 60 to 120 seconds for a first video |
| **Game** | How many people play at the same moment, and on which date? · Is Firecracker Yield with a new theme enough, or are new rules needed? · Which network will the phones use in the room (company Wi-Fi, guest Wi-Fi, 4G)? · Who runs it on the day? | Phones join by QR with no app and no login, name + department, 4 teams, a round of 150 seconds, played over the internet through the relay (works on Wi-Fi and 4G alike) |
| **Other** | Who uses it, and what do they do today without it? · What should they be able to do when it exists? · Where does the data come from? · What must stay private? | The simplest form that can be opened by a link or a double-click |

How to ask:

- **One question per message**, each with your recommended answer, so that one word is enough to reply.
- **If the person said "don't ask much", "just make it" or similar:** state every default, and ask only the must-ask questions that are still unanswered.
- **If the person said they are leaving, or will look only once:** put the unanswered must-ask questions in one numbered list with your recommended answer beside each. Meanwhile do the work that does not depend on the answers: install, read their files, run the worked example. A missing fact stays missing; it is not filled with invented content.
- **A video with no source for its facts has no numbers on screen.** Ask for the deck first; a draft with sample numbers costs a render and gets thrown away.

## 4. Play it back
Before building, send a brief of at most ten lines and wait for a yes:

- what it is, for whom, and what it is for
- size: length of the video, number of players, pages of the tool
- where the facts come from, and what is never shown
- the defaults you chose, each marked "my call"
- what "finished" looks like: the files or the link they will get, and how it will be checked

## 5. Build from the worked example

| Kind | Start from | Skill |
|---|---|---|
| Video | `skills/deck-film/example/` (the complete source of a finished 5-minute film) | `deck-film` |
| Game | `examples/firecracker-yield/` (a finished game, tested with 60 to 150 simulated phones) | `party-game` |

Copy the example and change it. Start from an empty folder only when the example covers less than half of what is asked, and say so in the brief. Run the checks that need no slow step (numbers, wording, rules tests) before the slow step (render, deploy).

## 6. Show, then fix
1. **Show it**: real frames from the finished video or real screenshots of the running game, with a table of the checks and their results. The person decides by looking.
2. **Fix only what they point at.** List the changes, wait for the yes, change those points, show again. The rest stays as it was.
3. **Close**: re-read the person's first message, compare it with the result, and report in a few lines: what was made, where it is, what was checked, and what was not (sound nobody listened to, real phones nobody tried, an account you could not test).

## Common mistakes

| Mistake | Instead |
|---|---|
| Building in the first turn because they said "just make it" | The four-part first reply; ask the unanswered must-ask questions |
| A new engine or a new server written in an empty folder | Copy the worked example of step 5 |
| A draft film with sample numbers "to be replaced later" | Ask for the deck or the data; no source, no numbers |
| A game served from the laptop to phones on the same Wi-Fi | Company Wi-Fi often blocks phone-to-laptop traffic; use the relay of the worked example |
| Five questions in one message to someone who is present | One per message, with your recommended answer |
| "It is done" with a description | Frames or screenshots, and the check table |
| Rendering or deploying before the change list has a yes | List first, then the slow step |
| Real names, lot or tester IDs, raw screenshots in a public place | Placeholders such as `TESTER-026`, masked pictures; ask before anything leaves the company |
