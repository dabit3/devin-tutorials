import test from 'node:test';
import assert from 'node:assert/strict';
import { overall } from '../src/status.js';

test('all up is operational', () => assert.equal(overall([{ up: true }]), 'operational'));
test('some down is degraded', () => assert.equal(overall([{ up: true }, { up: false }]), 'degraded'));
test('all down is an outage', () => assert.equal(overall([{ up: false }]), 'outage'));
