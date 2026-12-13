/* ==========================================================================
   WanderLux Travel Agency – Reusable form validation
   Shared by the Trip Cost Calculator, Appointment Request and Contact forms.
   Rules are read from standard HTML attributes (required, min, max, minlength)
   plus a data-rule attribute for custom checks (name, email, phone,
   integer, future-date). Each field shows its own accessible error message.
   ========================================================================== */
'use strict';

const Validator = (() => {
  const PATTERNS = {
    name: /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ' .-]{1,59}$/,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
    phone: /^\+?[\d\s()-]+$/
  };

  const MAX_BOOKING_MONTHS = 6;

  // Builds a date from "YYYY-MM-DD" in local time (new Date(string) would use UTC)
  function toLocalDate(value) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  function toInputDate(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function getLabel(field) {
    if (field.dataset.label) return field.dataset.label;
    const label = field.form.querySelector(`label[for="${field.id}"]`);
    return label ? label.textContent.replace('*', '').trim() : 'This field';
  }

  // Returns an error message for the field, or an empty string when it is valid
  function getError(field) {
    const value = field.value.trim();
    const label = getLabel(field);

    if (field.validity && field.validity.badInput) return `${label} must be a number.`;

    if (!value) {
      if (!field.required) return '';
      return field.dataset.requiredMessage || `${label} is required.`;
    }

    switch (field.dataset.rule) {
      case 'name':
        if (!PATTERNS.name.test(value)) {
          return 'Please enter a valid name using letters, spaces, hyphens or apostrophes.';
        }
        break;

      case 'email':
        if (!PATTERNS.email.test(value)) return 'Please enter a valid email address, e.g. name@example.com.';
        break;

      case 'phone': {
        const digits = value.replace(/\D/g, '');
        if (!PATTERNS.phone.test(value) || digits.length < 8 || digits.length > 15) {
          return 'Please enter a valid phone number (8–15 digits), e.g. 0412 345 678.';
        }
        break;
      }

      case 'integer':
        if (!Number.isInteger(Number(value))) return `${label} must be a whole number.`;
        break;

      case 'future-date': {
        const chosen = toLocalDate(value);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const latest = new Date(today);
        latest.setMonth(latest.getMonth() + MAX_BOOKING_MONTHS);

        if (Number.isNaN(chosen.getTime())) return 'Please choose a valid date.';
        if (chosen <= today) return 'Please choose a date from tomorrow onwards.';
        if (chosen > latest) return `Appointments can be booked up to ${MAX_BOOKING_MONTHS} months ahead.`;
        if (chosen.getDay() === 0) return 'Our office is closed on Sundays – please choose another day.';
        break;
      }

      default:
        break;
    }

    if (field.type === 'number') {
      const number = Number(value);
      if (field.min !== '' && number < Number(field.min)) return `${label} must be at least ${field.min}.`;
      if (field.max !== '' && number > Number(field.max)) return `${label} cannot be more than ${field.max}.`;
    }

    if (field.minLength > 0 && value.length < field.minLength) {
      return `${label} must be at least ${field.minLength} characters (currently ${value.length}).`;
    }

    return '';
  }

  function showError(field, message) {
    const group = field.closest('.form-group');
    const errorElement = document.getElementById(`${field.id}-error`);

    field.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (group) {
      group.classList.toggle('has-error', Boolean(message));
      group.classList.toggle('is-valid', !message && field.value.trim() !== '');
    }
    if (errorElement) errorElement.textContent = message;
  }

  // Text-like fields that have their own error message (radios/checkboxes are excluded)
  function getFields(form) {
    return Array.from(form.querySelectorAll('input, select, textarea')).filter((field) =>
      field.id && !field.disabled && !['hidden', 'radio', 'checkbox', 'submit', 'reset', 'button'].includes(field.type)
    );
  }

  function validateField(field) {
    const message = getError(field);
    showError(field, message);
    return !message;
  }

  // Validates every field, shows all errors and moves focus to the first problem
  function validateForm(form) {
    const invalidFields = getFields(form).filter((field) => !validateField(field));
    if (invalidFields.length) invalidFields[0].focus();
    return invalidFields.length === 0;
  }

  // Checks validity silently (used for live recalculation without showing errors)
  function isFormValid(form) {
    return getFields(form).every((field) => getError(field) === '');
  }

  // Validate when a visitor leaves a field, and re-check as they fix an error
  function attachLiveValidation(form) {
    getFields(form).forEach((field) => {
      field.addEventListener('blur', () => {
        if (field.value.trim() || field.getAttribute('aria-invalid') === 'true') validateField(field);
      });
      field.addEventListener(field.tagName === 'SELECT' ? 'change' : 'input', () => {
        if (field.getAttribute('aria-invalid') === 'true') validateField(field);
      });
    });
  }

  // Live "120 / 1000 characters" counters for textareas with a maxlength
  function attachCharCounters(form) {
    form.querySelectorAll('textarea[maxlength]').forEach((textarea) => {
      const counter = document.getElementById(`${textarea.id}-count`);
      if (!counter) return;
      const update = () => {
        counter.textContent = `${textarea.value.length} / ${textarea.maxLength} characters`;
      };
      textarea.addEventListener('input', update);
      update();
    });
  }

  function clearValidation(form) {
    getFields(form).forEach((field) => {
      field.removeAttribute('aria-invalid');
      const group = field.closest('.form-group');
      group?.classList.remove('has-error', 'is-valid');
      const errorElement = document.getElementById(`${field.id}-error`);
      if (errorElement) errorElement.textContent = '';
    });
  }

  function resetForm(form) {
    form.reset();
    clearValidation(form);
    form.querySelectorAll('textarea').forEach((textarea) => textarea.dispatchEvent(new Event('input')));
  }

  return {
    validateField,
    validateForm,
    isFormValid,
    attachLiveValidation,
    attachCharCounters,
    clearValidation,
    resetForm,
    toInputDate,
    MAX_BOOKING_MONTHS
  };
})();
