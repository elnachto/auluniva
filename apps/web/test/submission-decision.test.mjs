import assert from 'node:assert/strict';
import test from 'node:test';
import { submissionDecision } from '../src/lib/submission-decision.ts';
import { reviewShortcut } from '../src/lib/review-shortcuts.ts';
import { formatCourseTimestamp } from '../src/lib/course-timestamp.ts';

test('solo prepara la confirmación de una versión guardada, no vacía y con instrucciones actuales', () => {
  const draft = { state: 'draft', body: 'Mi respuesta', version: 4, assignment: { version: 7 } };
  assert.equal(submissionDecision(null, draft.body, 7), null);
  assert.equal(submissionDecision(draft, 'Otro texto sin guardar', 7), null);
  assert.equal(submissionDecision({ ...draft, body: '  ' }, '  ', 7), null);
  assert.equal(submissionDecision(draft, draft.body, 8), null);
  assert.equal(submissionDecision({ ...draft, state: 'submitted' }, draft.body, 7), null);
  const decision = submissionDecision(draft, draft.body, 7);
  assert.deepEqual(decision, { version: 4, assignmentVersion: 7 });
  assert.ok(Object.isFrozen(decision));
  draft.version = 5;
  assert.equal(decision.version, 4);
});

test('los atajos navegan y enfocan la nota sin interferir con escritura ni modificadores', () => {
  const event = {
    key: 'j',
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    defaultPrevented: false,
  };
  assert.equal(reviewShortcut(event, false), 'next');
  assert.equal(reviewShortcut({ ...event, key: 'k' }, false), 'previous');
  assert.equal(reviewShortcut({ ...event, key: 'n' }, false), 'grade');
  assert.equal(reviewShortcut(event, true), null);
  for (const field of ['ctrlKey', 'metaKey', 'altKey', 'shiftKey', 'defaultPrevented'])
    assert.equal(reviewShortcut({ ...event, [field]: true }, false), null);
  for (const key of ['Tab', 'Enter', 'Escape', 'ArrowDown', 'a'])
    assert.equal(reviewShortcut({ ...event, key }, false), null);
});

test('las fechas del recibo se localizan sin segundos ni sufijo GMT', () => {
  const previous = process.env.TZ;
  process.env.TZ = 'UTC';
  try {
    const spanish = formatCourseTimestamp('es', '2026-11-27T18:24:59Z');
    const english = formatCourseTimestamp('en', '2026-11-27T18:24:59Z');
    assert.match(spanish, /18:24/);
    assert.match(english, /6:24/);
    for (const value of [spanish, english])
      assert.doesNotMatch(value, /GMT|UTC|\d{1,2}:\d{2}:\d{2}/);
    assert.notEqual(spanish, english);
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});
