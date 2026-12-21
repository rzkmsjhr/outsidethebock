/**
 * Letter widths of Anybody (weight 800) in thousandths of an em, at the two cuts the
 * site uses. The width axis is linear, so any cut in between follows from these two.
 * Measured in the browser. Measure again if the display font or its weight changes.
 */
export const CONDENSED = 62;
export const WIDE = 150;

const CHARS = ' !"#$%&\'()*+,-./0123456789:;?ABCDEFGHIJKLMNOPQRSTUVWXYZÀÁÂÄÇÈÉÊËÍÎÏÑÒÓÔÖÙÚÛÜ’‘“”–€';
const table = (values: string) => new Map(values.split(' ').map((value, i) => [CHARS[i], Number(value)]));

const condensed = table(
  '135 223 249 577 424 518 536 149 256 258 255 254 224 281 197 319 410 370 413 409 432 407 408 363 407 408 197 221 429 444 427 425 424 317 306 432 430 209 423 426 306 648 530 429 419 431 426 429 375 433 440 678 453 452 324 444 444 444 444 425 317 317 317 317 209 209 209 530 429 429 429 429 433 433 433 433 148 148 283 283 319 460',
);
const wide = table(
  '425 366 403 1105 993 1135 1258 258 563 571 399 398 467 739 346 777 943 911 973 978 932 960 974 879 956 976 346 436 962 1180 1084 1075 1070 957 875 1121 1107 493 1066 1000 847 1378 1228 1125 1015 1125 1053 1082 1055 1125 1098 1582 1084 1124 988 1180 1180 1180 1180 1075 957 957 957 957 493 493 493 1228 1125 1125 1125 1125 1125 1125 1125 1125 305 305 514 514 826 998',
);

/** Must match the letter-spacing of `type-display` in global.css. */
const TRACKING = 12;

/** Width of a line in em at one of the two cuts. */
export function emWidth(text: string, cut: 'condensed' | 'wide'): number {
  const [map, fallback] = cut === 'wide' ? [wide, 1130] : [condensed, 440];
  return [...text.toUpperCase()].reduce((sum, char) => sum + (map.get(char) ?? fallback) + TRACKING, 0) / 1000;
}
