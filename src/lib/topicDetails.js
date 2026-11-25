import { topicDetailsById, groupDetailsByTopicId } from '../data/topicDetailsData';

// What the topic modal shows for a card, or for one of its groups when a group is selected.
// A group's details override the card's field by field, and its extraRules follow the card's rules.
// A field nobody supplies comes back null, so its tab shows "Coming soon" instead of made-up text.
export function resolveTopicDetails(topic, group = null) {
  const base = topic.details || topicDetailsById[topic.id] || {};
  const own = group?.details || (group && groupDetailsByTopicId[topic.id]?.[group.name]) || {};
  const pick = (key) => own[key] ?? base[key] ?? null;

  const rules = [...(pick('rules') || []), ...(own.extraRules || [])];
  const scoring = pick('scoring');
  const maxPts = scoring ? Math.max(...scoring.map((c) => c.pts)) : 0;

  return {
    venue: group?.venue || topic.venue,
    building: group?.building || topic.building,
    checkin: pick('checkin'),
    rules: rules.length ? rules : null,
    scoring: scoring && scoring.map((c) => ({ ...c, pct: `${Math.round((c.pts / maxPts) * 1000) / 10}%` })),
    scoringTotal: pick('scoringTotal') ?? 100,
    scoringNote: pick('scoringNote'),
    agenda: pick('agenda')
  };
}
