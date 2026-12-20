import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildSchedule, toMinutes, toTime, timingPenalty } from '../src/services/schedule.js';

// Two stops 0.1 degrees of latitude apart = about 11.1 km
const stop = (lat, extra = {}) => ({
  lat,
  lng: 73.8,
  minutesToSpend: 30,
  opensAt: '',
  closesAt: '',
  ...extra,
});

describe('time helpers', () => {
  it('converts between "HH:MM" and minutes', () => {
    assert.equal(toMinutes('09:30'), 570);
    assert.equal(toTime(570), '09:30');
    assert.equal(toTime(1440 + 15), '00:15'); // after midnight it wraps around
  });
});

describe('buildSchedule', () => {
  it('adds travel time and time spent at each stop', () => {
    const [first, second] = buildSchedule([stop(18.5), stop(18.6)], {
      startTime: '10:00',
      travelMode: 'scooter',
    });

    assert.equal(first.arriveAt, '10:00');
    assert.equal(first.leaveAt, '10:30');
    // 11.1 km at 15 km/h = 44 minutes
    assert.equal(second.legKm, 11.1);
    assert.equal(second.travelMinutes, 44);
    assert.equal(second.arriveAt, '11:14');
  });

  it('warns and waits when you arrive before opening time', () => {
    const [entry] = buildSchedule([stop(18.5, { opensAt: '11:00' })], { startTime: '10:00' });
    assert.equal(entry.status, 'early');
    assert.equal(entry.waitMinutes, 60);
    assert.equal(entry.leaveAt, '11:30'); // waits 60 min, then spends 30 min
  });

  it('warns when a place is already closed', () => {
    const [entry] = buildSchedule([stop(18.5, { closesAt: '09:00' })], { startTime: '10:00' });
    assert.equal(entry.status, 'closed');
    assert.match(entry.note, /Closes at 09:00/);
  });

  it('a place with no opening hours is always ok, even late at night', () => {
    const [entry] = buildSchedule([stop(18.5, { opensAt: '', closesAt: '' })], { startTime: '23:45' });
    assert.equal(entry.arriveAt, '23:45');
    assert.equal(entry.status, 'ok');
    assert.equal(entry.waitMinutes, 0);
    assert.equal(entry.note, '');
  });

  it('walking is slower than a scooter', () => {
    const walk = buildSchedule([stop(18.5), stop(18.6)], { travelMode: 'walk' })[1];
    const scooter = buildSchedule([stop(18.5), stop(18.6)], { travelMode: 'scooter' })[1];
    assert.ok(walk.travelMinutes > scooter.travelMinutes);
  });
});

describe('timingPenalty', () => {
  it('is higher for a route that reaches a closed place', () => {
    const settings = { startTime: '10:00' };
    const fine = timingPenalty([stop(18.5)], settings);
    const closed = timingPenalty([stop(18.5, { closesAt: '09:00' })], settings);
    assert.equal(fine, 0);
    assert.ok(closed >= 1000);
  });
});
