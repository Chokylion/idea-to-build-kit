# Idea-to-build kit

A ready-made kit for making things with an AI coding agent (GitHub Copilot or Claude Code): **throw a short idea, the agent asks what is missing, then builds it from a worked example.** It carries two finished pieces of work and everything needed to continue them.

ชุดสำเร็จรูปสำหรับสร้างงานด้วย AI: **โยนไอเดียสั้นๆ → AI ถามต่อ → สร้างจากตัวอย่างที่เสร็จแล้ว** มีงานจริงสองชิ้นพร้อมคู่มือดูแลต่อ คู่มือภาษาไทย: **[START-HERE-TH.md](START-HERE-TH.md)**

| | What | See it |
|---|---|---|
| 🎬 | **One Day of MH in Wafer Sort**: a 5-minute 2D explainer film of a process-improvement project, built from its slide deck | https://chokylion.github.io/mh-wafersort-video/ |
| 🧨 | **Firecracker Yield**: a paper.io-style territory game for a 60+ person Kaizen event, played from phones on a big screen | https://kaizen-cny-games.vercel.app |

<p align="center">
  <img src="docs/img/film-result.jpg" width="49%" alt="A frame of the film: the results scene, 2D graphics in the look of the project's slide deck, subtitle in the picture"/>
  <img src="examples/firecracker-yield/shots/online_host_play.png" width="49%" alt="A round of Firecracker Yield on the big screen"/>
</p>

## Install: give this link to your AI agent

Open GitHub Copilot (agent mode) or Claude Code and paste one line:

> Install this kit and tell me what I can do with it: https://github.com/Chokylion/idea-to-build-kit

ภาษาไทย: เปิด GitHub Copilot (โหมด agent) หรือ Claude Code แล้ววางบรรทัดนี้

> ติดตั้งชุดนี้ให้หน่อย แล้วบอกว่าใช้ทำอะไรได้บ้าง: https://github.com/Chokylion/idea-to-build-kit

That is all. The agent follows the steps below (about one minute).

## Three things you can say afterwards

| You want | Say something like | Guide |
|---|---|---|
| **A new video or game from your own idea** | "อยากได้วิดีโออธิบายโปรเจกต์ลดเวลา setup ให้ผู้บริหารดู" | [docs/HOW-WE-THINK-TH.md](docs/HOW-WE-THINK-TH.md) |
| **To run or change the game** | "พรุ่งนี้ต้องเปิดเกมในงาน ต้องทำอะไรบ้าง" | [docs/RUNBOOK-GAME-EVENT-TH.md](docs/RUNBOOK-GAME-EVENT-TH.md) |
| **To change or continue the MH film** | "หนัง MH ช่วง 3:17 อยากเปลี่ยนคำบรรยาย" | [docs/RUNBOOK-MH-FILM-TH.md](docs/RUNBOOK-MH-FILM-TH.md) |

## For the AI agent: install steps

You were given this repository's link. Do these steps yourself and ask the human only where a step says so. Talk to them in their language.

1. **Shell.** Use a POSIX shell for every command here: Git Bash on Windows (it comes with Git), any terminal on macOS or Linux. Not PowerShell or cmd.
2. **Tools.** Check `git --version` and `node -v` (22 or newer). Install only what is missing:
   - Windows: `winget install -e --id Git.Git`, `winget install -e --id OpenJS.NodeJS.LTS`
   - macOS: `brew install git node` · Linux: the package manager

   A newly installed tool is not on `PATH` until the terminal and the agent's app are restarted. If you installed anything, ask the human to restart, then continue with step 3.
3. **Clone and install.** Two commands, about one minute:
   ```sh
   git clone https://github.com/Chokylion/idea-to-build-kit.git ~/idea-to-build-kit
   sh ~/idea-to-build-kit/setup.sh
   ```
   What it does: copies the three skills to `~/.copilot/skills` and `~/.claude/skills` (whichever agent folder exists), installs the game's one package and runs its two quick tests. A folder that already exists is never changed, so it is safe to run again.
4. **Check.** `sh ~/idea-to-build-kit/setup.sh --check`. Lines with `✓` are ready, a `!` line says what to run, and lines with `-` are optional.
5. **Read** [`skills/idea-to-build/SKILL.md`](skills/idea-to-build/SKILL.md). The agent's app lists a newly copied skill only after a restart; until then read the files in `~/idea-to-build-kit/skills/` directly.
6. **Report to the human**, in their language and in a few lines: what was installed and where, the two finished works with their links, and the three things they can say (the table above). Then ask what they want to do.
7. **Only when they want to make or change a film**: `sh ~/idea-to-build-kit/setup.sh --video`. It needs `ffmpeg` and `uv` too (`winget install -e --id Gyan.FFmpeg`, `winget install -e --id astral-sh.uv`), downloads about 2 GB and takes 10 to 20 minutes: tell the human first, then run it in the background.

