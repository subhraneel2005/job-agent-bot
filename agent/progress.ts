export type ProgressSink = {
  addStep(label: string): number;
  completeStep(id: number, detail?: string): void;
  failStep(id: number, detail?: string): void;
  note(text: string): void;
};
