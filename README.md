<p align="center"><img src="docs/assets/img/uembed-logo.svg" alt="uEmbed.js" height="72"></p>

<p align="center"><strong>Paste a link. Get the embed.</strong><br>
uEmbed.js turns plain media links in your content into responsive embeds.</p>

<p align="center"><a href="https://uembed.nuevvo.com/">Website</a> · <a href="https://uembed.nuevvo.com/demo/">Demo site</a> · <a href="CHANGELOG.md">Changelog</a> · <a href="LICENSE">MIT License</a></p>

---

## Why

An editor spots a video, a post or a track they want in an article. Normally that means finding the share menu, copying an embed code, switching the editor to HTML view, pasting it in, and hoping it survives the save. Even then, the result is a fixed-size embed that breaks on phones.

With uEmbed.js the editor copies the link and puts it in curly braces, or simply on a line of its own:

```html
<p>{https://www.youtube.com/watch?v=v2AC41dglnM}</p>
```

When the page loads, uEmbed.js swaps the link for the right embed and makes it responsive.

Your database also stores only links, not embed code. When a provider changes how its embeds work, you update one script and every old article is fixed.

- **One script tag.** It loads its own stylesheet and works on the rendered HTML of any CMS. No build step, no dependencies. About 11 KB gzipped, plus 1.4 KB of CSS.
- **Responsive by default.** Video keeps its shape, vertical video stays vertical, audio players keep their height.
- **Leaves your page alone.** By default only the link itself is replaced, so other scripts' handlers and widgets keep working. Code samples are skipped.
- **Fast.** One pass over the content and every third-party script loaded once. On 20 YouTube links in a long article: about 25 ms, against 261 ms in 1.11.

## Supported providers

| Provider | Links that work | Notes |
|---|---|---|
| YouTube | `youtube.com/watch?v=…`, `youtu.be/…`, `/shorts/…`, `/live/…`, `/embed/…`, youtube-nocookie.com | Shorts embed vertically. `t=`/`start=` (`157`, `2m37s`) sets the start time. |
| Vimeo | `vimeo.com/…` | Via Vimeo's oEmbed, with the title as a caption. |
| Dailymotion | `dailymotion.com/video/…`, `dai.ly/…` | Needs your Player ID (`dm`) for the inline player; otherwise a thumbnail that links to the video. |
| Glomex | `exchange.glomex.com/video/v-…?integrationId=…` | Paste the oEmbed URL from your Glomex account. |
| Facebook | Posts: `facebook.com/…/posts/…`. Video: `/videos/…`, `/reel/…`, `/watch?v=…` | Posts use Facebook's SDK, video uses Facebook's player. |
| Instagram | `instagram.com/p/…`, `instagram.com/reel/…` | Uses Instagram's embed script, with a "View this post on Instagram" link if it's blocked. |
| X | `x.com/…/status/…`, `twitter.com/…/status/…` | Uses X's widgets script. |
| TikTok | `tiktok.com/@…/video/…` | TikTok's own player. |
| Spotify | `open.spotify.com/` track, album, playlist, artist, episode or show, including `/intl-xx/` links | 152px player for tracks and episodes, 352px for the rest. |
| SoundCloud | `soundcloud.com/…`, playlists at `/sets/…` | 166px player for a track, 450px with a track list for a playlist. |
| Flickr | `flickr.com/photos/…`, `flic.kr/…` | The photo, linked to Flickr, with its title. |
| Giphy | `giphy.com/gifs/…` | |
| Tenor | `tenor.com/view/…` | Uses Tenor's embed script. |
| imgur | `imgur.com/gallery/…`, `imgur.com/a/…` | Posts and albums. Single images aren't supported yet. |

Links are matched by domain, so `www.` and `m.` variants work too. Third-party scripts are loaded once per page, however many embeds use them.

## Install

Add the script before `</body>`. The hosted copy is pinned to the version in its path:

```html
<script src="https://uembed.nuevvo.com/releases/2.0/uembed.js"></script>
```

To host it yourself, put `uembed.js` and `uembed.css` in the same folder. The script finds its stylesheet next to it. Every release is kept in [`docs/releases/`](docs/releases/).

By default uEmbed.js scans the whole `<body>`. To limit it to your article text, pass the CSS class of the element that wraps it:

```html
<script src="…/uembed.js?context=article-body"></script>
```

## Writing links

Any of these becomes an embed, as long as the link is from a supported provider:

```html
<!-- In curly braces, anywhere in the text -->
<p>{https://vimeo.com/76979871}</p>

<!-- Alone on its own line (paragraph, list item, line between <br>s) -->
<p>https://open.spotify.com/track/57bgtoPSgt236HzfBOd8kj</p>

<!-- After the editor turned it into a link, in braces or alone on its line -->
<p>{<a href="https://youtu.be/v2AC41dglnM">https://youtu.be/v2AC41dglnM</a>}</p>

<!-- Other brackets, with b=square or b=parentheses -->
<p>[https://soundcloud.com/diiv/doused]</p>
```

