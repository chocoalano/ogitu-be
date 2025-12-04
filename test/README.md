# Test Files

This directory contains unit and integration tests for the Ogitu E-Commerce API.

## Test Structure

- `health.test.ts` - Health check endpoints tests
- `customer-auth.test.ts` - Customer authentication flow tests
- `vendor-auth.test.ts` - Vendor authentication flow tests
- `admin-auth.test.ts` - Admin authentication flow tests
- `rate-limit.test.ts` - Rate limiting functionality tests

## Running Tests

```bash
# Run all tests
bun test

# Run tests in watch mode
bun test:watch

# Run tests with coverage
bun test:coverage

# Run specific test file
bun test test/customer-auth.test.ts
```

## Test Coverage

Tests cover:
- ✅ Health check endpoints
- ✅ Customer registration and authentication
- ✅ Vendor registration and authentication
- ✅ Admin authentication
- ✅ Profile management (GET, PUT)
- ✅ Password change functionality
- ✅ Token refresh
- ✅ Rate limiting enforcement
- ✅ Validation error handling
- ✅ Authorization checks

## Notes

- Tests automatically create and clean up test data
- Each test suite uses unique email addresses to avoid conflicts
- Database connection required for integration tests
- Rate limit tests may take longer to complete

## Best Practices

1. Run tests before committing changes
2. Ensure database is running before testing
3. Tests should be independent and isolated
4. Clean up test data in `afterAll` hooks
5. Use descriptive test names
