// Parliament's list of Bills: official names, stages, and never an old event shown as new.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseParliamentBills, tidyBillName, dropRepeatedBills } from '../scripts/lib/parliament.mjs';
import { detectRights } from '../scripts/lib/normalise.mjs';

const NOW = Date.parse('2026-12-28T17:00:00Z');
const FILE = 'https://sansad.in/getFile/a.pdf?source=legislation';
const bill = (extra) => ({ billName: 'The Designs (Amendment) Bill, 2026', billIntroducedInHouse: 'Rajya Sabha', billIntroducedDate: '2026-12-28 00:00:00.0', billIntroducedFile: FILE, status: 'Pending', ...extra });
const read = (...records) => parseParliamentBills(JSON.stringify({ records }), NOW);

test('the three Bills of 28 December 2026 are each recognised as IP', () => {
  assert.deepEqual(detectRights('The Trade Marks (Amendment) Bill, 2026'), ['trademark']);
  assert.deepEqual(detectRights('The Designs (Amendment) Bill, 2026'), ['design']);
  assert.deepEqual(detectRights('The Geographical Indications of Goods (Registration and Protection) Amendment Bill, 2026'), ['gi']);
  assert.deepEqual(detectRights('Fashion week shows new designs'), []);
});

test('a new Bill gives one entry, linked to its official text and dated in India', () => {
  assert.deepEqual(read(bill()), [{ title: 'The Designs (Amendment) Bill, 2026: introduced in the Rajya Sabha', link: FILE, published: '2026-12-27T18:30:00.000Z', dateOnly: true, type: 'law' }]);
});

test('each later stage is a new headline with its own link', () => {
  const got = read(bill({ billIntroducedDate: '2026-11-30 00:00:00.0', billPassedInRSDate: '2026-12-10 00:00:00.0', billPassedInLSDate: '2026-12-12 00:00:00.0', actNo: '40', actYear: '2026' }));
  assert.deepEqual(got.map((e) => e.title.split(': ')[1]), ['introduced in the Rajya Sabha', 'passed by the Lok Sabha', 'passed by the Rajya Sabha', 'now Act No. 40 of 2026']);
  assert.equal(new Set(got.map((e) => e.link)).size, 4);
});

test('old undated stages are never shown as new', () => {
  const got = read(bill({ billIntroducedDate: '2025-08-18 00:00:00.0', status: 'Withdrawn' }), bill({ billIntroducedDate: '2026-08-10 00:00:00.0', billPassedInRSDate: '2026-08-11 00:00:00.0', actNo: '17' }));
  assert.ok(got.every((e) => e.published !== null));
  assert.ok(read(bill({ status: 'Withdrawn' })).some((e) => e.title.endsWith(': withdrawn')));
});

test('names in capitals are tidied; unreadable data is an error', () => {
  assert.equal(tidyBillName('THE JAN VISHWAS (AMENDMENT OF PROVISIONS) BILL, 2026.'), 'The Jan Vishwas (Amendment of Provisions) Bill, 2026');
  assert.throws(() => parseParliamentBills('<html>'), /readable data/);
  assert.throws(() => parseParliamentBills('{"records":[]}'), /empty/);
});

test('PRS India’s copy of a Bill is dropped only when Parliament’s entry is there', () => {
  const official = { source_id: 'parliament-bills', title: 'The Designs (Amendment) Bill, 2026: introduced in the Rajya Sabha' };
  const prs = { source_id: 'prs-bills', title: 'The Designs (Amendment) Bill, 2026' };
  assert.deepEqual(dropRepeatedBills([official, prs]), [official]);
  assert.deepEqual(dropRepeatedBills([prs]), [prs]);
});
