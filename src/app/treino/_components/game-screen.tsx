"use client";

import { PracticePage } from "@/components/practice-page";
import { NoteFeedback } from "./note-feedback";
import { RhythmTrack } from "./rhythm-track";

export function GameScreen() {
  return (
    <PracticePage
      title="Jogo"
      view="game"
      renderView={({ game, feedback, settings, placeholder }) => (
        <>
          <RhythmTrack game={game} subdivision={settings.subdivision} />
          <NoteFeedback feedback={feedback} placeholder={placeholder} />
        </>
      )}
    />
  );
}
