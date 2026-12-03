// 실행: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../eraser-core.js');

test('예시 AI 글 3종은 모두 AI 티 점수가 높게 나온다', () => {
  for (const mode of E.MODE_ORDER) {
    const d = E.detect(E.SAMPLES[mode]);
    assert.ok(d.score >= 60, `${mode} score ${d.score}`);
    assert.ok(d.counts.dash >= 1, `${mode} 긴 하이픈`);
  }
});

test('사람이 쓴 담백한 글은 0점에 가깝다', () => {
  const d = E.detect('어제 회의에서 정한 대로 금요일까지 시안 두 개를 보내겠습니다. 수정 요청은 목요일 오전까지 주시면 반영할게요.');
  assert.equal(d.total, 0);
  assert.equal(d.score, 0);
});

test('유형별로 찾아낸다', () => {
  const cases = {
    translationese: '이 프로젝트에 있어서 가장 큰 문제는 일정이었다.',
    connective: '일정을 맞췄다. 또한 비용도 줄였다.',
    flowery: '혁신적인 방법으로 문제를 풀었습니다.',
    dash: '결과는 좋았다—모두가 만족했다.',
    contribution: '꾸준한 개선 활동을 통해 매출 증대에 기여했습니다.',
    summary: '일정을 맞췄다. 결론적으로 프로젝트는 성공이었다.',
    chatbot: '물론입니다! 아래에 정리했습니다.',
    list: '장점은 다음과 같다.\n1. 빠르다\n2. 싸다\n3. 쉽다'
  };
  for (const [type, text] of Object.entries(cases)) {
    const d = E.detect(text);
    assert.ok(d.counts[type] >= 1, `${type}: ${JSON.stringify(d.spans.map(s => s.type + ':' + s.match))}`);
  }
});

test('목록이 2줄뿐이면 1·2·3 나열로 보지 않는다', () => {
  assert.equal(E.detect('준비물\n1. 노트북\n2. 충전기').counts.list, 0);
});

test('하이라이트는 원문 글자를 그대로 유지하고 HTML을 이스케이프한다', () => {
  const text = '<b>또한</b> 좋다. 또한 싸다 — 진짜.';
  const d = E.detect(text);
  const html = E.highlightHtml(text, d.spans);
  assert.ok(html.includes('&lt;b&gt;'));
  assert.ok(html.includes('<mark class="ai-mark ai-dash"'));
  const plain = html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  assert.equal(plain, text);
});

test('분량이 크게 줄면 가드가 잡는다', () => {
  const src = '그날 아침 나는 늦잠을 잤고, 허겁지겁 지하철역으로 뛰어갔다. 개찰구 앞에서 카드를 찾느라 가방을 뒤졌지만 지갑은 집에 두고 온 뒤였다. 결국 다시 집으로 돌아가야 했고, 회의에는 삼십 분이나 늦었다.';
  const g = E.guardCheck(src, '늦잠을 자서 회의에 늦었다.', 'resume');
  assert.equal(g.ok, false);
  assert.ok(g.reasons.includes('short'));
  assert.equal(E.guardCheck(src, src.replace('허겁지겁', '서둘러'), 'resume').ok, true);
});

test('조사가 빠지면 가드가 잡는다', () => {
  const src = '나는 아침에 커피를 마시고 회사에 갔다. 팀장님은 회의에서 새 일정을 알려 주셨다. 우리는 그 일정을 맞추려고 밤늦게까지 남았다.';
  const telegraphic = '나 아침 커피 마시고 회사 갔다. 팀장님 회의 새 일정 알려 주셨다. 우리 그 일정 맞추려고 밤늦게까지 남았다 정말로.';
  const g = E.guardCheck(src, telegraphic, 'sns');
  assert.ok(g.reasons.includes('particles'), JSON.stringify(g));
});

test('긴 글은 문단 경계에서 나누고, 이어 붙이면 원문과 같다', () => {
  const para = '가'.repeat(900) + '.';
  const text = [para, para, para, para].join('\n\n');
  const chunks = E.chunkText(text, 2000);
  assert.ok(chunks.length >= 2);
  assert.equal(chunks.join(''), text);
  chunks.forEach(c => assert.ok(c.length <= 2000 + 2));
});

test('이어 쓰기는 겹친 앞부분을 한 번만 남긴다', () => {
  assert.equal(E.joinContinuation('오늘은 비가 왔다. 우산을', '우산을 챙겨 나갔다.'), '오늘은 비가 왔다. 우산을 챙겨 나갔다.');
  assert.equal(E.joinContinuation('첫 문장이다.', '둘째 문장이다.'), '첫 문장이다. 둘째 문장이다.');
});

