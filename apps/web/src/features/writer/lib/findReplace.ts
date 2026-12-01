export interface TextMatch {
  index: number;
  line: number;
}

function lineAt(source: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < source.length; i += 1) {
    if (source[i] === "\n") line += 1;
  }
  return line;
}

export function findMatches(source: string, query: string): TextMatch[] {
  if (!query) return [];
  const matches: TextMatch[] = [];
  let at = source.indexOf(query);
  while (at >= 0) {
    matches.push({ index: at, line: lineAt(source, at) });
    at = source.indexOf(query, at + query.length);
  }
  return matches;
}

export function replaceAll(source: string, query: string, replacement: string): string {
  if (!query) return source;
  return source.split(query).join(replacement);
}