While installing: never delete or overwrite a folder that already exists, and never stop a process you did not start.

By hand, without an agent, it is the same: the tools of step 2, then the two commands of step 3.

### If `git clone` is blocked (company network, managed GitHub account, "stuck on fork")

Skip git: download the folder as a ZIP and copy it. Nothing here needs a GitHub account, a fork or a clone. Skills and the game need only Node 22+.

```sh
node -e "fetch('https://codeload.github.com/Chokylion/idea-to-build-kit/zip/refs/heads/main').then(async r=>{if(!r.ok)throw new Error(r.status);require('fs').writeFileSync('kit.zip',Buffer.from(await r.arrayBuffer()))})"
unzip -q kit.zip && mv idea-to-build-kit-main ~/idea-to-build-kit && rm kit.zip
sh ~/idea-to-build-kit/setup.sh
```

If even that download is blocked, open https://github.com/Chokylion/idea-to-build-kit in a browser, press **Code → Download ZIP**, unzip it to `~/idea-to-build-kit` (the folder that holds `setup.sh`), and run the last line. Then continue from step 4.

Making films (`--video`) still fetches three tools from GitHub with git. If that is blocked too, the skills, the game and the guides work; only the film tools need GitHub access.

ภาษาไทย: ถ้า clone ไม่ได้ (ติด fork, เครือข่ายบริษัท) ไม่ต้อง clone กด **Code → Download ZIP** แตกไฟล์ไปที่ `~/idea-to-build-kit` แล้วรัน `sh ~/idea-to-build-kit/setup.sh` ได้เลย ไม่ต้องมีบัญชี GitHub ส่วนทำวิดีโอยังต้องดึงเครื่องมือสามตัวจาก GitHub

## What is inside

| Path | What it is |
|---|---|
| [`skills/idea-to-build/`](skills/idea-to-build/) | **The front door.** From a one-line idea to a built thing: which questions to ask, the short brief, building from a worked example, showing the result. |
| [`skills/deck-film/`](skills/deck-film/) | How to build, change and check a narrated 2D project film from a slide deck. Its [`example/`](skills/deck-film/example/) is the complete source of the MH film (cut 6), font included. |
| [`skills/party-game/`](skills/party-game/) | How to change, test, host and re-use a big-screen game played from phones. |
| [`extras/skill-router/`](extras/skill-router/) | The owner's way of chaining skills and reviewing the result at the end. For reading only: it is not installed, because it names skills from the owner's own library. |
| [`examples/firecracker-yield/`](examples/firecracker-yield/) | The complete source of the game: pages, relay, tests. Its [README](examples/firecracker-yield/README.md) explains the rules and the network. |
| [`docs/`](docs/) | In Thai: how we think, the true story of each work, and a runbook for each. |
| [`setup.sh`](setup.sh) | One command. `--check`, `--game`, `--skills`, `--video`, `--all`. |
| [`THIRD-PARTY.md`](THIRD-PARTY.md) | Other people's tools: licence, version, how they are fetched. |

## How the two parts relate to the older repositories

- The film skill and the film source are a copy of [`Chokylion/video-skills-kit`](https://github.com/Chokylion/video-skills-kit), which also holds a 3D-explainer skill, a 2.5D cartoon skill and a pixel-diorama example that are not repeated here.
- The game here is the version that runs on the live site. It is **newer** than [`Chokylion/kaizen-cny-games`](https://github.com/Chokylion/kaizen-cny-games): it adds the game worker, the mystery boxes and the tests that need no browser.

## What is not here, on purpose

- The project's slide deck, raw screenshots, the floor plan and data files: company-internal. Ask the owner.
- The voice files and the finished videos: the build makes them again; the finished film is on its page.
- Real tester, lot, product or staff names. This repository is public: keep it that way when you add to it.

## Honest limits

- The game has been measured with 60, 100 and 150 **simulated** phones, not yet with 60 real phones in one room.
- Putting a changed game online with an account other than the owner's has not been tried; the steps are in the game runbook.
- Nobody has listened to the film's sound from start to end; loudness and words are measured only.
- The film source here is the English cut, and the film tools are proven in English only (voice, font, checks). A film in Thai is untested with this kit.

## Licence
No open-source licence has been chosen yet for the owner's own skills, film source and game. They are handed over to be used: make your own films and games with them, and host the game for your own events. Ask the owner before republishing the source itself or the MH film's content. Third-party parts keep their own licences: see [THIRD-PARTY.md](THIRD-PARTY.md).
