import type { QuestionnaireQuestion } from '../types';

export const refundQuestion: QuestionnaireQuestion = {
  name: 'refund',
  title: 'Which payments should Ray refund?',
  options: [
    { value: 'today', title: 'Only today’s failed payments', isSuggested: true },
    { value: 'week', title: 'All failed payments this week', description: 'Up to 42 payments' },
    { value: 'pick', title: 'Let me pick each one' },
  ],
};

export const noticeQuestion: QuestionnaireQuestion = {
  name: 'notices',
  title: 'Which notices should Ray send?',
  description: 'Pick all that apply.',
  selectionType: 'multiple',
  options: [
    { value: 'email', title: 'Email the customer' },
    { value: 'sms', title: 'SMS the customer' },
    { value: 'slack', title: 'Notify my team on Slack' },
  ],
};

export const noteQuestion: QuestionnaireQuestion = {
  name: 'note',
  title: 'Anything Ray should tell the customers?',
  description: 'Ray adds this to the refund email.',
  placeholder: 'Type a short note',
};
