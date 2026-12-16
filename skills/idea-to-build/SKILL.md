---
name: idea-to-build
description: Use when someone gives a short idea or wish for something to be made without a full brief, such as an explainer video or film about a project or process, a party or event game played from phones, or a small tool or page, including when they say "just make it" or "don't ask much". Also use when someone asks to continue, change or run the film One Day of MH in Wafer Sort or the game Firecracker Yield from the idea-to-build kit.
---

# From a thrown idea to a built thing

## Overview
The person throws one sentence. You find out what is missing, say back what you understood, build from a worked example that is already proven, show the result, and fix what they point at.

**Core principle:** a question you did not ask becomes a guess the person finds after the work is done. A thing you built from an empty folder is slower and less proven than the worked example sitting in this kit.

Paths below are inside the kit folder (normally `~/idea-to-build-kit`). The same way of working explained for people, in Thai: `docs/HOW-WE-THINK-TH.md`.

Where this skill and `deck-film` or `party-game` differ on what to ask, on the look or on when to fix, this skill wins: its questions first, the look of the person's own deck, and after the person has seen the result, only the fixes they point at. In `deck-film`, "the owner" means the person the film is made for (in the MH handover file it means the owner of that film). Its privacy rule is the default for every film; when the person allows their own product or customer names, that goes into the brief.

## 1. Which door

| The person wants | Go to |
|---|---|
| To run, re-theme or change **Firecracker Yield**, or a game for an event where its rules will do | `docs/RUNBOOK-GAME-EVENT-TH.md`, then the `party-game` skill |
| To change, shorten, re-voice or continue the **MH Wafer Sort film** | `docs/RUNBOOK-MH-FILM-TH.md`, then the `deck-film` skill |
| A **new video** about a project, a process or an improvement | steps 2 to 6 with the video questions, then `deck-film` → "A new film" |
| A game with **new rules** | steps 2 to 6 with the game questions, then `party-game` → "A new game" |
| Something else (a small tool, a page, a report) | steps 2 to 6 with the general questions |

For the first two doors:

- **A question about running or using the work** ("what do I do tomorrow?") is answered straight from its runbook, short. The four-part reply of step 2 is for something to be made or changed.
- **A change**: the list of changes takes the place of the brief of step 4, one or the other, never both. A request that already names the exact change is the yes for that change in the working copy. A full render or putting a game online is a separate yes.
- A request that starts as "a game for our party" and ends as "Firecracker Yield with our names" has moved to the first door. It still starts with the four-part reply of step 2, because whether the existing rules will do is the first question.

## 2. The first reply
When something is to be made, the first reply has these four parts, in this order, in the person's language:

1. **What you understood**: one or two sentences.
2. **What already exists**: the worked example in this kit that covers part of it, in one sentence.
3. **Your defaults**: the choices you will make unless told otherwise, as a short list.
4. **What you need from them**: one question, or one short numbered list (step 3 says which), each with the answer you would pick.

The first turn reads files and asks. It does not create the film, the game or the tool. A named change to an existing work is not a new thing: it goes by step 1, and its working copy may be made at once.

## 3. Questions

**Must-ask** questions cannot be guessed, and a wrong guess means doing the work again. They are listed in order of how much the answer changes the work; ask the highest one that the person's message, their files and this kit do not answer. **Defaults** are stated in the first reply and changed only when the person says so.

| Kind | Must-ask, most important first | Defaults to state |
|---|---|---|
| **Video** | 1. Where are the facts: which slide deck, report or data file? 2. Who watches it, and what should they do or decide afterwards? 3. English voice and text (what this kit is proven on), or another language? 4. What must not be shown (names, screens, products, customers), and will the video leave the company? 5. When is it needed, and how long may it be? | 1920×1080; 2D graphics with the colours and font of their own deck; 3D only for a real place; offline voice with subtitles in the picture; 60 to 120 seconds for a first video; placeholders such as `TESTER-026` for real IDs |
| **Game** | 1. Is Firecracker Yield enough: as it is, with their own theme (event name, team names, department list), or are new rules needed? 2. On which date is the event, and how many play at the same moment? 3. Who runs it on the day? | Phones join by QR with no app and no login; name + department; 4 teams; a round of 150 seconds; played over the internet through the relay (company Wi-Fi, guest Wi-Fi and 4G all work), to be tried with 5 real phones in the room before the day |
| **Other** | 1. Who uses it, and what do they do today without it? 2. What should they be able to do when it exists? 3. Where does the data come from? 4. What must stay private? | The simplest form that can be opened by a link or a double-click |

How to ask:

