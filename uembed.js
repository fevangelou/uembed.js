/**
 * @version     2.0 (2026.12.06)
 * @package     uEmbed.js
 * @author      Fotis Evangelou
 * @url         https://nuevvo.com
 * @link        https://uembed.nuevvo.com
 * @copyright   Copyright (c) 2018 - 2026 Nuevvo Webware P.C.
 * @license     MIT (see LICENSE)
 *
 * Parameters: append to the script's src, e.g. uembed.js?context=article-body&b=square
 * Listed in order of importance. Booleans take 0 (off) or 1 (on).
 *
 *   Name     Type     Values                  Default            Description
 *   -------  -------  ----------------------  -----------------  ------------------------------------------
 *   context  string   CSS class name          (whole <body>)     Element(s) to scan: every element with
 *                                                                this class.
 *   bare     boolean  0 | 1                   1                  Also convert a supported URL that sits
 *                                                                alone on its line (or a link whose text
 *                                                                is that URL), without brackets.
 *   mode     string   dom | block | html      dom                How the page is changed:
 *                                                                dom: only the matched text/link nodes are
 *                                                                replaced, nothing is re-parsed, so other
 *                                                                scripts' listeners and widgets survive.
 *                                                                block: innerHTML rewrite of only the blocks
 *                                                                that contain a match.
 *                                                                html: innerHTML rewrite of each whole
 *                                                                context (the 1.x behaviour).
 *   watch    boolean  0 | 1                   0                  With mode=dom, also convert content added
 *                                                                later (AJAX, infinite scroll), using a
 *                                                                MutationObserver.
 *   b        string   curly | square |        curly              Brackets that mark a URL for embedding.
 *                     parentheses
 *   dm       string   Dailymotion Player ID   (none)             Required by Dailymotion since September
 *                                                                2026. Without it, Dailymotion links become
 *                                                                a thumbnail card linking to the video.
 *   r        boolean  0 | 1                   1                  Responsive mode, with the auto-loaded CSS.
 *   w        integer  pixels                  320                Embed width when r=0.
 *   h        integer  pixels                  w × 9/14 (206)     Embed height when r=0.
 *   c        string   CSS class name          uEmbedContainer    Class of the element wrapping each embed.
 *   dev      boolean  0 | 1                   0                  Cache-bust the CSS and log each conversion
 *                                                                to the console.
 *
 * Public API:
 *   uEmbed.init(target?)   scan a selector, element or NodeList (default: the configured context);
 *                          returns the number of embeds created
 *   uEmbed.version, uEmbed.config, uEmbed.providers
 *   'uembedLoaded' event on document, after the first pass
 */

