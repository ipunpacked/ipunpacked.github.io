// Reads the Parliament of India's public list of Bills (sansad.in, JSON).
// One Bill can give several entries, one per stage: introduced, passed by each House, Act, withdrawn.
// Each stage has its own link and headline, so a later stage appears as a new headline.

const DAY = 86_400_000;
const SMALL_WORDS = new Set(['of', 'and', 'the', 'to', 'for', 'in', 'on', 'or', 'by', 'from', 'with']);

/** "THE TOBACCO BOARD (AMENDMENT) BILL, 2026" → "The Tobacco Board (Amendment) Bill, 2026". */
export function tidyBillName(raw) {
  const name = String(raw ?? '').replace(/\s+/g, ' ').trim().replace(/\.$/, '');
  if (name !== name.toUpperCase()) return name; // already in normal letters
  return name.toLowerCase().replace(/[a-z][a-z'’]*/g, (word, at) =>
    at > 0 && SMALL_WORDS.has(word) ? word : word[0].toUpperCase() + word.slice(1));
}

/** "2026-12-28 00:00:00.0" → the same calendar day in India, or null. */
function day(value) {
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(value ?? '');
  return m ? new Date(`${m[1]}T00:00:00+05:30`).toISOString() : null;
}

const within = (iso, days, now) => iso !== null && now - Date.parse(iso) <= days * DAY;

/** The stage's own document if there is one; otherwise the Bill as introduced, marked with the stage. */
function stageLink(file, bill, stage) {
  if (file) return file;
  if (!bill.billIntroducedFile) return '';
  const url = new URL(bill.billIntroducedFile);
  url.searchParams.set('stage', stage);
  return url.toString();
}

/** JSON text → [{ title, link, published, dateOnly, type }]. Throws a readable Error if it isn't that list. */
export function parseParliamentBills(text, now = Date.now()) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Parliament’s website did not return readable data');
  }
  if (!Array.isArray(data.records) || !data.records.length) throw new Error('Parliament’s list of Bills is empty or has changed shape');

  const entries = [];
  for (const bill of data.records) {
    const name = tidyBillName(bill.billName);
    if (!name) continue;
    const add = (what, file, stage, published) => {
      const link = stageLink(file, bill, stage);
      if (link) entries.push({ title: `${name}: ${what}`, link, published, dateOnly: published !== null, type: 'law' });
    };
    const introduced = day(bill.billIntroducedDate);
    const passedLS = day(bill.billPassedInLSDate);
    const passedRS = day(bill.billPassedInRSDate);
    const assented = day(bill.billAssentedDate);

    if (introduced && bill.billIntroducedInHouse) add(`introduced in the ${bill.billIntroducedInHouse}`, bill.billIntroducedFile, 'introduced', introduced);
    if (passedLS) add('passed by the Lok Sabha', bill.billPassedInLSFile, 'passed-ls', passedLS);
    if (passedRS) add('passed by the Rajya Sabha', bill.billPassedInRSFile, 'passed-rs', passedRS);

    // Parliament often leaves these two stages undated. They are then dated by when we first see them,
    // but only for recent Bills, so an old event is never shown as today's news.
    const lastPassed = [passedLS, passedRS].filter(Boolean).sort().at(-1) ?? null;
    if (bill.actNo && (assented || within(lastPassed, 60, now))) {
      const act = `now Act No. ${String(bill.actNo).trim()}${bill.actYear ? ` of ${bill.actYear}` : ''}`;
      add(act, bill.billGazettedFile, 'act', assented);
    }
    if (/^withdrawn$/i.test(bill.status ?? '') && within(introduced, 365, now)) add('withdrawn', null, 'withdrawn', null);
  }
  return entries;
}

/** PRS India lists the same Bills days later. Leaves those out once Parliament's own entry is there. */
export function dropRepeatedBills(items) {
  const key = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const official = new Set(items.filter((i) => i.source_id === 'parliament-bills').map((i) => key(i.title.slice(0, i.title.lastIndexOf(':')))));
  return items.filter((i) => i.source_id !== 'prs-bills' || !official.has(key(i.title)));
}
