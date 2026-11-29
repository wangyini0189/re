// ==UserScript==
// @name         灯塔分级阅读 - 答案助手 v3
// @namespace    deltareading.answer
// @version      3.1
// @description  显示服务端下发的答案（选择题+填空题）。仅用于本人账号授权测试。
// @author       research
// @match        *://www.deltareading.com/*
// @match        *://deltareading.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';
    console.log('[delta-answer] v3.1 loaded on ' + location.href);

    var lastShownRid = null;

    function showAnswers(quiz, rid, source) {
        var html = '<div style="position:fixed;top:10px;right:10px;z-index:2147483647;width:420px;max-height:80vh;overflow-y:auto;background:#1e1e2e;color:#cdd6f4;font-size:13px;font-family:Microsoft YaHei;line-height:1.5;border:1px solid #45475a;border-radius:10px;box-shadow:0 4px 20px rgba(0,0,0,.4);padding:12px">';
        html += '<div style="font-weight:bold;font-size:15px;margin-bottom:8px;color:#89b4fa">📋 答案 (rId=' + rid + ' · ' + source + ')</div>';
        quiz.forEach(function (q, i) {
            var right = q.right || '';
            if (!right && q.comparison && q.comparison[0]) right = q.comparison[0][0] || '';
            if (!right) right = '?';
            var analysis = (q.analysis || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            var qtype = q.type === '1' ? '选择' : (q.type === '5' ? '填空' : q.type);
            html += '<div style="margin-bottom:10px;padding:8px;background:#313244;border-radius:6px">';
            html += '<div style="color:#f9e2af;font-weight:bold">第' + (i + 1) + '题 (' + qtype + ')：<span style="color:#a6e3a1;font-size:16px">' + right + '</span></div>';
            if (analysis) html += '<div style="color:#bac2de;margin-top:4px;font-size:12px">' + analysis.substring(0, 150) + '</div>';
            html += '</div>';
        });
        html += '</div>';
        var old = document.getElementById('delta-answer-panel');
        if (old) old.remove();
        var div = document.createElement('div');
        div.id = 'delta-answer-panel';
        div.innerHTML = html;
        if (document.body) document.body.appendChild(div);
    }

    function getRid() {
        var m = location.href.match(/articleId=(\d+)/);
        return m ? m[1] : null;
    }

    function post(url, body) {
        return fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            credentials: 'include',
            body: body
        }).then(function (r) { return r.json(); });
    }

    function fetchAndShow() {
        var rid = getRid();
        if (!rid) return;
        post('https://www.deltareading.com/index.php?c=lm&a=request', 'part=2&rId=' + rid + '&n=1')
            .then(function (d) {
                var qz = d && d.data && d.data.quiz;
                var has = Array.isArray(qz) && qz.some(function (q) {
                    return (q.right && String(q.right).trim()) || (q.comparison && q.comparison.length);
                });
                if (has) {
                    console.log('[delta-answer] answers from request');
                    showAnswers(qz, rid, 'request');
                    lastShownRid = rid;
                    return;
                }
                return post('https://www.deltareading.com/index.php?c=manage&a=requestPreview', 'part=2&rId=' + rid + '&n=1')
                    .then(function (d2) {
                        var qz2 = d2 && d2.data && d2.data.quiz;
                        if (Array.isArray(qz2)) {
                            console.log('[delta-answer] answers from requestPreview');
                            showAnswers(qz2, rid, 'requestPreview');
                            lastShownRid = rid;
                        }
                    });
            })
            .catch(function (e) {
                console.error('[delta-answer] fetch error:', e);
            });
    }

    // 拦截 XHR，页面自己请求题目时顺带显示
    var origOpen = XMLHttpRequest.prototype.open;
    var origSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url) { this._url = url; return origOpen.apply(this, arguments); };
    XMLHttpRequest.prototype.send = function () {
        var xhr = this;
        xhr.addEventListener('load', function () {
            var text = xhr.responseText || '';
            if (text.charAt(0) !== '{') return;
            try {
                var json = JSON.parse(text);
                var data = json && json.data;
                if (data && Array.isArray(data.quiz)) {
                    var has = data.quiz.some(function (q) {
                        return (q.right && String(q.right).trim()) || (q.comparison && q.comparison.length);
                    });
                    if (has) showAnswers(data.quiz, getRid() || '?', 'XHR');
                }
            } catch (e) {}
        });
        return origSend.apply(this, arguments);
    };

    // 页面加载后主动拉一次
    setTimeout(fetchAndShow, 1500);
    setTimeout(fetchAndShow, 4000);

    // SPA 路由切换也重新拉（点击文章不刷新页面时）
    var lastUrl = location.href;
    setInterval(function () {
        if (location.href !== lastUrl) {
            lastUrl = location.href;
            var rid = getRid();
            if (rid && rid !== lastShownRid) {
                setTimeout(fetchAndShow, 1200);
            }
        }
    }, 1000);

    console.log('[delta-answer] v3.1 ready');
})();