(() => {
    'use strict';

    const VERSION = '2.0';
    const BUILD = '20261207_0000';

    /* ---------------------------------------------------------------------
     * Configuration (read once, while document.currentScript is available)
     * ------------------------------------------------------------------ */
    const self = document.currentScript || [...document.scripts].find((s) => /\/uembed(\.min)?\.js([?#]|$)/.test(s.src));
    const selfURL = new URL(self ? self.src : location.href, location.href);
    const qs = selfURL.searchParams;

    const config = {
        responsive: qs.get('r') !== '0',
        width: parseInt(qs.get('w'), 10) || 320,
        height: parseInt(qs.get('h'), 10) || 0,
        className: qs.get('c') || 'uEmbedContainer',
        brackets: qs.get('b') || 'curly',
        context: qs.get('context') || '',
        bare: qs.get('bare') !== '0',
        mode: ['html', 'block', 'dom'].includes(qs.get('mode')) ? qs.get('mode') : 'dom',
        watch: qs.get('watch') === '1',
        dev: qs.get('dev') === '1',
        dmPlayer: /^[a-z0-9]+$/i.test(qs.get('dm') || '') ? qs.get('dm') : '',
        nonce: (self && self.nonce) || ''
    };
    if (!config.height) config.height = Math.round(config.width * (9 / 14));
    if (config.responsive) {
        /* CSS takes over sizing, so start from the base minimum */
        config.width = 320;
        config.height = 180;
    }

    /* ---------------------------------------------------------------------
     * Helpers
     * ------------------------------------------------------------------ */
    const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);

    /* Decode HTML entities (e.g. &amp; inside hrefs read from innerHTML). A <textarea> parses as text, so nothing executes. */
    const decoder = document.createElement('textarea');
    const decode = (s) => {
        decoder.innerHTML = s;
        return decoder.value;
    };

    const onHost = (u, ...domains) => {
        const h = u.hostname.toLowerCase();
        return domains.some((d) => h === d || h.endsWith('.' + d));
    };
    const segments = (u) => u.pathname.split('/').filter(Boolean);
    const lastSegment = (u) => segments(u).pop() || '';

    /* "1h2m3s", "157s", "157" → seconds */
    const toSeconds = (t) => {
        if (!t) return 0;
        if (/^\d+$/.test(t)) return +t;
        const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
        return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
    };

    const log = (...a) => config.dev && console.info('[uEmbed]', ...a);

    /* ---------------------------------------------------------------------
     * Third-party script loader: each script is injected at most once.
     * Embeds added after a script has loaded are handed to its refresh().
     * ------------------------------------------------------------------ */
    const SCRIPTS = {
        facebook: {
            src: 'https://connect.facebook.net/en_US/sdk.js#xfbml=1&version=v26.0',
            attrs: { crossorigin: 'anonymous' },
            before: () => {
                if (!document.getElementById('fb-root')) {
                    const root = document.createElement('div');
                    root.id = 'fb-root';
                    document.body.prepend(root);
                }
            },
            refresh: (els) => window.FB && els.forEach((el) => FB.XFBML.parse(el))
        },
        instagram: {
            src: 'https://www.instagram.com/embed.js',
            refresh: () => window.instgrm && instgrm.Embeds.process()
        },
        x: {
            src: 'https://platform.twitter.com/widgets.js',
            attrs: { charset: 'utf-8' },
            refresh: (els) => window.twttr && twttr.ready((t) => els.forEach((el) => t.widgets.load(el)))
        },
        imgur: {
            src: 'https://s.imgur.com/min/embed.js',
            attrs: { charset: 'utf-8' }
        },
        tenor: {
            src: 'https://tenor.com/embed.js'
        }
    };

    const scriptState = new Map(); /* key → Promise (resolves when loaded) */

    const injectScript = (def) =>
        new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = def.src;
            s.async = true;
            if (config.nonce) s.nonce = config.nonce;
            Object.entries(def.attrs || {}).forEach(([k, v]) => s.setAttribute(k, v));
            s.onload = () => resolve(s);
            s.onerror = reject;
            document.body.appendChild(s);
        });

    /* Returns a promise that settles once the script has loaded (or failed) */
    const useScript = (key, els) => {
        const def = SCRIPTS[key];
        if (!def) return Promise.resolve();
        const pending = scriptState.get(key);
        if (!pending) {
            /* First use: the script scans the whole document when it runs, so it will find these embeds */
            if (def.before) def.before();
            const p = injectScript(def);
            p.catch(() => scriptState.delete(key));
            scriptState.set(key, p);
            return p.catch(() => {});
        }
        /* Already loading or loaded: hand the new embeds over once it's ready */
        return pending.then(() => {
            if (def.refresh) {
                def.refresh(els);
            } else {
                /* No public re-scan API (imgur, Tenor): re-run the cached script */
                return injectScript(def);
            }
        }).catch(() => {});
    };

    /* ---------------------------------------------------------------------
     * JSONP (the oEmbed endpoints used here don't all send CORS headers)
     * ------------------------------------------------------------------ */
    let jsonpSeq = 0;
    const jsonp = (url, param = 'callback', timeout = 10000) =>
        new Promise((resolve, reject) => {
            const name = 'uEmbedCB_' + ++jsonpSeq + '_' + Date.now().toString(36);
            const s = document.createElement('script');
            const done = () => {
                clearTimeout(timer);
                window[name] = () => {}; /* swallow a late response instead of throwing */
                s.remove();
            };
            const timer = setTimeout(() => {
                done();
                reject(new Error('timeout'));
            }, timeout);
            window[name] = (data) => {
                done();
                resolve(data);
            };
            s.onerror = () => {
                done();
                reject(new Error('network'));
            };
            if (config.nonce) s.nonce = config.nonce;
            s.src = url + (url.includes('?') ? '&' : '?') + param + '=' + name;
            document.head.appendChild(s);
        });

    /* ---------------------------------------------------------------------
     * Providers
     * Each: { name, test(url) → bool, build(url, ctx) → result | null }
     * result: { type: Video|Audio|Image|Generic, html, style?, script?, oembed? }
     * oembed: { url, param?, render(data) → html }  (for providers whose markup must come from their API)
     * ------------------------------------------------------------------ */
    const iframe = (attrs) => '<iframe loading="lazy" ' + attrs + '></iframe>';
    /* A thumbnail that opens the media on the provider's site (used when an inline player isn't possible) */
    const thumbCard = (href, src, title, provider) =>
        '<a class="embedHasLink uEmbedThumb" href="' + esc(href) + '" target="_blank" rel="noopener" title="' + esc('Watch on ' + provider) + '"><img src="' + esc(src) + '" alt="' + esc(title) + '" loading="lazy" /><span class="embedHasCaption">' + esc(title) + '</span><span class="uEmbedPlay" aria-hidden="true"></span></a>';
    const captionLink = (href, title) => '<a class="embedHasLink" href="' + esc(href) + '" target="_blank" rel="noopener"><span class="embedHasCaption">' + esc(title) + '</span></a>';

    const youtubeID = (u) => {
        if (onHost(u, 'youtu.be')) return segments(u)[0];
        const seg = segments(u);
        if (['shorts', 'embed', 'live', 'v'].includes(seg[0])) return seg[1];
        return u.searchParams.get('v');
    };

    const providers = [
        /* MOST POPULAR
        ------------------------------------------------ */
        {
            name: 'facebook',
            test: (u) => onHost(u, 'facebook.com'),
            build: (u, ctx) => {
                const p = u.pathname;
                let id = '';
                if (/\/videos\//i.test(p)) id = p.split(/\/videos\//i)[1].split('/').filter(Boolean).pop();
                else if (/\/reel\//i.test(p)) id = p.split(/\/reel\//i)[1].split('/')[0];
                else if (/^\/watch/i.test(p)) id = u.searchParams.get('v');
                if (id) {
                    return {
                        type: 'Video',
                        html: iframe('src="https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent('https://www.facebook.com/watch?v=' + id) + '&show_text=0&width=1400&height=900" width="' + ctx.width + '" height="' + ctx.height + '" allowtransparency="true" frameborder="0"')
                    };
                }
                return {
                    type: 'Generic',
                    html: '<div class="fb-post" data-href="' + esc(u.href) + '" data-show-text="false"><blockquote cite="' + esc(u.href) + '" class="fb-xfbml-parse-ignore">Posted on <a href="' + esc(u.href) + '">Facebook</a></blockquote></div>',
                    script: 'facebook'
                };
            }
        },
        {
            name: 'instagram',
            test: (u) => onHost(u, 'instagram.com'),
            build: (u) => ({
                type: 'Generic',
                style: 'width:100%;max-width:658px;min-width:326px;margin:auto;',
                html: '<blockquote class="instagram-media" data-instgrm-permalink="' + esc(u.href) + '" data-instgrm-version="14" style="background:#fff;border:0;border-radius:3px;box-shadow:0 0 1px 0 rgba(0,0,0,0.5),0 1px 10px 0 rgba(0,0,0,0.15);margin:1px;max-width:540px;min-width:326px;padding:0;width:99.375%;width:calc(100% - 2px);"><a href="' + esc(u.href) + '" target="_blank" rel="noopener" style="display:block;padding:24px 16px;text-align:center;font:600 14px/1.4 sans-serif;color:#0095f6;text-decoration:none;">View this post on Instagram</a></blockquote>',
                script: 'instagram'
            })
        },
        {
            name: 'tiktok',
            test: (u) => onHost(u, 'tiktok.com'),
            build: (u) => {
                const m = /\/video\/(\d+)/.exec(u.pathname);
                if (!m) return null;
                return {
                    type: 'Generic',
                    html: iframe('class="mediaIsTikTok" src="https://www.tiktok.com/player/v1/' + m[1] + '?music_info=0&description=0&loop=1&autoplay=0&rel=0" allow="fullscreen"')
                };
            }
        },
        {
            name: 'x',
            test: (u) => onHost(u, 'x.com', 'twitter.com') && /\/status(es)?\/\d+/.test(u.pathname),
            /* widgets.js renders a tweet from a bare blockquote + status link, so no oEmbed round-trip is
               needed: the markup is known up front and widgets.js can be loaded once, after the write */
            build: (u) => {
                const m = /^\/([^/]+)\/status(?:es)?\/(\d+)/.exec(u.pathname);
                const href = m ? 'https://twitter.com/' + m[1] + '/status/' + m[2] : u.href;
                return {
                    type: 'Generic',
                    html: '<blockquote class="twitter-tweet" data-dnt="true"><a href="' + esc(href) + '">View post on X</a></blockquote>',
                    script: 'x'
                };
            }
        },
        {
            name: 'youtube',
            test: (u) => onHost(u, 'youtube.com', 'youtube-nocookie.com', 'youtu.be'),
            build: (u, ctx) => {
                const id = youtubeID(u);
                if (!id || !/^[\w-]{6,}$/.test(id)) return null;
                if (/^\/shorts\//i.test(u.pathname)) {
                    return {
                        type: 'Generic',
                        html: iframe('class="mediaIsYouTubeShorts" src="https://www.youtube.com/embed/' + id + '?fs=1" frameborder="0" allowfullscreen')
                    };
                }
                const start = toSeconds(u.searchParams.get('t') || u.searchParams.get('start'));
                return {
                    type: 'Video',
                    html: iframe('width="' + ctx.width + '" height="' + ctx.height + '" src="https://www.youtube.com/embed/' + id + '?fs=1' + (start ? '&start=' + start : '') + '" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen')
                };
            }
        },

        /* EVERYTHING ELSE
        ------------------------------------------------ */
        {
            name: 'dailymotion',
            test: (u) => onHost(u, 'dailymotion.com', 'dai.ly'),
            build: (u, ctx) => {
                /* dailymotion.com/video/x8k7iqk(_optional-slug) or dai.ly/x8k7iqk */
                const seg = segments(u);
                const id = ((onHost(u, 'dai.ly') ? seg[0] : seg[seg.indexOf('video') + 1]) || '').split('_')[0];
                if (!/^[a-z0-9]+$/i.test(id)) return null;
                if (config.dmPlayer) {
                    return {
                        type: 'Video',
                        html: iframe('src="https://geo.dailymotion.com/player/' + config.dmPlayer + '.html?video=' + id + '" width="' + ctx.width + '" height="' + ctx.height + '" frameborder="0" allow="autoplay; fullscreen; picture-in-picture; web-share" allowfullscreen')
                    };
                }
                /* No Player ID: Dailymotion answers 403 to the generic player, so link out with a thumbnail */
                return {
                    type: 'Video',
                    oembed: {
                        url: 'https://www.dailymotion.com/services/oembed?format=json&url=' + encodeURIComponent('https://www.dailymotion.com/video/' + id),
                        render: (d) => thumbCard(u.href, d.thumbnail_url, d.title, 'Dailymotion')
                    }
                };
            }
        },
        {
            name: 'flickr',
            test: (u) => onHost(u, 'flickr.com', 'flic.kr'),
            build: (u, ctx) => ({
                type: 'Image',
                oembed: {
                    url: 'https://www.flickr.com/services/oembed/?format=json&url=' + encodeURIComponent(u.href),
                    param: 'jsoncallback',
                    render: (d) => {
                        const src = (d.url || d.thumbnail_url || '').replace(/_s\.jpg$/i, '.jpg');
                        return '<a class="embedHasLink" title="' + esc(d.title) + '" href="' + esc(u.href) + '" target="_blank" rel="noopener"><img width="' + ctx.width + '" src="' + esc(src) + '" alt="' + esc(d.title) + '" /><span class="embedHasCaption">' + esc(d.title) + '</span></a>';
                    }
                }
            })
        },
        {
            name: 'giphy',
            test: (u) => onHost(u, 'giphy.com'),
            build: (u, ctx) => {
                const id = lastSegment(u).split('-').pop();
                if (!id) return null;
                return {
                    type: 'Generic',
                    html: iframe('src="https://giphy.com/embed/' + esc(id) + '" frameborder="0" class="giphy-embed" width="' + ctx.width + '" height="' + ctx.height + '" allowfullscreen')
                };
            }
        },
        {
            name: 'glomex',
            test: (u) => onHost(u, 'exchange.glomex.com'),
            build: (u) => {
                const m = /\/video\/v-([^/?#]+)/.exec(u.pathname);
                const integration = u.searchParams.get('integrationId');
                if (!m || !integration) return null;
                return {
                    type: 'Video',
                    html: iframe('class="mediaIsGlomex" allow="encrypted-media; accelerometer; autoplay; clipboard-write; gyroscope; picture-in-picture; payment" allowfullscreen frameborder="0" scrolling="no" referrerpolicy="unsafe-url" src="https://player.glomex.com/integration/1/integration.html?integrationId=' + encodeURIComponent(integration) + '&playlistId=v-' + encodeURIComponent(m[1]) + '"')
                };
            }
        },
        {
            name: 'imgur',
            test: (u) => onHost(u, 'imgur.com'),
            build: (u) => {
                const id = esc(lastSegment(u));
                if (!id) return null;
                return {
                    type: 'Generic',
                    html: '<blockquote class="imgur-embed-pub" lang="en" data-id="a/' + id + '"><a href="//imgur.com/a/' + id + '">Post on imgur.com</a></blockquote>',
                    script: 'imgur'
                };
            }
        },
        {
            name: 'soundcloud',
            test: (u) => onHost(u, 'soundcloud.com'),
            /* A single track gets SoundCloud's 166px player, a playlist (/sets/) the taller 450px one with its track list */
            build: (u, ctx) => ({
                type: 'Audio',
                oembed: {
                    url: 'https://soundcloud.com/oembed?format=js&iframe=true&url=' + encodeURIComponent(u.href) + '&maxwidth=' + ctx.width + '&maxheight=' + (/\/sets\//.test(u.pathname) ? 450 : 166),
                    render: (d) => d.html + captionLink(u.href, d.title)
                }
            })
        },
        {
            name: 'tenor',
            test: (u) => onHost(u, 'tenor.com'),
            build: (u) => {
                const id = esc(lastSegment(u).split('-').pop());
                if (!id) return null;
                const href = esc(u.origin + u.pathname);
                return {
                    type: 'Generic',
                    html: '<div class="tenor-gif-embed" data-postid="' + id + '" data-share-method="host" data-aspect-ratio="1" data-width="100%"><a href="' + href + '">GIF hosted on Tenor</a></div>',
                    script: 'tenor'
                };
            }
        },
        {
            name: 'spotify',
            test: (u) => onHost(u, 'open.spotify.com'),
            /* open.spotify.com/(intl-xx/)(embed/){track|album|playlist|episode|show|artist}/ID */
            build: (u) => {
                const m = /^\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/i.exec(u.pathname);
                if (!m) return null;
                const kind = m[1].toLowerCase();
                const compact = kind === 'track' || kind === 'episode';
                return {
                    type: 'Audio',
                    html: iframe('class="mediaIsSpotify' + (compact ? ' mediaIsSpotifyCompact' : '') + '" src="https://open.spotify.com/embed/' + kind + '/' + m[2] + '" width="100%" height="' + (compact ? 152 : 352) + '" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"')
                };
            }
        },
        {
            name: 'vimeo',
            test: (u) => onHost(u, 'vimeo.com'),
            build: (u, ctx) => ({
                type: 'Video',
                oembed: {
                    url: 'https://vimeo.com/api/oembed.json?url=' + encodeURIComponent(u.href) + '&width=' + ctx.width + '&height=' + ctx.height,
                    render: (d) => d.html + captionLink(u.href, d.title)
                }
            })
        }
    ];

    /* Raw text from the page → { provider, url } for supported media, else null */
    const resolve = (raw) => {
        let s = decode(raw).replace(/\s+/g, '');
        if (!s) return null;
        if (!/^https?:\/\//i.test(s)) s = 'https://' + s.replace(/^\/\//, '');
        let u;
        try {
            u = new URL(s);
        } catch (e) {
            return null;
        }
        if (!/\./.test(u.hostname)) return null;
        const provider = providers.find((p) => p.test(u));
        return provider ? { provider, url: u } : null;
    };

    /* ---------------------------------------------------------------------
     * Shared by all modes
     * ------------------------------------------------------------------ */
    const BRACKETS = {
        curly: ['{', '}'],
        square: ['[', ']'],
        parentheses: ['(', ')']
    };
    const [LB, RB] = BRACKETS[config.brackets] || BRACKETS.curly;
    const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const BLOCK_TAGS = 'p|div|li|h[1-6]|td|th|blockquote|figure|figcaption';
    const BLOCK_SEL = 'p,div,li,h1,h2,h3,h4,h5,h6,td,th,blockquote,figure,figcaption';
    const SPLIT_SEL = 'p,h1,h2,h3,h4,h5,h6'; /* blocks that can't contain a <div> */
    const SKIP_SEL = 'script,style,pre,code,textarea,noscript,template,[data-uembed]';
    const MEDIA_SEL = 'img,iframe,video,audio,object,embed,svg,canvas,input,select,textarea,button,[data-uembed]';

    const looksLikeURL = (t) => /^(https?:\/\/|www\.)\S+$/i.test(decode(t).trim());
    const mayMatch = (text) => text.includes(LB) || (config.bare && text.includes('http'));

    let seq = 0;
    const render = (hit) => {
        const id = 'uEmbedContainerID_' + ++seq;
        const ctx = { id, width: config.width, height: config.height };
        const out = hit.provider.build(hit.url, ctx);
        if (!out) return null;
        const inner = out.oembed ? '<span class="uEmbedPlaceholder"><a href="' + esc(hit.url.href) + '" target="_blank" rel="noopener">' + esc(hit.url.href) + '</a></span>' : out.html;
        const html = '<div id="' + id + '" class="' + esc(config.className) + ' embedIs' + out.type + '" data-uembed="' + hit.provider.name + '"' + (out.style ? ' style="' + out.style + '"' : '') + '>' + inner + '</div>';
        return { id, html, out, url: hit.url };
    };

    /* Visit the text nodes under root, skipping code/script blocks and existing embeds */
    const walkText = (root, fn) => {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
            acceptNode: (n) => (n.nodeType === 1 ? (n.matches(SKIP_SEL) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : NodeFilter.FILTER_ACCEPT)
        });
        const nodes = [];
        let n;
        while ((n = walker.nextNode())) nodes.push(n);
        nodes.forEach(fn);
    };

    /* ---------------------------------------------------------------------
     * mode=html and mode=block: one regex pass over HTML
     * Patterns (in priority order):
     *   1. <script>/<style>/<pre>/<code>/<textarea> blocks: left untouched
     *   2. {<a href="URL">…</a>}  (URL auto-linked by a WYSIWYG editor)
     *   3. {URL}
     *   4. (bare=1) URL, or <a href="URL">URL</a>, alone on its line
     * ------------------------------------------------------------------ */
    let pattern = null;
    const buildPattern = () => {
        const L = reEsc(LB);
        const R = reEsc(RB);
        const WS = '(?:\\s|&nbsp;|&#160;)*';
        const parts = [
            '<(?<skip>script|style|pre|code|textarea)\\b[\\s\\S]*?<\\/\\k<skip>>',
            L + WS + '<a\\b[^>]*?\\shref=(?<q1>["\'])(?<href1>.*?)\\k<q1>[^>]*>[\\s\\S]*?<\\/a>' + WS + R,
            L + '(?<plain>[^<>' + L + R + ']+)' + R
        ];
        if (config.bare) {
            parts.push(
                '(?<pre><br\\s*\\/?>|<(?:' + BLOCK_TAGS + ')\\b[^>]*>)' + WS +
                '(?:<a\\b[^>]*?\\shref=(?<q2>["\'])(?<href2>[^"\']*)\\k<q2>[^>]*>(?<text2>[^<]*)<\\/a>|(?<url2>https?:\\/\\/[^\\s<>"\']+))' +
                WS + '(?=<br\\s*\\/?>|<\\/(?:' + BLOCK_TAGS + ')>)'
            );
        }
        return new RegExp(parts.join('|'), 'gi');
    };

    const replaceHTML = (html, jobs) => {
        if (!pattern) pattern = buildPattern();
        return html.replace(pattern, (...args) => {
            const match = args[0];
            const g = args[args.length - 1];
            let raw;
            let pre = '';
            if (g.skip) return match;
            if (g.href1 != null) raw = g.href1;
            else if (g.plain != null) raw = g.plain;
            else if (g.pre != null) {
                /* A bare link only counts if its text is the URL itself, not a deliberate "watch this" link */
                if (g.href2 != null && !looksLikeURL(g.text2)) return match;
                raw = g.href2 != null ? g.href2 : g.url2;
                pre = g.pre;
            } else return match;
            const hit = resolve(raw);
            const job = hit && render(hit);
            if (!job) return match;
            jobs.push(job);
            return pre + job.html;
        });
    };

    /* mode=html: rewrite the whole context once */
    const scanHTML = (root) => {
        const jobs = [];
        const out = replaceHTML(root.innerHTML, jobs);
        if (jobs.length) root.innerHTML = out;
        return jobs;
    };

    /* mode=block: rewrite only the outermost blocks that hold a candidate */
    const scanBlocks = (root) => {
        const blocks = new Set();
        let whole = false;
        walkText(root, (t) => {
            if (!mayMatch(t.data)) return;
            const b = t.parentElement.closest(BLOCK_SEL);
            if (b && b !== root && root.contains(b)) blocks.add(b);
            else whole = true; /* text sits directly in the context: no smaller block to rewrite */
        });
        if (whole) return scanHTML(root);
        const jobs = [];
        const list = [...blocks];
        list.filter((b) => !list.some((o) => o !== b && o.contains(b))).forEach((b) => {
            const before = jobs.length;
            const out = replaceHTML(b.outerHTML, jobs);
            if (jobs.length > before) b.outerHTML = out;
        });
        return jobs;
    };

    /* ---------------------------------------------------------------------
     * mode=dom: replace only the matched nodes, never re-parse page HTML
     * ------------------------------------------------------------------ */
    const BRACE_RE = new RegExp(reEsc(LB) + '([^<>' + reEsc(LB) + reEsc(RB) + ']+)' + reEsc(RB), 'g');
    const OPEN_AT_END = new RegExp(reEsc(LB) + '[\\s\\u00a0]*$');
    const CLOSE_AT_START = new RegExp('^[\\s\\u00a0]*' + reEsc(RB));

    const isBlank = (n) => n.nodeType === 8 || (n.nodeType === 3 && !n.data.trim());
    const isBR = (n) => n.nodeName === 'BR';
    const isLineEdge = (n) => isBR(n) || (n.nodeType === 1 && n.matches(BLOCK_SEL));
    const isEmpty = (el) => !el.textContent.trim() && !el.querySelector(MEDIA_SEL);

    const toElement = (html) => {
        const t = document.createElement('template');
        t.innerHTML = html;
        return t.content.firstElementChild;
    };

    /* Only blank nodes between node and a <br>/block/edge on both sides, and it sits directly in a block */
    const aloneOnLine = (node, root) => {
        const parent = node.parentNode;
        if (!parent || !(parent === root || (parent.nodeType === 1 && parent.matches(BLOCK_SEL)))) return false;
        for (let s = node.previousSibling; s && !isLineEdge(s); s = s.previousSibling) if (!isBlank(s)) return false;
        for (let s = node.nextSibling; s && !isLineEdge(s); s = s.nextSibling) if (!isBlank(s)) return false;
        return true;
    };

    const trimEdge = (el, atEnd) => {
        let n;
        while ((n = atEnd ? el.lastChild : el.firstChild) && (isBlank(n) || isBR(n))) n.remove();
    };

    /* Swap nodes for the embed. Inside a <p>/<h*>, split it around the embed: <p>a</p><embed><p>b</p>
       All moving happens around a marker; the embed is inserted once, in its final spot, because
       moving an iframe that's already in the page makes it unload and load again. */
    const place = (nodes, el, root) => {
        const marker = document.createComment('');
        nodes[0].parentNode.insertBefore(marker, nodes[0]);
        nodes.forEach((n) => n.remove());
        const block = marker.parentElement && marker.parentElement.closest(SPLIT_SEL);
        if (block && block !== root && root.contains(block)) {
            const range = document.createRange();
            range.setStartAfter(marker);
            range.setEnd(block, block.childNodes.length);
            const tail = block.cloneNode(false);
            tail.removeAttribute('id');
            tail.appendChild(range.extractContents());
            block.after(marker, tail);
            trimEdge(block, true);
            trimEdge(tail, false);
            if (isEmpty(block)) block.remove();
            if (isEmpty(tail)) tail.remove();
        } else {
            /* the embed is a block itself: drop the <br> that separated it from its neighbours */
            ['previousSibling', 'nextSibling'].forEach((dir) => {
                let s = marker[dir];
                while (s && isBlank(s)) s = s[dir];
                if (s && isBR(s)) s.remove();
            });
        }
        marker.replaceWith(el);
    };

    const scanDOM = (root, scope = root) => {
        const jobs = [];
        if (!mayMatch(scope.textContent)) return jobs;
        const ops = [];
        const links = new Set();
        const add = (raw, apply) => {
            const hit = resolve(raw || '');
            const job = hit && render(hit);
            if (!job) return;
            jobs.push(job);
            ops.push(() => apply(toElement(job.html)));
        };

        walkText(scope, (t) => {
            const data = t.data;

            /* {<a href="URL">…</a>}: "{" ends this text node, the link follows, "}" starts the next */
            const a = t.nextSibling;
            const close = a && a.nextSibling;
            if (a && a.nodeName === 'A' && OPEN_AT_END.test(data) && close && close.nodeType === 3 && CLOSE_AT_START.test(close.data)) {
                links.add(a);
                add(a.getAttribute('href'), (el) => {
                    t.data = t.data.replace(OPEN_AT_END, '');
                    close.data = close.data.replace(CLOSE_AT_START, '');
                    place([a], el, root);
                });
            }

            /* {URL} within this text node */
            for (const m of data.matchAll(BRACE_RE)) {
                const at = m.index;
                const len = m[0].length;
                add(m[1], (el) => {
                    const mid = t.splitText(at);
                    mid.splitText(len);
                    place([mid], el, root);
                });
            }

            /* bare=1: a URL, or a link whose text is a URL, alone on its line */
            if (config.bare) {
                const p = t.parentNode;
                if (p.nodeName === 'A') {
                    if (!links.has(p) && p.childNodes.length === 1 && looksLikeURL(data) && aloneOnLine(p, root)) {
                        links.add(p);
                        add(p.getAttribute('href'), (el) => place([p], el, root));
                    }
                } else if (/^https?:\/\/\S+$/i.test(data.trim()) && aloneOnLine(t, root)) {
                    add(data, (el) => place([t], el, root));
                }
            }
        });

        /* Apply last-to-first, so splitting a node never shifts a match that hasn't been applied yet */
        ops.reverse().forEach((op) => op());
        return jobs;
    };

    /* mode=dom: convert content added after load (AJAX, infinite scroll, lazy sections) */
    const observe = (roots) => {
        if (!window.MutationObserver) return;
        const queue = new Set();
        let pending = false;
        const flush = () => {
            pending = false;
            const nodes = [...queue].filter((n) => n.isConnected);
            queue.clear();
            const jobs = [];
            nodes.forEach((n) => {
                const scope = n.nodeType === 3 ? n.parentElement : n;
                if (!scope || scope.closest(SKIP_SEL) || nodes.some((o) => o !== n && o.contains(n))) return;
                const root = roots.find((r) => r.contains(scope));
                if (root) jobs.push(...scanDOM(root, scope));
            });
            mo.takeRecords(); /* ignore our own changes */
            if (jobs.length) run(jobs);
        };
        const mo = new MutationObserver((records) => {
            records.forEach((r) => r.addedNodes.forEach((n) => (n.nodeType === 1 || n.nodeType === 3) && queue.add(n)));
            if (queue.size && !pending) {
                pending = true;
                setTimeout(flush, 0);
            }
        });
        roots.forEach((r) => mo.observe(r, { childList: true, subtree: true }));
    };

    /* ---------------------------------------------------------------------
     * After the markup is in the page: tidy up, fetch oEmbeds, then load
     * every provider script the batch needs, once, as the last step
     * ------------------------------------------------------------------ */
    const run = (jobs) => {
        const byScript = {};
        const queueScript = (key, el) => (byScript[key] = byScript[key] || []).push(el);

        jobs.forEach((job) => {
            const el = document.getElementById(job.id);
            if (!el) return;
            log(config.mode + (job.out.oembed ? ' + oEmbed' : ''), job.url.href);

            /* html/block modes: <p>{url}</p> parses as <p></p><div…></div><p></p>, so drop the empty paragraphs */
            [el.previousElementSibling, el.nextElementSibling].forEach((sib) => {
                if (sib && sib.tagName === 'P' && isEmpty(sib)) sib.remove();
            });

            const o = job.out.oembed;
            if (o) {
                jsonp(o.url, o.param)
                    .then((data) => {
                        const target = document.getElementById(job.id);
                        if (target) target.innerHTML = o.render(data);
                    })
                    .catch(() => {
                        const target = document.getElementById(job.id);
                        if (target) target.innerHTML = '<div class="uEmbedNotLoaded">Error loading embed</div>';
                    });
            } else if (job.out.script) {
                queueScript(job.out.script, el);
            }
        });

        /* Instagram's embed.js does nothing if Facebook's SDK (window.FB) is already on the page,
           so when a page needs both, Facebook waits until Instagram's script has run */
        const keys = Object.keys(byScript);
        if (byScript.instagram && byScript.facebook) {
            useScript('instagram', byScript.instagram).finally(() => useScript('facebook', byScript.facebook));
        }
        keys.filter((key) => !(byScript.instagram && byScript.facebook && (key === 'instagram' || key === 'facebook'))).forEach((key) => useScript(key, byScript[key]));
    };

    /* ---------------------------------------------------------------------
     * Bootstrap
     * ------------------------------------------------------------------ */
    const loadCSS = () => {
        if (document.getElementById('uEmbedCSS')) return;
        const href = new URL(selfURL.href);
        href.pathname = href.pathname.replace(/uembed(\.min)?\.js$/, 'uembed.css');
        href.search = '?t=' + (config.dev ? Date.now() : BUILD);
        href.hash = '';
        const link = document.createElement('link');
        link.id = 'uEmbedCSS';
        link.rel = 'stylesheet';
        link.href = href.href;
        document.head.appendChild(link);
    };

    const contexts = (target) => {
        if (target) {
            if (typeof target === 'string') return [...document.querySelectorAll(target)];
            if (target.nodeType === 1) return [target];
            if (typeof target.length === 'number') return [...target];
        }
        if (config.context) {
            const found = [...document.querySelectorAll('.' + config.context)];
            if (found.length) return found;
        }
        return [document.body];
    };

    const SCANNERS = {
        html: scanHTML,
        block: scanBlocks,
        dom: (root) => scanDOM(root)
    };

    const uEmbed = {
        version: VERSION,
        config,
        providers,
        /* Scan, then load all scripts the whole batch needs in one go */
        init(target) {
            const jobs = [];
            contexts(target).forEach((root) => jobs.push(...SCANNERS[config.mode](root)));
            if (jobs.length) run(jobs);
            return jobs.length;
        }
    };
    window.uEmbed = uEmbed;

    const start = () => {
        if (config.responsive) loadCSS();
        uEmbed.init();
        if (config.mode === 'dom' && config.watch) observe(contexts());
        document.dispatchEvent(new Event('uembedLoaded'));
    };
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
