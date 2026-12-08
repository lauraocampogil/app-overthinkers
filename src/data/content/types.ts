export type AreaId = 'confidence' | 'money' | 'career' | 'love' | 'body' | 'calm' | 'study' | 'friends' | 'creative' | 'selflove';

export type Kit = {
  label: string;
  /** A ready-made goal people can tap in onboarding. */
  example: string;
  /** Believable affirmations ("I'm becoming…"), the default. */
  gentle: string[];
  /** Bold ones ("I am…"), one tap away. */
  bold: string[];
  mantras: string[];
  moves: string[];
  /** One example backup plan: "If …, then I …". */
  plan: string;
};

export type Content = {
  kits: Record<AreaId, Kit>;
  mantras: string[];
  affirmation: string;
  move: string;
  lines: string[];
  notify: { morning: string[]; evening: string[]; worries: string };
  comeBack: string;
  trialEnds: string;
  note: { open: string; remember: string; because: string; say: string; move: string; plan: string };
};
