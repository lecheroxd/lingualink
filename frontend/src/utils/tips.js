/**
 * Practical language-exchange tips shown on the learner dashboard
 * (general study advice written by the team, not quotations).
 */
export const EXCHANGE_TIPS = [
  'Split each session in two halves: one half in your language, one half in your partner\'s language.',
  'Agree on how you want to be corrected: after every mistake, or only at the end of the message.',
  'Start with your partner\'s interests. Talking about something you both like keeps the chat going.',
  'Keep a small notebook of the new words your partner teaches you and reuse them in your next message.',
  'Do not be afraid of mistakes. Your partner is learning too, and mistakes show what to practise next.',
  'Send short messages often instead of one long message a week. Regular practice beats long sessions.',
  'Ask your partner how they would say a sentence naturally, not only whether it is correct.',
  'Write your learning level honestly on your profile so partners can adapt their language.',
];

/** Same tip for the whole day, a different one tomorrow. */
export function tipOfTheDay(date = new Date()) {
  const dayNumber = Math.floor(date.getTime() / 86400000);
  return dayNumber % EXCHANGE_TIPS.length;
}

export function timeOfDayGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
