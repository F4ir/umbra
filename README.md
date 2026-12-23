<p align="center">
  <img src="ext/icons/128.png" width="96" alt="Umbra">
</p>

<h1 align="center">Umbra</h1>

<p align="center">An ad blocker for Edge, Chrome, Brave and Firefox.<br>Also blocks trackers, cookie notices, pop-ups and IP grabbers, and keeps working on YouTube.</p>

<p align="center">
  <a href="../../releases/latest"><b>Download</b></a> ·
  <a href="#install">Install</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#build-it-yourself">Build it yourself</a>
</p>

---

Most ad blockers keep their best parts for a paid version, or let some ads through because a company paid for it. Umbra does neither. Everything is on from the start, there is no account, and what you visit stays in your browser.

<p align="center"><img src="docs/screenshots/menu.png" width="372" alt="The Umbra menu on a news site"></p>

## What it does

**Blocking**
- Ads, trackers and dangerous sites, with the same filter lists uBlock Origin uses.
- Cookie notices: Umbra clicks "reject" for you.
- Pop-ups and windows a site opens by itself. Links you click, signing in and paying keep working.
- Redirects to ad sites, also through a detour.
- Sites hardly notice there is a blocker, so you rarely get asked to turn it off.

**IP grabbers**
- Someone sends you a link, you click it, and they have your IP address. Umbra stops links like Grabify and IPLogger before your browser connects to them.
- Also works through short links, and for hidden pictures on other pages.
- Not sure? Then Umbra says so. Links to visitor-logging services, tunnels to somebody's own computer, bare IP addresses and links that look like a grabber get a warning first.
- It only sees your IP address after you choose Allow. With Do not allow you still get where the link goes: unshorten.me or microlink.io opens the link for you, so the grabber sees them and not you. Those services do get to see the link.
- You can let Umbra remember your choice for a link and change it under Sites in the settings.

**Location and IP address**
- A site that asks for your location, or looks up your IP address, gets nothing until you allow it. The question appears at the bottom left of the page. Closing it means no.
- Sites about places, such as Google Maps, food delivery, public transport and the weather, just work. There the browser itself asks for permission.
- Pages that try to send something to somebody's Discord or Telegram chat are stopped too. That is how many home-made IP grabbers work.

**YouTube**
- No ads before, during or next to videos.
- Skips sponsor segments, using [SponsorBlock](https://sponsor.ajay.app).
- Hide Shorts, comments or suggestions, pick a fixed video quality, and allow ads for creators you like.

**Tools for every site**
- Video speed from 0.25 to 3, volume up to 400%, and video in a floating window.
- Dark page, copying on sites that block it, and copying links without tracking codes.
- Hide any part of a page by clicking it.

**When a site does not work**
- Gentle mode keeps blocking ads but leaves the page itself alone. One click in the menu.

## Screenshots

| | |
|---|---|
| ![Overview](docs/screenshots/home.png) | ![An IP grabber is stopped](docs/screenshots/grabber.png) |
| ![Blocking](docs/screenshots/block.png) | ![YouTube](docs/screenshots/yt.png) |

The numbers in the overview are examples.

## Install

Umbra is not in a store, so you add it by hand once.

**Edge, Chrome or Brave**

1. Download `Umbra.zip` from the [latest release](../../releases/latest) and unpack it. Put the `Umbra` folder somewhere it can stay, your browser reads it from there.
2. Open `edge://extensions`, `chrome://extensions` or `brave://extensions`.
3. Turn on **Developer mode** and leave it on.
4. Click **Load unpacked** and pick the `Umbra` folder.
5. Turn off other ad blockers. Two at once makes sites slower and causes trouble on YouTube.

**Firefox**

1. Download `Umbra-Firefox.zip` from the same page and unpack it.
2. Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and pick `manifest.json`.

Firefox removes it again when you close the browser. A permanent install needs a signature from Mozilla.

**Updating**

New filter rules arrive by themselves. For a new version of Umbra, unpack the new zip over the old folder. Umbra restarts within half an hour and keeps your settings.

## How it keeps working

- The rules for YouTube are renewed every 3 hours, and right away when something goes wrong. All other lists once a day.
- If a video does not start, Umbra tries another way by itself.
- If an ad still gets through, a safety net jumps to the end of it until there are new rules.

## What it cannot do

- Every website you open sees your IP address, that is how the internet works. An IP grabber on an unknown, normal-looking domain cannot be recognised before you open it. If you do not trust a link, do not open it. A VPN hides your address everywhere.
- Umbra turns off connecting to sites in advance, because that alone already shows your IP address. Pages may open a fraction later. It goes back to normal when you turn IP grabbers off in the settings.

## Privacy

Umbra collects nothing and has no server. It only goes online to fetch filter lists, and asks SponsorBlock for sponsor segments with a small piece of a code, so SponsorBlock cannot tell which video you watch. The statistics stay in your browser.

## Build it yourself

You need [Node.js](https://nodejs.org) 22 or newer.

```
cd build
npm ci
node build.mjs --fresh --zip
```

The extensions end up in `out/umbra-chrome` and `out/umbra-firefox`. `--fresh` fetches the newest filter lists, `--zip` also makes a zip for each browser.

| Folder | What |
|---|---|
| `ext` | The extension itself |
| `build` | Turns `ext` and the filter lists into an extension for each browser |
| `build/vendor` | The parts of uBlock Origin and autoconsent that Umbra uses |
| `test` | Tests in a real browser |

The tests open a real Edge, Chrome or Firefox. On Windows, start with `node test/pc.mjs edge`. A few others:

| Test | Question |
|---|---|
| `test/grab.mjs` | Does anything reach an IP grabber? |
| `test/unmask.mjs` | Does an IP grabber see anything before you choose Allow? |
| `test/services.mjs` | Do the link services keep your IP address to themselves? |
| `test/where.mjs` | Does Umbra ask before a site learns where you are? |
| `test/asks.mjs` | How often does it ask on real sites? |
| `test/strict.mjs` | Do the right windows close, and do the others open? |
| `test/redirect.mjs` | Are redirects to ads stopped? |
| `test/bait.mjs` | Can a site tell there is an ad blocker? |
| `test/sound.mjs` | Are the volume and speed really what the menu says? |
| `test/walls.mjs` | Do real sites ask to turn the blocker off? |

`local.mjs`, `tools.mjs`, `firefox.mjs` and the YouTube tests run on Linux with Playwright, in a folder next to `umbra-chrome` and `umbra-firefox`.

## Thanks to

- [uBlock Origin](https://github.com/gorhill/uBlock) for the engine and many of the lists (GPL 3.0)
- [EasyList](https://easylist.to), [AdGuard](https://github.com/AdguardTeam/AdguardFilters) and [malware-filter](https://gitlab.com/malware-filter) for their filter lists
- [autoconsent](https://github.com/duckduckgo/autoconsent) by DuckDuckGo for refusing cookie notices (MPL 2.0)
- [SponsorBlock](https://sponsor.ajay.app) for the sponsor segments
- [DeGrabify](https://github.com/JonasLong/DeGrabify) for the list of Grabify addresses (CC0)

## License

[GPL 3.0](LICENSE)

---

<p align="center">Made by <a href="https://github.com/F4ir">F4ir</a></p>
