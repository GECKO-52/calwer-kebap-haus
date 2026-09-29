import { useMutation } from '@tanstack/react-query';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface SendMessageInput {
  message: string;
  conversationHistory?: ChatMessage[];
}

export function useSendMessage() {
  return useMutation({
    mutationFn: async (input: SendMessageInput) => {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input.message,
          conversationHistory: input.conversationHistory || [],
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.message || data?.error || 'Chat-Anfrage fehlgeschlagen');
      }

      return {
        message: data?.message || 'Entschuldigung, ich konnte deine Nachricht nicht verarbeiten.',
      };
    },
  });
}
