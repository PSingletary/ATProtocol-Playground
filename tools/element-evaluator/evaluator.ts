import type {
  ElementCandidate,
  Rule,
  RuleAction,
  ScanOptions,
  ApplyRulesOptions,
} from './types.js';

/**
 * Generates a unique CSS selector for an element
 */
function generateSelector(element: Element): string {
  if (element.id) {
    return `#${CSS.escape(element.id)}`;
  }

  const path: string[] = [];
  let current: Element | null = element;

  while (current && current.nodeType === Node.ELEMENT_NODE) {
    let selector = current.nodeName.toLowerCase();

    if (current.id) {
      selector += `#${CSS.escape(current.id)}`;
      path.unshift(selector);
      break;
    }

    if (current.className && typeof current.className === 'string') {
      const classes = current.className
        .split(/\s+/)
        .filter((c) => c.length > 0)
        .map((c) => `.${CSS.escape(c)}`)
        .join('');
      if (classes) {
        selector += classes;
      }
    }

    // Add nth-child if there are siblings with the same tag
    if (current.parentElement) {
      const siblings = Array.from(current.parentElement.children).filter(
        (el) => el.nodeName === current!.nodeName
      );
      if (siblings.length > 1) {
        const index = siblings.indexOf(current) + 1;
        selector += `:nth-of-type(${index})`;
      }
    }

    path.unshift(selector);

    // Stop if we've built enough specificity
    if (path.length > 3) {
      break;
    }

    current = current.parentElement;
  }

  return path.join(' > ');
}

/**
 * Gets text content from an element, including aria-label and title fallbacks
 */
function getElementText(element: Element): string {
  const ariaLabel = element.getAttribute('aria-label');
  const title = element.getAttribute('title');
  const alt = element.getAttribute('alt');
  const textContent = element.textContent?.trim() || '';

  return ariaLabel || title || alt || textContent;
}

/**
 * Checks if an element matches bookmark heuristics
 */
function matchesBookmarkHeuristics(element: Element): { match: boolean; confidence: number } {
  const text = getElementText(element).toLowerCase();
  const ariaLabel = element.getAttribute('aria-label')?.toLowerCase() || '';
  const title = element.getAttribute('title')?.toLowerCase() || '';
  const className = element.className?.toString().toLowerCase() || '';
  const testId = element.getAttribute('data-testid')?.toLowerCase() || '';

  const bookmarkKeywords = ['bookmark', 'save', 'save post', 'save for later'];
  const combinedText = `${text} ${ariaLabel} ${title} ${className} ${testId}`;

  let confidence = 0;
  if (bookmarkKeywords.some((keyword) => combinedText.includes(keyword))) {
    confidence += 0.7;
  }
  if (element.tagName === 'BUTTON' || element.getAttribute('role') === 'button') {
    confidence += 0.2;
  }
  if (testId.includes('bookmark')) {
    confidence += 0.1;
  }

  return {
    match: confidence > 0.5,
    confidence: Math.min(confidence, 1),
  };
}

/**
 * Checks if an element matches repost/reshare heuristics
 */
function matchesRepostHeuristics(element: Element): { match: boolean; confidence: number } {
  const text = getElementText(element).toLowerCase();
  const ariaLabel = element.getAttribute('aria-label')?.toLowerCase() || '';
  const title = element.getAttribute('title')?.toLowerCase() || '';
  const className = element.className?.toString().toLowerCase() || '';
  const testId = element.getAttribute('data-testid')?.toLowerCase() || '';

  const repostKeywords = [
    'repost',
    'reshare',
    'repost post',
    'boost',
    'quote',
    'quote post',
    'share',
  ];
  const combinedText = `${text} ${ariaLabel} ${title} ${className} ${testId}`;

  let confidence = 0;
  if (repostKeywords.some((keyword) => combinedText.includes(keyword))) {
    confidence += 0.7;
  }
  if (element.tagName === 'BUTTON' || element.getAttribute('role') === 'button') {
    confidence += 0.2;
  }
  if (testId.includes('repost') || testId.includes('share')) {
    confidence += 0.1;
  }

  return {
    match: confidence > 0.5,
    confidence: Math.min(confidence, 1),
  };
}

/**
 * Checks if an element matches displayname heuristics
 */
function matchesDisplayNameHeuristics(element: Element): { match: boolean; confidence: number } {
  const className = element.className?.toString().toLowerCase() || '';
  const testId = element.getAttribute('data-testid')?.toLowerCase() || '';
  const text = getElementText(element);

  let confidence = 0;

  // Check for common display name class patterns
  if (
    className.includes('displayname') ||
    className.includes('display-name') ||
    className.includes('profile-name') ||
    className.includes('user-name') ||
    className.includes('author-name')
  ) {
    confidence += 0.6;
  }

  // Check for data-testid patterns
  if (testId.includes('displayname') || testId.includes('display-name')) {
    confidence += 0.5;
  }

  // Check if text looks like a display name (not a handle, typically longer, no @)
  if (text && !text.includes('@') && text.length > 3 && text.length < 50) {
    confidence += 0.2;
  }

  // Often display names are in heading tags or strong/bold
  if (['H1', 'H2', 'H3', 'H4', 'STRONG', 'B'].includes(element.tagName)) {
    confidence += 0.1;
  }

  return {
    match: confidence > 0.5,
    confidence: Math.min(confidence, 1),
  };
}

/**
 * Evaluates an element against all heuristics
 */
