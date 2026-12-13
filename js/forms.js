/* ==========================================================================
   WanderLux Travel Agency – Appointment & Contact forms
   Validates input with Validator (validation.js), then sends the message as
   an email straight from the browser using EmailJS (https://www.emailjs.com).
   Until real EmailJS keys are added below, the forms fall back to opening
   the visitor's own email app with the message already written.
   ========================================================================== */
'use strict';

/* Replace these placeholders with the values from your EmailJS dashboard (see README.md) */
const EMAILJS_CONFIG = {
  publicKey: 'YOUR_PUBLIC_KEY',
  serviceId: 'YOUR_SERVICE_ID',
  templateId: 'YOUR_TEMPLATE_ID'
};

const AGENCY_EMAIL = 'hello@wanderlux.com.au';

const isEmailJsReady = () =>
  typeof window.emailjs !== 'undefined' &&
  !Object.values(EMAILJS_CONFIG).some((value) => value.startsWith('YOUR_'));

if (isEmailJsReady()) {
  window.emailjs.init({ publicKey: EMAILJS_CONFIG.publicKey });
} else {
  console.info('EmailJS is not configured yet – forms will open the visitor\'s email app instead.');
}

function setStatus(form, type, message) {
  const status = form.querySelector('.form-status');
  status.className = `form-status is-${type}`;
  status.textContent = message;
}

function setLoading(button, isLoading) {
  button.disabled = isLoading;
  button.classList.toggle('is-loading', isLoading);
  button.setAttribute('aria-busy', String(isLoading));
  button.querySelector('.btn-label').textContent = isLoading ? 'Sending…' : button.dataset.label;
}

// Converts the form into the variables used in the EmailJS email template
function collectTemplateParams(form) {
  const data = Object.fromEntries(new FormData(form));
  const formType = form.dataset.formType;
  const name = data.name.trim();

  return {
    form_type: formType,
    from_name: name,
    reply_to: data.email.trim(),
    phone: data.phone?.trim() || 'Not provided',
    subject: `${data.subject || formType} from ${name}`,
    preferred_date: data.date || 'N/A',
    preferred_time: data.time || 'N/A',
    consultation_type: data.consultation || 'N/A',
    message: data.message.trim()
  };
}

// Fallback: opens the visitor's email program with the message pre-written
function openEmailApp(params) {
  const lines = [
    `Name: ${params.from_name}`,
    `Email: ${params.reply_to}`,
    `Phone: ${params.phone}`
  ];
  if (params.preferred_date !== 'N/A') {
    lines.push(`Preferred date: ${params.preferred_date}`, `Preferred time: ${params.preferred_time}`,
      `Consultation type: ${params.consultation_type}`);
  }
  lines.push('', params.message);

  const subject = encodeURIComponent(params.subject);
  const body = encodeURIComponent(lines.join('\n'));
  window.location.href = `mailto:${AGENCY_EMAIL}?subject=${subject}&body=${body}`;
}

function initEmailForm(form) {
  const submitButton = form.querySelector('button[type="submit"]');

  Validator.attachLiveValidation(form);
  Validator.attachCharCounters(form);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!Validator.validateForm(form)) {
      setStatus(form, 'error', 'Please correct the highlighted fields and try again.');
      return;
    }

    const params = collectTemplateParams(form);
    const firstName = params.from_name.split(' ')[0];
    setLoading(submitButton, true);

    try {
      if (isEmailJsReady()) {
        await window.emailjs.send(EMAILJS_CONFIG.serviceId, EMAILJS_CONFIG.templateId, params);
        setStatus(form, 'success', form.dataset.successMessage.replace('{name}', firstName));
        Validator.resetForm(form);
      } else {
        openEmailApp(params);
        setStatus(form, 'info', `Thanks ${firstName}! Your email app has opened with your message ready – just press Send.`);
      }
    } catch (error) {
      console.error('Email could not be sent:', error);
      setStatus(form, 'error', `Sorry, your message couldn't be sent right now. Please try again or email us at ${AGENCY_EMAIL}.`);
    } finally {
      setLoading(submitButton, false);
    }
  });
}

/* ---------- Appointment page extras ---------- */
function initAppointmentForm(form) {
  // Only allow dates from tomorrow up to six months ahead in the date picker
  const dateInput = form.querySelector('#date');
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const latest = new Date();
  latest.setMonth(latest.getMonth() + Validator.MAX_BOOKING_MONTHS);
  dateInput.min = Validator.toInputDate(tomorrow);
  dateInput.max = Validator.toInputDate(latest);

  // If the visitor came from the Trip Cost Calculator, include their estimate in the message
  const estimate = new URLSearchParams(window.location.search).get('estimate');
  if (estimate && estimate.length <= 300) {
    const message = form.querySelector('#message');
    message.value = `Hi WanderLux team,\n\nI used your Trip Cost Calculator and would like to discuss this trip:\n"${estimate}"\n\n`;
    message.dispatchEvent(new Event('input'));
    document.getElementById('estimate-notice').hidden = false;
  }
}

document.querySelectorAll('form[data-email-form]').forEach(initEmailForm);

const appointmentForm = document.getElementById('appointment-form');
if (appointmentForm) initAppointmentForm(appointmentForm);
