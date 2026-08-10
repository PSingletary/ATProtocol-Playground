// ==UserScript==
// @name         BSky Cleaner
// @namespace    http://tampermonkey.net/
// @version      1.0.0
// @description  Hide/remove/replace elements on bsky.app (AtProtocol) - bookmarks, reposts, display names, and custom selectors
// @author       ATProtocol Playground
// @match        *://bsky.app/*
// @match        *://*.bsky.app/*
// @match        *://sky.thebull.app/*
// @match        *://blacksky.community/*
// @match        *://catsky.social/*
// @match        *://thegems.app/*
// @match        *://bsky.gsheps.social/*
// @match        *://woof.blue/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // ============================================================================
  // SETTINGS - Edit these values to customize behavior
  // ============================================================================
  const SETTINGS = {
    // Master enable/disable switch
    enabled: true,

    // Mode: "remove" = permanently delete elements, "hide" = CSS display:none, "replace" = replace text content
    mode: 'remove',

    // Feature toggles (these use the default selectors below)
    removeBookmark: true,
    removeRepost: true,
    hideDisplayName: false,

    // Custom rules: Array of {selector, action, replaceText?} objects
    // selector: CSS selector string (use browser devtools to find real selectors)
    // action: "hide", "remove", or "replace"
    // replaceText: (optional) text to use when action is "replace" (default: "[redacted]")
    // Example: { selector: "button[aria-label*='Bookmark']", action: "remove" }
    // Example: { selector: ".handle", action: "replace", replaceText: "[user]" }
    customSelectors: [
      // Example 1: Bookmark button (these are examples - verify selectors in devtools!)
      {
        selector: "button[aria-label*='Bookmark'], .action-bookmark, [data-testid*='bookmark']",
        action: 'remove',
      },
      // Example 2: Repost/reshare button
      {
        selector: "button[aria-label*='Repost'], .action-repost, [data-testid*='repost']",
        action: 'remove',
      },
      // Example 3: Display name (hides but keeps element)
      {
        selector: ".displayName, .profile-name, [data-testid='displayName'], [data-testid*='display-name']",
        action: 'hide',
      },
    ],

    // MutationObserver settings (for SPA updates)
    // Set to true to watch for DOM changes and re-apply rules
    mutationObserver: true,

    // Debounce interval in milliseconds (wait this long after DOM changes before applying rules)
    debounceMs: 300,

    // Debug mode: logs actions to console
    debug: false,

    // Dry run: only logs what would be done, doesn't actually change DOM
    dryRun: false,
  };

  // ============================================================================
  // HOW TO USE:
  // ============================================================================
  // 1. Install Tampermonkey browser extension
  // 2. Copy this entire script into Tampermonkey > Create new script
  // 3. Edit the SETTINGS block above to customize behavior
  // 4. Save and reload bsky.app
  //
  // To find custom selectors:
  // - Right-click an element on bsky.app > Inspect
  // - In devtools, right-click the element > Copy > Copy selector
  // - Add it to customSelectors array with desired action
  //
  // To test without changes:
  // - Set dryRun: true and debug: true
  // - Open browser console to see what would be modified
  // ============================================================================

  // Store applied rules to avoid duplicate processing
  const processedElements = new WeakSet();
  let debounceTimer = null;
  let observer = null;

  /**
   * Applies a single rule to matching elements
   */
  function applyRule(rule) {
    const { selector, action, replaceText } = rule;
    let count = 0;

    try {
      const elements = document.querySelectorAll(selector);
      for (const element of Array.from(elements)) {
        // Skip if already processed
        if (processedElements.has(element)) {
          continue;
        }

        // Mark as processed
        processedElements.add(element);

        const actionToUse = action || SETTINGS.mode;
        const elementInfo = {
          tag: element.tagName,
          text: element.textContent?.trim().substring(0, 50),
          selector,
        };

        if (SETTINGS.dryRun) {
          console.log('[BSky Cleaner] DRY RUN - Would apply:', actionToUse, elementInfo);
          count++;
          continue;
        }

        switch (actionToUse) {
          case 'hide':
            element.style.setProperty('display', 'none', 'important');
            count++;
            if (SETTINGS.debug) {
              console.log('[BSky Cleaner] Hidden:', elementInfo);
            }
            break;

          case 'remove':
            element.remove();
            count++;
            if (SETTINGS.debug) {
              console.log('[BSky Cleaner] Removed:', elementInfo);
            }
            break;

          case 'replace':
            element.textContent = replaceText || '[redacted]';
            count++;
            if (SETTINGS.debug) {
              console.log('[BSky Cleaner] Replaced:', elementInfo, 'with:', replaceText || '[redacted]');
            }
            break;

          default:
            if (SETTINGS.debug) {
              console.warn('[BSky Cleaner] Unknown action:', actionToUse);
            }
        }
      }
    } catch (error) {
      if (SETTINGS.debug) {
        console.error('[BSky Cleaner] Error applying rule:', selector, error);
      }
    }

    return count;
  }

  /**
   * Applies all active rules
   */
  function applyAllRules() {
    if (!SETTINGS.enabled) {
      return;
    }

    let totalCount = 0;
    const rules = [];

    // Build rules from feature toggles and custom selectors
    if (SETTINGS.removeBookmark) {
      rules.push({
        selector: "button[aria-label*='Bookmark'], .action-bookmark, [data-testid*='bookmark']",
        action: SETTINGS.mode,
      });
    }

    if (SETTINGS.removeRepost) {
      rules.push({
        selector: "button[aria-label*='Repost'], .action-repost, [data-testid*='repost']",
        action: SETTINGS.mode,
      });
    }

    if (SETTINGS.hideDisplayName) {
      rules.push({
        selector: ".displayName, .profile-name, [data-testid='displayName'], [data-testid*='display-name']",
        action: 'hide',
      });
    }

    // Add custom selectors
    if (SETTINGS.customSelectors && Array.isArray(SETTINGS.customSelectors)) {
      for (const customRule of SETTINGS.customSelectors) {
        if (customRule && customRule.selector && customRule.action) {
          rules.push({
            selector: customRule.selector,
            action: customRule.action,
            replaceText: customRule.replaceText,
          });
        }
      }
    }

    // Apply each rule
    for (const rule of rules) {
      totalCount += applyRule(rule);
    }

    if (SETTINGS.debug && totalCount > 0) {
      console.log(`[BSky Cleaner] Applied ${totalCount} element(s) across ${rules.length} rule(s)`);
    }
  }

  /**
   * Debounced version of applyAllRules for MutationObserver
   */
  function debouncedApply() {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
      applyAllRules();
    }, SETTINGS.debounceMs);
  }

  /**
   * Initializes the MutationObserver if enabled
   */
  function initMutationObserver() {
    if (!SETTINGS.mutationObserver || typeof MutationObserver === 'undefined') {
      return;
    }

    // Stop any existing observer
    if (observer) {
      observer.disconnect();
    }

    observer = new MutationObserver(() => {
      debouncedApply();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: false, // We don't need to watch attribute changes
    });

    if (SETTINGS.debug) {
      console.log('[BSky Cleaner] MutationObserver initialized');
    }
  }

  /**
   * Main initialization function
   */
  function init() {
    if (!SETTINGS.enabled) {
      if (SETTINGS.debug) {
        console.log('[BSky Cleaner] Disabled in settings');
      }
      return;
    }

    if (SETTINGS.debug) {
      console.log('[BSky Cleaner] Initializing...', {
        mode: SETTINGS.mode,
        dryRun: SETTINGS.dryRun,
      });
    }

    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        applyAllRules();
        initMutationObserver();
      });
    } else {
      applyAllRules();
      initMutationObserver();
    }

    // Also apply rules after a short delay to catch late-loading content
    setTimeout(() => {
      applyAllRules();
    }, 1000);
  }

  // Start the script
  init();
})();

