# Changelog

All notable changes to uEmbed.js. Every release is kept in [`docs/releases/`](docs/releases/).

Entries before 2.0 were reconstructed from the release files, as no changelog was kept at the time.

## [2.0] - 2026-12-06

A rewrite. Existing pages keep working, but see "Changed" for two new defaults.

### Added

- Spotify: tracks, albums, playlists, artists, episodes and shows, including regional `/intl-xx/` links.
- Links alone on their own line convert without brackets. Turn this off with `bare=0`.
- Links that the editor turned into a link (`{<a href="…">…</a>}`) convert too, in brackets or alone on their line.
- `mode=` to choose how the page is changed: `dom` (default), `block` or `html`.
- `watch=1` converts links added to the page later (AJAX, infinite scroll, comments), with `mode=dom`.
- `dm=` for your Dailymotion Player ID. Without one, Dailymotion links show a thumbnail card that opens the video on Dailymotion.
- YouTube `/live/`, `/embed/` and youtube-nocookie.com links, and start times from `t=` or `start=`.
- SoundCloud playlists (`/sets/`) get the taller 450px player with a track list. Tracks keep the 166px player.
- A "View this post on Instagram" link inside Instagram embeds, shown if Instagram's script is blocked.
- The script's CSP `nonce` is passed on to every script uEmbed.js adds.
- `data-uembed="provider"` on each embed's wrapper, for styling per provider.
- `uEmbed.version`, `uEmbed.config` and `uEmbed.providers`.

### Changed

- **License:** uEmbed.js is now released under the MIT License (previously commercial).
- **New default:** `mode=dom` replaces only the link itself. Other scripts' event handlers and widgets in the content keep working. Use `mode=html` for the 1.x behaviour.
- **New default:** supported links alone on their line convert without brackets (`bare=0` to turn off).
- Rewritten in modern JavaScript. The only global is `window.uEmbed`. `uEmbed.init(target)` still works and returns the number of embeds created.
- One pass and one write to the page instead of rewriting it once per embed. About 10 times faster on a long article, and embeds already on the page no longer reload each time a new one is added.
- Third-party scripts (X, Instagram, Facebook, imgur, Tenor) are loaded once, after the page has been updated.
- X posts render from X's own widgets script, without an extra request first.
- Links are matched by domain, not by text anywhere in the URL.
- Works from `<head>` too: it waits for the page to load if needed.
- Console logging only with `dev=1`.
- Facebook SDK updated to v26.0.
- Container IDs are now `uEmbedContainerID_1`, `uEmbedContainerID_2`, and so on.

### Fixed

- X's script loaded once per post instead of once per page.
- Instagram posts sometimes stayed blank on pages that also had Facebook embeds. Instagram's script does nothing if Facebook's SDK has already loaded, so Facebook's SDK now loads after it.
- Dailymotion embeds show "Forbidden" since Dailymotion began requiring a Player ID (September 2026). They now use `dm=` or fall back to a thumbnail card.
- twitter.com links used a retired X endpoint.
- Embeds could spill out of narrow columns: audio players and images had a 320px minimum width, and some providers' fixed-width iframes weren't limited to their container.
- Audio players were stretched to a video's 14:9 shape. They now keep their own height.
- Titles from providers weren't escaped. `eval` is no longer used.
- oEmbed requests gave up after 500 ms and briefly showed an error even when the embed loaded. They now wait up to 10 seconds.
- The stylesheet path works from any folder and file name.
- `dev` takes `0` or `1` like the other switches. `dev=0` used to turn it on.
- Content inside `<pre>`, `<code>`, `<script>`, `<style>` and `<textarea>` is never converted.
- Empty paragraphs left around embeds are removed.

## [1.11] - 2025-09-17

### Added

- Glomex video support.

## [1.10] - 2025-06-10

### Added

- YouTube Shorts, embedded vertically.

### Changed

- TikTok uses TikTok's own player, with no extra script.
- Iframes load lazily, as they scroll into view.

## [1.9] - 2024-06-22

### Changed

- Embeds keep their full width even when a site's theme tries to shrink iframes.

## [1.8] - 2023-05-15

### Added

- x.com links, alongside twitter.com.
- An "Error loading embed" message when an embed fails.

## [1.7] - 2023-05-09

### Added

- `uEmbed.init(element)` for content added after the page loads.
- The `uembedLoaded` event.

### Changed

- `dev=1` replaces the separate development build.

## [1.6] - 2023-04-26

### Changed

- Facebook's root element is added without rewriting the page.

## [1.5] - 2023-04-25

### Fixed

- Provider scripts and lookups only run for links that matched a provider.

## [1.4] - 2023-04-20

### Added

- Tenor GIFs and Facebook Reels.

### Changed

- The stylesheet loads from the script's own folder, so uEmbed.js can be self-hosted.
- Provider scripts are queued and added after the page is processed.

### Removed

- 500px support.

## [1.3] - 2023-04-08

### Added

- TikTok support.
- `context=` to scan only part of the page.

### Changed

- New link matching, which needs a browser from 2019 or later.

### Removed

- MEGA TV support.

## [1.2.1] - 2020-03-20

### Changed

- Instagram embed sizing.

## [1.2.0] - 2020-03-04

### Added

- Giphy support.

### Removed

- The built-in XHR request code, for a smaller script.

## [1.1.0] - 2020-03-03

First tagged release.

- YouTube, Vimeo, Dailymotion, Facebook, Instagram, Twitter, SoundCloud, Flickr, imgur, 500px and MEGA TV.
- Options for brackets (`b`), responsive mode (`r`), size (`w`, `h`) and container class (`c`).

[2.0]: docs/releases/2.0/
[1.11]: docs/releases/1.11/
[1.10]: docs/releases/1.10/
[1.9]: docs/releases/1.9/
[1.8]: docs/releases/1.8/
[1.7]: docs/releases/1.7/
[1.6]: docs/releases/1.6/
[1.5]: docs/releases/1.5/
[1.4]: docs/releases/1.4/
[1.3]: docs/releases/1.3/
[1.2.1]: docs/releases/1.2.1/
[1.2.0]: docs/releases/1.2.0/
[1.1.0]: docs/releases/1.1.0/
