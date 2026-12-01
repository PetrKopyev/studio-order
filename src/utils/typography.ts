export function nbsp(text: string): string {
  return text
    .replace(/(?<![\p{L}\p{M}\p{N}_])([\p{Script=Cyrillic}]{1,2}) /gu, '$1\u00a0')
    .replace(/(\d+) (?=\p{L})/gu, '$1\u00a0')
    .replace(/ ([—→])(?= )/g, '\u00a0$1')
}
