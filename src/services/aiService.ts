export type AiPortraitGenerator = (prompt: string) => Promise<string>;

export const mockAiPortrait: AiPortraitGenerator = async (_prompt: string) => {
  return 'ШІ-погляд: поки недоступно.';
};