- **Normally one question per message**, with your recommended answer, so that one word is enough to reply.
- **If the person said "don't ask much", "just make it", that they are leaving, or that they will look only once:** state every default, then put all the unanswered must-ask questions in one numbered list with your recommended answer beside each, so that a reply like "1 the file is X, 2 ok, 3 ok" is enough. For a video, ask in the same list whether you may go on to the full render without a second yes. Putting a game online always waits for the person: they have to log in themselves, and they see the screenshots first.
- **If a must-ask is half answered** ("New Year" but no date, "for management" but not what they should decide): state your assumption among the defaults, and ask for the missing half only when the next step depends on it. In a numbered list, include the missing half.
- **A missing fact stays missing.** Names, numbers, dates and project content are asked for, never invented. A video with no source for its facts gets no script and no render: a draft with sample numbers is thrown away.
- **Language.** The film source in this kit is English from end to end: the voice (Kokoro `af_heart`), the read-back of the voice (Whisper `base.en`), the font (Barlow has no Thai letters), the wording check (`tools/audit.mjs` stops on any Thai letter) and the subtitle and reading-time limits. The Thai first cut of the MH film is not in the kit. A film in another language is untested here and takes longer: say this once, among the defaults. If the person has not chosen, recommend English. If they asked for Thai, make it Thai: a Thai font, the checks changed, and for the narration ask whether they will record it themselves or want text on screen with music only. No Thai voice is in the kit, and nothing is sent to an online voice service without their yes.

**While waiting** for answers, do only work that is safe and invents nothing: read their files, run `sh setup.sh --check`, and install the film tools, which needs only that you tell the person in the same message (`sh setup.sh --video`: about 2 GB, 10 to 20 minutes, needs about 4 GB of free disk). Prove the tools with the quick checks and a few stills of the worked example, not with a full render. If an install needs admin rights or a restart while the person is away, stop there and say so.

## 4. Play it back
Before building, send a brief of at most ten lines and wait for a yes:

- what it is, for whom, and what it is for
- size: length of the video, number of players, pages of the tool
- where the facts come from, and what is never shown
- the defaults you chose, each marked "my call"
- what "finished" looks like: the files or the link they will get, and how it will be checked

For a video, the script may go in the same message as the brief, so that one yes covers both. A yes given in advance (step 3) counts.

## 5. Build from the worked example

| Kind | Copy from | Work in | Skill |
|---|---|---|---|
| Video | `skills/deck-film/example/` (the complete source of a finished 5-minute film) | `~/lemo-opuscar/films/<name>/` | `deck-film` |
| Game | `examples/firecracker-yield/` (a finished game, tested with 60 to 150 simulated phones) | `~/my-party-game/` or another folder outside the kit | `party-game` |

- **Never work inside the kit folder.** It is a public repository and stays as the reference; the person's names, departments and facts do not go into it.
- For a new film the colours and the font come from that film's deck. The blue, the navy and Barlow in the example belong to the MH deck.
- Start from an empty folder only when the example covers less than half of what is asked, and say so in the brief.
- Run the checks that need no slow step (numbers, wording, rules tests) before the slow step (a full render, a deploy). A full render needs the person's yes: given after the brief, after the change list, or in advance. Putting a game online is always its own yes, after they have seen the result.

## 6. Show, then fix
1. **Show it**: real frames from the finished video or real screenshots of the running game, with a table of the checks and their results. The person decides by looking.
2. **Fix only what they point at.** List the changes, wait for the yes, change those points, show again. The rest stays as it was.
3. **Close**: re-read the person's first message, compare it with the result, and report in a few lines: what was made, where it is, what was checked, and what was not (sound nobody listened to, real phones nobody tried, an account you could not test).

## Common mistakes

| Mistake | Instead |
|---|---|
| Building in the first turn because they said "just make it" | The four-part first reply, with the unanswered must-asks in one list |
| A new engine or a new server written in an empty folder | Copy the worked example of step 5 |
| A draft film with sample numbers "to be replaced later" | Ask for the deck or the data; no source, no script |
| A game served from the laptop to phones on the same Wi-Fi | Company Wi-Fi often blocks phone-to-laptop traffic; use the relay of the worked example |
| Five questions, one message, to someone who is present and did not ask for it | One per message, with your recommended answer |
| Editing the example inside the kit folder | Copy it out first; the kit is public |
| Inventing team names, an event name or a department list | Ask for them in one list |
| "It is done" with a description | Frames or screenshots, and the check table |
| A full render or a deploy before a yes | List first, then the slow step |
| Real names, lot or tester IDs, raw screenshots in a public place | Placeholders, masked pictures; ask before anything leaves the company |
