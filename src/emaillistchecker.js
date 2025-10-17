/**
 * EmailListChecker Browser JavaScript SDK
 * Official browser-compatible JavaScript client for the EmailListChecker API
 */

class EmailListCheckerError extends Error {
  constructor(message, statusCode = null, responseData = null) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.responseData = responseData;
  }
}

class AuthenticationError extends EmailListCheckerError {}
class InsufficientCreditsError extends EmailListCheckerError {}
class ValidationError extends EmailListCheckerError {}
class ApiError extends EmailListCheckerError {}

class RateLimitError extends EmailListCheckerError {
  constructor(message, retryAfter, statusCode = 429, responseData = null) {
    super(message, statusCode, responseData);
    this.retryAfter = retryAfter;
  }
}

class EmailListChecker {
  /**
   * Create a new EmailListChecker instance
   * @param {string} apiKey - Your EmailListChecker API key
   * @param {string} baseUrl - API base URL (default: https://platform.emaillistchecker.io/api/v1)
   * @param {number} timeout - Request timeout in milliseconds (default: 30000)
   */
  constructor(apiKey, baseUrl = 'https://platform.emaillistchecker.io/api/v1', timeout = 30000) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.timeout = timeout;
  }

  /**
   * Make HTTP request to API
   * @private
   */
  async _request(method, endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'User-Agent': 'EmailListChecker-JS/1.0.0',
          ...options.headers
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      const data = response.headers.get('content-type')?.includes('application/json')
        ? await response.json()
        : await response.text();

      if (!response.ok) {
        const statusCode = response.status;

        // Handle rate limiting
        if (statusCode === 429) {
          const retryAfter = parseInt(response.headers.get('Retry-After') || '60');
          throw new RateLimitError(
            `Rate limit exceeded. Retry after ${retryAfter} seconds`,
            retryAfter,
            statusCode,
            data
          );
        }

        // Handle authentication errors
        if (statusCode === 401) {
          throw new AuthenticationError(
            data.error || 'Invalid API key',
            statusCode,
            data
          );
        }

        // Handle insufficient credits
        if (statusCode === 402) {
          throw new InsufficientCreditsError(
            data.error || 'Insufficient credits',
            statusCode,
            data
          );
        }

        // Handle validation errors
        if (statusCode === 422) {
          throw new ValidationError(
            data.message || 'Validation error',
            statusCode,
            data
          );
        }

        // Handle other API errors
        throw new ApiError(
          data.error || `API error: ${statusCode}`,
          statusCode,
          data
        );
      }

      return data;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        throw new EmailListCheckerError(`Request timeout after ${this.timeout}ms`);
      }

      if (error instanceof EmailListCheckerError) {
        throw error;
      }

      throw new EmailListCheckerError(`Request failed: ${error.message}`);
    }
  }

  /**
   * Verify a single email address
   * @param {string} email - Email address to verify
   * @param {number|null} timeout - Verification timeout in seconds (5-60)
   * @param {boolean} smtpCheck - Perform SMTP verification
   * @returns {Promise<Object>} Verification result
   */
  async verify(email, timeout = null, smtpCheck = true) {
    const params = {
      email,
      smtp_check: smtpCheck
    };

    if (timeout !== null) {
      params.timeout = timeout;
    }

    const response = await this._request('POST', '/verify', { body: params });
    return response.data || response;
  }

  /**
   * Submit emails for batch verification
   * @param {Array<string>} emails - List of email addresses (max 10,000)
   * @param {string|null} name - Name for this batch
   * @param {string|null} callbackUrl - Webhook URL for completion notification
   * @param {boolean} autoStart - Start verification immediately
   * @returns {Promise<Object>} Batch submission result
   */
  async verifyBatch(emails, name = null, callbackUrl = null, autoStart = true) {
    const data = {
      emails,
      auto_start: autoStart
    };

    if (name) data.name = name;
    if (callbackUrl) data.callback_url = callbackUrl;

    const response = await this._request('POST', '/verify/batch', { body: data });
    return response.data || response;
  }

  /**
   * Upload file for batch verification (CSV, TXT, or XLSX)
   * @param {File|Blob} file - File object from input or Blob
   * @param {string|null} name - Name for this batch
   * @param {string|null} callbackUrl - Webhook URL for completion notification
   * @param {boolean} autoStart - Start verification immediately
   * @returns {Promise<Object>} Batch submission result
   */
  async verifyBatchFile(file, name = null, callbackUrl = null, autoStart = true) {
    const url = `${this.baseUrl}/verify/batch/upload`;

    // Create FormData for file upload
    const formData = new FormData();
    formData.append('file', file);
    formData.append('auto_start', autoStart.toString());

    if (name) {
      formData.append('name', name);
    }

    if (callbackUrl) {
      formData.append('callback_url', callbackUrl);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Accept': 'application/json',
          'User-Agent': 'EmailListChecker-JS/1.0.0'
          // Note: Don't set Content-Type - browser will set it with boundary for multipart
        },
        body: formData,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      const data = response.headers.get('content-type')?.includes('application/json')
        ? await response.json()
        : await response.text();

      if (!response.ok) {
        const statusCode = response.status;

        // Handle rate limiting
        if (statusCode === 429) {
          const retryAfter = parseInt(response.headers.get('Retry-After') || '60');
          throw new RateLimitError(
            `Rate limit exceeded. Retry after ${retryAfter} seconds`,
            retryAfter,
            statusCode,
            data
          );
        }

        // Handle authentication errors
        if (statusCode === 401) {
          throw new AuthenticationError(
            data.error || 'Invalid API key',
            statusCode,
            data
          );
        }

        // Handle insufficient credits
        if (statusCode === 402) {
          throw new InsufficientCreditsError(
            data.error || 'Insufficient credits',
            statusCode,
            data
          );
        }

        // Handle validation errors
        if (statusCode === 422) {
          throw new ValidationError(
            data.message || 'Validation error',
            statusCode,
            data
          );
        }

        // Handle other API errors
        throw new ApiError(
          data.error || `API error: ${statusCode}`,
          statusCode,
          data
        );
      }

      return data.data || data;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        throw new EmailListCheckerError(`Request timeout after ${this.timeout}ms`);
      }

      if (error instanceof EmailListCheckerError) {
        throw error;
      }

      throw new EmailListCheckerError(`Request failed: ${error.message}`);
    }
  }

  /**
   * Get batch verification status
   * @param {number} batchId - Batch ID
   * @returns {Promise<Object>} Batch status
   */
  async getBatchStatus(batchId) {
    const response = await this._request('GET', `/verify/batch/${batchId}`);
    return response.data || response;
  }

  /**
   * Download batch verification results
   * @param {number} batchId - Batch ID
   * @param {string} format - Output format - 'json', 'csv', 'txt'
   * @param {string} filter - Filter results - 'all', 'valid', 'invalid', 'risky', 'unknown'
   * @returns {Promise<Object|string>} Results in requested format
   */
  async getBatchResults(batchId, format = 'json', filter = 'all') {
    const response = await this._request('GET', `/verify/batch/${batchId}/results?format=${format}&filter=${filter}`);
    return format === 'json' ? (response.data || response) : response;
  }

  /**
   * Find email address by name and domain
   * @param {string} firstName - First name
   * @param {string} lastName - Last name
   * @param {string} domain - Domain (e.g., 'example.com')
   * @returns {Promise<Object>} Found email information
   */
  async findEmail(firstName, lastName, domain) {
    const response = await this._request('POST', '/finder/email', {
      body: {
        first_name: firstName,
        last_name: lastName,
        domain
      }
    });
    return response.data || response;
  }

  /**
   * Find emails by domain
   * @param {string} domain - Domain to search
   * @param {number} limit - Results per request (1-100)
   * @param {number} offset - Pagination offset
   * @returns {Promise<Object>} Found emails
   */
  async findByDomain(domain, limit = 10, offset = 0) {
    const response = await this._request('POST', '/finder/domain', {
      body: { domain, limit, offset }
    });
    return response.data || response;
  }

  /**
   * Find emails by company name
   * @param {string} company - Company name
   * @param {number} limit - Results limit (1-100)
   * @returns {Promise<Object>} Found emails
   */
  async findByCompany(company, limit = 10) {
    const response = await this._request('POST', '/finder/company', {
      body: { company, limit }
    });
    return response.data || response;
  }

  /**
   * Get current credit balance
   * @returns {Promise<Object>} Credit information
   */
  async getCredits() {
    const response = await this._request('GET', '/credits');
    return response.data || response;
  }

  /**
   * Get API usage statistics
   * @returns {Promise<Object>} Usage statistics
   */
  async getUsage() {
    const response = await this._request('GET', '/usage');
    return response.data || response;
  }

  /**
   * Get all verification lists
   * @returns {Promise<Array>} List of verification batches
   */
  async getLists() {
    const response = await this._request('GET', '/lists');
    return response.data || response;
  }

  /**
   * Delete a verification list
   * @param {number} listId - List ID to delete
   * @returns {Promise<Object>} Deletion confirmation
   */
  async deleteList(listId) {
    return await this._request('DELETE', `/lists/${listId}`);
  }
}

// Export for different module systems
if (typeof module !== 'undefined' && module.exports) {
  // CommonJS
  module.exports = EmailListChecker;
  module.exports.EmailListChecker = EmailListChecker;
  module.exports.EmailListCheckerError = EmailListCheckerError;
  module.exports.AuthenticationError = AuthenticationError;
  module.exports.InsufficientCreditsError = InsufficientCreditsError;
  module.exports.RateLimitError = RateLimitError;
  module.exports.ValidationError = ValidationError;
  module.exports.ApiError = ApiError;
} else if (typeof define === 'function' && define.amd) {
  // AMD
  define([], function() {
    return EmailListChecker;
  });
} else {
  // Browser global
  window.EmailListChecker = EmailListChecker;
  window.EmailListCheckerError = EmailListCheckerError;
  window.AuthenticationError = AuthenticationError;
  window.InsufficientCreditsError = InsufficientCreditsError;
  window.RateLimitError = RateLimitError;
  window.ValidationError = ValidationError;
  window.ApiError = ApiError;
}
