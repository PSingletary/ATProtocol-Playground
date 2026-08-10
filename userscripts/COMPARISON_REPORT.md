# Userscript Comparison Report: ATProtoTweaks.js vs bsky-cleaner.user.js

## Executive Summary

Two distinct userscripts with different purposes and architectural approaches:

- **ATProtoTweaks.js**: Lightweight, CSS-focused enhancement script with DOM injection features
- **bsky-cleaner.user.js**: Feature-rich, configurable element removal/hiding script with extensible rule system

---

## 1. Metadata & Header Comparison

### ATProtoTweaks.js
```javascript
@name         ATProto Tweaks
@version      1.72
@author       https://PSingletary.com
@downloadURL  https://tangled.sh/strings/psingletary.com/3lw3oofrvgj22/raw
@updateURL    https://tangled.sh/strings/psingletary.com/3lw3oofrvgj22/raw
@match        https://bsky.app/*
@match        https://deer.social/*
@match        https://sky.thebull.app/*
@match        https://zepplin.social/*
@match        https://blacksky.community/*
@match        https://social.daniela.lol/*
@match        https://catsky.social/*
@run-at       document-end
```

### bsky-cleaner.user.js
```javascript
@name         BSky Cleaner
@version      1.0.0
@author       ATProtocol Playground
@match        *://bsky.app/*
@match        *://*.bsky.app/*
@match        *://sky.thebull.app/*
@match        *://blacksky.community/*
@match        *://catsky.social/*
@match        *://thegems.app/*
@match        *://bsky.gsheps.social/*
@match        *://woof.blue/*
@run-at       document-idle
```

### Differences:

| Aspect | ATProtoTweaks | bsky-cleaner |
|--------|---------------|--------------|
| **Version** | 1.72 (mature) | 1.0.0 (initial) |
| **Auto-update** | ✅ Has `@downloadURL` and `@updateURL` | ❌ No auto-update URLs |
| **Match pattern specificity** | Uses `https://` (HTTPS only) | Uses `*://` (all protocols) |
| **Wildcard matching** | Explicit domain list | Uses `*.bsky.app/*` wildcard |
| **Additional domains** | Includes: deer.social, zepplin.social, social.daniela.lol | Includes: thegems.app, bsky.gsheps.social, woof.blue |
| **Run timing** | `document-end` | `document-idle` |
| **License** | ✅ MIT | ❌ Not specified in header |

**Key Observations:**
- ATProtoTweaks is production-ready with auto-update support
- bsky-cleaner uses more flexible matching patterns
- Both scripts support multiple Bluesky frontends but with different coverage

---

## 2. Purpose & Functionality

### ATProtoTweaks.js
**Primary Purpose**: UI enhancements and bulk actions

**Features:**
1. ✅ **Enlarges like button icons** (28px × 28px)
2. ✅ **Hides follower count links** on profile pages
3. ✅ **Hides bookmark button** (via CSS)
4. ✅ **Adds pulsating bulk-like button** to navigation bar
   - Animates with pulsation effect
   - Clicks all visible like buttons on click
   - Only adds if not already present

### bsky-cleaner.user.js
**Primary Purpose**: Configurable element removal/hiding system

**Features:**
1. ✅ **Removes/hides bookmarks** (configurable)
2. ✅ **Removes/hides reposts** (configurable)
3. ✅ **Hides display names** (configurable)
4. ✅ **Custom selector rules** (extensible array)
5. ✅ **Multiple action modes**: hide, remove, replace
6. ✅ **Debug mode** with console logging
7. ✅ **Dry-run mode** for testing

**Overlap:**
- Both scripts hide bookmarks (but use different selectors)

---

## 3. Implementation Approach

### ATProtoTweaks.js
**Architecture**: CSS-first with minimal JavaScript

**Approach:**
- **CSS-based hiding**: Uses `<style>` element with `display: none !important`
- **DOM injection**: Adds new UI elements (bulk-like button)
- **Simple MutationObserver**: Single observer for button injection
- **No configuration**: Hard-coded behavior
- **Minimal state**: Only tracks timer for debouncing

**Code Structure:**
```javascript
1. Create <style> element with CSS rules
2. Inject styles into document head
3. Function to add bulk-like button
4. Debounced observer function
5. Initialize MutationObserver immediately
```

**Lines of Code**: ~97 lines (compact)

### bsky-cleaner.user.js
**Architecture**: Rule-based system with extensible configuration

**Approach:**
- **JavaScript-based manipulation**: Uses DOM methods (`remove()`, `style.setProperty()`)
- **Rule engine**: Processes rules from configuration object
- **Duplicate prevention**: Uses `WeakSet` to track processed elements
- **Comprehensive configuration**: Settings block with documentation
- **Multiple execution modes**: Supports hide, remove, replace actions

