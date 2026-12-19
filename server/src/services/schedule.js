import { distanceKm } from './routePlanner.js';

// Average speeds in city traffic, in km per hour.
// They are lower than real speeds because roads are not straight lines.
export const SPEED_KMPH = { walk: 4, scooter: 15, car: 12 };

// "09:30" -> 570 (minutes after midnight)
export function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// 570 -> "09:30" (wraps around after midnight)
export function toTime(totalMinutes) {
  const minutesInDay = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours = String(Math.floor(minutesInDay / 60)).padStart(2, '0');
  const minutes = String(minutesInDay % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
}

const roundKm = (km) => Math.round(km * 10) / 10;

// Goes through the stops in order and works out when you reach and leave each one.
// status is "ok", "early" (you wait until it opens) or "closed" (it shuts before you arrive).
export function buildSchedule(stops, { startTime = '10:00', travelMode = 'scooter' } = {}) {
  const speed = SPEED_KMPH[travelMode];
  let clock = toMinutes(startTime);

  return stops.map((stop, index) => {
    const legKm = index === 0 ? 0 : distanceKm(stops[index - 1], stop);
    const travelMinutes = Math.round((legKm / speed) * 60);
    clock += travelMinutes;
    const arriveAt = clock;

    let status = 'ok';
    let note = '';
    let waitMinutes = 0;

    if (stop.opensAt && arriveAt < toMinutes(stop.opensAt)) {
      status = 'early';
      waitMinutes = toMinutes(stop.opensAt) - arriveAt;
      note = `Opens at ${stop.opensAt}, you will wait ${waitMinutes} min`;
    } else if (stop.closesAt && arriveAt >= toMinutes(stop.closesAt)) {
      status = 'closed';
      note = `Closes at ${stop.closesAt}, but you reach at ${toTime(arriveAt)}`;
    }

    clock += waitMinutes + stop.minutesToSpend;

    return {
      stopId: stop._id,
      legKm: roundKm(legKm),
      travelMinutes,
      arriveAt: toTime(arriveAt),
      leaveAt: toTime(clock),
      waitMinutes,
      status,
      note,
    };
  });
}

// A score for how well a route fits opening hours. Lower is better.
// A closed place counts a lot (1000), each minute of waiting counts a little (1).
export function timingPenalty(stops, settings) {
  return buildSchedule(stops, settings).reduce(
    (penalty, entry) => penalty + (entry.status === 'closed' ? 1000 : 0) + entry.waitMinutes,
    0,
  );
}