test('모델이 붙인 머리말과 코드 울타리를 걷어 낸다', () => {
  assert.equal(E.cleanOutput('수정본:\n안녕하세요.'), '안녕하세요.');
  assert.equal(E.cleanOutput('```\n안녕하세요.\n```'), '안녕하세요.');
});

test('표시된 문장만 골라 교체하고 나머지는 한 글자도 바꾸지 않는다', () => {
  const text = '첫 문장은 깔끔하다. 또한 둘째 문장은 상투적이다. 셋째 문장도 깔끔하다.';
  const d = E.detect(text);
  const flagged = E.flaggedSentences(text, d.spans);
  assert.equal(flagged.length, 1);
  assert.equal(flagged[0].text, '또한 둘째 문장은 상투적이다.');
  const out = E.applyFixes(text, [{ start: flagged[0].start, end: flagged[0].end, text: '둘째 문장은 상투적이다.' }]);
  assert.equal(out, '첫 문장은 깔끔하다. 둘째 문장은 상투적이다. 셋째 문장도 깔끔하다.');
});

test('JSON 교체 목록을 앞뒤 잡음 속에서도 읽는다', () => {
  assert.deepEqual(E.parseFixList('여기요:\n[{"id":1,"text":" 고친 문장 "}]\n끝'), [{ id: 1, text: '고친 문장' }]);
  assert.deepEqual(E.parseFixList('없음'), []);
});

test('비교는 바뀐 어절만 표시한다', () => {
  const ops = E.diffTokens('나는 혁신적인 방법을 썼다.', '나는 새 방법을 썼다.');
  assert.deepEqual(ops.filter(o => o.type !== 'same').map(o => o.type + ':' + o.text), ['del:혁신적인', 'add:새']);
});

test('모드마다 다른 문체 규칙이 시스템 프롬프트에 들어간다', () => {
  assert.match(E.systemPrompt('resume'), /이력서·자소서/);
  assert.match(E.systemPrompt('work'), /결론|핵심을 앞에/);
  assert.match(E.systemPrompt('sns'), /생활감/);
  for (const m of E.MODE_ORDER) assert.match(E.systemPrompt(m), /긴 하이픈/);
});

test('재요청 프롬프트에 이유가 들어간다', () => {
  const p = E.convertPrompt('원문', [], { retryReasons: ['short', 'particles'], min: 0.65 });
  assert.match(p, /너무 짧았습니다/);
  assert.match(p, /65%/);
  assert.match(p, /조사가 많이 빠졌습니다/);
});

test('같은 번호가 두 번 와도 한 번만 쓰고, 겹치는 교체는 버린다', () => {
  assert.deepEqual(E.parseFixList('[{"id":1,"text":"가"},{"id":1,"text":"나"}]'), [{ id: 1, text: '가' }]);
  const text = '하나. 둘. 셋.';
  const out = E.applyFixes(text, [
    { start: 4, end: 6, text: '2.' },
    { start: 3, end: 8, text: '겹침' },
    { start: 0, end: 3, text: '1.' }
  ]);
  assert.equal(out, '1. 2. 셋.');
  assert.equal(E.applyFixes(text, [{ start: -1, end: 2, text: 'x' }, { start: 0, end: 999, text: 'x' }]), text);
});

test('번호가 밀린 교체를 걸러낼 만큼 문장 유사도가 갈린다', () => {
  const a = '또한 회의 방식을 바꿔 준비 시간을 줄였습니다.';
  assert.ok(E.similarity(a, '회의 방식을 바꿔 준비 시간을 줄였습니다.') > 0.7);
  assert.ok(E.similarity(a, '고객 문의에 하루 안에 답하는 규칙을 만들었습니다.') < 0.3);
});

test('긴 문단을 문장 단위로 나눌 때도 공백 하나 잃지 않는다', () => {
  const p = '  ' + '문장입니다. '.repeat(600);
  const text = '첫 문단.\n\n' + p;
  assert.equal(E.chunkText(text, 1000).join(''), text);
});

test('띄어쓰기 없는 아주 긴 한글에서도 진단이 빠르다', () => {
  const t0 = Date.now();
  E.detect('가'.repeat(60000) + '함으로써');
  assert.ok(Date.now() - t0 < 500, `${Date.now() - t0}ms`);
});