**Code Structure:**
```javascript
1. SETTINGS configuration object
2. applyRule() - processes single rule
3. applyAllRules() - builds and applies all rules
4. debouncedApply() - debounced version
5. initMutationObserver() - sets up observer
6. init() - main initialization with DOM ready checks
```

**Lines of Code**: ~304 lines (comprehensive)

---

## 4. Selector Strategies

### ATProtoTweaks.js
**Bookmark Selector:**
```css
button[data-testid="postBookmarkBtn"]
```
- ✅ Specific test ID
- ❌ Single selector (may break if ID changes)
- ❌ No fallback options

**Like Button Selector:**
```css
button[aria-label^="Like ("] svg
```
- Uses attribute prefix matching
- Targets SVG inside button

**Follower Count Selector:**
```css
a[href$="/followers"]
```
- Uses href suffix matching
- Domain-agnostic

### bsky-cleaner.user.js
**Bookmark Selector:**
```javascript
"button[aria-label*='Bookmark'], .action-bookmark, [data-testid*='bookmark']"
```
- ✅ Multiple fallback selectors
- ✅ Partial matching with `*=` operator
- ✅ Covers multiple possible implementations
- ❌ More generic (may match unintended elements)

**Repost Selector:**
```javascript
"button[aria-label*='Repost'], .action-repost, [data-testid*='repost']"
```
- Similar multi-selector approach

**Display Name Selector:**
```javascript
".displayName, .profile-name, [data-testid='displayName'], [data-testid*='display-name']"
```
- Covers class names and test IDs

**Comparison:**
- ATProtoTweaks uses **specific, single selectors** (more brittle but precise)
- bsky-cleaner uses **multiple fallback selectors** (more resilient but broader)

---

## 5. MutationObserver Implementation

### ATProtoTweaks.js
```javascript
function observe() {
    clearTimeout(timer);
    timer = setTimeout(addBulkLike, 300);
}

new MutationObserver(observe).observe(document.body, { 
    childList: true, 
    subtree: true 
});
observe(); // Immediate call
```

**Characteristics:**
- ✅ Simple, direct implementation
- ✅ Fixed 300ms debounce
- ✅ Only watches for DOM additions (childList)
- ✅ No cleanup mechanism
- ❌ No configuration
- ❌ Creates new observer on every execution (potential memory leak if script reloads)

### bsky-cleaner.user.js
```javascript
function debouncedApply() {
    if (debounceTimer) {
        clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
        applyAllRules();
    }, SETTINGS.debounceMs); // Configurable
}

function initMutationObserver() {
    if (!SETTINGS.mutationObserver) return; // Configurable
    
    if (observer) {
        observer.disconnect(); // Cleanup
    }
    
    observer = new MutationObserver(() => {
        debouncedApply();
    });
    
    observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: false
    });
}
```

**Characteristics:**
- ✅ Configurable via SETTINGS
- ✅ Proper cleanup (`disconnect()`)
- ✅ Stores observer reference for management
- ✅ Configurable debounce interval
- ✅ Can be disabled via settings
- ✅ Better error handling structure

**Comparison:**
- bsky-cleaner has **more robust observer management**
- ATProtoTweaks is **simpler but less configurable**

---

## 6. Element Processing Logic

### ATProtoTweaks.js
**Bookmark Hiding:**
- Pure CSS: `display: none !important`
- Applies immediately to all matching elements
- No JavaScript DOM manipulation
- Cannot be toggled dynamically

**Bulk-Like Button:**
```javascript
[...document.querySelectorAll('button[aria-label^="Like ("]')]
    .filter(b => b.offsetParent)  // Only visible buttons
    .forEach(b => b.click());      // Click each
```
- ✅ Filters for visible elements
- ✅ Uses array spread and modern JS
- ✅ Simple, functional approach

### bsky-cleaner.user.js
**Element Processing:**
```javascript
const processedElements = new WeakSet(); // Track processed elements

if (processedElements.has(element)) {
    continue; // Skip already processed
}
processedElements.add(element);
```

**Actions:**
1. **Hide**: `element.style.setProperty('display', 'none', 'important')`
2. **Remove**: `element.remove()`
3. **Replace**: `element.textContent = replaceText || '[redacted]'`

**Key Features:**
- ✅ Prevents duplicate processing with WeakSet
- ✅ Multiple action types
- ✅ Error handling with try-catch
- ✅ Debug logging support
- ✅ Dry-run mode

**Comparison:**
- bsky-cleaner has **sophisticated duplicate prevention**
- ATProtoTweaks relies on **CSS specificity** (no duplicate concerns)

