// Applies entries as bullets under "## <category>" headings.
// Idempotent per exact bullet; preserves existing content.

function ensureTrailingNewline(s) {
  return s.length === 0 || s.endsWith('\n') ? s : s + '\n';
}

export function applyEntries(content, entries) {
  let out = content;
  for (const { category, text } of entries) {
    const bullet = `- ${text}`;
    const headingRe = new RegExp(`^## ${escapeRe(category)}\\s*$`, 'm');
    const hasHeading = headingRe.test(out);

    if (hasHeading) {
      // Skip if this exact bullet already exists anywhere in the file.
      if (out.split('\n').some(l => l.trim() === bullet)) continue;
      // Insert the bullet right after the heading line.
      out = out.replace(headingRe, (m) => `${m}\n\n${bullet}`);
    } else {
      out = ensureTrailingNewline(out);
      out += `\n## ${category}\n\n${bullet}\n`;
    }
  }
  return out;
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
