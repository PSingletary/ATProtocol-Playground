/**
 * ElementCandidate represents a potential DOM element that matches certain heuristics
 */
export interface ElementCandidate {
  selector: string;
  text: string;
  role: string | null;
  confidence: number; // 0-1
  meta: {
    tagName?: string;
    classes?: string[];
    attributes?: Record<string, string>;
    href?: string;
    'aria-label'?: string;
    'data-testid'?: string;
    'data-actor'?: string;
    title?: string;
    alt?: string;
  };
}

/**
 * Rule action types
 */
export type RuleAction = 'hide' | 'remove' | 'replace' | 'annotate';

/**
 * Rule represents a directive to apply to matched elements
 */
export interface Rule {
  selector: string;
  action: RuleAction;
  replaceText?: string; // Used when action is 'replace'
  annotation?: string; // Used when action is 'annotate'
}

/**
 * Options for scanning a document
 */
export interface ScanOptions {
  /**
   * Roles to look for (e.g., ['bookmark', 'repost', 'displayname'])
   */
  roles?: string[];
  /**
   * Minimum confidence threshold (0-1)
   */
  minConfidence?: number;
  /**
   * Whether to include elements that are currently hidden
   */
  includeHidden?: boolean;
}

/**
 * Options for applying rules
 */
export interface ApplyRulesOptions {
  /**
   * Whether to use MutationObserver to handle SPA updates
   */
  useMutationObserver?: boolean;
  /**
   * Debounce interval in milliseconds for MutationObserver
   */
  debounceMs?: number;
  /**
   * Debug mode - logs actions taken
   */
  debug?: boolean;
}

