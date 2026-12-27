import { UserRole } from '../../../types/common.types';
import { linksForEntry } from '../data/navigation';
import {
  CHATBOT_GREETING,
  CHATBOT_REFUSAL,
  CHATBOT_THANKS,
  CHATBOT_UNAVAILABLE,
  ChatbotKnowledgeEntry,
  KNOWLEDGE_BASE,
} from '../data/knowledgeBase';

export interface ChatbotAnswer {
  answer: string;
  topic: string;
  sources: string[];
  links: Array<{ label: string; path: string }>;
}

const MIN_MATCH_SCORE = 3;

const CONTEXT_CUES = [
  'platform',
  'app',
  'fitness tracker',
  'account',
  'dashboard',
  'panel',
  'user',
  'member',
  'trainer',
  'admin',
  'coach',
  'track',
  'tracking',
  'log',
  'logged',
  'logging',
  'record',
  'manage',
  'create',
  'add',
  'edit',
  'view',
  'use',
  'using',
  'book',
  'booking',
  'schedule',
  'appointment',
  'join',
  'set',
  'save',
  'upload',
  'export',
  'download',
  'subscribe',
  'switch',
  'workout',
  'routine',
  'membership',
  'subscription',
  'payment',
  'billing',
  'invoice',
  'coupon',
  'referral',
  'invite',
  'security',
  'password',
  '2fa',
  'privacy',
  'community',
  'challenge',
  'leaderboard',
  'calculator',
  'calculate',
  'achievement',
  'badge',
  'notification',
  'report',
  'search',
  'support',
  'preferences',
  'settings',
  'help',
];

const PLATFORM_CUES = [
  'fitness tracker',
  'platform',
  'app',
  'account',
  'dashboard',
  'panel',
  'user',
  'trainer',
  'admin',
  'workout',
  'exercise',
  'nutrition',
  'meal',
  'food',
  'water',
  'sleep',
  'goal',
  'progress',
  'calculator',
  'community',
  'challenge',
  'achievement',
  'notification',
  'report',
  'settings',
  'support',
  'message',
  'referral',
  'coupon',
  'booking',
  'appointment',
  'membership',
  'subscription',
  'privacy',
  'search',
];

const PROGRAMMING_TERMS = [
  'code',
  'coding',
  'programming',
  'typescript',
  'javascript',
  'react',
  'vue',
  'angular',
  'node',
  'python',
  'sql',
  'database',
  'api',
  'endpoint',
  'backend',
  'frontend',
  'git',
  'github',
  'debug',
  'bug',
  'deploy',
  'docker',
  'jest',
  'vitest',
  'unit test',
  'component',
  'function',
  'variable',
];

const GENERAL_TERMS = [
  'politics',
  'political',
  'president',
  'election',
  'war',
  'religion',
  'weather',
  'news',
  'movie',
  'music',
  'recipe',
  'math',
  'history',
  'science',
  'capital',
  'country',
  'celebrity',
  'crypto',
  'stock market',
];

const GREETING_PATTERN = /^(hi|hello|hey|yo|greetings|good morning|good afternoon|good evening|good day)( there| bot| assistant)?$/;
const THANKS_PATTERN = /^(thanks|thank you|thankyou|cheers)( so much| very much)?$/;

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}

function singularize(token: string): string {
  if (token.length > 4 && token.endsWith('ies')) return `${token.slice(0, -3)}y`;
  if (token.length > 4 && token.endsWith('sses')) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1);
  return token;
}

function tokenString(value: string): string {
  const tokens = normalize(value)
    .split(' ')
    .filter(Boolean)
    .map(singularize);
  return ` ${tokens.join(' ')} `;
}

function hasTerm(haystack: string, term: string): boolean {
  const needle = tokenString(term).trim();
  return needle.length > 0 && haystack.includes(` ${needle} `);
}

function hasAnyTerm(haystack: string, terms: string[]): boolean {
  return terms.some((term) => hasTerm(haystack, term));
}

function scoreEntry(entry: ChatbotKnowledgeEntry, messageTokens: string): number {
  let score = 0;

  for (const keyword of entry.keywords) {
    if (hasTerm(messageTokens, keyword)) {
      score += tokenString(keyword).trim().split(' ').length > 1 ? 6 : 3;
    }
  }

  for (const phrase of entry.phrases) {
    if (hasTerm(messageTokens, phrase)) {
      score += tokenString(phrase).trim().split(' ').length > 1 ? 8 : 5;
    }
  }

  return score;
}

function reply(
  answer: string,
  topic: string,
  sources: string[] = [],
  entryId?: string,
  role?: UserRole
): ChatbotAnswer {
  return { answer, topic, sources, links: entryId ? linksForEntry(entryId, role) : [] };
}

function refuse(): ChatbotAnswer {
  return reply(CHATBOT_REFUSAL, 'Out of scope');
}

class ChatbotService {
  answer(message: string, role?: UserRole): ChatbotAnswer {
    if (typeof message !== 'string') return refuse();

    const normalized = normalize(message);
    if (!normalized) return refuse();

    if (GREETING_PATTERN.test(normalized)) {
      return reply(CHATBOT_GREETING, 'Greeting');
    }

    if (THANKS_PATTERN.test(normalized)) {
      return reply(CHATBOT_THANKS, 'Thanks');
    }

    const messageTokens = tokenString(normalized);

    if (hasAnyTerm(messageTokens, PROGRAMMING_TERMS)) {
      return refuse();
    }

    let best: ChatbotKnowledgeEntry | null = null;
    let bestScore = 0;

    for (const entry of KNOWLEDGE_BASE) {
      const score = scoreEntry(entry, messageTokens);
      if (score > bestScore) {
        best = entry;
        bestScore = score;
      }
    }

    if (hasAnyTerm(messageTokens, GENERAL_TERMS) && bestScore < 8) {
      return refuse();
    }

    const hasPlatformContext = hasAnyTerm(messageTokens, PLATFORM_CUES);
    const hasDomainAction = hasAnyTerm(messageTokens, CONTEXT_CUES);

    if (!best || bestScore < MIN_MATCH_SCORE) {
      return hasPlatformContext && hasDomainAction
        ? reply(CHATBOT_UNAVAILABLE, 'Unverified platform topic')
        : refuse();
    }

    return reply(best.answer, best.topic, best.sources, best.id, role);
  }
}

export const chatbotService = new ChatbotService();
export default chatbotService;
