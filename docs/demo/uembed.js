/**
 * @version     1.12 (2026.12.06)
 * @package     uEmbed.js
 * @author      Fotis Evangelou
 * @url         https://nuevvo.com
 * @copyright   Copyright (c) 2018 - 2026 Nuevvo Webware P.C. All rights reserved.
 * @license     Commercial
 */

var uEmbed = {
    timestamp: '20261206_1440',
    timestampDev: function () {
        var d = new Date();
        return d.getFullYear() + (d.getMonth() + 1).toString().padStart(2, '0') + d.getDate().toString().padStart(2, '0') + '_' + d.getHours().toString().padStart(2, '0') + d.getMinutes().toString().padStart(2, '0') + d.getSeconds().toString().padStart(2, '0');
    },
    cssFile: function () {
        var isDev = this.getVars('dev');
        const uEmbedJSPath = new URL(this.jsFile().src);
        uEmbedJSPath.pathname = uEmbedJSPath.pathname.replace(/uembed\.js$/, "uembed.css");
        //var uEmbedPath = this.jsFile().src.replace('/uembed.js', '/uembed.css');
        const uEmbedPath = uEmbedJSPath.toString();
        return uEmbedPath + '/uembed.css?t=' + (isDev ? uEmbed.timestampDev() : uEmbed.timestamp);
    },
    jsFile: function () {
        var scripts = document.getElementsByTagName('script');
        for (var i = 0; i < scripts.length; i++) {
            var scriptSrc = scripts[i].src;
            if (scriptSrc.indexOf('/uembed.js') > 0) {
                return {
                    src: scriptSrc,
                    file: 'uembed.js',
                    path: scriptSrc
                };
            }
        }
    },
    getVars: function (varName) {
        var scriptSrc = this.jsFile().path;
        varName = varName.replace(/[\[]/, "\\\[").replace(/[\]]/, "\\\]");
        var re = new RegExp("[\\?&]" + varName + "=([^&#]*)");
        var parsedVariables = re.exec(scriptSrc);
        if (parsedVariables !== null) {
            return parsedVariables[1];
        }
    },
    trim: function (str) {
        return str.replace(/^\s+|\s+$/g, '');
    },
    escRegExp: function (str) {
        return str.replace(/\$/g, "\\$");
    },
    htmlentities: function (str) {
        return str.replace(/&amp;/g, "&").replace(/&/g, "&amp;").replace(/>/g, "&gt;").replace(/</g, "&lt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    },
    cleanupComments: function (str) {
        var mc = [];
        var fc = new RegExp("<!--([\\s\\S]+?)-->", "gm");
        mc = fc.exec(str);
        var mcl = mc.length;
        if (mcl > 0) {
            for (var i = 0; i < mcl; i++) {
                str = str.replace(mc[i], '');
            }
        }
        return str;
    },
    hash: function (str) {
        var h = 0,
            sl = str.length;
        for (var i = 0; i < sl; i++) {
            h += str.charCodeAt(i);
        }
        return h;
    },
    hash2: function (str) {
        var str = str.replace(/[^a-z0-9]/gi, '');
        var chars = [],
            i = 0,
            sl = str.length;
        for (i; i < sl; i++) {
            chars.push(str.charCodeAt(i));
        }
        return chars.join('');
    },
    scriptQueue: [],
    getRemoteScript: function (url) {
        var sUrl;
        var s = document.createElement('script');
        if (typeof url === "string") {
            sUrl = url;
        } else {
            sUrl = url.src;
            if (url.async) {
                s.setAttribute('async', url.async);
            }
            if (url.charset) {
                s.setAttribute('charset', url.charset);
            }
            if (url.crossorigin) {
                s.setAttribute('crossorigin', url.crossorigin);
            }
            if (url.nonce) {
                s.setAttribute('nonce', url.nonce);
            }
        }
        s.setAttribute('src', sUrl);
        return s;
    },
    afterLoadScript: function (url) {
        var urlParams, sUrl;
        if (typeof url === "string") {
            urlParams = url;
            sUrl = url;
        } else {
            urlParams = JSON.parse(JSON.stringify(url));
            sUrl = urlParams.src;
        }
        var s = this.getRemoteScript(urlParams);
        if (!uEmbed.scriptQueue.includes(s)) {
            uEmbed.scriptQueue.push(s);
        }
    },
    embed: function (el) {
        var uEmbedCallback = el.callback;
        var tempId = Math.floor(Math.random() * 1000) + 1;
        var responseContainer = [];
        window[uEmbedCallback] = function (response) {
            responseContainer.tempId = [response];
        };
        var remoteScript = this.getRemoteScript(el.url);
        var head = document.getElementsByTagName('head')[0];
        var b = document.getElementsByTagName('body')[0];
        b.appendChild(remoteScript);
        remoteScript.addEventListener('load', function () {
            var themeVarsArray = el.themeVars.split(',');
            var countVars = themeVarsArray.length;
            for (var i = 0; i < countVars; i++) {
                var json = responseContainer.tempId[0];
                var jsonElem = themeVarsArray[i];
                var find = new RegExp('{' + uEmbed.escRegExp(jsonElem) + '}', 'g');
                var repl = eval('json.' + jsonElem);
                /* Flickr specific filter */
                if (repl == null && json.provider_name == "Flickr") {
                    repl = json.thumbnail_url;
                }
                if (/_s.jpg/i.test(repl)) {
                    repl = repl.replace(/_s\.jpg/g, '.jpg');
                }
                el.theme = el.theme.replace(find, repl);
            }
            document.getElementById(el.containerID).innerHTML = el.theme;
            if (typeof el.afterLoad !== 'undefined') {
                var afterLoadScript = el.afterLoad;
                if (!document.querySelector('script[src="' + afterLoadScript + '"]')) {
                    var s = uEmbed.getRemoteScript(afterLoadScript);
                    b.appendChild(s);
                }
            }
        });
        setTimeout(function () {
            if (typeof responseContainer.tempId === 'undefined') {
                document.getElementById(el.containerID).innerHTML = '<div class="uEmbedNotLoaded">Error loading embed</div>';
            }
        }, 500);
    },
    load: function (el) {
        var re, lb, rb;
        switch (el.brackets) {
            case 'square':
                re = /\[([^\]]+)\]/g;
                lb = '[';
                rb = ']';
                break;
            case 'parentheses':
                re = /\(([^\)]+)\)/g;
                lb = '(';
                rb = ')';
                break;
            case 'curly':
            default:
                re = /{([^}]+)}/g;
                lb = '{';
                rb = '}';
                break;
        }
        if (el.responsive == 1) {
            if (!document.getElementById('uEmbedCSS')) {
                /* Append CSS */
                var uEmbedCSS = document.createElement('link');
                uEmbedCSS.setAttribute('type', 'text/css');
                uEmbedCSS.setAttribute('rel', 'stylesheet');
                uEmbedCSS.setAttribute('href', this.cssFile());
                uEmbedCSS.setAttribute('id', 'uEmbedCSS');
                var head = document.getElementsByTagName('head')[0];
                head.appendChild(uEmbedCSS);
                /* Redefine dimensions to the base minimum */
                el.width = 320;
                el.height = 180;
            }
        }
        var body = document.getElementsByTagName('body')[0];
        var b = body;

        /* For Facebook ONLY */
        if (!document.getElementById('fb-root')) {
            var fbroot = document.createElement('div');
            fbroot.id = 'fb-root';
            b.appendChild(fbroot);
        }

        if (el.context) {
            if (document.querySelector(el.context)) {
                b = document.querySelector(el.context);
            }
        }

        /* Loop through any uEmbed tags */
        var counter = 1;
        var matches = b.innerHTML.matchAll(re); /* Works on browsers released in 2019 or later (=no IE support) */
        for (const match of matches) {
            var mediaURL = this.trim(match[1]).replace(/\s+/g, '');
            var repElem = lb + match[1] + rb;
            var instanceID = uEmbed.hash2(el.context);
            var containerID = 'uEmbedContainerID_' + instanceID + '_' + counter;
            var callback = 'uEmbedCB_' + instanceID + '_' + counter;
            /* Fix URLs without the http or https protocol */
            if (mediaURL.indexOf("http") != 0) {
                mediaURL = 'https://' + mediaURL;
            }
            /* Initialize some variables */
            var mediaID = '',
                mediaUrlParts = '',
                mediaUser = '',
                repHTML = '',
                repEmbed = '',
                repScript = '';

            /* MOST POPULAR
            ------------------------------------------------ */
            /* Facebook */
            if (/facebook.com/i.test(mediaURL)) {
                /* Videos */
                if (/\/videos\//i.test(mediaURL) || /\/reel\//i.test(mediaURL) || /facebook.com\/watch/i.test(mediaURL)) {
                    if (/\/videos\//i.test(mediaURL)) {
                        mediaID = mediaURL.split('/videos/')[1];
                        if (mediaID.indexOf('?') > 0) {
                            mediaID = mediaID.split('?')[0];
                        }
                        if (mediaID.slice(-1) == '/') {
                            mediaID = mediaID.replace('/', '');
                        }
                    } else if (/\/reel\//i.test(mediaURL)) {
                        mediaID = mediaURL.split('/reel/')[1];
                        if (mediaID.indexOf('?') > 0) {
                            mediaID = mediaID.split('?')[0];
                        }
                    } else {
                        mediaID = mediaURL.replace(/(.*)facebook.com\/(.*)\?v\=(.*)/i, '$3');
                        if (mediaID.indexOf('&') > 0) {
                            mediaID = mediaID.split('&')[0];
                        }
                    }
                    repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsVideo"><iframe loading="lazy" src="https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent('https://www.facebook.com/watch?v=' + mediaID) + '&show_text=0&width=1400&height=900" width="' + el.width + '" height="' + el.height + '" allowTransparency="true" frameborder="0"></iframe></div>';
                }
                /* Posts */
                else {
                    repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsGeneric"><div class="fb-post" data-href="' + mediaURL + '" data-show-text="false"><blockquote cite="' + mediaURL + '8" class="fb-xfbml-parse-ignore">Posted on <a href="' + mediaURL + '">Facebook</a></blockquote></div></div>';
                    repScript = {
                        src: 'https://connect.facebook.net/en_US/sdk.js#xfbml=1&version=v16.0',
                        crossorigin: 'anonymous',
                        nonce: 'W2M8h83A'
                    };
                }
            }
            /* Instagram */
            else if (/instagram.com/i.test(mediaURL)) {
                repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsGeneric" style="width:100%;max-width:658px;min-width:326px;margin:auto;"><blockquote class="instagram-media" data-instgrm-permalink="' + mediaURL + '" data-instgrm-version="14" style="background:#fff;border:0;border-radius:3px;box-shadow:0 0 1px 0 rgba(0,0,0,0.5),0 1px 10px 0 rgba(0,0,0,0.15);margin:1px;max-width:540px;min-width:326px;padding:0;width:99.375%;width:-webkit-calc(100% - 2px);width:calc(100% - 2px);"></blockquote></div>';
                repScript = 'https://www.instagram.com/embed.js';
            }
            /* TikTok */
            else if (/tiktok.com/i.test(mediaURL)) {
                if (mediaURL.indexOf('?') > 0) {
                    mediaURL = mediaURL.split('?')[0];
                }
                mediaUrlParts = mediaURL.split('/');
                //mediaUser = mediaUrlParts[3];
                //mediaID = mediaUrlParts.slice(-1);
                //repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsGeneric" style="width:100%;max-width:605px;min-width:325px;margin:auto;"><blockquote class="tiktok-embed" cite="' + mediaURL + '" data-video-id="' + mediaID + '" style="max-width:605px;min-width:325px;"><section><a target="_blank" title="' + mediaUser + '" href="https://www.tiktok.com/' + mediaUser + '?refer=embed">' + mediaUser + '</a></section></blockquote></div>';
                //repScript = 'https://www.tiktok.com/embed.js';
                mediaID = mediaUrlParts[5];
                repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsGeneric"><iframe loading="lazy" class="mediaIsTikTok" src="https://www.tiktok.com/player/v1/' + mediaID + '?&music_info=0&description=0&loop=1&autoplay=0&rel=0" allow="fullscreen"></iframe></div>';
            }
            /* Twitter */
            else if (/\/\/twitter.com\/(.*)\/status\//i.test(mediaURL)) {
                repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsGeneric">' + mediaURL + '</div>';
                repEmbed = {
                    url: 'https://api.twitter.com/1/statuses/oembed.json?url=' + mediaURL + '&omit_script=true&callback=' + callback,
                    callback: callback,
                    containerID: containerID,
                    theme: '{html}',
                    themeVars: 'html',
                    afterLoad: {
                        src: 'https://platform.twitter.com/widgets.js',
                        async: 'true',
                        charset: 'utf-8'
                    }
                };
            }
            /* X */
            else if (/\/\/x.com\/(.*)\/status\//i.test(mediaURL)) {
                repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsGeneric">' + mediaURL + '</div>';
                repEmbed = {
                    url: 'https://publish.twitter.com/oembed?url=' + mediaURL + '&omit_script=true&callback=' + callback,
                    callback: callback,
                    containerID: containerID,
                    theme: '{html}',
                    themeVars: 'html',
                    afterLoad: {
                        src: 'https://platform.twitter.com/widgets.js',
                        async: 'true',
                        charset: 'utf-8'
                    }
                };
            }
            /* YouTube */
            else if (/youtube.com/i.test(mediaURL)) {
                /* YouTube Shorts */
                if (/youtube.com\/shorts/i.test(mediaURL)) {
                    mediaID = mediaURL.replace(/(.*)youtube.com\/shorts\/(.*)/i, '$2');
                    mediaID = mediaID.split('?')[0];
                    repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsGeneric"><iframe loading="lazy" class="mediaIsYouTubeShorts" src="https://www.youtube.com/embed/' + mediaID + '?fs=1&wmode=transparent" frameborder="0" allowfullscreen></iframe></div>';
                } else {
                    mediaID = mediaURL.replace(/(.*)youtube.com\/watch\?v\=(.*)/i, '$2');
                    mediaID = mediaID.split('&')[0];
                    repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsVideo"><iframe loading="lazy" width="' + el.width + '" height="' + el.height + '" src="https://www.youtube.com/embed/' + mediaID + '?fs=1&wmode=transparent" frameborder="0" allowfullscreen></iframe></div>';
                }
            }
            /* YouTube (short URL version) */
            else if (/youtu.be/i.test(mediaURL)) {
                mediaID = mediaURL.replace(/(.*)youtu.be\/(.*)/i, '$2');
                mediaID = mediaID.split('&')[0];
                repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsVideo"><iframe loading="lazy" width="' + el.width + '" height="' + el.height + '" src="https://www.youtube.com/embed/' + mediaID + '?fs=1&wmode=transparent" frameborder="0" allowfullscreen></iframe></div>';
            }

            /* EVERYTHING ELSE
            ------------------------------------------------ */
            /* Dailymotion */
            else if (/dailymotion.com/i.test(mediaURL)) {
                repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsVideo">' + mediaURL + '</div>';
                repEmbed = {
                    url: 'https://www.dailymotion.com/services/oembed?format=json&url=' + mediaURL + '&maxwidth=' + el.width + '&maxheight=' + el.height + '&wmode=transparent&callback=' + callback,
                    callback: callback,
                    containerID: containerID,
                    theme: '{html}<a class="embedHasLink" href="' + mediaURL + '" target="_blank"><span class="embedHasCaption">{title}</span></a>',
                    themeVars: 'html,title'
                };
            }
            /* Flickr */
            else if (/flickr.com/i.test(mediaURL)) {
                repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsImage">' + mediaURL + '</div>';
                repEmbed = {
                    url: 'https://www.flickr.com/services/oembed/?format=json&jsoncallback=' + callback + '&url=' + mediaURL,
                    callback: callback,
                    containerID: containerID,
                    theme: '<a class="embedHasLink" title="' + uEmbed.htmlentities('{title}') + '" href="' + mediaURL + '" target="_blank"><img width="' + el.width + '" height="auto" src="{url}" alt="' + uEmbed.htmlentities('{title}') + '" /><span class="embedHasCaption">{title}</span></a>',
                    themeVars: 'title,url'
                };
            }
            /* Giphy */
            else if (/giphy.com/i.test(mediaURL)) {
                mediaID = mediaURL.replace(/(.*)giphy.com\/(.*)/i, '$2');
                mediaID = mediaID.split("-");
                mediaID = mediaID[mediaID.length - 1];
                repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsGeneric"><iframe loading="lazy" src="https://giphy.com/embed/' + mediaID + '" frameBorder="0" class="giphy-embed" width="' + el.width + '" height="' + el.height + '" allowFullScreen></iframe></div>';
            }
            /* Glomex */
            else if (/exchange.glomex.com/i.test(mediaURL)) {
                mediaID = mediaURL.replace(/(.*)exchange.glomex.com\/video\/v-(.*)\?integrationId=(.*)/i, '$2');
                mediaIntegrationID = mediaURL.replace(/(.*)exchange.glomex.com\/video\/v-(.*)\?integrationId=(.*)/i, '$3');
                repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsVideo"><iframe class="mediaIsGlomex" allow="encrypted-media; accelerometer; autoplay; clipboard-write; gyroscope; picture-in-picture; payment" allowfullscreen frameborder="0" scrolling="no" loading="lazy" referrerpolicy="unsafe-url" src="https://player.glomex.com/integration/1/integration.html?integrationId=' + mediaIntegrationID + '&playlistId=v-' + mediaID + '"></iframe></div>';
            }
            /* imgur.com (pics & albums) */
            else if (/imgur.com/i.test(mediaURL)) {
                if (mediaURL.indexOf('?') > 0) {
                    mediaURL = mediaURL.split('?')[0];
                }
                mediaUrlParts = mediaURL.split('/');
                mediaID = mediaUrlParts.slice(-1);
                repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsGeneric"><blockquote class="imgur-embed-pub" lang="en" data-id="a/' + mediaID + '"><a href="//imgur.com/a/' + mediaID + '">Post on imgur.com</a></blockquote></div>';
                repScript = {
                    src: 'https://s.imgur.com/min/embed.js',
                    charset: 'utf-8'
                };
            }
            /* SoundCloud */
            else if (/soundcloud.com/i.test(mediaURL)) {
                repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsAudio">' + mediaURL + '</div>';
                repEmbed = {
                    url: 'https://soundcloud.com/oembed?format=js&iframe=true&url=' + mediaURL + '&maxwidth=' + el.width + '&maxheight=166&callback=' + callback,
                    callback: callback,
                    containerID: containerID,
                    theme: '{html}<a class="embedHasLink" href="' + mediaURL + '" target="_blank"><span class="embedHasCaption">{title}</span></a>',
                    themeVars: 'html,title'
                };
            }
            /* Tenor */
            else if (/tenor.com/i.test(mediaURL)) {
                if (mediaURL.indexOf('?') > 0) {
                    mediaURL = mediaURL.split('?')[0];
                }
                mediaUrlParts = mediaURL.split('-');
                mediaID = mediaUrlParts.slice(-1);
                repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsGeneric"><div class="tenor-gif-embed" data-postid="' + mediaID + '" data-share-method="host" data-aspect-ratio="1" data-width="100%"><a href="' + mediaURL + '">GIF hosted on Tenor</a></div></div>';
                repScript = 'https://tenor.com/embed.js';
            }
            /* Vimeo */
            else if (/vimeo.com/i.test(mediaURL)) {
                /* Example endpoint: https://vimeo.com/api/oembed.json?url=https://vimeo.com/12887451 */
                repHTML = '<div id="' + containerID + '" class="' + el.containerClass + ' embedIsVideo">' + mediaURL + '</div>';
                repEmbed = {
                    url: 'https://vimeo.com/api/oembed.json?url=' + mediaURL + '&width=' + el.width + '&height=' + el.height + '&callback=' + callback,
                    callback: callback,
                    containerID: containerID,
                    theme: '{html}<a class="embedHasLink" href="' + mediaURL + '" target="_blank"><span class="embedHasCaption">{title}</span></a>',
                    themeVars: 'html,title'
                };
            }
            if (repHTML) {
                if (repEmbed) {
                    uEmbed.embed(repEmbed);
                }
                if (repScript) {
                    uEmbed.afterLoadScript(repScript);
                }
                b.innerHTML = b.innerHTML.replace(repElem, repHTML);
                console.info('uEmbed triggered for: ' + mediaURL);
                counter++;
            }
        }
        for (var j = 0; j < uEmbed.scriptQueue.length; j++) {
            body.appendChild(uEmbed.scriptQueue[j]);
        }
    },
    init: function (elem) {
        var mResponsive = this.getVars('r');
        var mWidth = this.getVars('w');
        var mHeight = this.getVars('h');
        var mClass = this.getVars('c');
        var mBrackets = this.getVars('b');

        var hasContext = this.getVars('context');
        var isInjected = false;

        if (typeof mResponsive === 'undefined') mResponsive = 1;
        if (typeof mWidth === 'undefined') mWidth = 320;
        if (typeof mHeight === 'undefined') mHeight = mWidth * (9 / 14);
        if (typeof mClass === 'undefined') mClass = 'uEmbedContainer';
        if (typeof mBrackets === 'undefined') mBrackets = 'curly';

        if (typeof hasContext !== 'undefined') hasContext = '.' + hasContext;
        if (typeof elem !== 'undefined') {
            hasContext = elem;
            isInjected = true;
        }
        if (typeof hasContext === 'undefined') hasContext = '';

        this.load({
            'width': mWidth,
            'height': mHeight,
            'containerClass': mClass,
            'brackets': mBrackets,
            'responsive': mResponsive,
            'context': hasContext,
            'injected': isInjected
        });
    }
};

(function () {
    uEmbed.init();
    document.dispatchEvent(new Event('uembedLoaded'));
})();
