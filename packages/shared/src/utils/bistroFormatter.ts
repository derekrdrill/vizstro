/**
 * Bistro formatter for character-driven output messages.
 * Provides consistent formatting for Chef Vizcenzo, Sous Tess, and Diffany the Expo.
 */

type BistroCharacter = 'chef' | 'tess' | 'diffany';

type MessageType = 'start' | 'middle' | 'end' | 'error' | 'success' | 'info';

interface BistroMessageOptions {
  character?: BistroCharacter;
  emoji?: string;
  message: string;
  type?: MessageType;
}

/**
 * Default emojis for bistro mode messages (restaurant/food themed).
 */
const DEFAULT_EMOJIS: Record<MessageType, string> = {
  end: '✨',
  error: '❌',
  info: 'ℹ️',
  middle: '🍽️',
  start: '👨‍🍳',
  success: '✔',
};

/**
 * Gets the character emoji for a given character.
 */
function getCharacterEmoji(character?: BistroCharacter): string {
  if (character === 'chef') {
    // 👨‍🍳 - Man + ZWJ + Cooking (using fromCodePoint for proper encoding)
    return String.fromCodePoint(0x1f468, 0x200d, 0x1f373);
  }
  if (character === 'tess') {
    // 👩‍🍳 - Woman + ZWJ + Cooking (using fromCodePoint for proper encoding)
    return String.fromCodePoint(0x1f469, 0x200d, 0x1f373);
  }
  if (character === 'diffany') {
    // 👱‍♀️ - Blonde + ZWJ + Female sign (using fromCodePoint for proper encoding)
    return String.fromCodePoint(0x1f471, 0x200d, 0x2640, 0xfe0f);
  }
  return '';
}

/**
 * Gets the character name for a given character.
 * Uses full names for start/end messages, can shorten in middle if already called out.
 */
function getCharacterName({
  character,
  isFirstCall = true,
  type,
}: {
  character?: BistroCharacter;
  isFirstCall?: boolean;
  type?: MessageType;
}): string {
  if (!character) {
    return '';
  }

  const isStartOrEnd = type === 'start' || type === 'end';
  const shouldUseFullName = isStartOrEnd || isFirstCall;

  if (character === 'chef') {
    return shouldUseFullName ? 'Chef Vizcenzo' : 'Vizcenzo';
  }

  if (character === 'tess') {
    return shouldUseFullName ? 'Sous Tess' : 'Tess';
  }

  if (character === 'diffany') {
    return shouldUseFullName ? 'Diffany the Expo' : 'Diffany';
  }

  return '';
}

/**
 * Gets the emoji to use for a message.
 * Uses provided emoji, or default for bistro mode, or none for standard mode.
 */
function getMessageEmoji({
  bistroMode,
  emoji,
  type = 'middle',
}: {
  bistroMode: boolean;
  emoji?: string;
  type?: MessageType;
}): string {
  if (emoji) {
    return emoji;
  }

  if (bistroMode) {
    return DEFAULT_EMOJIS[type];
  }

  return '';
}

/**
 * Formats a bistro mode message with character context.
 */
function formatBistroMessage({
  character,
  emoji,
  message,
  type = 'middle',
}: BistroMessageOptions & { bistroMode: boolean }): string {
  const characterName = getCharacterName({ character, type });
  const hasCharacter = characterName.length > 0;
  const characterEmoji = getCharacterEmoji(character);
  const hasCharacterEmoji = characterEmoji.length > 0;

  // Use character emoji if available, otherwise use provided emoji
  // For middle/info messages, don't use default emoji unless explicitly provided
  let messageEmoji = '';
  if (hasCharacterEmoji) {
    messageEmoji = characterEmoji;
  } else if (emoji) {
    messageEmoji = emoji;
  } else if (type !== 'middle' && type !== 'info') {
    // Only use default emoji for start/end/error/success, not middle/info
    messageEmoji = getMessageEmoji({ bistroMode: true, emoji, type });
  }
  const hasEmoji = messageEmoji.length > 0;
  const emojiPrefix = hasEmoji ? `${messageEmoji} ` : '';
  const isErrorType = type === 'error';
  const isCharacterMessage =
    hasCharacter && (type === 'start' || type === 'end' || type === 'error' || type === 'success');

  if (isCharacterMessage) {
    const errorSuffix = isErrorType ? ' encountered an issue: ' : ': ';
    return `${emojiPrefix}${characterName}${errorSuffix}${message}`;
  }

  // Middle/info messages: just the message with emoji (only if explicitly provided or character emoji)
  return `${emojiPrefix}${message}`;
}

/**
 * Formats a standard (non-bistro) message.
 */
function formatStandardMessage({ emoji, message }: { emoji?: string; message: string }): string {
  const messageEmoji = emoji || '';
  const hasEmoji = messageEmoji.length > 0;

  if (hasEmoji) {
    return `${messageEmoji} ${message}`;
  }

  return message;
}

/**
 * Main formatter function that switches between bistro and standard modes.
 */
function formatMessage({
  bistroMode,
  character,
  emoji,
  message,
  type,
}: {
  bistroMode: boolean;
  character?: BistroCharacter;
  emoji?: string;
  message: string;
  type?: MessageType;
}): string {
  if (bistroMode) {
    return formatBistroMessage({ bistroMode, character, emoji, message, type });
  }

  return formatStandardMessage({ emoji, message });
}

/**
 * Helper functions for common message patterns.
 */
export const bistroFormatter = {
  /**
   * Formats an end message (completion of an operation).
   */
  end: ({
    bistroMode,
    character,
    message,
  }: {
    bistroMode: boolean;
    character?: BistroCharacter;
    message: string;
  }): string => {
    return formatMessage({ bistroMode, character, message, type: 'end' });
  },

  /**
   * Formats an error message.
   */
  error: ({
    bistroMode,
    character,
    message,
  }: {
    bistroMode: boolean;
    character?: BistroCharacter;
    message: string;
  }): string => {
    return formatMessage({ bistroMode, character, emoji: '❌', message, type: 'error' });
  },

  /**
   * Formats an info message.
   */
  info: ({
    bistroMode,
    emoji,
    message,
  }: {
    bistroMode: boolean;
    emoji?: string;
    message: string;
  }): string => {
    return formatMessage({ bistroMode, emoji, message, type: 'info' });
  },

  /**
   * Formats a middle/progress message (during an operation).
   */
  middle: ({
    bistroMode,
    emoji,
    message,
  }: {
    bistroMode: boolean;
    emoji?: string;
    message: string;
  }): string => {
    return formatMessage({ bistroMode, emoji, message, type: 'middle' });
  },

  /**
   * Formats a start message (beginning of an operation).
   */
  start: ({
    bistroMode,
    character,
    message,
  }: {
    bistroMode: boolean;
    character?: BistroCharacter;
    message: string;
  }): string => {
    return formatMessage({ bistroMode, character, message, type: 'start' });
  },

  /**
   * Formats a success message.
   */
  success: ({
    bistroMode,
    character,
    message,
  }: {
    bistroMode: boolean;
    character?: BistroCharacter;
    message: string;
  }): string => {
    return formatMessage({ bistroMode, character, emoji: '✔', message, type: 'success' });
  },
};

export default bistroFormatter;
