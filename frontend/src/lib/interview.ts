export type InterviewQuestion = { topic: string; prompt: string };

// Demo prompts only. Replace this module with a real question service later.
export const demoQuestions: InterviewQuestion[] = [
  { topic: 'Experience', prompt: 'Tell us about a project where you used one of your strongest skills.' },
  { topic: 'Problem solving', prompt: 'Describe a difficult technical problem you solved and how you approached it.' },
  { topic: 'Collaboration', prompt: 'How do you work through a disagreement about a technical decision?' },
  { topic: 'Role skills', prompt: 'Which skill would you bring to this role first, and how have you applied it?' },
  { topic: 'Learning', prompt: 'Tell us about a recent tool or concept you learned and why.' },
];

export function simulatedFeedback(answer: string) {
  if (answer.trim().length < 30) return 'Demo feedback: add a little more detail about your approach and outcome.';
  return 'Demo feedback: response captured. A real evaluation requires an AI service integration.';
}