function evaluateElement(element: Element): ElementCandidate[] {
  const candidates: ElementCandidate[] = [];
  const selector = generateSelector(element);
  const text = getElementText(element);

  // Extract meta information
  const meta: ElementCandidate['meta'] = {
    tagName: element.tagName,
    classes: element.className
      ?.toString()
      .split(/\s+/)
      .filter((c) => c.length > 0),
    attributes: {},
    href: element.getAttribute('href') || undefined,
    'aria-label': element.getAttribute('aria-label') || undefined,
    'data-testid': element.getAttribute('data-testid') || undefined,
    'data-actor': element.getAttribute('data-actor') || undefined,
    title: element.getAttribute('title') || undefined,
    alt: element.getAttribute('alt') || undefined,
  };

  // Collect all attributes
  Array.from(element.attributes).forEach((attr) => {
    if (attr.name.startsWith('data-')) {
      meta.attributes![attr.name] = attr.value;
    }
  });

  // Check bookmark
  const bookmarkMatch = matchesBookmarkHeuristics(element);
  if (bookmarkMatch.match) {
    candidates.push({
      selector,
      text,
      role: 'bookmark',
      confidence: bookmarkMatch.confidence,
      meta,
    });
  }

  // Check repost
  const repostMatch = matchesRepostHeuristics(element);
  if (repostMatch.match) {
    candidates.push({
      selector,
      text,
      role: 'repost',
      confidence: repostMatch.confidence,
      meta,
    });
  }

  // Check displayname
  const displayNameMatch = matchesDisplayNameHeuristics(element);
  if (displayNameMatch.match) {
    candidates.push({
      selector,
      text,
      role: 'displayname',
      confidence: displayNameMatch.confidence,
      meta,
    });
  }

  return candidates;
}

/**
 * Scans the document for element candidates matching the specified roles
 */
export async function scanDocument(options: ScanOptions = {}): Promise<ElementCandidate[]> {
  const {
    roles = ['bookmark', 'repost', 'displayname'],
    minConfidence = 0.5,
    includeHidden = false,
  } = options;

  const allCandidates: ElementCandidate[] = [];
  const allElements = document.querySelectorAll('*');

  for (const element of Array.from(allElements)) {
    // Skip hidden elements unless includeHidden is true
    if (!includeHidden) {
      const style = window.getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        continue;
      }
    }

    // Skip if element is too small (likely decorative)
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      continue;
    }

    const candidates = evaluateElement(element);
    for (const candidate of candidates) {
      if (
        candidate.confidence >= minConfidence &&
        (roles.length === 0 || roles.includes(candidate.role!))
      ) {
        allCandidates.push(candidate);
      }
    }
  }

  // Deduplicate by selector and role
  const seen = new Set<string>();
  return allCandidates.filter((candidate) => {
    const key = `${candidate.selector}::${candidate.role}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

/**
 * Generates a rule from a candidate with the specified action
 */
export function generateRule(candidate: ElementCandidate, action: RuleAction): Rule {
  const rule: Rule = {
    selector: candidate.selector,
    action,
  };

  if (action === 'replace') {
    rule.replaceText = '[redacted]';
  } else if (action === 'annotate') {
    rule.annotation = `[${candidate.role}]`;
  }

  return rule;
}

/**
 * Applies a single rule to matching elements
 */
function applyRule(rule: Rule, options: ApplyRulesOptions = {}): number {
  const { debug = false } = options;
  let count = 0;

  try {
    const elements = document.querySelectorAll(rule.selector);
    for (const element of Array.from(elements)) {
      if (debug) {
        console.log(`[Element Evaluator] Applying ${rule.action} to:`, element);
      }

      switch (rule.action) {
        case 'hide':
          (element as HTMLElement).style.setProperty('display', 'none', 'important');
          count++;
          break;
        case 'remove':
          element.remove();
          count++;
          break;
        case 'replace':
          element.textContent = rule.replaceText || '[redacted]';
          count++;
          break;
        case 'annotate':
          if (element.textContent) {
            element.textContent = `${element.textContent} ${rule.annotation || ''}`;
            count++;
          }
          break;
      }
    }
  } catch (error) {
    if (debug) {
      console.error(`[Element Evaluator] Error applying rule ${rule.selector}:`, error);
    }
  }

  return count;
}

let mutationObserver: MutationObserver | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Applies rules to the document, optionally using MutationObserver for SPA updates
 */
export function applyRules(
  rules: Rule[],
  options: ApplyRulesOptions = {}
): { stop: () => void; stats: { totalApplied: number; lastRun: Date | null } } {
  const {
    useMutationObserver = true,
    debounceMs = 300,
    debug = false,
  } = options;

  const stats = { totalApplied: 0, lastRun: null as Date | null };

  const applyAllRules = () => {
    let total = 0;
    for (const rule of rules) {
      total += applyRule(rule, { debug });
    }
    stats.totalApplied += total;
    stats.lastRun = new Date();

    if (debug && total > 0) {
      console.log(`[Element Evaluator] Applied ${total} element(s) across ${rules.length} rule(s)`);
    }
  };

  // Apply rules immediately
  applyAllRules();

  // Set up MutationObserver if requested
  if (useMutationObserver && typeof MutationObserver !== 'undefined') {
    // Stop any existing observer
    if (mutationObserver) {
      mutationObserver.disconnect();
    }

    mutationObserver = new MutationObserver(() => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
      debounceTimer = setTimeout(() => {
        applyAllRules();
      }, debounceMs);
    });

    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: false,
    });

    if (debug) {
      console.log('[Element Evaluator] MutationObserver active');
    }
  }

  return {
    stop: () => {
      if (mutationObserver) {
        mutationObserver.disconnect();
        mutationObserver = null;
      }
      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
    },
    stats,
  };
}

