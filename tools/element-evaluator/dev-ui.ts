import type { ElementCandidate, Rule, RuleAction } from './types.js';
import { scanDocument, generateRule, applyRules } from './evaluator.js';

/**
 * Dev UI overlay for the element evaluator
 * Provides an in-page interface for scanning, previewing, and generating rules
 */
export class ElementEvaluatorDevUI {
  private overlay: HTMLDivElement | null = null;
  private candidates: ElementCandidate[] = [];
  private rules: Rule[] = [];
  private controller: ReturnType<typeof applyRules> | null = null;

  /**
   * Initializes and shows the dev UI overlay
   */
  init(): void {
    if (this.overlay) {
      return; // Already initialized
    }

    const overlay = document.createElement('div');
    overlay.id = 'element-evaluator-dev-ui';
    overlay.innerHTML = this.getOverlayHTML();
    overlay.style.cssText = this.getOverlayStyles();
    document.body.appendChild(overlay);
    this.overlay = overlay;

    this.attachEventListeners();
  }

  /**
   * Destroys the dev UI overlay
   */
  destroy(): void {
    if (this.controller) {
      this.controller.stop();
      this.controller = null;
    }
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
    this.candidates = [];
    this.rules = [];
  }

  /**
   * Gets the HTML for the overlay
   */
  private getOverlayHTML(): string {
    return `
      <div class="ee-header">
        <h2>Element Evaluator Dev Tool</h2>
        <button class="ee-close" id="ee-close-btn">×</button>
      </div>
      <div class="ee-content">
        <div class="ee-section">
          <h3>Scan Document</h3>
          <div class="ee-controls">
            <button id="ee-scan-btn" class="ee-btn ee-btn-primary">Scan Page</button>
            <label>
              <input type="checkbox" id="ee-include-hidden" />
              Include hidden elements
            </label>
          </div>
          <div id="ee-scan-results" class="ee-results"></div>
        </div>

        <div class="ee-section">
          <h3>Rules</h3>
          <div id="ee-rules-list" class="ee-rules-list"></div>
          <div class="ee-controls">
            <button id="ee-apply-rules-btn" class="ee-btn ee-btn-primary">Apply Rules</button>
            <button id="ee-stop-rules-btn" class="ee-btn ee-btn-secondary">Stop Observer</button>
            <button id="ee-export-rules-btn" class="ee-btn ee-btn-secondary">Export Rules JSON</button>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Gets the CSS styles for the overlay
   */
  private getOverlayStyles(): string {
    return `
      position: fixed;
      top: 20px;
      right: 20px;
      width: 500px;
      max-height: 90vh;
      background: white;
      border: 2px solid #333;
      border-radius: 8px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.3);
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    `;
  }

  /**
   * Attaches event listeners to UI elements
   */
  private attachEventListeners(): void {
    if (!this.overlay) return;

    // Close button
    const closeBtn = this.overlay.querySelector('#ee-close-btn');
    closeBtn?.addEventListener('click', () => this.destroy());

    // Scan button
    const scanBtn = this.overlay.querySelector('#ee-scan-btn');
    scanBtn?.addEventListener('click', () => this.handleScan());

    // Apply rules button
    const applyBtn = this.overlay.querySelector('#ee-apply-rules-btn');
    applyBtn?.addEventListener('click', () => this.handleApplyRules());

    // Stop rules button
    const stopBtn = this.overlay.querySelector('#ee-stop-rules-btn');
    stopBtn?.addEventListener('click', () => this.handleStopRules());

    // Export rules button
    const exportBtn = this.overlay.querySelector('#ee-export-rules-btn');
    exportBtn?.addEventListener('click', () => this.handleExportRules());
  }

  /**
   * Handles the scan action
   */
  private async handleScan(): Promise<void> {
    const includeHidden =
      (this.overlay?.querySelector('#ee-include-hidden') as HTMLInputElement)?.checked || false;
    const resultsDiv = this.overlay?.querySelector('#ee-scan-results');

    if (!resultsDiv) return;

    resultsDiv.innerHTML = '<p>Scanning...</p>';

    try {
      this.candidates = await scanDocument({ includeHidden: includeHidden });
      this.renderCandidates(resultsDiv);
    } catch (error) {
      resultsDiv.innerHTML = `<p style="color: red;">Error: ${error}</p>`;
    }
  }

  /**
   * Renders the candidate list
   */
  private renderCandidates(container: Element): void {
    if (this.candidates.length === 0) {
      container.innerHTML = '<p>No candidates found.</p>';
      return;
    }

    const html = `
      <div class="ee-candidates">
        <p><strong>Found ${this.candidates.length} candidate(s):</strong></p>
        ${this.candidates
          .map(
            (candidate, idx) => `
          <div class="ee-candidate" data-index="${idx}">
            <div class="ee-candidate-header">
              <strong>${candidate.role || 'unknown'}</strong>
              <span class="ee-confidence">${Math.round(candidate.confidence * 100)}%</span>
            </div>
            <div class="ee-candidate-selector" title="${candidate.selector}">
              ${candidate.selector.length > 60
                ? candidate.selector.substring(0, 60) + '...'
                : candidate.selector}
            </div>
            <div class="ee-candidate-text">${this.escapeHtml(candidate.text || '')}</div>
            <div class="ee-candidate-actions">
              <button class="ee-btn-small" data-action="preview" data-index="${idx}">Preview</button>
              <button class="ee-btn-small" data-action="hide" data-index="${idx}">Hide</button>
              <button class="ee-btn-small" data-action="remove" data-index="${idx}">Remove</button>
              <button class="ee-btn-small" data-action="replace" data-index="${idx}">Replace</button>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;

    container.innerHTML = html;

    // Attach event listeners to candidate action buttons
    container.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        const action = target.getAttribute('data-action');
        const index = parseInt(target.getAttribute('data-index') || '0', 10);
        if (action && index >= 0 && index < this.candidates.length) {
          this.handleCandidateAction(action as RuleAction | 'preview', index);
        }
      });
    });
  }

  /**
   * Handles candidate actions (preview, hide, remove, replace)
   */
  private handleCandidateAction(action: RuleAction | 'preview', index: number): void {
    const candidate = this.candidates[index];
    if (!candidate) return;

    if (action === 'preview') {
      this.previewSelector(candidate.selector);
    } else {
      const rule = generateRule(candidate, action);
      this.addRule(rule);
    }
  }

  /**
   * Previews a selector by highlighting matching elements
   */
  private previewSelector(selector: string): void {
    // Remove previous highlights
    document.querySelectorAll('.ee-highlight').forEach((el) => {
      el.classList.remove('ee-highlight');
      if (el instanceof HTMLElement) {
        el.style.outline = '';
      }
    });

    try {
      const elements = document.querySelectorAll(selector);
      elements.forEach((el) => {
        el.classList.add('ee-highlight');
        if (el instanceof HTMLElement) {
          el.style.outline = '3px solid #ff0000';
          el.style.outlineOffset = '2px';
        }
      });

      setTimeout(() => {
        elements.forEach((el) => {
          el.classList.remove('ee-highlight');
          if (el instanceof HTMLElement) {
            el.style.outline = '';
          }
        });
      }, 3000);
    } catch (error) {
      alert(`Invalid selector: ${error}`);
    }
  }

  /**
   * Adds a rule to the rules list
   */
  private addRule(rule: Rule): void {
    // Check if rule already exists
    const exists = this.rules.some(
      (r) => r.selector === rule.selector && r.action === rule.action
    );
    if (exists) {
      alert('Rule already exists!');
      return;
    }

    this.rules.push(rule);
    this.renderRules();
  }

  /**
   * Renders the rules list
   */
  private renderRules(): void {
    const rulesDiv = this.overlay?.querySelector('#ee-rules-list');
    if (!rulesDiv) return;

    if (this.rules.length === 0) {
      rulesDiv.innerHTML = '<p>No rules defined. Add rules from candidates above.</p>';
      return;
    }

    const html = `
      <div class="ee-rules">
        ${this.rules
          .map(
            (rule, idx) => `
          <div class="ee-rule">
            <div class="ee-rule-header">
              <strong>${rule.action}</strong>
              <button class="ee-btn-small ee-btn-danger" data-remove-rule="${idx}">Remove</button>
            </div>
            <div class="ee-rule-selector">${this.escapeHtml(rule.selector)}</div>
            ${rule.replaceText ? `<div>Replace with: "${rule.replaceText}"</div>` : ''}
          </div>
        `
          )
          .join('')}
      </div>
    `;

    rulesDiv.innerHTML = html;

    // Attach remove listeners
    rulesDiv.querySelectorAll('[data-remove-rule]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        const index = parseInt(target.getAttribute('data-remove-rule') || '0', 10);
        this.rules.splice(index, 1);
        this.renderRules();
      });
    });
  }

  /**
   * Handles applying rules
   */
  private handleApplyRules(): void {
    if (this.rules.length === 0) {
      alert('No rules to apply!');
      return;
    }

    if (this.controller) {
      this.controller.stop();
    }

    this.controller = applyRules(this.rules, {
      useMutationObserver: true,
      debounceMs: 300,
      debug: true,
    });

    alert(`Applied ${this.rules.length} rule(s). Check console for details.`);
  }

  /**
   * Handles stopping rules
   */
  private handleStopRules(): void {
    if (this.controller) {
      this.controller.stop();
      this.controller = null;
      alert('Stopped MutationObserver.');
    } else {
      alert('No active observer.');
    }
  }

  /**
   * Handles exporting rules as JSON
   */
  private handleExportRules(): void {
    if (this.rules.length === 0) {
      alert('No rules to export!');
      return;
    }

    const json = JSON.stringify(this.rules, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'element-evaluator-rules.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Escapes HTML to prevent XSS
   */
  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

/**
 * Injects the dev UI CSS into the page
 */
function injectStyles(): void {
  if (document.getElementById('ee-dev-ui-styles')) return;

  const style = document.createElement('style');
  style.id = 'ee-dev-ui-styles';
  style.textContent = `
    #element-evaluator-dev-ui .ee-header {
      background: #333;
      color: white;
      padding: 12px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    #element-evaluator-dev-ui .ee-header h2 {
      margin: 0;
      font-size: 16px;
    }
    #element-evaluator-dev-ui .ee-close {
      background: transparent;
      border: none;
      color: white;
      font-size: 24px;
      cursor: pointer;
      padding: 0;
      width: 30px;
      height: 30px;
      line-height: 30px;
    }
    #element-evaluator-dev-ui .ee-content {
      padding: 16px;
      overflow-y: auto;
      max-height: calc(90vh - 60px);
    }
    #element-evaluator-dev-ui .ee-section {
      margin-bottom: 24px;
    }
    #element-evaluator-dev-ui .ee-section h3 {
      margin: 0 0 12px 0;
      font-size: 14px;
      font-weight: 600;
    }
    #element-evaluator-dev-ui .ee-controls {
      display: flex;
      gap: 8px;
      align-items: center;
      margin-bottom: 12px;
      flex-wrap: wrap;
    }
    #element-evaluator-dev-ui .ee-btn {
      padding: 8px 16px;
      border: 1px solid #ccc;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      background: white;
    }
    #element-evaluator-dev-ui .ee-btn-primary {
      background: #007bff;
      color: white;
      border-color: #007bff;
    }
    #element-evaluator-dev-ui .ee-btn-secondary {
      background: #6c757d;
      color: white;
      border-color: #6c757d;
    }
    #element-evaluator-dev-ui .ee-btn-danger {
      background: #dc3545;
      color: white;
      border-color: #dc3545;
    }
    #element-evaluator-dev-ui .ee-btn-small {
      padding: 4px 8px;
      font-size: 12px;
    }
    #element-evaluator-dev-ui .ee-results {
      max-height: 400px;
      overflow-y: auto;
      border: 1px solid #ddd;
      border-radius: 4px;
      padding: 12px;
      background: #f9f9f9;
    }
    #element-evaluator-dev-ui .ee-candidates {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    #element-evaluator-dev-ui .ee-candidate {
      border: 1px solid #ddd;
      border-radius: 4px;
      padding: 12px;
      background: white;
    }
    #element-evaluator-dev-ui .ee-candidate-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
    }
    #element-evaluator-dev-ui .ee-confidence {
      color: #666;
      font-size: 12px;
    }
    #element-evaluator-dev-ui .ee-candidate-selector {
      font-family: monospace;
      font-size: 12px;
      color: #666;
      margin-bottom: 4px;
      word-break: break-all;
    }
    #element-evaluator-dev-ui .ee-candidate-text {
      color: #333;
      margin-bottom: 8px;
      font-size: 13px;
    }
    #element-evaluator-dev-ui .ee-candidate-actions {
      display: flex;
      gap: 4px;
      flex-wrap: wrap;
    }
    #element-evaluator-dev-ui .ee-rules {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 12px;
    }
    #element-evaluator-dev-ui .ee-rule {
      border: 1px solid #ddd;
      border-radius: 4px;
      padding: 8px;
      background: #f9f9f9;
    }
    #element-evaluator-dev-ui .ee-rule-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 4px;
    }
    #element-evaluator-dev-ui .ee-rule-selector {
      font-family: monospace;
      font-size: 12px;
      color: #666;
      word-break: break-all;
    }
    .ee-highlight {
      transition: outline 0.2s;
    }
  `;
  document.head.appendChild(style);
}

/**
 * Initializes the dev UI when called
 */
export function initDevUI(): ElementEvaluatorDevUI {
  injectStyles();
  const ui = new ElementEvaluatorDevUI();
  ui.init();
  return ui;
}

// Make it globally accessible for browser console
if (typeof window !== 'undefined') {
  (window as any).ElementEvaluatorDevUI = ElementEvaluatorDevUI;
  (window as any).initElementEvaluatorDevUI = initDevUI;
}

