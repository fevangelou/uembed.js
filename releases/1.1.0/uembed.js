/**
 * @version     1.1.0 (2020.03.03)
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
    cssFile: 'https://services.nuevvo.net/uembed/uembed.css?t=20200303',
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
        var fc = new RegExp("<!--([\\s\\S]+?)-->","gm");
        mc = fc.exec(str);
        var mcl = mc.length;
        if(mcl>0){
            for (var i=0; i < mcl; i++) {
                str = str.replace(mc[i], '');
            }
        }
        return str;
    },
    hash: function(str) {
        var h = 0, sl = str.length;
        for (var i = 0; i < sl; i++) {
            h += str.charCodeAt(i);
        }
        return h;
    },
    afterLoadScript: function(url) {
        /*
        var sIdentifier = 'uEmbedAfterLoadScript_'+uEmbed.hash(url);
        if(typeof window[sIdentifier] === "undefined"){
            var als = this.getRemoteScript(url);
            var b = document.getElementsByTagName('body')[0];
            b.appendChild(als);
            window[sIdentifier] = true;
        } else {
            window[sIdentifier] = false;
        }
        */
        var als = this.getRemoteScript(url);
        var b = document.getElementsByTagName('body')[0];
        b.appendChild(als);
    },
    /*
    getHTTPObject: function() {
        var xhr = false;
        if (window.XMLHttpRequest) {
            xhr = new XMLHttpRequest();
        } else if (window.ActiveXObject) {
            try {
                xhr = new ActiveXObject("Msxml2.XMLHTTP");
            } catch (e) {
                try {
                    xhr = new ActiveXObject("Microsoft.XMLHTTP");
                } catch (e) {
                    xhr = false;
                }
            }
        }
        return xhr;
    },
    ajax: function(el) {
        var request = this.getHTTPObject();
        if (request) {
            request.open("GET", el.file, true);
            request.onreadystatechange = function() {
                uEmbed.ajaxCB(request, el.containerID, el.theme, el.themeVars);
            };
            request.send(null);
        }
    },
    ajaxCB: function(request, container, theme, themeVars) {
        if (request.readyState == 4) {
            if (request.status == 200 || request.status == 304) {
                var json = eval('(' + request.responseText + ')');
                var themeVarsArray = themeVars.split(',');
                var countVars = themeVarsArray.length;
                for (var i = 0; i < countVars; i++) {
                    var jsonElem = themeVarsArray[i];
                    var find = new RegExp('{' + uEmbed.escRegExp(jsonElem) + '}', 'g');
                    var repl = eval('json.' + jsonElem);
                    theme = theme.replace(find, repl);
                }
                document.getElementById(container).innerHTML = theme;
                if(typeof el.afterLoad !== "undefined"){
                    uEmbed.afterLoadScript(el.afterLoad);
                }
            }
        }
    },
    */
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
        remoteScript.onload = function() {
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
                if(/_s.jpg/i.test(repl)){
                    repl = repl.replace(/_s\.jpg/g, '.jpg');
                }
                el.theme = el.theme.replace(find, repl);
            };
            document.getElementById(el.containerID).innerHTML = el.theme;
            if(typeof el.afterLoad !== "undefined"){
                uEmbed.afterLoadScript(el.afterLoad);
            }
        }
    },
    load: function(el) {
        switch (el.brackets) {
            case 'square':
                var re = /\[([^\]]+)\]/g;
                var lb = '[';
                var rb = ']';
                break;
            case 'parentheses':
                var re = /\(([^\)]+)\)/g;
                var lb = '(';
                var rb = ')';
                break;
            case 'curly':
            default:
                var re = /{([^}]+)}/g;
                var lb = '{';
                var rb = '}';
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
        //var bText = (b.innerText || b.textContent);
        var bText = b.innerHTML;

        // Clean HTML comments
        //bText = uEmbed.cleanupComments(bText);

        // Loop through any uEmbed tags
        var contents;
        var counter = 1;
        while (contents = re.exec(bText)) {
            var mediaURL = this.trim(contents[1]).replace(/\s+/g, '');
            var repElem = lb + contents[1] + rb;
            var containerID = 'uEmbedContainerID' + counter;
            var callback = 'uEmbedCB' + counter;
            // Fix URLs without the http or https protocol
            if (mediaURL.indexOf("http") != 0) {
                mediaURL = 'https://' + mediaURL;
                //continue;
            }
            // YouTube
            if (/youtube.com/i.test(mediaURL)) {
                var ytVideoID = mediaURL.replace(/(.*)youtube.com\/watch\?v\=(.*)/i, '$2');
                ytVideoID = ytVideoID.split("&")[0];
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedVideoContainer"><iframe width="' + el.width + '" height="' + el.height + '" src="https://www.youtube.com/embed/' + ytVideoID + '?fs=1&wmode=transparent" frameborder="0" allowfullscreen></iframe></div>');
            }
            // YouTube (short URL version)
            else if (/youtu.be/i.test(mediaURL)) {
                var ytsVideoID = mediaURL.replace(/(.*)youtu.be\/(.*)/i, '$2');
                ytsVideoID = ytsVideoID.split("&")[0];
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedVideoContainer"><iframe width="' + el.width + '" height="' + el.height + '" src="https://www.youtube.com/embed/' + ytsVideoID + '?fs=1&wmode=transparent" frameborder="0" allowfullscreen></iframe></div>');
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
            }
            // Instagram
            else if (/instagram.com/i.test(mediaURL)) {
                /*
                // Direct iframe method
                var igPostID = mediaURL.replace(/(.*)instagram.com\/p\/(.*)\//i, '$2');
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedMiscContainer"><iframe width="' + el.width + '" height="' + el.height + '" src="https://www.instagram.com/p/' + igPostID + '/embed/" allowtransparency="true" allowfullscreen="true" frameborder="0"></iframe></div>');
                */

                /*
                // Instagram API method
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedMiscContainer" style="width:100%;max-width:540px;min-width:326px;margin:auto;"><blockquote class="instagram-media" data-instgrm-permalink="' + mediaURL + '" data-instgrm-version="12" style="background:#fff;border:0;border-radius:3px;box-shadow:0 0 1px 0 rgba(0,0,0,0.5),0 1px 10px 0 rgba(0,0,0,0.15);margin: 1px;max-width:540px;min-width:326px;padding:0;margin:auto;width:99.375%;width:-webkit-calc(100% - 2px);width:calc(100% - 2px);"></blockquote></div>');
                uEmbed.afterLoadScript('https://www.instagram.com/embed.js');
                */

                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedMiscContainer" style="width:100%;max-width:658px;min-width:326px;margin:auto;">' + mediaURL + '</div>');
                uEmbed.embed({
                    'url': 'https://json2jsonp.com/?callback='+callback+'&url='+encodeURIComponent('https://api.instagram.com/oembed/?url=' + encodeURIComponent(mediaURL)),
                    'callback': callback,
                    'containerID': containerID,
                    'theme': '{html}',
                    'themeVars': 'html',
                    'afterLoad': 'https://www.instagram.com/embed.js'
                });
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
            }
            // imgur.com (pics & albums)
            else if (/imgur.com/i.test(mediaURL)) {
                if(mediaURL.indexOf('imgur.com/a/')>0){
                    var imgurAlbumURL = mediaURL.replace(/(.*)imgur.com\/a\/(.*)/i, '$2');
                    if(imgurAlbumURL.indexOf('#')>0){
                        imgurAlbumURL = imgurAlbumURL.split('#')[0];
                    }
                    bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedMediaContainer"><iframe width="' + el.width + '" height="' + el.width + '" src="https://imgur.com/a/' + imgurAlbumURL + '/embed" frameborder="0"></iframe></div>');
                } else {
                    var imgurPicURL = mediaURL.replace(/(.*)imgur.com\/(.*)/i, '$2');
                    bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedImageContainer"><a class="uEmbedImageLink" href="' + mediaURL + '" target="_blank"><img width="' + el.width + '" height="auto" src="https://i.imgur.com/'+imgurPicURL+'.jpg" alt="Hosted by imgur.com" /></a></div>');
                }
            }
            // Twitter (tweets)
            else if (/\/\/twitter.com\/(.*)\/status\//i.test(mediaURL)) {
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedMiscContainer">' + mediaURL + '</div>');
                uEmbed.embed({
                    //'url': 'https://api.twitter.com/1/statuses/oembed.json?url=' + mediaURL + '&omit_script=true&callback=' + callback,
                    'url': 'https://json2jsonp.com/?callback='+callback+'&url='+encodeURIComponent('https://publish.twitter.com/oembed?omit_script=true&url=' + encodeURIComponent(mediaURL)),
                    'callback': callback,
                    'containerID': containerID,
                    'theme': '{html}',
                    'themeVars': 'html',
                    'afterLoad': 'https://platform.twitter.com/widgets.js'
                });
            }
            else if (/facebook.com\/watch\//i.test(mediaURL)) {
                var fbVideoID = mediaURL.replace(/(.*)facebook.com\/watch\/\?v\=(.*)/i, '$2');
                fbVideoID = fbVideoID.split("&")[0];
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedVideoContainer"><iframe src="https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent('https://www.facebook.com/watch/?v=' + fbVideoID) + '&show_text=0&width=' + el.width + '" width="' + el.width + '" height="' + el.height + '" allowfullscreen="true" frameborder="0" scrolling="no"></iframe></div>');
            }
            else if (/facebook.com/i.test(mediaURL)) {
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedVideoContainer"><iframe src="https://www.facebook.com/plugins/post.php?href=' + encodeURIComponent(mediaURL) + '&show_text=true&width=' + el.width + '&height=' + el.height +'" width="' + el.width + '" height="' + el.height + '" style="border:none;overflow:hidden" scrolling="no" frameborder="0" allowTransparency="true" allow="encrypted-media"></iframe></div>');
            }
            else if (/megatv.com/i.test(mediaURL)) {
                var mVideoID = mediaURL.replace(/(.*)megatv.com\/(.*)(p|pubid)\=(.*)/i, '$4');
                bText = bText.replace(repElem, '<div id="' + containerID + '" class="' + el.containerClass + ' uEmbedVideoContainer"><iframe width="' + el.width + '" height="' + el.height + '" src="https://www.megatv.com/embed/?p=' + mVideoID + '" frameborder="0" scrolling="no" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture allowfullscreen" allowfullscreen></iframe></div>');
            }
            // Increase the counter
            counter++;
        }
        b.innerHTML = bText;
    }
};

// Init
//document.addEventListener("DOMContentLoaded", function(event) {
    var mResponsive = uEmbed.getVars('uembed.js', 'r');
    var mWidth = uEmbed.getVars('uembed.js', 'w');
    var mHeight = uEmbed.getVars('uembed.js', 'h');
    var mClass = uEmbed.getVars('uembed.js', 'c');
    var mBrackets = uEmbed.getVars('uembed.js', 'b');

    if (typeof mResponsive === "undefined") mResponsive = 1;
    if (typeof mWidth === "undefined") mWidth = 320;
    if (typeof mHeight === "undefined") mHeight = mWidth * (9 / 16);
    if (typeof mClass === "undefined") mClass = 'uEmbedContainer';
    if (typeof mBrackets === "undefined") mBrackets = 'curly';

    uEmbed.load({
        'width': mWidth,
        'height': mHeight,
        'containerClass': mClass,
        'brackets': mBrackets,
        'responsive': mResponsive
    });
//}
