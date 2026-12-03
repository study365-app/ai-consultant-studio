/* =============================================================================
   한국어 AI 티 지우개 — 진단·가드·비교 핵심 로직 (화면 없이 동작하는 순수 함수)
   브라우저에서는 window.ToneEraser, Node 테스트에서는 module.exports 로 씁니다.
   ============================================================================= */
(function (global) {
  'use strict';

  // ---------------------------------------------------------------------------
  // 1. AI 티 유형
  // ---------------------------------------------------------------------------
  var TYPES = {
    translationese: { label: '번역투', weight: 2, tip: '영어를 옮긴 듯한 표현입니다. 주어·동사를 바로 쓰면 자연스럽습니다.' },
    connective: { label: '상투 접속사', weight: 1.5, tip: '문장마다 붙는 접속사는 AI 글의 대표 신호입니다. 대부분 빼도 뜻이 통합니다.' },
    flowery: { label: '과한 미사여구', weight: 2, tip: '추상적인 칭찬·과장입니다. 실제로 한 일이나 숫자로 바꾸세요.' },
    list: { label: '1·2·3 나열', weight: 1.5, tip: '같은 모양의 항목을 기계적으로 늘어놓았습니다. 중요한 것만 문장으로 풀어 보세요.' },
    dash: { label: '긴 하이픈', weight: 2.5, tip: '한국어 글에서는 긴 하이픈(—)을 거의 쓰지 않습니다. 쉼표나 문장 나누기로 바꾸세요.' },
    contribution: { label: '"~를 통해 기여"형', weight: 2.5, tip: '"~를 통해 ~에 기여했습니다"는 AI 자소서의 단골 문장입니다. 무엇을 해서 무엇이 바뀌었는지로 쓰세요.' },
    summary: { label: '요약식 마무리', weight: 2, tip: '"결론적으로·이처럼"으로 다시 정리하는 마무리는 사람이 잘 쓰지 않습니다. 빼거나 마지막 사실로 끝내세요.' },
    chatbot: { label: '챗봇 말투·서식', weight: 2.5, tip: '챗봇 답변의 인사말·마크다운 흔적입니다. 지우고 본문만 남기세요.' }
  };
  var TYPE_ORDER = ['translationese', 'connective', 'flowery', 'list', 'dash', 'contribution', 'summary', 'chatbot'];

  // 문장 시작 위치(줄 처음 또는 마침표 뒤)
  var SOS = '(?:^|(?<=[.!?…。]\\s{0,3})|(?<=[.!?…。]["”’)]\\s{0,3}))';
  function startRe(words, flags) {
    return new RegExp(SOS + '\\s*(' + words + ')(?=[,，\\s])', flags || 'gm');
  }

  var RULES = [
    // 번역투
    { type: 'translationese', re: /(?:을|를)\s?통(?:해서|해|하여)(?![^.!?\n]{0,40}(?:기여|이바지|도모|제고))/g },
    { type: 'translationese', re: /(?:함|하는\s?데|에)\s?있어(?:서)?(?:의)?/g },
    { type: 'translationese', re: /되어(?:지|진|져)[가-힣]*/g },
    { type: 'translationese', re: /(?:하는|한|할)\s?것이\s?(?:중요|필요|바람직)(?:합니다|하다|해요)/g },
    { type: 'translationese', re: /(?:것은|것이)\s?사실(?:입니다|이다)/g },
    { type: 'translationese', re: /(?:을|를)\s?가지고\s?있(?:습니다|다|는|어요|으며|고)/g },
    { type: 'translationese', re: /(?<![가-힣])[가-힣]{0,12}함으로써/g },
    { type: 'translationese', re: /(?:에|에게)\s?의(?:해|하여|한)\s/g },
    { type: 'translationese', re: /(?:을|를)\s?의미(?:합니다|한다|해요)/g },
    { type: 'translationese', re: /(?:라는|이라는)\s?점에서/g },
    { type: 'translationese', re: /측면에서/g },
    { type: 'translationese', re: /(?:을|를)\s?제공(?:합니다|한다|해\s?드립니다)/g },
    { type: 'translationese', re: /(?:하는|한)\s?데\s?(?:중요한|핵심적인)\s?역할을\s?(?:합니다|한다|했습니다)/g },
    // 상투 접속사(문장 첫머리)
    { type: 'connective', re: startRe('또한|더불어|게다가|뿐만\\s?아니라|아울러|나아가|이와\\s?더불어|이에\\s?더해|무엇보다도?|특히나?|한편|그뿐만\\s?아니라|이를\\s?통해|이를\\s?바탕으로') },
    // 과한 미사여구
    { type: 'flowery', re: /혁신적(?:인|으로)?|획기적(?:인|으로)?|탁월한|뛰어난\s?역량|시너지(?:를|가|효과)?|극대화|다채로운|무궁무진한|압도적(?:인|으로)?|열정적(?:인|으로)?|원활한|중추적(?:인)?|핵심적인\s?역할|새로운\s?지평|한\s?단계\s?(?:더\s?)?도약|패러다임|게임\s?체인저|가치를\s?창출|깊이\s?있는\s?통찰|폭넓은\s?(?:경험|시각)|풍부한\s?경험|귀사의\s?발전|최선을\s?다하겠습니다|최선을\s?다해|최선의\s?노력|선사(?:해|합니다|하는)|그야말로|인사이트를\s?도출|소중한\s?(?:경험|자산|기회)|여정(?:을|이|에서)?|매력적인|놀라운|완벽한|필수적(?:인|입니다)/g },
    // 1·2·3 나열 (첫째·둘째·셋째)
    // "첫째," 처럼 쉼표가 붙은 나열만 잡는다("셋째 문장도"는 평범한 서수)
    { type: 'list', re: new RegExp(SOS + '\\s*((?:첫째|둘째|셋째|넷째|다섯째)(?:로)?|마지막으로)(?=\\s?,)', 'gm') },
    // 긴 하이픈
    { type: 'dash', re: /\s?[—–―]\s?/g },
    // ~를 통해 기여형
    { type: 'contribution', re: /(?:을|를)\s?통(?:해서|해|하여)[^.!?\n]{0,40}(?:기여|이바지|도모|제고)(?:했|하였|하고|하는|할|합|하겠|함)[가-힣]*/g },
    { type: 'contribution', re: /(?:에|에도)\s?(?:(?:크게|많이|적극|일정\s?부분)\s?)?(?:기여|이바지|일조)(?:했|하였|하고자|하겠|할\s?수\s?있|한다는|했다는)[가-힣]*/g },
    { type: 'contribution', re: /(?:역량|능력)을\s?(?:함양|배양|키울\s?수\s?있었|기를\s?수\s?있었)[가-힣]*/g },
    { type: 'contribution', re: /(?:계기|발판|밑거름)(?:가|이)?\s?(?:되었|됐|될|되어)[가-힣]*/g },
    { type: 'contribution', re: /성장할\s?수\s?있었습니다/g },
    // 요약식 마무리
    { type: 'summary', re: startRe('결론적으로|요약하자면|요약하면|요컨대|종합하면|종합적으로|정리하자면|정리하면|이처럼|이렇듯|이와\\s?같이|결국|궁극적으로|앞으로도') },
    { type: 'summary', re: /도움이\s?(?:되셨|되었)(?:길|기를|으면)\s?바랍니다|기대해\s?봅니다|라고\s?할\s?수\s?있(?:습니다|겠습니다)/g },
    // 챗봇 말투·서식
    { type: 'chatbot', re: /^(?:물론입니다|좋습니다|네,\s?알겠습니다|알겠습니다|좋은\s?질문입니다)[!.,]?/gm },
    { type: 'chatbot', re: /(?:궁금한\s?점이?\s?있으시면|더\s?필요하신\s?(?:부분|내용)이?\s?있으시면)[^.!?\n]*[.!?]?/g },
    { type: 'chatbot', re: /\*\*[^*\n]{1,60}\*\*|^#{1,6}\s/gm }
  ];

  // ---------------------------------------------------------------------------
  // 2. 진단
  // ---------------------------------------------------------------------------
  function countChars(text) {
    return String(text || '').replace(/\s+/g, '').length;
  }

  // 3줄 이상 같은 모양으로 이어지는 목록(1. 2. 3. / - / • / ①)
  function detectListBlocks(text) {
    var spans = [];
    var lines = String(text).split('\n');
    var offset = 0;
    var run = [];
    var marker = /^(\s*)((?:\d{1,2}[.)]|[-*•·▪◦]|[①-⑳]))\s+/;
    function flush() {
      if (run.length >= 3) run.forEach(function (r) { spans.push({ start: r.start, end: r.end, type: 'list' }); });
      run = [];
    }
    lines.forEach(function (line) {
      var m = marker.exec(line);
      if (m) {
        var s = offset + m[1].length;
        run.push({ start: s, end: s + m[2].length });
      } else if (line.trim()) {
        flush();
      }
      offset += line.length + 1;
    });
    flush();
    return spans;
  }

  function rawMatches(text) {
    var found = [];
    RULES.forEach(function (rule) {
      rule.re.lastIndex = 0;
      var m;
      while ((m = rule.re.exec(text)) !== null) {
        if (!m[0]) { rule.re.lastIndex++; continue; }
        var start = m.index;
        var str = m[0];
        // 앞 공백은 하이라이트에서 뺀다
        var lead = str.length - str.replace(/^\s+/, '').length;
        var trail = str.length - str.replace(/\s+$/, '').length;
        if (rule.type === 'dash') { lead = 0; trail = 0; }
        if (str.length - lead - trail <= 0) continue;
        found.push({ start: start + lead, end: start + str.length - trail, type: rule.type });
      }
    });
    return found.concat(detectListBlocks(text));
  }

  // 겹치는 구간은 먼저 시작하고 더 긴 쪽을 남긴다. 같은 자리면 가중치가 큰 유형을 남긴다.
  function mergeSpans(list) {
    var sorted = list.slice().sort(function (a, b) {
      return a.start - b.start || (b.end - b.start) - (a.end - a.start) || TYPES[b.type].weight - TYPES[a.type].weight;
    });
    var out = [];
    sorted.forEach(function (s) {
      var last = out[out.length - 1];
      if (last && s.start < last.end) {
        if (s.end > last.end && s.type === last.type) last.end = s.end;
        return;
      }
      out.push({ start: s.start, end: s.end, type: s.type });
    });
    return out;
  }

  function scoreFrom(spans, text) {
    var chars = Math.max(countChars(text), 150);
    var weight = spans.reduce(function (sum, s) { return sum + TYPES[s.type].weight; }, 0);
    var density = weight * 1000 / chars;
    return Math.max(0, Math.min(100, Math.round(100 * (1 - Math.exp(-density / 14)))));
  }

  function scoreLabel(score) {
    if (score >= 60) return { level: 'high', text: 'AI 티가 많이 납니다' };
    if (score >= 30) return { level: 'mid', text: 'AI 티가 조금 납니다' };
    if (score > 0) return { level: 'low', text: '거의 사람 글 같습니다' };
    return { level: 'none', text: '찾은 AI 티가 없습니다' };
  }

  function detect(text) {
    text = String(text || '');
    var spans = mergeSpans(rawMatches(text)).map(function (s) {
      return { start: s.start, end: s.end, type: s.type, label: TYPES[s.type].label, tip: TYPES[s.type].tip, match: text.slice(s.start, s.end) };
    });
    var counts = {};
    TYPE_ORDER.forEach(function (t) { counts[t] = 0; });
    spans.forEach(function (s) { counts[s.type] += 1; });
    var score = text.trim() ? scoreFrom(spans, text) : 0;
    return { spans: spans, counts: counts, total: spans.length, score: score, label: scoreLabel(score), chars: countChars(text) };
  }

  // ---------------------------------------------------------------------------
  // 3. 하이라이트 HTML
  // ---------------------------------------------------------------------------
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function highlightHtml(text, spans) {
    text = String(text || '');
    var html = '';
    var pos = 0;
    (spans || []).forEach(function (s, i) {
      if (s.start < pos) return;
      html += escapeHtml(text.slice(pos, s.start));
      var info = TYPES[s.type] || { label: '', tip: '' };
      html += '<mark class="ai-mark ai-' + s.type + '" data-span="' + i + '" title="' + escapeHtml(info.label + ' · ' + info.tip) + '">' +
        escapeHtml(text.slice(s.start, s.end)) + '</mark>';
      pos = s.end;
    });
    html += escapeHtml(text.slice(pos));
    return html;
  }

  // ---------------------------------------------------------------------------
  // 4. 문장 나누기 · 표시된 문장 고르기 · 부분 교체
  // ---------------------------------------------------------------------------
  function splitSentences(text) {
    text = String(text || '');
    var out = [];
    var re = /[^.!?…。\n]*(?:[.!?…。]+["”’)]?|\n|$)/g;
    var m;
    while ((m = re.exec(text)) !== null) {
      if (m.index === re.lastIndex) { re.lastIndex++; if (re.lastIndex > text.length) break; continue; }
      var raw = m[0];
      var lead = raw.length - raw.replace(/^\s+/, '').length;
      var body = raw.replace(/\s+$/, '');
      if (body.length - lead > 0) out.push({ start: m.index + lead, end: m.index + body.length, text: body.slice(lead) });
    }
    return out;
  }

  function flaggedSentences(text, spans) {
    var sentences = splitSentences(text);
    var picked = [];
    sentences.forEach(function (s) {
      var hits = (spans || []).filter(function (sp) { return sp.start < s.end && sp.end > s.start; });
      if (hits.length) {
        picked.push({ start: s.start, end: s.end, text: s.text, types: hits.map(function (h) { return h.type; }).filter(function (t, i, a) { return a.indexOf(t) === i; }) });
      }
    });
    return picked;
  }

  // 두 문장이 얼마나 같은 말로 이뤄졌는지(글자 두 개씩 묶어 겹치는 비율, 0~1)
  function similarity(a, b) {
    function grams(t) {
      var s = String(t || '').replace(/[^가-힣A-Za-z0-9]/g, '');
      var m = {};
      for (var i = 0; i < s.length - 1; i++) { var g = s.slice(i, i + 2); m[g] = (m[g] || 0) + 1; }
      return { m: m, n: Math.max(0, s.length - 1) };
    }
    var A = grams(a), B = grams(b);
    if (!A.n || !B.n) return A.n === B.n ? 1 : 0;
    var hit = 0;
    Object.keys(A.m).forEach(function (g) { if (B.m[g]) hit += Math.min(A.m[g], B.m[g]); });
    return 2 * hit / (A.n + B.n);
  }

  // fixes: [{ start, end, text }] — 뒤에서부터 바꿔 앞 구간의 위치가 흔들리지 않게 한다.
  // 겹치는 구간은 버린다(같은 문장을 두 번 바꾸면 이미 바뀐 위치에 덮어써 글이 깨진다).
  function applyFixes(text, fixes) {
    var src = String(text || '');
    var out = src;
    var floor = Infinity;
    (fixes || []).slice().sort(function (a, b) { return b.start - a.start || b.end - a.end; }).forEach(function (f) {
      if (!f || typeof f.text !== 'string') return;
      var s = Number(f.start), e = Number(f.end);
      if (!(s >= 0) || !(e <= src.length) || s > e || e > floor) return;
      out = out.slice(0, s) + f.text + out.slice(e);
      floor = s;
    });
    return out;
  }

  // ---------------------------------------------------------------------------
  // 5. 분량·조사 가드
  // ---------------------------------------------------------------------------
  var PARTICLE_RE = /[가-힣](?:은|는|이|가|을|를|에게|에서|에|의|으로|로|와|과|도|만|까지|부터|처럼|보다|한테|께서)(?=[\s,.!?"'”’)]|$)/g;

  function particleDensity(text) {
    var words = String(text || '').match(/[가-힣]+/g) || [];
    if (!words.length) return 0;
    var hits = (String(text).match(PARTICLE_RE) || []).length;
    return hits / words.length;
  }

  var GUARD_LIMITS = {
    resume: { min: 0.65, max: 1.5 },
    work: { min: 0.55, max: 1.5 },
    sns: { min: 0.7, max: 1.6 }
  };

  function guardCheck(source, output, mode) {
    var lim = GUARD_LIMITS[mode] || GUARD_LIMITS.resume;
    var srcChars = countChars(source);
    var outChars = countChars(output);
    var ratio = srcChars ? outChars / srcChars : 1;
    var srcP = particleDensity(source);
    var outP = particleDensity(output);
    var particleDrop = srcP > 0.05 ? (srcP - outP) / srcP : 0;
    var reasons = [];
    // 아주 짧은 글(80자 미만)은 비율이 쉽게 흔들리므로 분량 검사를 하지 않는다. 조사 검사는 30자부터 한다.
    if (srcChars >= 80 && ratio < lim.min) reasons.push('short');
    if (srcChars >= 80 && ratio > lim.max) reasons.push('long');
    if (srcChars >= 30 && particleDrop > 0.3) reasons.push('particles');
    return { ok: reasons.length === 0, ratio: ratio, particleDrop: particleDrop, reasons: reasons, srcChars: srcChars, outChars: outChars, min: lim.min, max: lim.max };
  }

  // 긴 글은 문단 경계에서 나눠 한 번에 통째로 요약되지 않게 한다.
  function chunkText(text, size) {
    size = size || 2500;
    text = String(text || '');
    if (text.length <= size) return [text];
    var paras = text.split(/(\n\s*\n)/);
    var chunks = [];
    var cur = '';
    paras.forEach(function (p) {
      if ((cur + p).length > size && cur.trim()) {
        chunks.push(cur);
        cur = '';
      }
      if (p.length > size) {
        // 문단 하나가 너무 길면 문장 경계에서 자른다
        splitSentences(p).forEach(function (s, i, arr) {
          var piece = p.slice(i === 0 ? 0 : s.start, i + 1 < arr.length ? arr[i + 1].start : p.length);
          if ((cur + piece).length > size && cur.trim()) { chunks.push(cur); cur = ''; }
          cur += piece;
        });
      } else {
        cur += p;
      }
    });
    if (cur.trim()) chunks.push(cur);
    else if (chunks.length && cur) chunks[chunks.length - 1] += cur;
    return chunks;
  }

  // 모델이 붙이는 머리말·코드 울타리를 걷어 낸다.
  function cleanOutput(text) {
    var t = String(text || '').trim();
    t = t.replace(/^```[a-zA-Z]*\n([\s\S]*?)\n```$/m, '$1').trim();
    t = t.replace(/^(?:수정본|수정된\s?글|다듬은\s?글|변환\s?결과|결과)\s*[:：]\s*\n?/, '').trim();
    t = t.replace(/^(?:물론입니다|알겠습니다|네,?\s?알겠습니다)[.!]?\s*(?:다음은[^\n]*[:：])?\s*\n+/, '').trim();
    return t;
  }

  // 이어 쓰기: 겹쳐서 다시 쓴 앞부분은 잘라 내고 붙인다.
  function joinContinuation(prev, next) {
    var a = String(prev || '');
    var b = String(next || '').replace(/^\s+/, '');
    var max = Math.min(200, a.length, b.length);
    for (var n = max; n >= 3; n--) {
      if (a.slice(-n) !== b.slice(0, n)) continue;
      // 짧게 겹칠 때는 어절 경계에서 겹친 경우만 같은 말로 본다
      var wordStart = n === a.length || /\s/.test(a.charAt(a.length - n - 1));
      var wordEnd = n === b.length || /[\s,.!?]/.test(b.charAt(n));
      if (n >= 12 || (wordStart && wordEnd)) return a + b.slice(n);
    }
    var needsSpace = /[^\s]$/.test(a) && /^[가-힣A-Za-z0-9]/.test(b) && /[.!?…。]$/.test(a);
    return a + (needsSpace ? ' ' : '') + b;
  }

  // ---------------------------------------------------------------------------
  // 6. 원문 vs 수정본 비교 (어절 단위 LCS)
  // ---------------------------------------------------------------------------
  function tokenize(text) {
    return String(text || '').match(/\s+|[^\s]+/g) || [];
  }

  function diffTokens(a, b) {
    var A = tokenize(a), B = tokenize(b);
    var n = A.length, m = B.length;
    if (n * m > 4000000) {
      // 너무 길면 문단 단위로만 비교
      return diffLines(a, b);
    }
    var dp = new Array(n + 1);
    for (var i = 0; i <= n; i++) dp[i] = new Uint32Array(m + 1);
    for (i = n - 1; i >= 0; i--) {
      for (var j = m - 1; j >= 0; j--) {
        dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    var ops = [];
    i = 0; j = 0;
    function push(type, tok) {
      var last = ops[ops.length - 1];
      if (last && last.type === type) last.text += tok;
      else ops.push({ type: type, text: tok });
    }
    while (i < n && j < m) {
      if (A[i] === B[j]) { push('same', A[i]); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { push('del', A[i]); i++; }
      else { push('add', B[j]); j++; }
    }
    while (i < n) push('del', A[i++]);
    while (j < m) push('add', B[j++]);
    return ops;
  }

  function diffLines(a, b) {
    var A = String(a).split('\n'), B = String(b).split('\n');
    var ops = [];
    var max = Math.max(A.length, B.length);
    for (var i = 0; i < max; i++) {
      var x = A[i], y = B[i];
      var nl = i < max - 1 ? '\n' : '';
      if (x === y) ops.push({ type: 'same', text: x + nl });
      else {
        if (x !== undefined) ops.push({ type: 'del', text: x + nl });
        if (y !== undefined) ops.push({ type: 'add', text: y + nl });
      }
    }
    return ops;
  }

  function diffStats(ops) {
    var changed = 0, total = 0;
    ops.forEach(function (o) {
      var c = countChars(o.text);
      if (o.type !== 'add') total += c;
      if (o.type !== 'same') changed += c;
    });
    return { changedChars: changed, sourceChars: total };
  }

  // ---------------------------------------------------------------------------
  // 7. 모드별 프롬프트
  // ---------------------------------------------------------------------------
  var MODES = {
    resume: {
      id: 'resume',
      tab: '💼 이력서·자소서',
      title: '이력서·자소서',
      hint: '숫자와 행동으로 담백하게. 없는 경력은 만들지 않습니다.',
      placeholder: '챗GPT·클로드가 써 준 자기소개서나 경력 문장을 붙여 넣으세요.',
      voice: [
        '- 실제 지원자가 직접 쓴 담백한 자기소개서·이력서 문장으로 바꿉니다. 한 일과 결과를 구체적인 동사와 숫자로 씁니다.',
        '- "~를 통해 ~에 기여했습니다", "역량을 함양했습니다", "성장할 수 있었습니다", "소중한 경험" 같은 문장은 무엇을 해서 무엇이 바뀌었는지로 바꿉니다.',
        '- "혁신적인·탁월한·시너지·최선을 다하겠습니다·귀사의 발전에 이바지" 같은 미사여구를 빼고, 각오는 한 문장으로 짧게 둡니다.',
        '- 원문이 "~했습니다" 서술형이면 서술형을, 개조식(~함, ~달성)이면 개조식을 유지합니다.',
        '- 원문에 없는 회사·수치·경험을 절대 만들지 않습니다. 숫자가 없는 자리를 숫자로 채우지 않습니다.'
      ]
    },
    work: {
      id: 'work',
      tab: '📧 회사 메일·보고서',
      title: '회사 메일·보고서',
      hint: '결론부터, 짧고 정중한 실무 톤으로.',
      placeholder: 'AI가 써 준 업무 메일, 보고서, 공지 초안을 붙여 넣으세요.',
      voice: [
        '- 한국 회사에서 실제로 주고받는 메일·보고서처럼 정중하지만 짧은 실무 톤으로 씁니다. "~합니다/~드립니다"를 기본으로 합니다.',
        '- 요청·결론·일정 같은 핵심을 앞에 두고, 배경 설명은 필요한 만큼만 남깁니다.',
        '- "바쁘신 와중에 소중한 시간을 내어" 같은 과한 쿠션어와 반복되는 감사 인사는 한 번으로 줄입니다.',
        '- 보고서는 개조식을 써도 되지만 항목 수를 억지로 맞추지 않고, 같은 모양의 문장을 기계적으로 늘어놓지 않습니다.',
        '- 날짜·금액·수치·담당자·고유명사는 원문 그대로 둡니다. 이모지는 쓰지 않습니다.'
      ]
    },
    sns: {
      id: 'sns',
      tab: '✍️ 블로그·SNS',
      title: '블로그·SNS',
      hint: '생활감 있는 구어체로, 내 얘기처럼.',
      placeholder: 'AI가 써 준 블로그 글, 인스타·스레드 게시물, 리뷰를 붙여 넣으세요.',
      voice: [
        '- 실제 사람이 자기 경험을 적은 블로그·SNS 글처럼 생활감 있게 씁니다. "~했어요", "~더라고요", "~인 듯" 같은 자연스러운 구어 어미를 섞어도 됩니다.',
        '- 문장 길이를 섞고, 짧게 끊는 문장도 둡니다. 모든 문단을 같은 길이·같은 구조로 맞추지 않습니다.',
        '- "다채로운·놀라운·완벽한·필수적인" 같은 광고 문구와 과한 감탄을 빼고, 느낀 점은 구체적인 장면이나 디테일로 보여 줍니다.',
        '- 소제목·굵은 글씨·번호 목록이 원문에 있어도 꼭 필요한 것만 남기고, 나머지는 문장으로 풀어 씁니다.',
        '- 원문의 해시태그·링크·가격·장소 이름은 그대로 둡니다. 원문에 없는 경험을 지어내지 않습니다.'
      ]
    }
  };
  var MODE_ORDER = ['resume', 'work', 'sns'];

  var COMMON_RULES = [
    '[공통 원칙: 한국 사람이 직접 쓴 글처럼]',
    '- 원문의 뜻·사실·숫자·고유명사·순서를 그대로 지킵니다. 새로운 정보를 더하지 않고, 내용을 요약해서 빼먹지 않습니다.',
    '- 번역투를 고칩니다: "~를 통해", "~에 있어서", "되어지다", "~하는 것이 중요합니다", "~를 가지고 있다", "~을 의미합니다".',
    '- 문장 첫머리의 "또한·더불어·게다가·뿐만 아니라·나아가·특히" 같은 상투 접속사는 대부분 빼고, 꼭 필요할 때만 남깁니다.',
    '- 긴 하이픈(—, –)을 쓰지 않습니다. 쉼표나 문장 나누기로 바꿉니다.',
    '- "결론적으로·이처럼·요컨대·종합하면"으로 시작하는 요약식 마무리를 쓰지 않습니다. 마지막 사실이나 한 마디로 끝냅니다.',
    '- 첫째·둘째·셋째, 1·2·3 같은 기계적 나열은 꼭 필요할 때만 남깁니다.',
    '- 한국어 조사(은/는/이/가/을/를/에/의 등)를 빼먹지 않고, 문장을 명사로 뚝뚝 끊지 않습니다.',
    '- 마크다운 기호(**, #)와 챗봇식 인사("물론입니다", "도움이 되셨길 바랍니다")를 쓰지 않습니다.',
    '- 답에는 고친 글 본문만 씁니다. 설명·머리말·따옴표·코드 블록을 붙이지 않습니다.'
  ].join('\n');

  function systemPrompt(mode) {
    var m = MODES[mode] || MODES.resume;
    return '당신은 AI가 쓴 한국어 초안을 실제 한국 사람이 직접 쓴 글처럼 고치는 베테랑 편집자입니다. 지금 다듬는 글의 용도는 "' + m.title + '"입니다.\n\n' +
      COMMON_RULES + '\n\n[' + m.title + ' 문체]\n' + m.voice.join('\n');
  }

  function hintList(spans, limit) {
    var seen = {};
    var items = [];
    (spans || []).forEach(function (s) {
      var key = s.type + '|' + s.match;
      if (seen[key] || items.length >= (limit || 25)) return;
      seen[key] = true;
      items.push('- [' + TYPES[s.type].label + '] "' + String(s.match).replace(/\s+/g, ' ').slice(0, 60) + '"');
    });
    return items.join('\n');
  }

  function convertPrompt(text, spans, opts) {
    opts = opts || {};
    var part = opts.partTotal > 1 ? '\n(긴 글을 나눠 보내는 중입니다. 이번은 ' + opts.partIndex + '/' + opts.partTotal + ' 조각입니다. 이 조각만 고쳐 쓰고 다음 내용을 지어내지 마세요.)\n' : '';
    var hints = hintList(spans);
    var warn = '';
    if (opts.retryReasons && opts.retryReasons.length) {
      var w = [];
      if (opts.retryReasons.indexOf('short') !== -1) w.push('직전 결과가 원문보다 너무 짧았습니다(내용이 빠졌습니다). 원문의 모든 문장·사실을 빠짐없이 옮기세요. 분량은 원문의 ' + Math.round((opts.min || 0.7) * 100) + '% 이상이어야 합니다.');
      if (opts.retryReasons.indexOf('long') !== -1) w.push('직전 결과가 원문보다 너무 길었습니다. 새로운 내용을 덧붙이지 마세요.');
      if (opts.retryReasons.indexOf('particles') !== -1) w.push('직전 결과에서 조사가 많이 빠졌습니다. 은/는/이/가/을/를/에/의를 살려 완전한 문장으로 쓰세요.');
      warn = '\n[다시 요청하는 이유]\n' + w.map(function (x) { return '- ' + x; }).join('\n') + '\n';
    }
    return '아래 [원문]을 사람이 직접 쓴 글처럼 고쳐 주세요.' + part + warn +
      (hints ? '\n[진단에서 찾은 AI 티 구간: 꼭 고칠 것]\n' + hints + '\n' : '') +
      '\n[원문]\n' + text;
  }

  function continuePrompt() {
    return '답이 중간에 끊겼습니다. 바로 앞 답의 마지막 문장 다음부터 이어서 써 주세요. 이미 쓴 부분을 반복하지 말고, 설명 없이 본문만 이어 씁니다.';
  }

  // 남은 티 잡기: 표시된 문장만 번호를 붙여 보내고 JSON 으로 받는다.
  function polishPrompt(mode, sentences) {
    var m = MODES[mode] || MODES.resume;
    return '아래 문장들은 "' + m.title + '"용 글에서 아직 AI 티가 남은 문장입니다. 각 문장을 뜻은 그대로 두고 사람이 쓴 문장으로 고쳐 주세요.\n' +
      '문장 앞뒤의 글은 바꾸지 않으므로, 앞뒤와 자연스럽게 이어지게 문장 하나만 고칩니다. 조사를 빼지 말고, 사실을 더하거나 빼지 마세요.\n\n' +
      '반드시 JSON 배열만 답합니다. 형식: [{"id":1,"text":"고친 문장"}]\n\n' +
      sentences.map(function (s, i) { return (i + 1) + '. (' + s.types.map(function (t) { return TYPES[t].label; }).join(', ') + ') ' + s.text; }).join('\n');
  }

  function parseFixList(text) {
    var t = String(text || '');
    var start = t.indexOf('[');
    var end = t.lastIndexOf(']');
    if (start === -1 || end <= start) return [];
    try {
      var arr = JSON.parse(t.slice(start, end + 1));
      if (!Array.isArray(arr)) return [];
      var seen = {};
      return arr.filter(function (x) { return x && typeof x.text === 'string' && Number.isInteger(Number(x.id)); })
        .map(function (x) { return { id: Number(x.id), text: x.text.trim() }; })
        .filter(function (x) { if (seen[x.id]) return false; seen[x.id] = true; return true; });
    } catch (e) { return []; }
  }

  // ---------------------------------------------------------------------------
  // 8. 체험용 예시 글 (실존 인물·회사 없음)
  // ---------------------------------------------------------------------------
  var SAMPLES = {
    resume: '저는 대학 시절 다양한 프로젝트 경험을 통해 문제 해결 역량을 함양할 수 있었습니다. 특히, 교내 창업 동아리에서 마케팅 팀장을 맡아 혁신적인 SNS 캠페인을 기획함으로써 팀의 성장에 크게 기여했습니다.\n\n또한 데이터 분석 역량을 바탕으로 고객 인사이트를 도출하는 것이 중요하다는 것을 깨달았습니다 — 이 경험은 제가 마케터로 성장하는 소중한 밑거름이 되었습니다.\n\n결론적으로, 저는 탁월한 커뮤니케이션 능력과 열정을 가지고 있으며, 귀사의 발전에 이바지하기 위해 최선을 다하겠습니다.',
    work: '안녕하세요, 팀장님. 바쁘신 와중에 소중한 시간을 내어 메일을 확인해 주셔서 진심으로 감사드립니다.\n\n이번 3분기 프로모션 결과에 대해 공유드리고자 합니다. 이번 캠페인을 통해 신규 가입자 수가 전 분기 대비 18% 증가하였으며, 이는 브랜드 인지도 제고에 크게 기여했다는 것을 의미합니다.\n\n주요 성과는 다음과 같습니다:\n1. 신규 가입자 18% 증가\n2. 재구매율 6%p 상승\n3. 광고 비용 12% 절감\n\n더불어, 다음 분기에는 데이터 기반의 전략 수립이 필수적입니다 — 관련 회의를 다음 주 화요일에 진행하고자 합니다.\n\n궁금한 점이 있으시면 언제든지 말씀해 주세요.',
    sns: '오늘은 성수동에 새로 생긴 브런치 카페를 다녀왔어요! 이곳은 다채로운 메뉴와 감성적인 인테리어로 많은 사람들의 사랑을 받고 있는 곳입니다.\n\n특히 시그니처 메뉴인 리코타 팬케이크는 그야말로 완벽한 맛을 자랑합니다 — 폭신한 식감과 상큼한 베리 소스의 조화는 놀라운 경험을 선사해 주었습니다.\n\n또한 직원분들의 친절한 서비스 역시 인상적이었습니다. 이처럼 맛과 분위기를 모두 갖춘 이곳은 주말 데이트 코스로 강력 추천드립니다!\n\n#성수카페 #브런치맛집'
  };

  var api = {
    TYPES: TYPES,
    TYPE_ORDER: TYPE_ORDER,
    MODES: MODES,
    MODE_ORDER: MODE_ORDER,
    SAMPLES: SAMPLES,
    GUARD_LIMITS: GUARD_LIMITS,
    countChars: countChars,
    detect: detect,
    scoreLabel: scoreLabel,
    highlightHtml: highlightHtml,
    escapeHtml: escapeHtml,
    splitSentences: splitSentences,
    flaggedSentences: flaggedSentences,
    applyFixes: applyFixes,
    similarity: similarity,
    particleDensity: particleDensity,
    guardCheck: guardCheck,
    chunkText: chunkText,
    cleanOutput: cleanOutput,
    joinContinuation: joinContinuation,
    diffTokens: diffTokens,
    diffStats: diffStats,
    systemPrompt: systemPrompt,
    convertPrompt: convertPrompt,
    continuePrompt: continuePrompt,
    polishPrompt: polishPrompt,
    parseFixList: parseFixList
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.ToneEraser = api;
})(typeof window !== 'undefined' ? window : globalThis);
