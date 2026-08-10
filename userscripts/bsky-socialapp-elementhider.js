// ==UserScript==
// @name         BSky SocialApp Element Hider
// @namespace    http://tampermonkey.net/
// @version      1.0.0
// @description  CSS-based hide/remove elements on bsky.app (AtProtocol) - bookmarks, reposts, display names, and custom selectors. Uses CSS for maximum performance.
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
// @run-at       document-start
// ==/UserScript==

(function () {
  'use strict';

  // ============================================================================
  // SETTINGS - Edit these values to customize behavior
  // ============================================================================
  const SETTINGS = {
    // Master enable/disable switch
    enabled: true,

    // Feature toggles (these use the default selectors below)
    hideBookmark: true,
    hideRepost: true,
    hideDisplayName: false,

    // Custom CSS selectors: Array of selector strings to hide
    // These will be combined into CSS rules with display: none !important
    // Example: ["button[aria-label*='Share']", ".some-class"]
    // Note: Complex selectors may need to be escaped (e.g., spaces, special chars)
    customSelectors: [
      // Example 1: Bookmark button (these are examples - verify selectors in devtools!)
      "button[aria-label*='Bookmark'], .action-bookmark, [data-testid*='bookmark']",
      // Example 2: Repost/reshare button
      "button[aria-label*='Repost'], .action-repost, [data-testid*='repost']",
      // Example 3: Display name (hides but keeps element)
      ".displayName, .profile-name, [data-testid='displayName'], [data-testid*='display-name']",
    ],

    // MutationObserver settings (for SPA updates)
    // Set to true to re-inject CSS on DOM changes (for SPAs that clear <head>)
    reInjectOnDOMChange: true,

    // Debounce interval in milliseconds (wait this long after DOM changes before re-injecting CSS)
    debounceMs: 300,

    // Debug mode: logs CSS rules to console
    debug: false,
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
  // - Add it to customSelectors array
  //
  // Benefits of CSS approach:
  // - Maximum performance (browser-native CSS processing)
  // - Prevents flash of unwanted content (elements hidden before rendering)
  // - Works automatically on dynamically added content
  // - Lower memory usage (no JavaScript tracking needed)
  //
  // Limitations:
  // - All selectors use display: none (can't use 'remove' or 'replace' actions)
  // - Can't conditionally hide based on element content or properties
  // - Harder to debug (check Computed Styles in DevTools to verify hiding)
  // ============================================================================

  const STYLE_ID = 'bsky-element-hider-style';
  let debounceTimer = null;
  let observer = null;
  let injectedCSS = '';

  /**
   * Escapes CSS selectors to prevent issues with special characters
   * Note: This is a simple implementation - complex selectors may need manual escaping
   */
  function escapeSelector(selector) {
    // Basic escaping - if selector contains spaces or special chars, it's likely already quoted
    // For production use, you might want a more robust CSS.escape() polyfill
    return selector;
  }

  /**
   * Builds CSS rules based on settings
   */
  function buildCSS() {
    const rules = [];

    // Default rules from feature toggles
    if (SETTINGS.hideBookmark) {
      rules.push(
        "button[aria-label*='Bookmark'], .action-bookmark, [data-testid*='bookmark']"
      );
    }

    if (SETTINGS.hideRepost) {
      rules.push(
        "button[aria-label*='Repost'], .action-repost, [data-testid*='repost']"
      );
    }

    if (SETTINGS.hideDisplayName) {
      rules.push(
        ".displayName, .profile-name, [data-testid='displayName'], [data-testid*='display-name']"
      );
    }

    // Add custom selectors
    if (SETTINGS.customSelectors && Array.isArray(SETTINGS.customSelectors)) {
      for (const selector of SETTINGS.customSelectors) {
        if (selector && typeof selector === 'string' && selector.trim()) {
          rules.push(selector.trim());
        }
      }
    }

    // Build CSS text
    if (rules.length === 0) {
      return '';
    }

    // Combine all selectors into a single CSS rule for efficiency
    const combinedSelector = rules.join(',\n    ');
    const css = `
/* BSky Element Hider - Generated CSS Rules */
${combinedSelector} {
    display: none !important;
}
`;

    return css;
  }

  /**
   * Injects CSS into the document
   */
  function injectCSS() {
    if (!SETTINGS.enabled) {
      // Remove existing style if disabled
      const existingStyle = document.getElementById(STYLE_ID);
      if (existingStyle) {
        existingStyle.remove();
      }
      return;
    }

    const css = buildCSS();
    if (!css) {
      if (SETTINGS.debug) {
        console.log('[BSky Element Hider] No CSS rules to inject (all features disabled)');
      }
      return;
    }

    // Check if style element already exists
    let styleElement = document.getElementById(STYLE_ID);

    if (styleElement) {
      // Update existing style
      styleElement.textContent = css;
      if (SETTINGS.debug) {
        console.log('[BSky Element Hider] Updated existing CSS rules');
      }
    } else {
      // Create new style element
      styleElement = document.createElement('style');
      styleElement.id = STYLE_ID;
      styleElement.type = 'text/css';
      styleElement.textContent = css;

      // Inject as early as possible (prepend to head)
      if (document.head) {
        document.head.insertBefore(styleElement, document.head.firstChild);
      } else {
        // If head doesn't exist yet, wait for it
        const waitForHead = setInterval(() => {
          if (document.head) {
            document.head.insertBefore(styleElement, document.head.firstChild);
            clearInterval(waitForHead);
          }
        }, 10);
        // Fallback: try to inject when DOM is ready
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', () => {
            clearInterval(waitForHead);
            if (document.head && !document.getElementById(STYLE_ID)) {
              document.head.insertBefore(styleElement, document.head.firstChild);
            }
          });
        }
      }

      if (SETTINGS.debug) {
        console.log('[BSky Element Hider] Injected CSS rules', {
          selectorCount: (css.match(/,/g) || []).length + 1,
          cssLength: css.length,
        });
      }
    }

    injectedCSS = css;

    if (SETTINGS.debug) {
      console.log('[BSky Element Hider] Active CSS rules:');
      console.log(css);
    }
  }

  /**
   * Debounced version of injectCSS for MutationObserver
   */
  function debouncedInject() {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
      // Only re-inject if style element was removed (SPA navigation)
      const existingStyle = document.getElementById(STYLE_ID);
      if (!existingStyle) {
        injectCSS();
        if (SETTINGS.debug) {
          console.log('[BSky Element Hider] Re-injected CSS after DOM change');
        }
      }
    }, SETTINGS.debounceMs);
  }

  /**
   * Initializes the MutationObserver if enabled
   */
  function initMutationObserver() {
    if (!SETTINGS.reInjectOnDOMChange || typeof MutationObserver === 'undefined') {
      return;
    }

    // Stop any existing observer
    if (observer) {
      observer.disconnect();
    }

    observer = new MutationObserver((mutations) => {
      // Check if style element was removed
      let styleRemoved = false;
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          for (const removedNode of Array.from(mutation.removedNodes)) {
            if (removedNode.nodeType === Node.ELEMENT_NODE) {
              // Check if removed node is our style element or contains it
              if (
                removedNode.id === STYLE_ID ||
                removedNode.querySelector?.('#' + STYLE_ID)
              ) {
                styleRemoved = true;
                break;
              }
            }
          }
        }
        if (styleRemoved) break;
      }

      // Also check if head was replaced (common in SPAs)
      const currentStyle = document.getElementById(STYLE_ID);
      if (!currentStyle || styleRemoved) {
        debouncedInject();
      }
    });

    // Watch for changes to head and body
    if (document.head) {
      observer.observe(document.head, {
        childList: true,
        subtree: false, // Only direct children
      });
    }

    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true, // Watch for SPA navigation that might affect head
      });
    } else {
      // Wait for body to exist
      const waitForBody = setInterval(() => {
        if (document.body) {
          observer.observe(document.body, {
            childList: true,
            subtree: true,
          });
          clearInterval(waitForBody);
        }
      }, 10);
    }

    if (SETTINGS.debug) {
      console.log('[BSky Element Hider] MutationObserver initialized');
    }
  }

  /**
   * Main initialization function
   */
  function init() {
    if (!SETTINGS.enabled) {
      if (SETTINGS.debug) {
        console.log('[BSky Element Hider] Disabled in settings');
      }
      return;
    }

    if (SETTINGS.debug) {
      console.log('[BSky Element Hider] Initializing...', {
        hideBookmark: SETTINGS.hideBookmark,
        hideRepost: SETTINGS.hideRepost,
        hideDisplayName: SETTINGS.hideDisplayName,
        customSelectorsCount: SETTINGS.customSelectors?.length || 0,
      });
    }

    // Inject CSS immediately if head exists
    if (document.head) {
      injectCSS();
      initMutationObserver();
    } else {
      // Wait for head to exist (for document-start execution)
      const waitForHead = setInterval(() => {
        if (document.head) {
          injectCSS();
          initMutationObserver();
          clearInterval(waitForHead);
        }
      }, 10);

      // Fallback: also try on DOMContentLoaded
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
          clearInterval(waitForHead);
          if (!document.getElementById(STYLE_ID)) {
            injectCSS();
          }
          initMutationObserver();
        });
      }
    }
  }

  // Start the script
  init();
})();

