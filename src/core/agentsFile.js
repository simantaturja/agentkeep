// src/core/agentsFile.js
// Applies entries as bullets under "## <category>" headings.
// Idempotent per exact bullet WITHIN its heading's section; preserves existing content.

export function applyEntries(content, entries) {
  const lines = content.length ? content.split('\n') : [];

  for (const { category, text } of entries) {
    const bullet = `- ${text}`;
    const headingLine = `## ${category}`;
    const headingIdx = lines.findIndex(l => l.trim() === headingLine);

    if (headingIdx === -1) {
      // Append a new heading + bullet at the end of the file.
      if (lines.length && lines[lines.length - 1].trim() !== '') lines.push('');
      lines.push(headingLine, '', bullet);
      continue;
    }

    // Section = lines after the heading up to the next "## " heading (or EOF).
    let end = lines.length;
    for (let i = headingIdx + 1; i < lines.length; i++) {
      if (/^## /.test(lines[i])) { end = i; break; }
    }

    // Idempotent: skip if this exact bullet already exists in THIS section.
    const section = lines.slice(headingIdx + 1, end);
    if (section.some(l => l.trim() === bullet)) continue;

    // Insert after the last non-blank line of the section (newest last).
    let insertAt = headingIdx + 1;
    for (let i = end - 1; i > headingIdx; i--) {
      if (lines[i].trim() !== '') { insertAt = i + 1; break; }
    }
    lines.splice(insertAt, 0, bullet);
  }

  let out = lines.join('\n');
  if (out.length && !out.endsWith('\n')) out += '\n';
  return out;
}
