import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRevisionRegistry, buildRevisionReviewBundle } from '../tools/reviewed_revision_registry.mjs';
import { buildReviewBundle, SourceNotInReviewIntake } from '../tools/build_reviewed_intake_runtime_bundle.mjs';
test('exact append-only revision registry has two closed, validated packages',()=>{
  const results=validateRevisionRegistry();
  assert.deepEqual(results.map(x=>x.events).sort((a,b)=>a-b),[1672,4331]);
});
test('unregistered bytes are rejected, without guessing or SHA bypass',()=>{
  assert.equal(buildRevisionReviewBundle(Buffer.from('not an official XLSX')),null);
  assert.throws(()=>buildReviewBundle(Buffer.from('not an official XLSX')),SourceNotInReviewIntake);
});
