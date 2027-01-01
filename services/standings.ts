import { Match, Team } from '../types';

export const KNOCKOUT_ROUNDS = ['Round of 32', 'Round of 16', 'Quarter Final', 'Semi Final', 'Third Place', 'Final'];

export interface TableRow {
  teamId: string;
  teamName: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

// League table for one round robin tournament.
// Points: win 3, draw 1. Ties: goal difference, goals scored, head-to-head, then name.
export const roundRobinTable = (tournamentId: string, teams: Team[], matches: Match[]): TableRow[] => {
  const rows = new Map<string, TableRow>();
  teams
    .filter(t => t.tournamentId === tournamentId)
    .forEach(t => rows.set(t.id, {
      teamId: t.id, teamName: t.name, played: 0, won: 0, drawn: 0, lost: 0,
      goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0
    }));

  const played = matches.filter(m =>
    m.tournamentId === tournamentId && m.status === 'Completed' && rows.has(m.teamA.id) && rows.has(m.teamB.id));

  played.forEach(m => {
    const a = rows.get(m.teamA.id)!;
    const b = rows.get(m.teamB.id)!;
    const sa = Number(m.teamA.score) || 0;
    const sb = Number(m.teamB.score) || 0;
    a.played++; b.played++;
    a.goalsFor += sa; a.goalsAgainst += sb;
    b.goalsFor += sb; b.goalsAgainst += sa;
    if (sa > sb) { a.won++; a.points += 3; b.lost++; }
    else if (sb > sa) { b.won++; b.points += 3; a.lost++; }
    else { a.drawn++; b.drawn++; a.points++; b.points++; }
  });

  rows.forEach(r => { r.goalDifference = r.goalsFor - r.goalsAgainst; });

  const headToHead = (x: string, y: string) => played.reduce((net, m) => {
    const diff = (Number(m.teamA.score) || 0) - (Number(m.teamB.score) || 0);
    if (m.teamA.id === x && m.teamB.id === y) return net + Math.sign(diff);
    if (m.teamA.id === y && m.teamB.id === x) return net - Math.sign(diff);
    return net;
  }, 0);

  const tiedCount = (r: TableRow) => Array.from(rows.values()).filter(o =>
    o.points === r.points && o.goalDifference === r.goalDifference && o.goalsFor === r.goalsFor).length;

  return Array.from(rows.values()).sort((x, y) =>
    y.points - x.points ||
    y.goalDifference - x.goalDifference ||
    y.goalsFor - x.goalsFor ||
    // Head-to-head only settles a two-way tie; three or more can beat each other in a circle
    (tiedCount(x) === 2 ? headToHead(y.teamId, x.teamId) : 0) ||
    x.teamName.localeCompare(y.teamName));
};

// Winner of a finished knockout match. A level score needs the penalty winner.
export const matchWinnerId = (m: Match): string => {
  if (m.status !== 'Completed') return '';
  const sa = Number(m.teamA.score) || 0;
  const sb = Number(m.teamB.score) || 0;
  if (sa > sb) return m.teamA.id;
  if (sb > sa) return m.teamB.id;
  return m.winnerId || '';
};

export const knockoutRounds = (tournamentId: string, matches: Match[]) => {
  const own = matches.filter(m => m.tournamentId === tournamentId);
  const rounds = KNOCKOUT_ROUNDS
    .map(name => ({ name, matches: own.filter(m => m.round === name) }))
    .filter(r => r.matches.length > 0);
  const unassigned = own.filter(m => !KNOCKOUT_ROUNDS.includes(m.round || ''));
  if (unassigned.length) rounds.push({ name: 'Round not set', matches: unassigned });

  const final = own.find(m => m.round === 'Final');
  const championId = final ? matchWinnerId(final) : '';
  const champion = championId && final
    ? (final.teamA.id === championId ? final.teamA.name : final.teamB.name)
    : '';
  return { rounds, champion };
};
