// Simple test script to check current user data
console.log('=== User Data Debug Test ===');

// Check if there's a current user in localStorage
const storedUser = localStorage.getItem('currentUser');
console.log('Stored user in localStorage:', storedUser);

if (storedUser) {
    const user = JSON.parse(storedUser);
    console.log('Parsed user object:', user);
    console.log('User has customerId:', user.customerId);
    
    // Test if we can fetch accounts for this user
    if (user.customerId) {
        fetch(`http://localhost:8080/accounts/customer/${user.customerId}`)
            .then(response => response.json())
            .then(accounts => {
                console.log('Accounts for user:', accounts);
            })
            .catch(error => {
                console.error('Error fetching accounts:', error);
            });
    }
} else {
    console.log('No user logged in');
}