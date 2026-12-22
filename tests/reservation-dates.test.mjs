import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateNights, overlapQuery, parseDateOnlyInput as date } from '../src/lib/reservation.ts';

test('reject impossible dates instead of moving a booking into the next month', () => {
  for (const input of ['2027-02-29', '2028-02-30', '2027-04-31', '2027-13-01']) {
    assert.equal(date(input), null, input);
  }
  assert.equal(date('2028-02-29').toISOString(), '2028-02-29T00:00:00.000Z');
});

test('three nights across a leap day, with checkout available to the next guest', () => {
  const start = date('2028-02-28');
  const end = date('2028-03-02');
  assert.equal(calculateNights(start, end), 3);
  assert.equal(calculateNights(end, start), 0);
  assert.equal(calculateNights(start, start), 0);
  const query = overlapQuery(start, end);
  const overlaps = (arrival, departure) =>
    date(arrival) < query.startDate.$lt && date(departure) > query.endDate.$gt;
  assert.equal(overlaps('2028-02-27', '2028-02-28'), false);
  assert.equal(overlaps('2028-03-02', '2028-03-03'), false);
  assert.equal(overlaps('2028-02-29', '2028-03-01'), true);
});
