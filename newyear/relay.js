/* 소원을 휴대폰에서 큰 화면으로 바로 넘기는 부분. 저장소도 서버도 없습니다.
   무료 공개 MQTT 중계 서버 여러 곳에 동시에 붙어서, 한 곳이 멈춰도 나머지로 갑니다.
   노스트르 중계 서버와 ntfy.sh는 443 포트라 막힌 와이파이에서도 대개 됩니다.
   휴대폰은 앞의 몇 곳에만 먼저 붙고, 답이 없으면 나머지에도 붙습니다(LATE).
   내용은 QR코드 주소의 # 뒤에 든 열쇠로 암호화합니다(# 뒤는 어느 서버에도 보내지지 않습니다). */
(function () {
  'use strict';
  var BROKERS = ['wss://mqtt.eclipseprojects.io:443/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 
    'nostr:wss://relay.primal.net', 'nostr:wss://nos.lol', 'nostr:wss://relay.damus.io', 'https://ntfy.sh'];
  var LATE = /nos\.lol|damus|ntfy/, dbg = function (u, m) { if (window.__rdbg) window.__rdbg(u, m); };
  var te = new TextEncoder(), td = new TextDecoder();

  function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = atob(s.replace(/-/g, '+').replace(/_/g, '/')); var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function rnd(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  function id(n) { return Array.from(rnd(n), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function newKey() { return b64(rnd(16)); }
  function validKey(k) { return /^[A-Za-z0-9_-]{22}$/.test(k || ''); }

  /* 글 다듬기: 보이지 않는 글자와 글자 위에 쌓는 기호를 빼고 길이를 맞춥니다. 화면에는 언제나 글자로만 넣습니다. */
  function clean(s, max) {
    s = String(s == null ? '' : s).normalize('NFC')
      .replace(/[\p{Cc}\u2028\u2029]+/gu, ' ')
      .replace(/[\u202A-\u202E\u2066-\u2069\u200B\u200E\u200F\uFEFF]/g, '')
      .replace(/(\p{M}{2})\p{M}+/gu, '$1')
      .replace(/\s+/g, ' ').trim();
    return Array.from(s).slice(0, max).join('').trim();
  }

  /* 열쇠 하나에서 방 이름과 암호를 만듭니다. */
  async function room(key) {
    var raw = unb64(key);
    var h = new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode('newyear-room:' + key)));
    var k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
    return {
      topic: 'nywish/' + Array.from(h.slice(0, 10), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''),
      seal: async function (dir, obj) {
        var iv = rnd(12), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: te.encode(dir) }, k, te.encode(JSON.stringify(obj))));
        var o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return o;
      },
      open: async function (dir, u8) {
        if (u8.length < 29 || u8.length > 2000) throw 0;
        return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.slice(0, 12), additionalData: te.encode(dir) }, k, u8.slice(12))));
      }
    };
  }

  /* 아주 작은 MQTT 3.1.1 클라이언트(QoS 0). 받았다는 답과 다시 보내기는 위에서 처리합니다. */
  function str(s) { var b = te.encode(s), o = new Uint8Array(2 + b.length); o[0] = b.length >> 8; o[1] = b.length & 255; o.set(b, 2); return o; }
  function pkt(head, parts) {
    var n = 0; parts.forEach(function (p) { n += p.length; });
    var len = [], x = n; do { var d = x % 128; x = Math.floor(x / 128); len.push(x ? d | 128 : d); } while (x);
    var o = new Uint8Array(1 + len.length + n); o[0] = head; o.set(len, 1); var at = 1 + len.length;
    parts.forEach(function (p) { o.set(p, at); at += p.length; }); return o;
  }

  function Conn(url, sub, onMsg, onState) {
    var ws, ready = false, tries = 0, timer, beat, last = 0, buf = new Uint8Array(0), dead = false;
    function set(v) { if (ready !== v) { ready = v; onState(); } }
    function drop() {
      clearInterval(beat); clearTimeout(timer); set(false);
      if (ws) { ws.onopen = ws.onclose = ws.onerror = ws.onmessage = null; try { ws.close(); } catch (e) {} ws = null; }
      if (!dead) timer = setTimeout(open, Math.min(15000, 1000 * Math.pow(2, tries++)) * (0.8 + Math.random() * 0.4));
    }
    function open() {
      clearTimeout(timer); if (dead) return; buf = new Uint8Array(0);
      try { ws = new WebSocket(url, 'mqtt'); } catch (e) { return drop(); }
      ws.binaryType = 'arraybuffer';
      timer = setTimeout(drop, 10000);
      ws.onopen = function () { ws.send(pkt(0x10, [str('MQTT'), new Uint8Array([4, 2, 0, 60]), str('ny' + id(9))])); };
      ws.onclose = ws.onerror = function (e) { dbg(url, 'close ' + e.code); drop(); };
      ws.onmessage = function (e) {
        last = Date.now(); var n = new Uint8Array(e.data), b = new Uint8Array(buf.length + n.length); b.set(buf); b.set(n, buf.length); buf = b;
        for (;;) {
          var i = 1, m = 1, len = 0, c; if (buf.length < 2) return;
          do { if (i >= buf.length) return; c = buf[i++]; len += (c & 127) * m; m *= 128; } while (c & 128 && i < 5);
          if (len > 20000) return drop();
          if (buf.length < i + len) return;
          var type = buf[0] >> 4, body = buf.slice(i, i + len); buf = buf.slice(i + len);
          if (type === 2) { if (body[1] !== 0) return drop(); ws.send(pkt(0x82, [new Uint8Array([0, 1]), str(sub), new Uint8Array([0])])); }
          else if (type === 9) {
            if (body[2] > 2) return drop();
            clearTimeout(timer); tries = 0; set(true); clearInterval(beat);
            beat = setInterval(function () { if (Date.now() - last > 50000) return drop(); try { ws.send(new Uint8Array([0xC0, 0])); } catch (x) { drop(); } }, 20000);
          } else if (type === 3) { var tl = body[0] << 8 | body[1]; onMsg(td.decode(body.slice(2, 2 + tl)), body.slice(2 + tl)); }
        }
      };
    }
    open();
    return {
      ready: function () { return ready; },
      send: function (topic, u8) { if (ready && ws && ws.readyState === 1) { try { ws.send(pkt(0x30, [str(topic), u8])); return true; } catch (e) {} } return false; },
      kick: function () { if (!ready && !dead) { tries = 0; drop(); } else if (ready && Date.now() - last > 45000) { tries = 0; drop(); } },
      close: function () { dead = true; drop(); }
    };
  }

  /* 예비 길: ntfy.sh (443 포트의 보통 웹 요청이라 막힌 와이파이에서도 대개 됩니다). 저장하지 않도록 cache=no 로 보냅니다. */
  function Ntfy(url, sub, onMsg, onState) {
    var ws, ready = false, tries = 0, timer, beat, last = 0, dead = false, name = function (t) { return t.replace(/\//g, '_'); };
    function set(v) { if (ready !== v) { ready = v; onState(); } }
    function drop() {
      clearTimeout(timer); clearInterval(beat); set(false);
      if (ws) { ws.onopen = ws.onclose = ws.onerror = ws.onmessage = null; try { ws.close(); } catch (e) {} ws = null; }
      if (!dead) timer = setTimeout(open, Math.min(20000, 1500 * Math.pow(2, tries++)) * (0.8 + Math.random() * 0.4));
    }
    function open() {
      clearTimeout(timer); if (dead) return;
      try { ws = new WebSocket(url.replace('https', 'wss') + '/' + name(sub) + '/ws'); } catch (e) { return drop(); }
      timer = setTimeout(drop, 10000);
      ws.onopen = function () { clearTimeout(timer); tries = 0; last = Date.now(); set(true); beat = setInterval(function () { if (Date.now() - last > 120000) drop(); }, 15000); };
      ws.onclose = ws.onerror = drop;
      ws.onmessage = function (e) {
        last = Date.now(); if (typeof e.data !== 'string' || e.data.length > 5000) return;
        try { var m = JSON.parse(e.data); if (m.event === 'message') onMsg(sub, unb64(m.message)); } catch (x) {}
      };
    }
    open();
    return {
      ready: function () { return ready; },
      send: function (topic, u8) { if (!ready) return false; fetch(url + '/' + name(topic) + '?cache=no&firebase=no', { method: 'POST', body: b64(u8) }).then(function (r) { if (!r.ok) r.text().then(function (x) { dbg(url, r.status + ' ' + x.slice(0, 160)); }); }).catch(function (e) { dbg(url, String(e)); }); return true; },
      kick: function () { if (!ready && !dead) { tries = 0; drop(); } else if (ready && Date.now() - last > 60000) { tries = 0; drop(); } },
      close: function () { dead = true; drop(); }
    };
  }

  /* 노스트르 중계 서버: 저장하지 않고 흘려보내는 종류(20000번대)로만 보냅니다. 서명 열쇠는 열 때마다 새로 만듭니다. */
  var KIND = 24913, signer = null;
  function sign() {
    if (!signer) signer = import('./vendor/noble-secp256k1.js').then(function (n) { var sk = rnd(32); return { n: n, sk: sk, pk: n.utils.bytesToHex(n.schnorr.getPublicKey(sk)) }; }).catch(function (e) { signer = null; throw e; });
    return signer;
  }
  async function event(topic, u8) {
    var g = await sign(), at = Math.floor((Date.now() + Relay.off) / 1000), tags = [['t', topic]], c = b64(u8);
    var h = new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(JSON.stringify([0, g.pk, at, KIND, tags, c]))));
    return { id: g.n.utils.bytesToHex(h), pubkey: g.pk, created_at: at, kind: KIND, tags: tags, content: c, sig: g.n.utils.bytesToHex(await g.n.schnorr.sign(h, g.sk)) };
  }
  function Nostr(url, sub, onMsg, onState) {
    var ws, ready = false, tries = 0, timer, beat, last = 0, dead = false;
    function set(v) { if (ready !== v) { ready = v; onState(); } }
    function drop() {
      clearTimeout(timer); clearInterval(beat); set(false);
      if (ws) { ws.onopen = ws.onclose = ws.onerror = ws.onmessage = null; try { ws.close(); } catch (e) {} ws = null; }
      if (!dead) timer = setTimeout(open, Math.min(20000, 1200 * Math.pow(2, tries++)) * (0.8 + Math.random() * 0.4));
    }
    function ask() { try { ws.send(JSON.stringify(['REQ', 'w', { kinds: [KIND], '#t': [sub], limit: 0 }])); } catch (e) { drop(); } }
    function open() {
      clearTimeout(timer); if (dead) return;
      try { ws = new WebSocket(url.slice(6)); } catch (e) { return drop(); }
      timer = setTimeout(drop, 12000); ws.onopen = ask;
      ws.onclose = ws.onerror = function (e) { dbg(url, 'close ' + e.code); drop(); };
      ws.onmessage = function (e) {
        last = Date.now(); if (typeof e.data !== 'string' || e.data.length > 8000) return;
        var m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m[0] === 'EVENT') { try { onMsg(sub, unb64(m[2].content)); } catch (x) {} }
        else if (m[0] === 'EOSE') { clearTimeout(timer); tries = 0; set(true); clearInterval(beat); beat = setInterval(function () { if (Date.now() - last > 75000) return drop(); ask(); }, 30000); }
        else if (m[0] === 'CLOSED') { dbg(url, e.data); drop(); }
        else dbg(url, e.data.slice(0, 200));
      };
    }
    open(); sign().catch(function () {});
    return {
      ready: function () { return ready; },
      send: function (topic, u8) { if (!ready) return false; event(topic, u8).then(function (ev) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(['EVENT', ev])); }).catch(function (e) { dbg(url, String(e)); }); return true; },
      kick: function () { if (!ready && !dead || Date.now() - last > 60000) { tries = 0; drop(); } },
      close: function () { dead = true; drop(); }
    };
  }

  /* 여러 길을 한꺼번에 씁니다. onMsg의 세 번째 값은 온 길의 번호이고, send에 넣으면 그 길로만 보냅니다. */
  function Net(sub, onMsg, onState, opt) {
    opt = opt || {}; var up = 0, cs = [];
    function state() { var n = cs.filter(function (c) { return c && c.ready(); }).length; if (n !== up) { up = n; onState(n); } }
    function add(u, i) { cs[i] = (/^https/.test(u) ? Ntfy : /^nostr/.test(u) ? Nostr : Conn)(u, sub, function (t, b) { onMsg(t, b, i); }, state); }
    var list = opt.only || BROKERS;
    list.forEach(function (u, i) { if (opt.late && LATE.test(u)) cs[i] = null; else add(u, i); });
    function kick() { if (!document.hidden) cs.forEach(function (c) { if (c) c.kick(); }); }
    addEventListener('online', kick); document.addEventListener('visibilitychange', kick);
    return {
      up: function () { return up; },
      which: function () { return cs.map(function (c) { return !!c && c.ready(); }); },
      send: function (t, u8, i) { return cs.filter(function (c, j) { return c && (i == null || i === j) && c.send(t, u8); }).length; },
      late: function () { list.forEach(function (u, i) { if (!cs[i]) add(u, i); }); },
      close: function () { removeEventListener('online', kick); document.removeEventListener('visibilitychange', kick); cs.forEach(function (c) { if (c) c.close(); }); }
    };
  }

  window.Relay = { off: 0, BROKERS: BROKERS, newKey: newKey, validKey: validKey, room: room, Net: Net, clean: clean, id: id, WISH: 80, NAME: 12 };
})();