---

## 7. Configuration & Customization

### ATProtoTweaks.js
**Configuration:** ❌ None
- All behavior is hard-coded
- No settings block
- Requires code modification to change behavior

### bsky-cleaner.user.js
**Configuration:** ✅ Comprehensive SETTINGS object

```javascript
const SETTINGS = {
    enabled: true,                    // Master switch
    mode: 'remove',                   // Default action mode
    removeBookmark: true,             // Feature toggle
    removeRepost: true,               // Feature toggle
    hideDisplayName: false,           // Feature toggle
    customSelectors: [...],           // Extensible rules array
    mutationObserver: true,           // Observer toggle
    debounceMs: 300,                  // Configurable debounce
    debug: false,                     // Debug logging
    dryRun: false                     // Test mode
};
```

**Advantages:**
- ✅ User-friendly (no code editing needed for basic changes)
- ✅ Documented with inline comments
- ✅ Extensible via customSelectors array
- ✅ Multiple toggles for granular control

---

## 8. Documentation & Usability

### ATProtoTweaks.js
**Documentation:**
- ❌ No inline comments
- ❌ No usage instructions
- ✅ Clear CSS comments explaining each rule
- ✅ Self-documenting code (simple enough)

**Usability:**
- ✅ Install and forget
- ❌ Requires code modification to customize

### bsky-cleaner.user.js
**Documentation:**
- ✅ Extensive inline comments
- ✅ "HOW TO USE" section with step-by-step instructions
- ✅ Examples in SETTINGS block
- ✅ Troubleshooting guidance in comments
- ✅ JSDoc-style function comments

**Usability:**
- ✅ Highly configurable without code changes
- ✅ Debug mode for troubleshooting
- ✅ Dry-run mode for safe testing
- ⚠️ More complex for beginners

---

## 9. Performance Considerations

### ATProtoTweaks.js
**Performance:**
- ✅ CSS-based hiding is very fast (browser-native)
- ✅ Minimal JavaScript execution
- ✅ Simple observer (low overhead)
- ⚠️ Bulk-like button clicks all visible likes (potential API rate limiting)

**Memory:**
- Minimal memory footprint
- No persistent state tracking

### bsky-cleaner.user.js
**Performance:**
- ⚠️ JavaScript DOM manipulation is slower than CSS
- ✅ WeakSet for duplicate prevention (memory efficient)
- ✅ Debounced observer (prevents excessive calls)
- ✅ Configurable debounce interval

**Memory:**
- WeakSet grows with processed elements (self-cleaning when elements removed)
- Stores observer reference (minimal overhead)
- Settings object (constant memory)

**Comparison:**
- ATProtoTweaks is **faster** (CSS-based)
- bsky-cleaner is **more resource-intensive** but still efficient

---

## 10. Error Handling & Robustness

### ATProtoTweaks.js
**Error Handling:**
- ❌ No try-catch blocks
- ❌ No error logging
- ⚠️ Relies on browser to handle errors silently
- ✅ Uses null checks (`if (nav && !nav.querySelector(...))`)

**Robustness:**
- ✅ Checks for element existence before adding button
- ✅ Checks if button already exists (prevents duplicates)
- ❌ No recovery mechanism for selector failures

### bsky-cleaner.user.js
**Error Handling:**
```javascript
try {
    const elements = document.querySelectorAll(selector);
    // ... processing ...
} catch (error) {
    if (SETTINGS.debug) {
        console.error('[BSky Cleaner] Error applying rule:', selector, error);
    }
}
```

**Robustness:**
- ✅ Try-catch around rule application
- ✅ Error logging (conditional on debug mode)
- ✅ Validates custom selectors before use
- ✅ Checks for array types before iterating
- ✅ Graceful degradation if observer fails

**Comparison:**
- bsky-cleaner has **better error handling**
- ATProtoTweaks is **simpler but less resilient**

---

## 11. Use Cases & Target Users

### ATProtoTweaks.js
**Best For:**
- Users who want quick UI enhancements
- Users who like larger like buttons
- Users who want bulk-like functionality
- Users comfortable with install-and-forget scripts

**Not Ideal For:**
- Users who want to customize behavior
- Users who need to hide different elements
- Users who want granular control

### bsky-cleaner.user.js
**Best For:**
- Power users who want customization
- Users who want to hide multiple element types
- Users who want to test changes safely (dry-run)
- Users who need different behaviors on different sites
- Developers who want to extend functionality

**Not Ideal For:**
- Users who want zero-configuration
- Users intimidated by settings blocks
- Users who only want simple enhancements

---

## 12. Code Quality & Maintainability

