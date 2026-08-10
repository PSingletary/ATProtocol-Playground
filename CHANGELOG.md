# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-01-XX

### Added

- **Element Evaluator Tool** (`/tools/element-evaluator/`)
  - TypeScript module for scanning and evaluating DOM elements
  - `scanDocument()` function to identify candidates (bookmarks, reposts, display names)
  - `generateRule()` function to create hide/remove/replace rules
  - `applyRules()` function with MutationObserver support for SPA updates
  - Dev UI overlay for interactive element inspection and rule creation
  - Heuristic-based detection for common AtProtocol UI patterns
  - Confidence scoring system for candidate matching

- **BSky Cleaner Userscript** (`/userscripts/bsky-cleaner.user.js`)
  - Tampermonkey-compatible userscript for bsky.app
  - Documented SETTINGS block for easy customization
  - Support for hide/remove/replace actions
  - MutationObserver integration for dynamic content
  - Debounced rule application to prevent performance issues
  - Debug and dry-run modes for testing
  - Example rules for bookmarks, reposts, and display names

- **Integration Tests** (`/tests/integration/`)
  - Puppeteer-based tests for element evaluator
  - Tests for userscript functionality
  - Test HTML fixtures simulating bsky.app structure
  - Validation of hide/remove/replace behaviors
  - MutationObserver testing

- **Documentation**
  - Comprehensive README with installation instructions
  - Developer guide with API examples
  - Troubleshooting section
  - Security and privacy notes

- **Project Infrastructure**
  - TypeScript configuration
  - ESLint and Prettier setup
  - npm scripts for build, test, lint, format
  - Package.json with dependencies

### Features

- Element scanning with confidence scoring
- Multiple rule actions (hide, remove, replace, annotate)
- SPA-friendly MutationObserver integration
- Browser dev tools integration
- Export/import rules as JSON
- Custom selector support

[1.0.0]: https://github.com/yourusername/ATProtocol-Playground/releases/tag/v1.0.0

