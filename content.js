export function splitMarkdown(raw) {
  const header=raw.match(/^(?:\uFEFF)?---[ \t]*\r?\n[\s\S]*?^(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/m);
  const prefix=header?.index===0?header[0]:'';
  const body=raw.slice(prefix.length);
  return {prefix,body,eol:raw.includes('\r\n')?'\r\n':'\n'};
}
export function joinMarkdown(original,body) {
  const {prefix,eol}=original;
  return prefix+(prefix&&!prefix.endsWith('\n')&&body?eol:'')+body.replace(/\r?\n/g,eol);
}