### ATProtoTweaks.js
**Strengths:**
- ✅ Concise and readable
- ✅ Single responsibility (does one thing well)
- ✅ Easy to understand at a glance

**Weaknesses:**
- ❌ No configuration makes it harder to maintain for multiple use cases
- ❌ Hard-coded selectors may break with site updates
- ❌ No versioning or update mechanism in code logic

### bsky-cleaner.user.js
**Strengths:**
- ✅ Well-structured with clear separation of concerns
- ✅ Documented functions
- ✅ Extensible architecture
- ✅ Configuration-driven (easier to update)

**Weaknesses:**
- ⚠️ More complex (higher learning curve)
- ⚠️ Longer file (more to maintain)
- ⚠️ No auto-update mechanism (despite extensibility)

---

## 13. Feature Comparison Matrix

| Feature | ATProtoTweaks | bsky-cleaner |
|---------|---------------|--------------|
| Hide bookmarks | ✅ (CSS) | ✅ (JS) |
| Hide reposts | ❌ | ✅ |
| Hide display names | ❌ | ✅ |
| Enlarge like button | ✅ | ❌ |
| Hide follower count | ✅ | ❌ |
| Bulk-like button | ✅ | ❌ |
| Custom selectors | ❌ | ✅ |
| Configuration | ❌ | ✅ |
| Debug mode | ❌ | ✅ |
| Dry-run mode | ❌ | ✅ |
| Multiple action types | ❌ | ✅ (hide/remove/replace) |
| Auto-update support | ✅ | ❌ |
| Error handling | ⚠️ Minimal | ✅ Comprehensive |
| Documentation | ⚠️ Minimal | ✅ Extensive |

---

## 14. Recommendations

### When to Use ATProtoTweaks.js:
1. ✅ You want UI enhancements (larger buttons, bulk actions)
2. ✅ You prefer minimal, CSS-based solutions
3. ✅ You want auto-update capability
4. ✅ You don't need customization

### When to Use bsky-cleaner.user.js:
1. ✅ You want to hide/remove multiple element types
2. ✅ You need customizable behavior
3. ✅ You want to test changes safely
4. ✅ You need different behaviors per site
5. ✅ You want to extend functionality with custom rules

### Potential Conflicts:
- ⚠️ Both scripts hide bookmarks using different methods
- ⚠️ Running both simultaneously may cause redundant operations
- ✅ Can coexist if bookmark hiding is disabled in one script

### Recommendation for Combination:
If you want features from both scripts:

1. **Use ATProtoTweaks for UI enhancements** (enlarge buttons, bulk-like)
2. **Use bsky-cleaner for element removal** (disable bookmark removal in one)
3. **Or merge functionality** by:
   - Adding ATProtoTweaks CSS rules to bsky-cleaner
   - Adding bulk-like button logic to bsky-cleaner
   - Configuring bsky-cleaner to handle all removal/hiding needs

---

## 15. Technical Debt & Improvement Opportunities

### ATProtoTweaks.js
**Improvements Needed:**
1. ⚠️ Add configuration block for common customizations
2. ⚠️ Store observer reference for cleanup
3. ⚠️ Add error handling for selector failures
4. ⚠️ Add version check/update notification
5. ⚠️ Add comments/documentation

### bsky-cleaner.user.js
**Improvements Needed:**
1. ⚠️ Add `@downloadURL` and `@updateURL` for auto-updates
2. ⚠️ Add version checking mechanism
3. ⚠️ Consider CSS-based hiding option for better performance
4. ⚠️ Add UI for settings (optional on-page config panel)
5. ⚠️ Add export/import settings functionality

---

## 16. Summary Statistics

| Metric | ATProtoTweaks.js | bsky-cleaner.user.js |
|--------|------------------|----------------------|
| **Lines of Code** | ~97 | ~304 |
| **Functions** | 2 | 6 |
| **Configuration Options** | 0 | 10+ |
| **Supported Domains** | 7 | 8 |
| **Documentation Lines** | ~5 | ~30 |
| **Complexity** | Low | Medium-High |
| **Maintainability** | Medium | High |
| **Extensibility** | Low | High |
| **User-Friendliness** | High (simple) | Medium (requires config) |

---

## Conclusion

Both scripts serve different purposes and user needs:

- **ATProtoTweaks.js** is a **lightweight enhancement tool** perfect for users who want simple UI improvements with zero configuration
- **bsky-cleaner.user.js** is a **powerful configuration-driven tool** perfect for users who need flexible element removal/hiding capabilities

**Neither script is objectively "better"**—they're optimized for different use cases. The choice depends on your specific needs for customization, simplicity, and functionality.

