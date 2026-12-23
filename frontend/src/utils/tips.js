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
  'Start your first message with a short introduction: where you are from, why you learn the language and what you like.',
  'Choose one topic for each conversation, like food, travel or your studies, so you learn the words that go with it.',
  'When you correct your partner, write the correct sentence again instead of only saying that it was wrong.',
  'If you do not understand a message, ask your partner to say it in a simpler way before you use a translator.',
  'Teach your partner one expression from your culture each week and explain when people use it.',
  'Read your message again before you send it. Finding your own mistakes is a great way to learn.',
  'Be patient with slow answers. Your partner may live in another time zone or be busy with exams.',
  'Thank your partner for every correction. A friendly exchange lasts longer than a perfect one.',
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Same tip for the whole day, a different one tomorrow.
 * The day is counted from the user's local date (year, month, day), so the
 * tip changes at local midnight. Counting from date.getTime() alone would use
 * UTC days, and in China (UTC+8) the tip would change at 8:00 in the morning.
 */
export function tipOfTheDay(date = new Date()) {
  const localDay = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const dayNumber = Math.floor(localDay / MS_PER_DAY);
  return dayNumber % EXCHANGE_TIPS.length;
}

export function timeOfDayGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
