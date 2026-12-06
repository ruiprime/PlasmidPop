/** Structured context for translating a diagnostic while preserving its plain-text report. */
export interface CloningMessage {
  readonly key: string;
  readonly values?: Readonly<Record<string, string | number>>;
}

/** A calculation keeps its plain-text report for non-UI callers. */
export interface CloningProblemReport {
  readonly problem: string | null;
  readonly problemMessage?: CloningMessage | undefined;
}
