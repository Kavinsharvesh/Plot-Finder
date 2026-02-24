/**
 * Automated API Testing Script
 * 
 * This script tests all API endpoints to verify the MongoDB storage implementation.
 * 
 * Usage: node test-api.js
 * 
 * Make sure:
 * 1. Server is running on http://localhost:5000
 * 2. MongoDB is connected
 * 3. .env file is configured
 */

const BASE_URL = 'http://localhost:5000/api';

// Colors for console output
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
};

let userToken = '';
let adminToken = '';
let userId = '';
let plotId = '';
let listingId = '';
let contactId = '';

// Helper function to make API calls
async function apiCall(method, endpoint, data = null, token = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
        },
    };

    if (token) {
        options.headers['Authorization'] = `Bearer ${token}`;
    }

    if (data) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, options);
        const json = await response.json();
        return { status: response.status, ok: response.ok, data: json };
    } catch (error) {
        return { status: 0, ok: false, error: error.message };
    }
}

// Test function
function test(name, testFn) {
    return async () => {
        try {
            process.stdout.write(`Testing ${name}... `);
            const result = await testFn();
            if (result.ok) {
                console.log(`${colors.green}✓ PASSED${colors.reset}`);
                return true;
            } else {
                console.log(`${colors.red}✗ FAILED${colors.reset}`);
                console.log(`  Status: ${result.status}`);
                console.log(`  Error: ${JSON.stringify(result.data || result.error)}`);
                return false;
            }
        } catch (error) {
            console.log(`${colors.red}✗ FAILED${colors.reset}`);
            console.log(`  Error: ${error.message}`);
            return false;
        }
    };
}

// Test suite
async function runTests() {
    console.log(`${colors.blue}=== MongoDB Storage API Tests ===${colors.reset}\n`);

    const results = [];

    // 1. Health Check
    results.push(await test('Health Check', async () => {
        return await apiCall('GET', '/health');
    }));

    // 2. Authentication Tests
    console.log(`\n${colors.yellow}--- Authentication Tests ---${colors.reset}`);
    
    results.push(await test('Register User', async () => {
        const result = await apiCall('POST', '/auth/register', {
            name: 'Test User',
            email: `test${Date.now()}@example.com`,
            phone: '1234567890',
            password: 'password123',
        });
        if (result.ok && result.data.token) {
            userToken = result.data.token;
            userId = result.data._id;
        }
        return result;
    }));

    results.push(await test('Login User', async () => {
        const result = await apiCall('POST', '/auth/login', {
            email: 'test@example.com',
            password: 'password123',
        });
        if (result.ok && result.data.token) {
            userToken = result.data.token;
            userId = result.data._id;
        }
        return result;
    }));

    results.push(await test('Get Profile (Protected)', async () => {
        return await apiCall('GET', '/auth/me', null, userToken);
    }));

    results.push(await test('Update Profile', async () => {
        return await apiCall('PUT', '/auth/me', {
            name: 'Updated Test User',
            phone: '9876543210',
        }, userToken);
    }));

    // 3. Plots Tests
    console.log(`\n${colors.yellow}--- Plots Tests ---${colors.reset}`);
    
    results.push(await test('Get All Plots', async () => {
        const result = await apiCall('GET', '/plots?page=1&limit=5');
        if (result.ok && result.data.data && result.data.data.length > 0) {
            plotId = result.data.data[0]._id;
        }
        return result;
    }));

    results.push(await test('Get Plots by Region', async () => {
        return await apiCall('GET', '/plots?region=namakkal');
    }));

    results.push(await test('Search Plots', async () => {
        return await apiCall('GET', '/plots/search?region=namakkal&status=available');
    }));

    if (plotId) {
        results.push(await test('Get Single Plot', async () => {
            return await apiCall('GET', `/plots/${plotId}`);
        }));
    }

    // 4. Listings Tests
    console.log(`\n${colors.yellow}--- Listings Tests ---${colors.reset}`);
    
    results.push(await test('Create Listing (Protected)', async () => {
        const result = await apiCall('POST', '/listings', {
            title: 'Test Plot Listing',
            location: 'Test Location',
            district: 'TEST',
            plotType: 'residential',
            size: '1200 sqft',
            price: '₹50,00,000',
            description: 'A beautiful test plot',
        }, userToken);
        if (result.ok && result.data.listing) {
            listingId = result.data.listing._id;
        }
        return result;
    }));

    results.push(await test('Get All Listings', async () => {
        return await apiCall('GET', '/listings?page=1&limit=5');
    }));

    if (listingId) {
        results.push(await test('Get Single Listing', async () => {
            return await apiCall('GET', `/listings/${listingId}`);
        }));

        results.push(await test('Get My Listings', async () => {
            return await apiCall('GET', '/listings/my-listings', null, userToken);
        }));

        results.push(await test('Update Listing', async () => {
            return await apiCall('PUT', `/listings/${listingId}`, {
                title: 'Updated Test Plot Listing',
            }, userToken);
        }));
    }

    // 5. Contact Tests
    console.log(`\n${colors.yellow}--- Contact Tests ---${colors.reset}`);
    
    results.push(await test('Submit Contact Inquiry', async () => {
        const result = await apiCall('POST', '/contact', {
            name: 'John Doe',
            email: 'john@example.com',
            phone: '1234567890',
            message: 'I am interested in this plot',
            plotId: plotId || 'test-plot-id',
        });
        if (result.ok && result.data.contact) {
            contactId = result.data.contact._id;
        }
        return result;
    }));

    // 6. Admin Tests (will fail if no admin user exists)
    console.log(`\n${colors.yellow}--- Admin Tests (Requires Admin User) ---${colors.reset}`);
    console.log(`${colors.yellow}Note: Admin tests will fail if you don't have an admin user.${colors.reset}`);
    console.log(`${colors.yellow}To create an admin: Update user role in MongoDB to "admin"${colors.reset}\n`);

    if (adminToken) {
        results.push(await test('Get Admin Stats', async () => {
            return await apiCall('GET', '/admin/stats', null, adminToken);
        }));

        results.push(await test('Get Admin Users', async () => {
            return await apiCall('GET', '/admin/users?page=1&limit=5', null, adminToken);
        }));

        results.push(await test('Get Pending Listings', async () => {
            return await apiCall('GET', '/admin/listings/pending?page=1&limit=5', null, adminToken);
        }));

        results.push(await test('Get Unread Contacts', async () => {
            return await apiCall('GET', '/admin/contacts/unread?page=1&limit=5', null, adminToken);
        }));
    } else {
        console.log(`${colors.yellow}Skipping admin tests - no admin token available${colors.reset}`);
    }

    // Summary
    console.log(`\n${colors.blue}=== Test Summary ===${colors.reset}`);
    const passed = results.filter(r => r === true).length;
    const failed = results.filter(r => r === false).length;
    const total = results.length;

    console.log(`Total: ${total}`);
    console.log(`${colors.green}Passed: ${passed}${colors.reset}`);
    console.log(`${colors.red}Failed: ${failed}${colors.reset}`);
    console.log(`Success Rate: ${((passed / total) * 100).toFixed(1)}%\n`);

    if (failed === 0) {
        console.log(`${colors.green}All tests passed! 🎉${colors.reset}`);
    } else {
        console.log(`${colors.red}Some tests failed. Check the errors above.${colors.reset}`);
    }
}

// Check if fetch is available (Node.js 18+)
if (typeof fetch === 'undefined') {
    console.error('Error: fetch is not available. Please use Node.js 18+ or install node-fetch');
    process.exit(1);
}

// Run tests
runTests().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});

