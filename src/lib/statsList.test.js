import { describe, it, expect } from 'vitest';
import { toStatsList } from './statsList';
import { statsTableBands } from '../data/statsTableData';

describe('toStatsList', () => {
  const list = toStatsList(statsTableBands);
  const rows = list.flatMap(g => g.rows);

  it('keeps all 17 competitions', () => {
    expect(rows).toHaveLength(17);
  });

  it('keeps multi-column groups as their own titled group, in order', () => {
    expect(list.slice(0, 3).map(g => g.label)).toEqual([
      'การแข่งขันสอนทฤษฎี',
      'การแข่งขันสอนปฏิบัติ',
      'การแข่งขันศิลปวัฒนธรรม'
    ]);
  });

  it('removes manual line breaks from labels', () => {
    expect(rows.some(r => r.label.includes('\n'))).toBe(false);
    expect(rows.map(r => r.label)).toContain('ประกวดร้องเพลงลูกทุ่ง');
  });

  it('collects single-column categories into one untitled group', () => {
    const last = list[list.length - 1];
    expect(last.label).toBeNull();
    expect(last.rows.map(r => r.label)).toEqual(['Hardware', 'Software', 'Robot', 'Research', 'Pitching']);
  });

  it('keeps the counts', () => {
    expect(rows.find(r => r.label === 'Robot').count).toBe(7);
  });
});
