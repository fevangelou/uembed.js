/**
 * @version     1.3 (2023.04.08)
 * @package     uEmbed.js
 * @author      Fotis Evangelou
 * @url         https://nuevvo.com
 * @copyright   Copyright (c) 2018 - 2023 Nuevvo Webware P.C. All rights reserved.
 * @license     Commercial
 */

var uEmbed = {
    head: function() {
        return document.getElementsByTagName('head')[0];
    },
    cssFile: 'https://services.nuevvo.net/uembed/uembed.css?t=20230408',
    getVars: function(targetScript, varName) {
        var scripts = document.getElementsByTagName('script');
        var scriptCount = scripts.length;
        for (var a = 0; a < scriptCount; a++) {
            var scriptSrc = scripts[a].src;
            if (scriptSrc.indexOf(targetScript) >= 0) {
                varName = varName.replace(/[\[]/, "\\\[").replace(/[\]]/, "\\\]");
                var re = new RegExp("[\\?&]" + varName + "=([^&#]*)");
                var parsedVariables = re.exec(scriptSrc);
                if (parsedVariables !== null) {
                    return parsedVariables[1];
                }
            }
        }
    },
    trim: function(str) {
        return str.replace(/^\s+|\s+$/g, '');
    },
    escRegExp: function(str) {
        return str.replace(/\$/g, "\\$");
    },
    htmlentities: function(str) {
        return str.replace(/&amp;/g, "&").replace(/&/g, "&amp;").replace(/>/g, "&gt;").replace(/</g, "&lt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    },
    cleanupComments: function(str) {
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
    hash: function(str) {
        var h = 0,
            sl = str.length;
        for (var i = 0; i < sl; i++) {
            h += str.charCodeAt(i);
        }
        return h;
    },
    afterLoadScript: function(url) {
        var als = this.getRemoteScript(url);
        var b = document.getElementsByTagName('body')[0];
        b.appendChild(als);
    },
    getRemoteScript: function(url) {
        var s = document.createElement('script');
        s.setAttribute('charset', 'utf-8');
        s.setAttribute('type', 'text/javascript');
        s.setAttribute('async', 'true');
        s.setAttribute('src', url);
        return s;
    },
    embed: function(el) {
        var uEmbedCallback = el.callback;
        var tempId = Math.floor(Math.random() * 1000) + 1;
        var responseContainer = [];
        window[uEmbedCallback] = function(response) {
            responseContainer.tempId = [response];
        };
        var remoteScript = this.getRemoteScript(el.url);
        var head = this.head();
        head.appendChild(remoteScript);
        remoteScript.addEventListener('load', function() {
            var json = responseContainer.tempId[0];
            var themeVarsArray = el.themeVars.split(',');
            var countVars = themeVarsArray.length;
            for (var i = 0; i < countVars; i++) {
                var jsonElem = themeVarsArray[i];
                var find = new RegExp('{' + uEmbed.escRegExp(jsonElem) + '}', 'g');
                var repl = eval('json.' + jsonElem);
                // Flickr specific filter
                if (repl == null && json.provider_name == "Flickr") {
                    repl = json.thumbnail_url;
                }
                if (/_s.jpg/i.test(repl)) {
                    repl = repl.replace(/_s\.jpg/g, '.jpg');
                }
                el.theme = el.theme.replace(find, repl);
            }
            document.getElementById(el.containerID).innerHTML = el.theme;
            if (typeof el.afterLoad !== "undefined") {
                uEmbed.afterLoadScript(el.afterLoad);
            }
        });
    },
    load: function(el) {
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
            // Append CSS
            var uEmbedCSS = document.createElement('link');
            uEmbedCSS.setAttribute('type', 'text/css');
            uEmbedCSS.setAttribute('rel', 'stylesheet');
            uEmbedCSS.setAttribute('href', this.cssFile);
            var head = this.head();
            head.appendChild(uEmbedCSS);
            // Redefine dimensions to the base minimum
            el.width = 320;
            el.height = 180;
        }
        var b = document.getElementsByTagName('body')[0];
        if (el.context) {
            if (document.querySelector('.' + el.context)) {
                b = document.querySelector('.' + el.context);
            }
        }
        var bText = b.innerHTML;

        // Loop through any uEmbed tags
        var counter = 1;
        var matches = bText.matchAll(re); // Works on browsers released in 2019 or later (=no IE support)
        for (const match of matches) {
            var mediaURL = this.trim(match[1]).replace(/\s+/g, '');
            var repElem = lb + match[1] + rb;
            var containerID = 'uEmbedContainerID' + counter;
            var callback = 'uEmbedCB' + counter;
            // Fix URLs without the http or https protocol
            if (mediaURL.indexOf("http") != 0) {
                mediaURL = 'https://' + mediaURL;
            }
            // YouTube
            if (/youtube.com/i.test(mediaURL)) {
                var ytVideoID = mediaURL.replace(/(.*)youtube.com\/watch\?v\=(.*)/i, '$2');
                ytVideoID = ytVideoID.split("&")[0];
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedVideoContainer"><iframe width="' + el.width + '" height="' + el.height + '" src="https://www.youtube.com/embed/' + ytVideoID + '?fs=1&wmode=transparent" frameborder="0" allowfullscreen></iframe></div>');
                console.info('uEmbed triggered for: ' + mediaURL);
            }
            // YouTube (short URL version)
            else if (/youtu.be/i.test(mediaURL)) {
                var ytsVideoID = mediaURL.replace(/(.*)youtu.be\/(.*)/i, '$2');
                ytsVideoID = ytsVideoID.split("&")[0];
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedVideoContainer"><iframe width="' + el.width + '" height="' + el.height + '" src="https://www.youtube.com/embed/' + ytsVideoID + '?fs=1&wmode=transparent" frameborder="0" allowfullscreen></iframe></div>');
                console.info('uEmbed triggered for: ' + mediaURL);
            }
            // Vimeo
            else if (/vimeo.com/i.test(mediaURL)) {
                // Example endpoint: https://vimeo.com/api/oembed.json?url=https://vimeo.com/12887451
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedVideoContainer">' + mediaURL + '</div>');
                uEmbed.embed({
                    'url': 'https://vimeo.com/api/oembed.json?url=' + mediaURL + '&width=' + el.width + '&height=' + el.height + '&callback=' + callback,
                    'callback': callback,
                    'containerID': containerID,
                    'theme': '{html}<br /><a class="uEmbedVideoCaption" href="' + mediaURL + '" target="_blank">{title}</a>',
                    'themeVars': 'html,title'
                });
                console.info('uEmbed triggered for: ' + mediaURL);
            }
            // Dailymotion
            else if (/dailymotion.com/i.test(mediaURL)) {
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedVideoContainer">' + mediaURL + '</div>');
                uEmbed.embed({
                    'url': 'https://www.dailymotion.com/services/oembed?format=json&url=' + mediaURL + '&maxwidth=' + el.width + '&maxheight=' + el.height + '&wmode=transparent&callback=' + callback,
                    'callback': callback,
                    'containerID': containerID,
                    'theme': '{html}<br /><a class="uEmbedVideoCaption" href="' + mediaURL + '" target="_blank">{title}</a>',
                    'themeVars': 'html,title'
                });
                console.info('uEmbed triggered for: ' + mediaURL);
            }
            // SoundCloud
            else if (/soundcloud.com/i.test(mediaURL)) {
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedAudioContainer">' + mediaURL + '</div>');
                uEmbed.embed({
                    'url': 'https://soundcloud.com/oembed?format=js&iframe=true&url=' + mediaURL + '&maxwidth=' + el.width + '&maxheight=166&callback=' + callback,
                    'callback': callback,
                    'containerID': containerID,
                    'theme': '{html}<br /><a class="uEmbedAudioCaption" href="' + mediaURL + '" target="_blank">{title}</a>',
                    'themeVars': 'html,title'
                });
                console.info('uEmbed triggered for: ' + mediaURL);
            }
            // Flickr
            else if (/flickr.com/i.test(mediaURL)) {
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedImageContainer">' + mediaURL + '</div>');
                uEmbed.embed({
                    'url': 'https://www.flickr.com/services/oembed/?format=json&jsoncallback=' + callback + '&url=' + mediaURL,
                    'callback': callback,
                    'containerID': containerID,
                    'theme': '<a class="uEmbedImageLink" title="' + uEmbed.htmlentities('{title}') + '" href="' + mediaURL + '" target="_blank"><img width="' + el.width + '" height="auto" src="{url}" alt="' + uEmbed.htmlentities('{title}') + '" /><br /><span class="uEmbedImageCaption">{title}</span></a>',
                    'themeVars': 'title,url'
                });
                console.info('uEmbed triggered for: ' + mediaURL);
            }
            // Instagram
            else if (/instagram.com/i.test(mediaURL)) {
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedMiscContainer" style="width:100%;max-width:658px;min-width:326px;margin:auto;"><blockquote class="instagram-media" data-instgrm-captioned data-instgrm-permalink="' + mediaURL + '" style="background:#fff;border:0;border-radius:3px;box-shadow:0 0 1px 0 rgba(0,0,0,0.5),0 1px 10px 0 rgba(0,0,0,0.15);margin:1px;max-width:658px;min-width:326px;padding:0;width:99.375%;width:-webkit-calc(100% - 2px);width:calc(100% - 2px);"></blockquote></div>');
                uEmbed.afterLoadScript('https://www.instagram.com/embed.js');
                console.info('uEmbed triggered for: ' + mediaURL);
            }
            // TikTok
            else if (/tiktok.com/i.test(mediaURL)) {
                if (mediaURL.indexOf('?') > 0) {
                    mediaURL = mediaURL.split('?')[0];
                }
                var ttMedia = mediaURL.split('/');
                var ttMediaUser = ttMedia[3];
                var ttMediaID = ttMedia.slice(-1);
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedMiscContainer" style="width:100%;max-width:605px;min-width:325px;margin:auto;"><blockquote class="tiktok-embed" cite="' + mediaURL + '" data-video-id="' + ttMediaID + '" style="max-width:605px;min-width:325px;"><section><a target="_blank" title="' + ttMediaUser + '" href="https://www.tiktok.com/' + ttMediaUser + '?refer=embed">' + ttMediaUser + '</a></section></blockquote></div>');
                uEmbed.afterLoadScript('https://www.tiktok.com/embed.js');
                console.info('uEmbed triggered for: ' + mediaURL);
            }
            // 500px
            else if (/500px.com/i.test(mediaURL)) {
                var fhpxURL = mediaURL.replace(/(.*)500px.com\/photo\/(.*)/i, '$2');
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedImageContainer">' + mediaURL + '</div>');
                uEmbed.embed({
                    'url': 'https://api.500px.com/v1/photos/' + fhpxURL + '.jsonp?consumer_key=SGzmQUXWfOzA282IVl51Hi71m35mGgO44itA2WwW&callback=' + callback,
                    'callback': callback,
                    'containerID': containerID,
                    'theme': '<a class="uEmbedImageLink" title="' + uEmbed.htmlentities('{photo.name}') + '" href="' + mediaURL + '" target="_blank"><img width="' + el.width + '" height="auto" src="{photo.image_url}" alt="' + uEmbed.htmlentities('{photo.name}') + '" /><br /><span class="uEmbedImageCaption">{photo.name}</span></a>',
                    'themeVars': 'photo.image_url,photo.name'
                });
                console.info('uEmbed triggered for: ' + mediaURL);
            }
            // imgur.com (pics & albums)
            else if (/imgur.com/i.test(mediaURL)) {
                if (mediaURL.indexOf('imgur.com/a/') > 0) {
                    var imgurAlbumURL = mediaURL.replace(/(.*)imgur.com\/a\/(.*)/i, '$2');
                    if (imgurAlbumURL.indexOf('#') > 0) {
                        imgurAlbumURL = imgurAlbumURL.split('#')[0];
                    }
                    bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedMediaContainer"><iframe width="' + el.width + '" height="' + el.width + '" src="https://imgur.com/a/' + imgurAlbumURL + '/embed" frameborder="0"></iframe></div>');
                } else {
                    var imgurPicURL = mediaURL.replace(/(.*)imgur.com\/(.*)/i, '$2');
                    bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedImageContainer"><a class="uEmbedImageLink" href="' + mediaURL + '" target="_blank"><img width="' + el.width + '" height="auto" src="https://i.imgur.com/' + imgurPicURL + '.jpg" alt="Hosted by imgur.com" /></a></div>');
                }
                console.info('uEmbed triggered for: ' + mediaURL);
            }
            // Twitter (tweets)
            else if (/\/\/twitter.com\/(.*)\/status\//i.test(mediaURL)) {
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedMiscContainer">' + mediaURL + '</div>');
                uEmbed.embed({
                    'url': 'https://api.twitter.com/1/statuses/oembed.json?url=' + mediaURL + '&omit_script=true&callback=' + callback,
                    'callback': callback,
                    'containerID': containerID,
                    'theme': '{html}',
                    'themeVars': 'html',
                    'afterLoad': 'https://platform.twitter.com/widgets.js'
                });
                console.info('uEmbed triggered for: ' + mediaURL);
            } else if (/facebook.com\/watch\//i.test(mediaURL)) {
                var fbVideoID = mediaURL.replace(/(.*)facebook.com\/watch\/\?v\=(.*)/i, '$2');
                fbVideoID = fbVideoID.split("&")[0];
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedVideoContainer"><iframe src="https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent('https://www.facebook.com/watch/?v=' + fbVideoID) + '&show_text=0&width=' + el.width + '" width="' + el.width + '" height="' + el.height + '" allowfullscreen="true" frameborder="0" scrolling="no"></iframe></div>');
                console.info('uEmbed triggered for: ' + mediaURL);
            } else if (/facebook.com/i.test(mediaURL)) {
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedVideoContainer"><iframe src="https://www.facebook.com/plugins/post.php?href=' + encodeURIComponent(mediaURL) + '&show_text=true&width=' + el.width + '&height=' + el.height + '" width="' + el.width + '" height="' + el.height + '" style="border:none;overflow:hidden" scrolling="no" frameborder="0" allowTransparency="true" allow="encrypted-media"></iframe></div>');
                console.info('uEmbed triggered for: ' + mediaURL);
            } else if (/giphy.com/i.test(mediaURL)) {
                var giphyMediaID = mediaURL.replace(/(.*)giphy.com\/(.*)/i, '$2');
                giphyMediaID = giphyMediaID.split("-");
                giphyMediaID = giphyMediaID[giphyMediaID.length - 1];
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedMediaContainer"><iframe width="' + el.width + '" height="' + el.height + '" src="https://giphy.com/embed/' + giphyMediaID + '" frameBorder="0" class="giphy-embed" allowFullScreen></iframe></div>');
                console.info('uEmbed triggered for: ' + mediaURL);
            }
            counter++;
        }
        b.innerHTML = bText;
    }
};

(function() {
    // Init
    var uEmbedFilename = 'uembed.js';

    var mResponsive = uEmbed.getVars(uEmbedFilename, 'r');
    var mWidth = uEmbed.getVars(uEmbedFilename, 'w');
    var mHeight = uEmbed.getVars(uEmbedFilename, 'h');
    var mClass = uEmbed.getVars(uEmbedFilename, 'c');
    var mBrackets = uEmbed.getVars(uEmbedFilename, 'b');
    var mContext = uEmbed.getVars(uEmbedFilename, 'context');

    if (typeof mResponsive === "undefined") mResponsive = 1;
    if (typeof mWidth === "undefined") mWidth = 320;
    if (typeof mHeight === "undefined") mHeight = mWidth * (9 / 16);
    if (typeof mClass === "undefined") mClass = 'uEmbedContainer';
    if (typeof mBrackets === "undefined") mBrackets = 'curly';
    if (typeof mContext === "undefined") mContext = '';

    uEmbed.load({
        'width': mWidth,
        'height': mHeight,
        'containerClass': mClass,
        'brackets': mBrackets,
        'responsive': mResponsive,
        'context': mContext
    });
})();
