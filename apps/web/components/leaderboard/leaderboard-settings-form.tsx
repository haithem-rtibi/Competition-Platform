'use client';

import React, { useState, useTransition } from 'react';
import {
  Button,
  Input,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Switch,
  Alert,
  AlertDescription,
} from '@competition/ui';
import { updateLeaderboardSettingsAction } from '../../lib/actions/scoring';
import {
  Trophy,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Medal,
  Users,
  Hash,
} from 'lucide-react';

interface LeaderboardSettingsFormProps {
  initialSettings: {
    leaderboard_enabled: boolean;
    winner_count: number;
    show_scores: boolean;
    show_ranking: boolean;
    show_team_members: boolean;
  };
}

export function LeaderboardSettingsForm({
  initialSettings,
}: LeaderboardSettingsFormProps) {
  const [leaderboardEnabled, setLeaderboardEnabled] = useState(
    initialSettings.leaderboard_enabled ?? true
  );
  const [winnerCount, setWinnerCount] = useState<number>(
    initialSettings.winner_count ?? 3
  );
  const [customCountInput, setCustomCountInput] = useState<string>(
    String(initialSettings.winner_count ?? 3)
  );
  const [presetSelection, setPresetSelection] = useState<'1' | '3' | '5' | 'custom'>(() => {
    const val = initialSettings.winner_count ?? 3;
    if (val === 1) return '1';
    if (val === 3) return '3';
    if (val === 5) return '5';
    return 'custom';
  });

  const [showScores, setShowScores] = useState(initialSettings.show_scores ?? true);
  const [showRanking, setShowRanking] = useState(initialSettings.show_ranking ?? true);
  const [showTeamMembers, setShowTeamMembers] = useState(
    initialSettings.show_team_members ?? true
  );

  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handlePresetChange = (preset: '1' | '3' | '5' | 'custom') => {
    setPresetSelection(preset);
    if (preset === '1') {
      setWinnerCount(1);
    } else if (preset === '3') {
      setWinnerCount(3);
    } else if (preset === '5') {
      setWinnerCount(5);
    } else {
      const parsed = parseInt(customCountInput, 10);
      setWinnerCount(!isNaN(parsed) && parsed >= 1 ? parsed : 10);
    }
  };

  const handleCustomCountChange = (val: string) => {
    setCustomCountInput(val);
    const parsed = parseInt(val, 10);
    if (!isNaN(parsed) && parsed >= 1) {
      setWinnerCount(parsed);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const formData = new FormData();
    formData.append('leaderboardEnabled', String(leaderboardEnabled));
    formData.append('winnerCount', String(winnerCount));
    formData.append('showScores', String(showScores));
    formData.append('showRanking', String(showRanking));
    formData.append('showTeamMembers', String(showTeamMembers));

    startTransition(async () => {
      const res = await updateLeaderboardSettingsAction(formData);
      if (!res.success) {
        setErrorMsg(res.error || 'Failed to update leaderboard settings.');
      } else {
        setSuccessMsg(res.message || 'Settings updated successfully.');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      {errorMsg && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">{errorMsg}</AlertDescription>
        </Alert>
      )}

      {successMsg && (
        <Alert className="border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription className="text-xs">{successMsg}</AlertDescription>
        </Alert>
      )}

      {/* Master Toggle Card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Trophy className="h-4 w-4 text-primary" />
                <span>Leaderboard Master Switch</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Enable or disable the public leaderboard at <code>/leaderboard</code>.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground">
                {leaderboardEnabled ? 'Active' : 'Disabled'}
              </span>
              <Switch
                checked={leaderboardEnabled}
                onCheckedChange={setLeaderboardEnabled}
                aria-label="Master Leaderboard Toggle"
              />
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Winner Count & Podium Format Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Medal className="h-4 w-4 text-primary" />
            <span>Winner Count & Podium Layout</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Choose how many top teams receive podium honors and laurel recognition. The public leaderboard will dynamically adapt its visual pedestal.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            {/* 1 Winner */}
            <button
              type="button"
              onClick={() => handlePresetChange('1')}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                presetSelection === '1'
                  ? 'border-primary bg-primary/10 shadow-xs ring-1 ring-primary'
                  : 'hover:bg-muted/50 border-border'
              }`}
            >
              <div className="font-bold text-sm flex items-center justify-between">
                <span>1 Champion</span>
                <span className="text-base">🏆</span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                Single Grand Champion gold pedestal.
              </p>
            </button>

            {/* 3 Winners */}
            <button
              type="button"
              onClick={() => handlePresetChange('3')}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                presetSelection === '3'
                  ? 'border-primary bg-primary/10 shadow-xs ring-1 ring-primary'
                  : 'hover:bg-muted/50 border-border'
              }`}
            >
              <div className="font-bold text-sm flex items-center justify-between">
                <span>Top 3 Classic</span>
                <span className="text-base">🥇🥈🥉</span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                Classic Olympic 3-tiered medal podium.
              </p>
            </button>

            {/* 5 Winners */}
            <button
              type="button"
              onClick={() => handlePresetChange('5')}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                presetSelection === '5'
                  ? 'border-primary bg-primary/10 shadow-xs ring-1 ring-primary'
                  : 'hover:bg-muted/50 border-border'
              }`}
            >
              <div className="font-bold text-sm flex items-center justify-between">
                <span>Top 5 Finalists</span>
                <span className="text-base">⭐</span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                Top 3 podium + 4th and 5th laureates.
              </p>
            </button>

            {/* Custom */}
            <button
              type="button"
              onClick={() => handlePresetChange('custom')}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                presetSelection === 'custom'
                  ? 'border-primary bg-primary/10 shadow-xs ring-1 ring-primary'
                  : 'hover:bg-muted/50 border-border'
              }`}
            >
              <div className="font-bold text-sm flex items-center justify-between">
                <span>Custom Count</span>
                <span className="text-base">🎯</span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                Define custom number of top winners.
              </p>
            </button>
          </div>

          {presetSelection === 'custom' && (
            <div className="p-3.5 rounded-lg bg-muted/30 border space-y-1.5 max-w-xs">
              <label className="text-xs font-semibold text-foreground">
                Custom Number of Winners:
              </label>
              <Input
                type="number"
                min="1"
                step="1"
                value={customCountInput}
                onChange={(e) => handleCustomCountChange(e.target.value)}
                placeholder="e.g. 10"
                className="font-mono text-xs"
              />
            </div>
          )}

          <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 text-xs text-muted-foreground flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
            <span>
              Configured: <strong>Top {winnerCount} {winnerCount === 1 ? 'team' : 'teams'}</strong> will be recognized as official competition winners.
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Public Visibility Granularity */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Sliders className="h-4 w-4 text-primary" />
            <span>Public Data Visibility Controls</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Control what data points anonymous visitors can see on the public leaderboard.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 divide-y">
          {/* Show Scores Toggle */}
          <div className="flex items-center justify-between pt-2">
            <div className="space-y-0.5 pr-4">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Hash className="h-4 w-4 text-primary" />
                <span>Display Numerical Scores</span>
              </div>
              <p className="text-xs text-muted-foreground">
                When enabled, visitors see points and score breakdowns. When disabled, raw numbers are stripped server-side.
              </p>
            </div>
            <Switch
              checked={showScores}
              onCheckedChange={setShowScores}
              aria-label="Show Scores Toggle"
            />
          </div>

          {/* Show Ranking Toggle */}
          <div className="flex items-center justify-between pt-4">
            <div className="space-y-0.5 pr-4">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Medal className="h-4 w-4 text-primary" />
                <span>Display Numerical Ranks (#1, #2...)</span>
              </div>
              <p className="text-xs text-muted-foreground">
                When enabled, teams are marked with rank badges. When disabled, teams are listed without rank numbers.
              </p>
            </div>
            <Switch
              checked={showRanking}
              onCheckedChange={setShowRanking}
              aria-label="Show Ranking Toggle"
            />
          </div>

          {/* Show Team Members Toggle */}
          <div className="flex items-center justify-between pt-4">
            <div className="space-y-0.5 pr-4">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Users className="h-4 w-4 text-primary" />
                <span>Display Team Member Rosters</span>
              </div>
              <p className="text-xs text-muted-foreground">
                When enabled, participant names are shown alongside team names on the podium and table.
              </p>
            </div>
            <Switch
              checked={showTeamMembers}
              onCheckedChange={setShowTeamMembers}
              aria-label="Show Team Members Toggle"
            />
          </div>
        </CardContent>

        <CardFooter className="border-t pt-4 flex justify-between items-center">
          <p className="text-xs text-muted-foreground">
            Changes take effect immediately across all client sessions.
          </p>
          <Button type="submit" disabled={isPending} className="gap-1.5 text-xs">
            {isPending ? 'Saving...' : 'Save Configuration'}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
