# EmailListChecker Browser JavaScript SDK

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Official Browser JavaScript SDK for the [EmailListChecker](https://emaillistchecker.io) email verification API.

## Features

- **Browser Compatible** - Works in all modern browsers
- **No Dependencies** - Uses native Fetch API
- **Email Verification** - Verify single or bulk email addresses
- **Email Finder** - Discover email addresses by name, domain, or company
- **Promise-based** - Modern async/await support
- **Error Handling** - Comprehensive error classes
- **Multiple Module Systems** - Supports ES6, CommonJS, AMD, and browser globals

## Installation

### Via CDN (jsDelivr)

```html
<script src="https://cdn.jsdelivr.net/gh/Emaillistchecker-io/emaillistchecker-js@main/src/emaillistchecker.js"></script>
```

### Via NPM

```bash
npm install git+https://github.com/Emaillistchecker-io/emaillistchecker-js.git
```

### Via Script Tag

Download `emaillistchecker.js` and include it in your HTML:

```html
<script src="path/to/emaillistchecker.js"></script>
```

## Quick Start

```html
<!DOCTYPE html>
<html>
<head>
    <title>EmailListChecker Example</title>
</head>
<body>
    <script src="https://cdn.jsdelivr.net/gh/Emaillistchecker-io/emaillistchecker-js@main/src/emaillistchecker.js"></script>
    <script>
        // Initialize client
        const client = new EmailListChecker('your_api_key_here');

        // Verify an email
        client.verify('test@example.com')
            .then(result => {
                console.log(`Result: ${result.result}`);  // deliverable, undeliverable, risky, unknown
                console.log(`Score: ${result.score}`);     // 0.0 to 1.0
            })
            .catch(error => {
                console.error('Error:', error.message);
            });
    </script>
</body>
</html>
```

## Get Your API Key

1. Sign up at [platform.emaillistchecker.io](https://platform.emaillistchecker.io/register)
2. Get your API key from the [API Dashboard](https://platform.emaillistchecker.io/api)
3. Start verifying!

## Usage Examples

### Single Email Verification

```javascript
const client = new EmailListChecker('your_api_key');

// Using async/await
async function verifyEmail() {
    try {
        const result = await client.verify('user@example.com');

        if (result.result === 'deliverable') {
            console.log('✓ Email is valid and deliverable');
        } else if (result.result === 'undeliverable') {
            console.log('✗ Email is invalid');
        } else if (result.result === 'risky') {
            console.log('⚠ Email is risky (catch-all, disposable, etc.)');
        }

        // Check details
        console.log(`Disposable: ${result.disposable}`);
        console.log(`Role account: ${result.role}`);
        console.log(`Free provider: ${result.free}`);
        console.log(`SMTP provider: ${result.smtp_provider}`);
    } catch (error) {
        console.error('Error:', error.message);
    }
}

verifyEmail();
```

### Batch Email Verification

```javascript
const client = new EmailListChecker('your_api_key');

async function verifyBatch() {
    try {
        // Submit batch
        const emails = [
            'user1@example.com',
            'user2@example.com',
            'user3@example.com'
        ];

        const batch = await client.verifyBatch(emails, 'My Campaign List');
        const batchId = batch.id;

        console.log(`Batch ID: ${batchId}`);

        // Check progress
        let status;
        do {
            await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
            status = await client.getBatchStatus(batchId);
            console.log(`Progress: ${status.progress}%`);
        } while (status.status !== 'completed');

        // Download results
        const results = await client.getBatchResults(batchId);
        results.data.forEach(result => {
            console.log(`${result.email}: ${result.result}`);
        });
    } catch (error) {
        console.error('Error:', error.message);
    }
}

verifyBatch();
```

### Email Finder

```javascript
const client = new EmailListChecker('your_api_key');

async function findEmails() {
    try {
        // Find email by name and domain
        const result = await client.findEmail('John', 'Doe', 'example.com');
        console.log(`Found: ${result.email}`);
        console.log(`Confidence: ${result.confidence}%`);

        // Find emails by domain
        const domainResults = await client.findByDomain('example.com', 50);
        domainResults.emails.forEach(email => {
            console.log(`${email.email} - Last verified: ${email.last_verified}`);
        });

        // Find emails by company
        const companyResults = await client.findByCompany('Acme Corporation');
        console.log(`Possible domains: ${companyResults.possible_domains.join(', ')}`);
    } catch (error) {
        console.error('Error:', error.message);
    }
}

findEmails();
```

### Error Handling

```javascript
const client = new EmailListChecker('your_api_key');

async function verifyWithErrorHandling() {
    try {
        const result = await client.verify('test@example.com');
        console.log(result);
    } catch (error) {
        if (error instanceof AuthenticationError) {
            console.error('Invalid API key');
        } else if (error instanceof InsufficientCreditsError) {
            console.error('Not enough credits');
        } else if (error instanceof RateLimitError) {
            console.error(`Rate limit exceeded. Retry after ${error.retryAfter} seconds`);
        } else if (error instanceof ValidationError) {
            console.error(`Validation error: ${error.message}`);
        } else {
            console.error(`Error: ${error.message}`);
        }
    }
}

verifyWithErrorHandling();
```

## Configuration

### Custom Timeout

```javascript
// Set custom timeout (default: 30000ms / 30 seconds)
const client = new EmailListChecker(
    'your_api_key',
    'https://platform.emaillistchecker.io/api/v1',
    60000  // 60 seconds timeout
);
```

### Custom Base URL

```javascript
// Use custom API endpoint (for testing or private instances)
const client = new EmailListChecker(
    'your_api_key',
    'https://custom-api.example.com/api/v1'
);
```

## ES6 Module Usage

```javascript
import EmailListChecker from '@emaillistchecker/js';

const client = new EmailListChecker('your_api_key');

async function verify() {
    const result = await client.verify('test@example.com');
    console.log(result);
}

verify();
```

## Browser Compatibility

This SDK works in all modern browsers that support:
- Fetch API
- Promises
- ES6 Classes

For older browsers, include polyfills for Fetch and Promise.

## CORS Considerations

**Important**: Browser-based API calls are subject to CORS (Cross-Origin Resource Sharing) restrictions. For production use, consider:

1. Using the SDK on your backend (Node.js)
2. Implementing a backend proxy
3. Ensuring your API allows CORS requests from your domain

## Support

- **Documentation**: [platform.emaillistchecker.io/api](https://platform.emaillistchecker.io/api)
- **Email**: support@emaillistchecker.io
- **Issues**: [GitHub Issues](https://github.com/Emaillistchecker-io/emaillistchecker-js/issues)

## License

MIT License - see [LICENSE](LICENSE) file for details.

---

Made with ❤️ by [EmailListChecker](https://emaillistchecker.io)
