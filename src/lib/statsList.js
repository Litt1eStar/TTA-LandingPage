// Phone view of the stats table: one list per category instead of 17 columns.
// Multi-column categories keep their title and tone; single-column ones
// (Hardware, Software, ...) are gathered into one untitled group at the end.
const clean = (label) => label.replace(/\n/g, '');

export function toStatsList(bands) {
  const groups = [];
  const singles = { label: null, tone: 'navy', rows: [] };
  bands.flat().forEach((cat) => {
    if (cat.columns) {
      groups.push({
        label: cat.label,
        tone: cat.tone,
        rows: cat.columns.map((c) => ({ label: clean(c.label), count: c.count }))
      });
    } else {
      singles.rows.push({ label: clean(cat.label), count: cat.count });
    }
  });
  return singles.rows.length ? [...groups, singles] : groups;
}