These are left alone:

```html
<!-- A link inside a sentence, without brackets -->
<p>Watch https://youtu.be/v2AC41dglnM later.</p>

<!-- A link with its own text: that's a deliberate link -->
<p><a href="https://youtu.be/v2AC41dglnM">Watch the video</a></p>

<!-- Anything inside <pre>, <code>, <script>, <style> or <textarea> -->
<pre>{https://youtu.be/v2AC41dglnM}</pre>
```

Links from unsupported sites are never changed.

## Options

Add options as parameters on the script's URL, e.g. `uembed.js?context=article-body&b=square`. Booleans take `0` (off) or `1` (on).

| Parameter | Type | Values | Default | Description |
|---|---|---|---|---|
| `context` | string | CSS class name | whole `<body>` | Element(s) to scan: every element with this class. |
| `bare` | boolean | `0` \| `1` | `1` | Also convert a supported link that sits alone on its line, without brackets. |
| `mode` | string | `dom` \| `block` \| `html` | `dom` | How the page is changed. `dom` replaces only the link itself and leaves everything else untouched. `block` rewrites only the paragraphs that contain a link. `html` rewrites the whole context at once (the 1.x behaviour), which removes other scripts' event handlers and widgets in it. |
| `watch` | boolean | `0` \| `1` | `0` | With `mode=dom`, also convert links added later (AJAX, infinite scroll, comments). |
| `b` | string | `curly` \| `square` \| `parentheses` | `curly` | Brackets that mark a link for embedding. |
| `dm` | string | Dailymotion Player ID | none | Your Player ID from Dailymotion Studio, required by Dailymotion since September 2026. Without it, Dailymotion links show a thumbnail that opens the video. |
| `r` | boolean | `0` \| `1` | `1` | Responsive mode, with the auto-loaded stylesheet. With `0`, embeds use the fixed `w` and `h`. |
| `w` | integer | pixels | `320` | Embed width when `r=0`. |
| `h` | integer | pixels | `w` × 9/14 (`206`) | Embed height when `r=0`. |
| `c` | string | CSS class name | `uEmbedContainer` | Class of the element that wraps each embed. |
| `dev` | boolean | `0` \| `1` | `0` | Skip the browser cache for the stylesheet and log each conversion to the console. |

If your site uses a Content Security Policy, give the uEmbed.js script tag a `nonce`. It's passed on to every script uEmbed.js adds.

## JavaScript

uEmbed.js runs by itself when it loads. If it's in `<head>`, it waits until the page has loaded. For content you add later, turn on `watch=1` or call it yourself:

```js
// Convert links in content you've just added: a selector, an element or a NodeList.
// Returns the number of embeds created.
uEmbed.init('#comments');

// Run your code after uEmbed.js has done its first pass
document.addEventListener('uembedLoaded', () => { /* … */ });

uEmbed.version;    // "2.0"
uEmbed.config;     // the options it's running with
uEmbed.providers;  // the provider list
```

## Styling

Each embed is wrapped in a `<div>` you can style. `uembed.css` is added at the end of `<head>`, so to override it, use a slightly more specific selector (e.g. `main .uEmbedContainer`).

| Hook | Where |
|---|---|
| `.uEmbedContainer` | Every embed's wrapper (change the class with `c`) |
| `.embedIsVideo`, `.embedIsAudio`, `.embedIsImage`, `.embedIsGeneric` | On the wrapper, by kind of media |
| `[data-uembed="youtube"]` | On the wrapper, the provider's name: `youtube`, `vimeo`, `dailymotion`, `glomex`, `facebook`, `instagram`, `x`, `tiktok`, `spotify`, `soundcloud`, `flickr`, `giphy`, `tenor`, `imgur` |
| `.mediaIsYouTubeShorts`, `.mediaIsTikTok`, `.mediaIsSpotify`, `.mediaIsGlomex` | On the iframe, for players with their own shape |
| `.uEmbedThumb` | The thumbnail card that links out (Dailymotion without `dm`) |
| `.uEmbedPlaceholder`, `.uEmbedNotLoaded` | While an embed is loading, and if it fails |

## Browser support

Current versions of Chrome, Edge, Firefox and Safari. Internet Explorer isn't supported.

## Repository layout

| Path | What's there |
|---|---|
| `uembed.js`, `uembed.css` | The latest release |
| `docs/releases/` | Every release, by version |
| `docs/index.html` | The website, [uembed.nuevvo.com](https://uembed.nuevvo.com/), served by GitHub Pages |
| `docs/demo/` | The demo site, [Mostly Feedback](https://uembed.nuevvo.com/demo/) |
| `docs/demo/test.html` | A plain test page for every way of writing links |

## License

uEmbed.js is released under the [MIT License](LICENSE).

## Credits

Made by [Nuevvo](https://nuevvo.com). Follow Nuevvo on [X](https://x.com/nuevvo) and [Facebook](https://www.facebook.com/nuevvo).

Copyright © 2018–2026 Nuevvo Webware P.C.
