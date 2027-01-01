import React, { useState } from 'react';
import { Match, Team, Tournament } from '../types';
import { roundRobinTable, knockoutRounds, matchWinnerId } from '../services/standings';

interface Props {
  tournaments: Tournament[];
  teams: Team[];
  matches: Match[];
}

export const TournamentStandings: React.FC<Props> = ({ tournaments, teams, matches }) => {
  const [selectedId, setSelectedId] = useState('');

  if (tournaments.length === 0) {
    return <p className="text-gray-500 text-sm italic">No tournaments available yet.</p>;
  }

  const active = tournaments.find(t => t.id === selectedId) || tournaments[0];
  const isKnockout = active.format === 'Knockout';
  const table = isKnockout ? [] : roundRobinTable(active.id, teams, matches);
  const usesGoals = ['football', 'hockey', 'handball'].includes((active.sport || '').toLowerCase());
  const scoreHeads = usesGoals ? ['GF', 'GA', 'GD'] : ['For', 'Against', 'Diff'];
  const { rounds, champion } = knockoutRounds(active.id, isKnockout ? matches : []);

  const side = (m: Match, team: Match['teamA']) => {
    const winner = matchWinnerId(m);
    const tone = !winner ? 'text-white' : winner === team.id ? 'text-white font-bold' : 'text-gray-600';
    return (
      <div className={`flex justify-between gap-3 ${tone}`}>
        <span>{team.name || 'TBD'}</span>
        <span>{m.status === 'Upcoming' ? '-' : team.score ?? 0}</span>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {tournaments.map(t => (
          <button
            key={t.id}
            onClick={() => setSelectedId(t.id)}
            className={`px-4 py-2 rounded text-sm font-bold uppercase tracking-wider transition-colors ${
              active.id === t.id ? 'bg-brand-red text-white' : 'bg-neutral-800 text-gray-400 hover:bg-neutral-700'
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>

      <p className="text-xs text-gray-500 uppercase tracking-wider">
        {active.sport} · {active.categoryName} · {isKnockout ? 'Knockout' : 'Round Robin'}
      </p>

      {isKnockout ? (
        <div className="space-y-4">
          {champion && (
            <div className="rounded-lg border border-brand-red bg-neutral-900 p-4 text-white font-bold">
              Champion: {champion}
            </div>
          )}
          {rounds.length === 0 ? (
            <p className="text-gray-500 text-sm italic">No knockout matches scheduled yet.</p>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-2">
              {rounds.map(r => (
                <div key={r.name} className="min-w-[220px] flex-1 space-y-3">
                  <h4 className="font-display font-bold text-gray-200 uppercase tracking-wider text-sm">{r.name}</h4>
                  {r.matches.map(m => (
                    <div key={m.id} className="rounded-lg border border-neutral-800 bg-brand-gray p-3 text-sm space-y-1">
                      {side(m, m.teamA)}
                      {side(m, m.teamB)}
                      {m.status === 'Completed' && Number(m.teamA.score) === Number(m.teamB.score) && (
                        <div className="text-xs text-gray-500">
                          {matchWinnerId(m) ? 'Decided on penalties' : 'Level: winner not recorded'}
                        </div>
                      )}
                      {m.status === 'Live' && <div className="text-xs text-red-500 font-bold uppercase">Live</div>}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-neutral-800">
          <table className="w-full text-left text-sm text-gray-400">
            <thead className="bg-neutral-900 text-gray-200 uppercase font-display tracking-wider">
              <tr>
                {['Pos', 'Team', 'P', 'W', 'D', 'L', ...scoreHeads, 'Pts'].map(h => (
                  <th key={h} className={`px-4 py-3 ${h === 'Pos' || h === 'Team' ? '' : 'text-center'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800 bg-brand-gray">
              {table.map((r, i) => (
                <tr key={r.teamId} className="hover:bg-white/5 transition">
                  <td className="px-4 py-3 font-bold">{i + 1}</td>
                  <td className="px-4 py-3 font-medium text-white">{r.teamName}</td>
                  <td className="px-4 py-3 text-center">{r.played}</td>
                  <td className="px-4 py-3 text-center text-green-400">{r.won}</td>
                  <td className="px-4 py-3 text-center">{r.drawn}</td>
                  <td className="px-4 py-3 text-center text-red-400">{r.lost}</td>
                  <td className="px-4 py-3 text-center">{r.goalsFor}</td>
                  <td className="px-4 py-3 text-center">{r.goalsAgainst}</td>
                  <td className="px-4 py-3 text-center">{r.goalDifference}</td>
                  <td className="px-4 py-3 text-center font-bold text-white text-base">{r.points}</td>
                </tr>
              ))}
              {table.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-gray-600 italic">No teams in this tournament yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
