const LEAD_STATUSES = ['New', 'Contacted', 'Interested', 'Converted', 'Lost'];
const LEAD_SOURCES = [
  'Website',
  'LinkedIn',
  'Referral',
  'Cold Outreach',
  'Event',
  'Partner',
  'Other',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+\d][\d\s().-]{6,19}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}(T.*)?$/;

function cleanString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validateRegisterInput(body = {}) {
  const errors = {};
  const name = cleanString(body.name);
  const email = cleanString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (name.length < 2 || name.length > 80) {
    errors.name = 'Full name must be between 2 and 80 characters.';
  }
  if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Please provide a valid email address.';
  }
  if (password.length < 6 || password.length > 100) {
    errors.password = 'Password must be between 6 and 100 characters.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { name, email, password },
  };
}

function validateLoginInput(body = {}) {
  const errors = {};
  const email = cleanString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Please provide a valid email address.';
  }
  if (!password) {
    errors.password = 'Password is required.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { email, password },
  };
}

function validateLeadInput(body = {}, { partial = false } = {}) {
  const errors = {};
  const data = {};

  if (!partial || body.fullName !== undefined) {
    const fullName = cleanString(body.fullName);
    if (fullName.length < 2 || fullName.length > 100) {
      errors.fullName = 'Full name must be between 2 and 100 characters.';
    } else {
      data.fullName = fullName;
    }
  }

  if (!partial || body.email !== undefined) {
    const email = cleanString(body.email).toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      errors.email = 'Please provide a valid email address.';
    } else {
      data.email = email;
    }
  }

  if (!partial || body.phone !== undefined) {
    const phone = cleanString(body.phone);
    if (!PHONE_REGEX.test(phone)) {
      errors.phone = 'Please provide a valid phone number (7-20 digits/characters).';
    } else {
      data.phone = phone;
    }
  }

  if (!partial || body.companyName !== undefined) {
    const companyName = cleanString(body.companyName);
    if (companyName.length < 1 || companyName.length > 120) {
      errors.companyName = 'Company name is required (max 120 characters).';
    } else {
      data.companyName = companyName;
    }
  }

  if (!partial || body.leadSource !== undefined) {
    const leadSource = cleanString(body.leadSource);
    if (leadSource.length < 1 || leadSource.length > 60) {
      errors.leadSource = 'Lead source is required (max 60 characters).';
    } else {
      data.leadSource = leadSource;
    }
  }

  if (!partial || body.status !== undefined) {
    const status = body.status === undefined ? 'New' : cleanString(body.status);
    if (!LEAD_STATUSES.includes(status)) {
      errors.status = `Lead status must be one of: ${LEAD_STATUSES.join(', ')}.`;
    } else {
      data.status = status;
    }
  }

  if (body.followUpDate !== undefined) {
    if (body.followUpDate === null || body.followUpDate === '') {
      data.followUpDate = null;
    } else {
      const followUpDate = cleanString(body.followUpDate);
      if (!DATE_REGEX.test(followUpDate) || Number.isNaN(Date.parse(followUpDate))) {
        errors.followUpDate = 'Follow-up date must be a valid YYYY-MM-DD date.';
      } else {
        data.followUpDate = followUpDate.slice(0, 10);
      }
    }
  }

  if (body.notes !== undefined) {
    const notes = typeof body.notes === 'string' ? body.notes.trim() : '';
    if (notes.length > 2000) {
      errors.notes = 'Notes cannot exceed 2000 characters.';
    } else {
      data.notes = notes;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data,
  };
}

function validateFollowUpInput(body = {}) {
  const errors = {};
  const note = cleanString(body.note);
  let dueDate = null;

  if (note.length < 2 || note.length > 500) {
    errors.note = 'Follow-up note must be between 2 and 500 characters.';
  }

  if (body.dueDate !== undefined && body.dueDate !== null && body.dueDate !== '') {
    const rawDate = cleanString(body.dueDate);
    if (!DATE_REGEX.test(rawDate) || Number.isNaN(Date.parse(rawDate))) {
      errors.dueDate = 'Due date must be a valid YYYY-MM-DD date.';
    } else {
      dueDate = rawDate.slice(0, 10);
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { note, dueDate },
  };
}

module.exports = {
  LEAD_STATUSES,
  LEAD_SOURCES,
  validateRegisterInput,
  validateLoginInput,
  validateLeadInput,
  validateFollowUpInput,
};
