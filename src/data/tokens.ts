import type { ReserveType, Token, TokenType } from '../game/types';
export const TOKEN_CATALOG: Token[] = [];

const backs: Record<TokenType, string[]> = {
  Blank: ['Blank'],
  Queen: Array(9).fill('Queen'),
  Drone: [...Array(2).fill('1+1'), ...Array(4).fill('2+1'), ...Array(2).fill('3+1')],
  Adult: [...Array(6).fill('2'), ...Array(6).fill('3'), ...Array(4).fill('4')],
  Larva: Array(6).fill('1'),
};
for (const type of Object.keys(backs) as TokenType[])
  backs[type].forEach((back, i) => TOKEN_CATALOG.push({ id: type.toLowerCase() + '-' + i, type, back }));

export const TOKENS: Record<string, Token> = Object.fromEntries(TOKEN_CATALOG.map((t) => [t.id, t]));

export function takeRandomTokens(pool: string[], count: number) {
  let picked: string[] = [];
  while (picked.length < count && pool.length) picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return picked;
}

export function initialTokens(players: number) {
  let reserve = Object.fromEntries(
    ['Adult', 'Drone', 'Larva', 'Queen'].map((t) => [t, TOKEN_CATALOG.filter((x) => x.type === t).map((x) => x.id)]),
  ) as Record<ReserveType, string[]>;
  let bag = ['blank-0', ...takeRandomTokens(reserve.Larva, 2), ...takeRandomTokens(reserve.Adult, 3 + players)];
  return { bag, reserve, removedTokens: [] as string[] };
}
