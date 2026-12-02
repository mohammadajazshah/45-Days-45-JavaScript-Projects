document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const form = document.getElementById('email-form');
  const emailInput = document.getElementById('email-input');
  const inputWrapper = document.getElementById('input-wrapper');
  const clearBtn = document.getElementById('clear-btn');
  const statusIcon = document.getElementById('status-icon');
  const feedbackBox = document.getElementById('feedback-box');
  const feedbackIcon = document.getElementById('feedback-icon');
  const feedbackMessage = document.getElementById('feedback-message');
  const copyBtn = document.getElementById('copy-btn');
  const copyText = document.getElementById('copy-text');

  // Checklist Elements
  const rules = {
    spaces: document.getElementById('rule-spaces'),
    at: document.getElementById('rule-at'),
    local: document.getElementById('rule-local'),
    domain: document.getElementById('rule-domain')
  };

  // Standard RFC-inspired Email RegEx
  const STRICT_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  /* Updates individual syntax rule UI items */
  function updateRuleState(element, state) {
    const icon = element.querySelector('i');
    element.classList.remove('passed', 'failed');

    if (state === 'passed') {
      element.classList.add('passed');
      icon.className = 'fa-solid fa-circle-check';
    } else if (state === 'failed') {
      element.classList.add('failed');
      icon.className = 'fa-solid fa-circle-xmark';
    } else {
      icon.className = 'fa-regular fa-circle';
    }
  }

  /* Resets the UI to its initial neutral state */
  function resetValidationUI() {
    inputWrapper.classList.remove('is-valid', 'is-invalid');
    statusIcon.innerHTML = '';
    clearBtn.classList.add('hidden');
    copyBtn.disabled = true;

    feedbackBox.className = 'feedback-box';
    feedbackIcon.className = 'fa-solid fa-circle-info';
    feedbackMessage.textContent = 'Start typing an email address to validate its syntax.';

    Object.values(rules).forEach((ruleEl) => updateRuleState(ruleEl, 'neutral'));
  }

  /* Analyzes email string and returns detailed validation diagnostics */
  function analyzeEmail(value) {
    // 1. Empty check
    if (value.length === 0) {
      return { isEmpty: true };
    }

    // 2. Whitespace check
    const hasNoSpaces = !/\s/.test(value);

    // 3. '@' symbol checks
    const atParts = value.split('@');
    const atCount = atParts.length - 1;
    const hasSingleAt = atCount === 1;

    const localPart = atParts[0] || '';
    const domainPart = atParts.slice(1).join('@') || '';

    // 4. Local part checks (before @)
    const isLocalValid =
      localPart.length > 0 &&
      !localPart.startsWith('.') &&
      !localPart.endsWith('.') &&
      !localPart.includes('..') &&
      /^[a-zA-Z0-9._%+-]+$/.test(localPart);

    // 5. Domain & Extension checks (after @)
    const domainSegments = domainPart.split('.');
    const extension = domainSegments[domainSegments.length - 1] || '';
    const isDomainValid =
      hasSingleAt &&
      domainPart.includes('.') &&
      !domainPart.startsWith('.') &&
      !domainPart.endsWith('.') &&
      !domainPart.includes('..') &&
      domainSegments.every((seg) => seg.length > 0 && /^[a-zA-Z0-9-]+$/.test(seg)) &&
      /^[a-zA-Z]{2,}$/.test(extension);

    const isOverallValid =
      hasNoSpaces &&
      hasSingleAt &&
      isLocalValid &&
      isDomainValid &&
      STRICT_EMAIL_REGEX.test(value);

    // Determine the most helpful primary error message
    let errorMessage = '';
    if (!hasNoSpaces) {
      errorMessage = 'Email addresses cannot contain spaces.';
    } else if (atCount === 0) {
      errorMessage = 'Missing "@" symbol (e.g., user@domain.com).';
    } else if (atCount > 1) {
      errorMessage = 'Multiple "@" symbols detected. Use only one.';
    } else if (!isLocalValid) {
      errorMessage = localPart.length === 0
        ? 'Missing username before the "@" symbol.'
        : 'Invalid characters or consecutive/leading/trailing dots in username.';
    } else if (!domainPart.includes('.')) {
      errorMessage = 'Domain must include a dot and extension (e.g., .com, .org).';
    } else if (!isDomainValid) {
      errorMessage = 'Invalid domain name or top-level extension (minimum 2 letters).';
    } else if (!isOverallValid) {
      errorMessage = 'Email format does not match standard syntax rules.';
    }

    return {
      isEmpty: false,
      isOverallValid,
      hasNoSpaces,
      hasSingleAt,
      isLocalValid,
      isDomainValid,
      errorMessage
    };
  }

  /* Runs validation and updates the DOM */
  function validateAndRender(isSubmit = false) {
    const rawValue = emailInput.value;

    // Toggle clear button visibility
    if (rawValue.length > 0) {
      clearBtn.classList.remove('hidden');
    } else {
      clearBtn.classList.add('hidden');
    }

    const result = analyzeEmail(rawValue);

    // Handle empty field
    if (result.isEmpty) {
      if (isSubmit) {
        inputWrapper.classList.remove('is-valid');
        inputWrapper.classList.add('is-invalid');
        statusIcon.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
        feedbackBox.className = 'feedback-box warning';
        feedbackIcon.className = 'fa-solid fa-triangle-exclamation';
        feedbackMessage.textContent = 'Input field is empty. Please enter an email address.';
        triggerShake();
      } else {
        resetValidationUI();
      }
      return false;
    }

    // Update Rule Checklist
    updateRuleState(rules.spaces, result.hasNoSpaces ? 'passed' : 'failed');
    updateRuleState(rules.at, result.hasSingleAt ? 'passed' : 'failed');
    updateRuleState(rules.local, result.isLocalValid ? 'passed' : 'failed');
    updateRuleState(rules.domain, result.isDomainValid ? 'passed' : 'failed');

    // Update Input Border, Status Icon & Feedback Box
    if (result.isOverallValid) {
      inputWrapper.classList.remove('is-invalid');
      inputWrapper.classList.add('is-valid');
      statusIcon.innerHTML = '<i class="fa-solid fa-circle-check"></i>';

      feedbackBox.className = 'feedback-box valid';
      feedbackIcon.className = 'fa-solid fa-shield-check';
      feedbackMessage.textContent = `"${rawValue}" is a valid, properly formatted email address.`;

      copyBtn.disabled = false;
      return true;
    } else {
      inputWrapper.classList.remove('is-valid');
      inputWrapper.classList.add('is-invalid');
      statusIcon.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i>';

      feedbackBox.className = 'feedback-box invalid';
      feedbackIcon.className = 'fa-solid fa-circle-exclamation';
      feedbackMessage.textContent = result.errorMessage;

      copyBtn.disabled = true;
      if (isSubmit) triggerShake();
      return false;
    }
  }

  function triggerShake() {
    inputWrapper.classList.remove('shake');
    void inputWrapper.offsetWidth; // Force reflow to restart animation
    inputWrapper.classList.add('shake');
  }

  // Event Listeners
  emailInput.addEventListener('input', () => {
    validateAndRender(false);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    validateAndRender(true);
  });

  clearBtn.addEventListener('click', () => {
    emailInput.value = '';
    resetValidationUI();
    emailInput.focus();
  });

  copyBtn.addEventListener('click', async () => {
    const emailToCopy = emailInput.value.trim();
    if (!emailToCopy || copyBtn.disabled) return;

    try {
      await navigator.clipboard.writeText(emailToCopy);
      const originalIcon = copyBtn.querySelector('i');
      originalIcon.className = 'fa-solid fa-check';
      copyText.textContent = 'Copied!';

      setTimeout(() => {
        originalIcon.className = 'fa-regular fa-copy';
        copyText.textContent = 'Copy Valid Email';
      }, 2000);
    } catch (err) {
      feedbackBox.className = 'feedback-box warning';
      feedbackIcon.className = 'fa-solid fa-triangle-exclamation';
      feedbackMessage.textContent = 'Unable to access clipboard. Please copy manually.';
    }
  });
});