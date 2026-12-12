// tslint:disable
/* eslint-disable */
import React from 'react';
import DeskMiniGamesModal from './DeskMiniGamesModal';

export interface ResumeDeskModalProps {
  onClose: () => void;
  onComplete: (correctCount: number, totalCount: number) => void;
}

export default function ResumeDeskModal({
  onClose,
  onComplete,
}: ResumeDeskModalProps) {
  return (
    <DeskMiniGamesModal
      kind="resume_sort"
      title="Candidate Resume Screening Desk"
      level={1}
      seed={0}
      onClose={onClose}
      onComplete={onComplete}
    />
  );
}
