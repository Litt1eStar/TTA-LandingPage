import { describe, it, expect } from 'vitest';
import { resolveTopicDetails } from './topicDetails';
import { topicsData } from '../data/topicsData';

// Every card on its own and every group it can switch to in the modal.
const views = topicsData.flatMap((t) =>
  t.groups?.length ? t.groups.map((g) => [`${t.name} / ${g.name}`, t, g]) : [[t.name, t, null]]
);

describe('resolveTopicDetails', () => {
  it.each(views)('%s has rules, scoring and a venue', (_, topic, group) => {
    const d = resolveTopicDetails(topic, group);
    expect(d.rules?.length).toBeGreaterThan(0);
    expect(d.scoring?.length).toBeGreaterThan(0);
    expect(d.venue).toBeTruthy();
    expect(d.building).toBeTruthy();
  });

  it.each(views)('%s scoring adds up to its total', (_, topic, group) => {
    const d = resolveTopicDetails(topic, group);
    expect(d.scoring.reduce((sum, c) => sum + c.pts, 0)).toBe(d.scoringTotal);
  });

  it('adds a group\'s extra rules after the card rules', () => {
    const practice = topicsData.find((t) => t.name === 'สอนปฏิบัติ');
    const card = resolveTopicDetails(practice);
    const civil = resolveTopicDetails(practice, practice.groups[2]);
    expect(civil.rules.slice(0, card.rules.length)).toEqual(card.rules);
    expect(civil.rules.length).toBeGreaterThan(card.rules.length);
    expect(civil.building).toContain('ลานปูน');
  });

  it('does not give สอนทฤษฎี groups the สอนปฏิบัติ group details that share their names', () => {
    const theory = topicsData.find((t) => t.name === 'สอนทฤษฎี');
    const card = resolveTopicDetails(theory);
    theory.groups.forEach((g) => expect(resolveTopicDetails(theory, g)).toEqual(card));
  });

  it('leaves a missing field empty instead of borrowing sample text', () => {
    const culture = topicsData.find((t) => t.name === 'ศิลปวัฒนธรรม');
    expect(resolveTopicDetails(culture, culture.groups[0]).agenda).toBeNull();
  });

  it('scales the score bars to the largest criterion', () => {
    const robot = topicsData.find((t) => t.name === 'Robot');
    const d = resolveTopicDetails(robot);
    expect(d.scoringTotal).toBe(250);
    expect(d.scoring.map((c) => c.pct)).toEqual(['56.3%', '100%']);
  });
});
